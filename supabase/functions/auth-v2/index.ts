import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function extractClientIp(req: Request): string {
  const candidates = [
    req.headers.get("x-nf-client-connection-ip"),
    req.headers.get("cf-connecting-ip"),
    req.headers.get("x-real-ip"),
    req.headers.get("x-forwarded-for")?.split(",")[0],
  ];
  for (const raw of candidates) {
    const trimmed = (raw ?? "").trim();
    if (trimmed) return trimmed;
  }
  return "unknown-ip";
}

function maskIp(ip: string): string {
  if (!ip || ip === "unknown-ip") return "unknown";
  if (ip.includes(".")) {
    const parts = ip.split(".");
    return parts.length === 4 ? `${parts[0]}.${parts[1]}.xxx.xxx` : ip;
  }
  if (ip.includes(":")) {
    return `${ip.split(":").slice(0, 3).join(":")}:xxxx`;
  }
  return ip;
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ message: "Method not allowed." }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const action = String(body?.action ?? "login").trim();

    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const resendKey = Deno.env.get("RESEND_API_KEY") ?? "";

    const supabaseAdmin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const anonClient = createClient(supabaseUrl, anonKey || serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const clientIp = extractClientIp(req);
    const userAgent = (req.headers.get("user-agent") ?? "").trim();
    const salt = serviceKey.slice(-16) || "alur-baksho-v2-shield";
    const ipHash = await sha256Hex(`${salt}:ip:${clientIp}`);
    const ipMasked = maskIp(clientIp);

    // Action 1: Lightweight Boot Gate Check (IP Ban + Session User Ban/Suspension + IP Log)
    if (action === "gate") {
      let uid: string | null = null;
      let email: string | null = null;
      const authHeader = req.headers.get("authorization") ?? "";
      if (authHeader.startsWith("Bearer ")) {
        const token = authHeader.slice(7).trim();
        if (token && token.length > 40) {
          const { data: uData } = await supabaseAdmin.auth.getUser(token);
          if (uData?.user) {
            uid = uData.user.id;
            email = uData.user.email ?? null;
          }
        }
      }

      const { data: gateRes } = await supabaseAdmin.rpc("v2_service_check_access_gate", {
        p_email: email,
        p_ip_hash: ipHash,
        p_user_id: uid,
        p_ip_masked: ipMasked,
        p_user_agent: userAgent,
      });

      return new Response(
        JSON.stringify({
          ...(gateRes || { blocked: false }),
          customSmtpActive: Boolean(resendKey),
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const identifier = String(body?.identifier ?? "").trim();
    if (!identifier) {
      return new Response(
        JSON.stringify({ message: "Please enter your email address or username." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check IP ban immediately before auth attempts
    const { data: ipGate } = await supabaseAdmin.rpc("v2_service_check_access_gate", {
      p_email: identifier.includes("@") ? identifier.toLowerCase() : null,
      p_ip_hash: ipHash,
      p_user_id: null,
      p_ip_masked: ipMasked,
      p_user_agent: userAgent,
    });

    if (ipGate?.blocked) {
      return new Response(
        JSON.stringify({
          blocked: true,
          kind: ipGate.kind,
          suspended_until: ipGate.suspended_until ?? null,
          message:
            ipGate.kind === "suspended"
              ? `Account Suspended: ${ipGate.reason}`
              : `Access Permanently Restricted: ${ipGate.reason}`,
        }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Resolve candidate emails (never leaked to the client!)
    const candidateEmails: string[] = [];
    if (identifier.includes("@")) {
      candidateEmails.push(identifier.toLowerCase());
    } else {
      const { data: matchedProfiles } = await supabaseAdmin
        .from("v2_profiles")
        .select("id, username")
        .ilike("username", identifier)
        .order("created_at", { ascending: true })
        .limit(8);

      const exactMatches = (matchedProfiles ?? []).filter(
        (p) => p.username.trim().toLowerCase() === identifier.toLowerCase()
      );

      for (const prof of exactMatches) {
        const { data: userRes } = await supabaseAdmin.auth.admin.getUserById(prof.id);
        if (userRes?.user?.email && !candidateEmails.includes(userRes.user.email)) {
          candidateEmails.push(userRes.user.email);
        }
      }
    }

    // Action 2: Password Recovery (honest error reporting + Resend direct-link support if configured)
    if (action === "recover") {
      if (candidateEmails.length === 0) {
        return new Response(
          JSON.stringify({
            message: "No account matched that username or email.",
          }),
          { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const targetEmail = candidateEmails[0];
      const appOrigin = String(body?.appOrigin ?? "https://alur-baksho-app.netlify.app").replace(/\/+$/, "");
      const redirectTo = `${appOrigin}/index.html?recovery=1`;

      // If RESEND_API_KEY is configured, generate a direct token_hash link pointing straight to Netlify (never localhost:3000!)
      if (resendKey) {
        const { data: linkData, error: linkErr } = await supabaseAdmin.auth.admin.generateLink({
          type: "recovery",
          email: targetEmail,
        });

        const hashedToken = linkData?.properties?.hashed_token;
        if (linkErr || !hashedToken) {
          return new Response(
            JSON.stringify({ message: linkErr?.message || "Could not generate recovery token." }),
            { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        const directResetUrl = `${appOrigin}/index.html?token_hash=${encodeURIComponent(
          hashedToken
        )}&type=recovery&recovery=1`;

        const mailRes = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: Deno.env.get("RESEND_FROM_EMAIL") || "Alur Baksho <onboarding@resend.dev>",
            to: [targetEmail],
            subject: "Reset your Alur Baksho password",
            html: `<p>Click below to choose a new Alur Baksho password:</p><p><a href="${directResetUrl}">Reset Password</a></p>`,
          }),
        });

        if (!mailRes.ok) {
          return new Response(
            JSON.stringify({
              message:
                "Email provider could not deliver to this address right now. Please contact the Admin if you are locked out.",
            }),
            { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        return new Response(
          JSON.stringify({
            ok: true,
            message: "Reset link sent! Open the link in your inbox to set a new password.",
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Built-in Supabase mailer path — check error explicitly!
      const { error: recErr } = await anonClient.auth.resetPasswordForEmail(targetEmail, {
        redirectTo,
      });

      if (recErr) {
        const isRateLimit = /rate limit|too many|60 seconds/i.test(recErr.message);
        const isRestricted = /not authorized|smtp|send|deliver/i.test(recErr.message);
        return new Response(
          JSON.stringify({
            ok: false,
            mailerLimited: true,
            message: isRateLimit
              ? "Email rate limit reached (Supabase free mailer allows ~2 emails/hour). Please wait and try again, or ask the Admin for a password reset."
              : isRestricted
              ? "Email password reset is currently unavailable for general email addresses until Custom SMTP is connected. Please contact the Admin if locked out."
              : recErr.message || "Password reset email could not be sent right now.",
          }),
          { status: isRateLimit ? 429 : 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      return new Response(
        JSON.stringify({
          ok: true,
          builtInMailer: true,
          message:
            "Reset request submitted! Note: Supabase's free built-in mailer only delivers to project-team emails (max 2/hr). If your link redirects to localhost:3000, paste that URL in the Unlock box below!",
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Action 3: Email OR Username + Password Sign-In
    const password = String(body?.password ?? "");
    if (!password) {
      return new Response(
        JSON.stringify({ message: "Please enter your password." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (candidateEmails.length === 0) {
      return new Response(
        JSON.stringify({
          message: "Incorrect username/email or password. Please double-check and try again.",
        }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    for (const email of candidateEmails) {
      const { data: signInData, error: signInErr } = await anonClient.auth.signInWithPassword({
        email,
        password,
      });

      if (!signInErr && signInData?.session?.user) {
        const authedUser = signInData.session.user;

        // Verify user is not banned or suspended & record IP hash
        const { data: userGate } = await supabaseAdmin.rpc("v2_service_check_access_gate", {
          p_email: email,
          p_ip_hash: ipHash,
          p_user_id: authedUser.id,
          p_ip_masked: ipMasked,
          p_user_agent: userAgent,
        });

        if (userGate?.blocked) {
          return new Response(
            JSON.stringify({
              blocked: true,
              kind: userGate.kind,
              suspended_until: userGate.suspended_until ?? null,
              message:
                userGate.kind === "suspended"
                  ? `Account Suspended: ${userGate.reason}`
                  : `Access Permanently Restricted: ${userGate.reason}`,
            }),
            { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        return new Response(
          JSON.stringify({
            session: {
              access_token: signInData.session.access_token,
              refresh_token: signInData.session.refresh_token,
            },
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    return new Response(
      JSON.stringify({
        message: "Incorrect username/email or password. Please double-check and try again.",
      }),
      { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        message: err instanceof Error ? err.message : "Authentication service error.",
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
