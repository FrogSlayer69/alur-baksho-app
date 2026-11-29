import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const BOT_UA_PATTERN = /(python-requests|python-urllib|go-http-client|scrapy|phantomjs|sqlmap|nikto|masscan|zgrab)/i;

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
    const userAgent = (req.headers.get("user-agent") ?? "").trim();
    if (!userAgent || userAgent.length < 8 || BOT_UA_PATTERN.test(userAgent)) {
      return new Response(
        JSON.stringify({
          message: "Baksho Shield: Automated bot client detected. Please register from a standard web browser.",
        }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body = await req.json();
    const honeypot = String(body?.website_url ?? "").trim();
    if (honeypot.length > 0) {
      return new Response(
        JSON.stringify({
          message: "Baksho Shield: Automated spam submission blocked.",
        }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (typeof body?.form_elapsed_ms === "number" && body.form_elapsed_ms < 1200) {
      return new Response(
        JSON.stringify({
          message: "Baksho Shield: Form submitted unnaturally fast. Please take a moment and try again.",
        }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const username = String(body?.username ?? "").trim();
    const email = String(body?.email ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");
    const rizz = String(body?.rizz ?? "").trim().slice(0, 280);

    if (username.length < 3 || username.length > 60) {
      return new Response(
        JSON.stringify({ message: "Your name must be between 3 and 60 characters." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return new Response(
        JSON.stringify({ message: "Please enter a valid email address." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    if (password.length < 8) {
      return new Response(
        JSON.stringify({ message: "Choose a password with at least 8 characters." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const supabaseAdmin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Hash client IP + server secret salt so same-network floods are rate-limited without storing raw IPs
    const clientIp = extractClientIp(req);
    const salt = serviceKey.slice(-16) || "alur-baksho-v2-shield";
    const ipHash = await sha256Hex(`${salt}:ip:${clientIp}`);
    const uaHash = await sha256Hex(`${salt}:ua:${userAgent}`);

    // Pre-check network rate limit BEFORE creating Auth user
    const { data: shieldCheck, error: shieldErr } = await supabaseAdmin.rpc(
      "v2_record_network_signup",
      {
        p_ip_hash: ipHash,
        p_ua_hash: uaHash,
        p_user_id: null,
        p_commit: false,
      }
    );

    if (!shieldErr && shieldCheck && shieldCheck.allowed === false) {
      return new Response(
        JSON.stringify({
          message:
            shieldCheck.reason ||
            "Baksho Shield: Too many accounts created from this network in a short time. Please wait before trying again.",
        }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        username,
        rizz,
        user_image_url: null,
      },
    });

    if (error) {
      const isDuplicate = /already|registered|exists/i.test(error.message);
      return new Response(
        JSON.stringify({
          message: isDuplicate
            ? "That email address is already registered. Try signing in instead."
            : error.message || "Could not create your account.",
        }),
        {
          status: isDuplicate ? 409 : 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Record successful signup against this network's rate-limit window
    await supabaseAdmin.rpc("v2_record_network_signup", {
      p_ip_hash: ipHash,
      p_ua_hash: uaHash,
      p_user_id: data.user.id,
      p_commit: true,
    });

    return new Response(
      JSON.stringify({ user: { id: data.user.id, email: data.user.email } }),
      { status: 201, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        message: err instanceof Error ? err.message : "Could not create your account.",
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
