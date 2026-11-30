import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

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
    const body = await req.json();
    const action = String(body?.action ?? "login").trim();
    const identifier = String(body?.identifier ?? "").trim();

    if (!identifier) {
      return new Response(
        JSON.stringify({ message: "Please enter your email address or username." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";

    const supabaseAdmin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const anonClient = createClient(supabaseUrl, anonKey || serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Resolve candidate emails (never returned to the client!)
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

    if (action === "recover") {
      const redirectTo = String(body?.redirectTo ?? "").trim();
      if (candidateEmails.length > 0) {
        await anonClient.auth.resetPasswordForEmail(candidateEmails[0], {
          ...(redirectTo ? { redirectTo } : {}),
        });
      }
      return new Response(
        JSON.stringify({
          ok: true,
          message:
            "Reset link sent! Check your email inbox (and spam folder) to choose your new password.",
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Default action === "login" (Email OR Username + Password)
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

      if (!signInErr && signInData?.session) {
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
