import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const SUPER_ADMIN_EMAIL = "frogslayergoesheaven@gmail.com";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-admin-vault-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResp(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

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

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return bytesToHex(new Uint8Array(digest));
}

async function derivePinHash(pin: string, saltHex: string): Promise<string> {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(pin),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: hexToBytes(saltHex),
      iterations: 120000,
      hash: "SHA-256",
    },
    keyMaterial,
    256
  );
  return bytesToHex(new Uint8Array(bits));
}

async function signVaultToken(adminId: string, secret: string): Promise<string> {
  const exp = Date.now() + 45 * 60 * 1000; // 45-minute step-up session
  const payload = `${adminId}.${exp}`;
  const hmacKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(`vault:${secret}`),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", hmacKey, new TextEncoder().encode(payload));
  return `${payload}.${bytesToHex(new Uint8Array(sig))}`;
}

async function verifyVaultToken(token: string, adminId: string, secret: string): Promise<boolean> {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [uid, expStr, sigHex] = parts;
  if (uid !== adminId) return false;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;

  const payload = `${uid}.${expStr}`;
  const hmacKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(`vault:${secret}`),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const expected = bytesToHex(
    new Uint8Array(await crypto.subtle.sign("HMAC", hmacKey, new TextEncoder().encode(payload)))
  );
  return timingSafeEqualHex(sigHex, expected);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return jsonResp({ message: "Method not allowed." }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const supabaseAdmin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const clientIp = extractClientIp(req);
    const salt = serviceKey.slice(-16) || "alur-baksho-v2-shield";
    const ipHash = await sha256Hex(`${salt}:ip:${clientIp}`);

    // Layer 1: Zero-Trust JWT & Super-Admin Identity Check
    const authHeader = req.headers.get("authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) {
      return jsonResp({ message: "Missing bearer authorization." }, 401);
    }
    const jwt = authHeader.slice(7).trim();
    const { data: callerData, error: callerErr } = await supabaseAdmin.auth.getUser(jwt);
    const caller = callerData?.user;

    if (
      callerErr ||
      !caller ||
      (caller.email ?? "").toLowerCase() !== SUPER_ADMIN_EMAIL ||
      caller.app_metadata?.role !== "super_admin"
    ) {
      await supabaseAdmin.rpc("v2_service_admin_ban_op", {
        p_op: "noop",
        p_admin_email: caller?.email ?? "unauthorized",
        p_audit_action: "BLOCKED_UNAUTHORIZED_ADMIN_ATTEMPT",
        p_audit_target: caller?.id ?? "anonymous",
        p_admin_ip_hash: ipHash,
      });
      return jsonResp({ message: "403 Forbidden: Super Admin clearance required." }, 403);
    }

    const body = await req.json().catch(() => ({}));
    const action = String(body?.action ?? "vault_status").trim();
    const vaultHeader = (req.headers.get("x-admin-vault-token") ?? "").trim();

    // Layer 2: Step-Up Admin Vault Passphrase Endpoints
    const { data: vaultState } = await supabaseAdmin.rpc("v2_service_admin_vault_op", {
      p_op: "status",
      p_admin_id: caller.id,
    });

    if (action === "vault_recover") {
      // Recovery requires a freshly authenticated Supabase session (not merely
      // a refreshed old JWT). Auth's signed auth_time claim is checked after
      // getUser(jwt) has validated the JWT with Supabase.
      const encodedClaims = jwt.split(".")[1] ?? "";
      let claims: Record<string, unknown> = {};
      try {
        const normalized = encodedClaims.replace(/-/g, "+").replace(/_/g, "/");
        claims = JSON.parse(atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=")));
      } catch {
        return jsonResp({ message: "Could not verify recent account authentication. Sign in again." }, 401);
      }
      // Supabase records authentication time in the signed AMR claim.
      // JWT iat is not sufficient because refreshing a session issues a new JWT.
      const methods = Array.isArray(claims.amr) ? claims.amr as Array<Record<string, unknown>> : [];
      const passwordAuth = methods.find((entry) => entry.method === "password");
      const authTime = Number(passwordAuth?.timestamp);
      const ageSeconds = Math.floor(Date.now() / 1000) - authTime;
      if (!Number.isFinite(authTime) || ageSeconds < 0 || ageSeconds > 300) {
        return jsonResp({ message: "For security, sign in with your Alur Baksho password again before resetting the Vault." }, 401);
      }

      if (!vaultState?.configured) {
        return jsonResp({ message: "No existing Admin Vault was found. Use the normal first-time setup flow instead." }, 400);
      }

      const passphrase = String(body?.passphrase ?? "");
      if (passphrase.length < 8 || passphrase.length > 128) {
        return jsonResp({ message: "New Vault passphrase must be between 8 and 128 characters." }, 400);
      }

      const randomSalt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
      const derived = await derivePinHash(passphrase, randomSalt);
      const { error: resetError } = await supabaseAdmin.rpc("v2_service_admin_vault_op", {
        p_op: "set",
        p_admin_id: caller.id,
        p_salt: randomSalt,
        p_hash: derived,
      });
      if (resetError) {
        return jsonResp({ message: "Vault recovery could not be completed. No passphrase was changed." }, 500);
      }

      await supabaseAdmin.rpc("v2_service_admin_ban_op", {
        p_op: "noop",
        p_admin_email: SUPER_ADMIN_EMAIL,
        p_audit_action: "VAULT_PASSPHRASE_RECOVERED",
        p_audit_target: "Recovered after fresh Supabase password authentication",
        p_admin_ip_hash: ipHash,
      });

      const vaultToken = await signVaultToken(caller.id, serviceKey);
      return jsonResp({ ok: true, vaultToken });
    }

    if (action === "vault_status") {
      const unlocked = await verifyVaultToken(vaultHeader, caller.id, serviceKey);
      return jsonResp({
        authorized: true,
        adminEmail: caller.email,
        vaultConfigured: Boolean(vaultState?.configured),
        unlocked,
        lockedUntil: vaultState?.locked_until ?? null,
      });
    }

    if (action === "vault_setup") {
      const passphrase = String(body?.passphrase ?? "");
      if (passphrase.length < 6 || passphrase.length > 128) {
        return jsonResp({ message: "Vault passphrase must be at least 6 characters." }, 400);
      }

      if (vaultState?.configured) {
        const alreadyUnlocked = await verifyVaultToken(vaultHeader, caller.id, serviceKey);
        if (!alreadyUnlocked) {
          return jsonResp({ message: "Unlock your existing Vault first before changing passphrase." }, 403);
        }
      }

      const randomSalt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
      const derived = await derivePinHash(passphrase, randomSalt);
      await supabaseAdmin.rpc("v2_service_admin_vault_op", {
        p_op: "set",
        p_admin_id: caller.id,
        p_salt: randomSalt,
        p_hash: derived,
      });

      await supabaseAdmin.rpc("v2_service_admin_ban_op", {
        p_op: "noop",
        p_admin_email: SUPER_ADMIN_EMAIL,
        p_audit_action: "VAULT_PASSPHRASE_CONFIGURED",
        p_audit_target: "Admin Security Vault",
        p_admin_ip_hash: ipHash,
      });

      const vaultToken = await signVaultToken(caller.id, serviceKey);
      return jsonResp({ ok: true, vaultToken });
    }

    if (action === "vault_unlock") {
      if (!vaultState?.configured) {
        return jsonResp({ message: "Set up your Admin Vault passphrase first." }, 400);
      }
      if (vaultState.locked_until && new Date(vaultState.locked_until).getTime() > Date.now()) {
        return jsonResp(
          {
            message: `Too many failed attempts. Vault locked until ${new Date(
              vaultState.locked_until
            ).toLocaleTimeString()}.`,
          },
          429
        );
      }

      const passphrase = String(body?.passphrase ?? "");
      const candidateHash = await derivePinHash(passphrase, String(vaultState.pin_salt));

      if (!timingSafeEqualHex(candidateHash, String(vaultState.pin_hash))) {
        await supabaseAdmin.rpc("v2_service_admin_vault_op", {
          p_op: "fail",
          p_admin_id: caller.id,
        });
        await supabaseAdmin.rpc("v2_service_admin_ban_op", {
          p_op: "noop",
          p_admin_email: SUPER_ADMIN_EMAIL,
          p_audit_action: "VAULT_UNLOCK_FAILED",
          p_audit_target: "Invalid Vault Passphrase",
          p_admin_ip_hash: ipHash,
        });
        return jsonResp({ message: "Invalid Admin Vault passphrase." }, 401);
      }

      await supabaseAdmin.rpc("v2_service_admin_vault_op", {
        p_op: "reset_fails",
        p_admin_id: caller.id,
      });
      await supabaseAdmin.rpc("v2_service_admin_ban_op", {
        p_op: "noop",
        p_admin_email: SUPER_ADMIN_EMAIL,
        p_audit_action: "VAULT_UNLOCKED",
        p_audit_target: "Admin Console Session",
        p_admin_ip_hash: ipHash,
      });

      const vaultToken = await signVaultToken(caller.id, serviceKey);
      return jsonResp({ ok: true, vaultToken });
    }

    // Require valid HMAC Step-Up Vault Token for ALL administrative reads & writes below!
    const validVault = await verifyVaultToken(vaultHeader, caller.id, serviceKey);
    if (!validVault) {
      return jsonResp({ message: "Admin Vault session locked or expired. Please unlock Vault." }, 401);
    }

    const logAudit = async (auditAction: string, target: string) => {
      await supabaseAdmin.rpc("v2_service_admin_ban_op", {
        p_op: "noop",
        p_admin_email: SUPER_ADMIN_EMAIL,
        p_audit_action: auditAction,
        p_audit_target: target,
        p_admin_ip_hash: ipHash,
      });
    };

    // =========================================================================
    // GOOGLE-ANALYTICS-STYLE OVERVIEW + COMPLETE PLATFORM DATA
    // =========================================================================
    if (action === "overview") {
      const thirtyDaysAgoIso = new Date(Date.now() - 30 * 86400000).toISOString();

      const [
        authUsersRes,
        profilesRes,
        postsRes,
        commentsRes,
        reactionsRes,
        crispsRes,
        boxesRes,
        membersRes,
        messagesRes,
        analyticsRes,
        privateSecRes,
      ] = await Promise.all([
        supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 500 }),
        supabaseAdmin
          .from("v2_profiles")
          .select(
            "id, username, avatar_url, rizz, read_receipts_enabled, last_seen_at, created_at, is_suspended, suspended_until, suspension_reason, is_banned, ban_reason"
          )
          .order("created_at", { ascending: false }),
        supabaseAdmin
          .from("v2_posts")
          .select("id, user_id, box_id, content, image_url, protect_media, created_at")
          .order("created_at", { ascending: false })
          .limit(300),
        supabaseAdmin
          .from("v2_comments")
          .select("id, post_id, user_id, content, is_anonymous, created_at")
          .order("created_at", { ascending: false })
          .limit(300),
        supabaseAdmin.from("v2_post_reactions").select("post_id, user_id, emoji, created_at"),
        supabaseAdmin
          .from("v2_crisps")
          .select("id, user_id, image_url, bg_preset, music_track, created_at, expires_at")
          .gt("expires_at", new Date().toISOString())
          .order("created_at", { ascending: false }),
        supabaseAdmin
          .from("v2_boxes")
          .select("id, name, description, accent_emoji, environment, require_admin_approval, show_join_leave_msgs, created_by, created_at")
          .order("created_at", { ascending: false }),
        supabaseAdmin.from("v2_box_members").select("box_id, user_id, role, custom_role, joined_at"),
        supabaseAdmin
          .from("v2_box_messages")
          .select("id, box_id, user_id, content, msg_type, created_at")
          .order("created_at", { ascending: false })
          .limit(250),
        supabaseAdmin
          .from("v2_analytics_events")
          .select("user_id, session_key, event_type, page_path, device_type, created_at")
          .gte("created_at", thirtyDaysAgoIso)
          .order("created_at", { ascending: false })
          .limit(4000),
        supabaseAdmin.rpc("v2_service_admin_ban_op", { p_op: "list" }),
      ]);

      const authUsers = authUsersRes?.data?.users ?? [];
      const profiles = profilesRes.data ?? [];
      const posts = postsRes.data ?? [];
      const comments = commentsRes.data ?? [];
      const reactions = reactionsRes.data ?? [];
      const crisps = crispsRes.data ?? [];
      const boxes = boxesRes.data ?? [];
      const members = membersRes.data ?? [];
      const messages = messagesRes.data ?? [];
      const analytics = analyticsRes.data ?? [];
      const bans = Array.isArray(privateSecRes?.data?.bans) ? privateSecRes.data.bans : [];
      const ipLogs = Array.isArray(privateSecRes?.data?.ip_logs) ? privateSecRes.data.ip_logs : [];
      const auditLogs = Array.isArray(privateSecRes?.data?.audit_logs)
        ? privateSecRes.data.audit_logs
        : [];

      const profileById = new Map(profiles.map((p) => [p.id, p]));
      const boxById = new Map(boxes.map((b) => [b.id, b]));
      const ipsByUser = new Map<string, Array<Record<string, unknown>>>();
      ipLogs.forEach((row: Record<string, unknown>) => {
        const uid = String(row.user_id ?? "");
        if (!uid) return;
        if (!ipsByUser.has(uid)) ipsByUser.set(uid, []);
        ipsByUser.get(uid)!.push(row);
      });

      const postCountByUser = new Map<string, number>();
      posts.forEach((p) => postCountByUser.set(p.user_id, (postCountByUser.get(p.user_id) || 0) + 1));

      const commentCountByUser = new Map<string, number>();
      comments.forEach((c) =>
        commentCountByUser.set(c.user_id, (commentCountByUser.get(c.user_id) || 0) + 1)
      );

      const boxCountByUser = new Map<string, number>();
      const memberCountByBox = new Map<string, number>();
      members.forEach((m) => {
        boxCountByUser.set(m.user_id, (boxCountByUser.get(m.user_id) || 0) + 1);
        memberCountByBox.set(m.box_id, (memberCountByBox.get(m.box_id) || 0) + 1);
      });

      const nowMs = Date.now();
      let activeNow = 0;
      let dau24h = 0;
      let wau7d = 0;
      let suspendedCount = 0;

      const enrichedUsers = authUsers.map((au) => {
        const prof = profileById.get(au.id);
        const lastSeenStr = prof?.last_seen_at || au.last_sign_in_at || au.created_at;
        const lastSeenMs = lastSeenStr ? new Date(lastSeenStr).getTime() : 0;

        if (lastSeenMs && nowMs - lastSeenMs <= 5 * 60 * 1000) activeNow++;
        if (lastSeenMs && nowMs - lastSeenMs <= 24 * 3600 * 1000) dau24h++;
        if (lastSeenMs && nowMs - lastSeenMs <= 7 * 86400 * 1000) wau7d++;

        const isSusp =
          Boolean(prof?.is_suspended) &&
          (!prof?.suspended_until || new Date(prof.suspended_until).getTime() > nowMs);
        if (isSusp) suspendedCount++;

        const userIps = ipsByUser.get(au.id) ?? [];

        return {
          id: au.id,
          email: au.email ?? "",
          username: prof?.username || au.user_metadata?.username || "Chef",
          avatar_url: prof?.avatar_url || null,
          rizz: prof?.rizz || "",
          created_at: prof?.created_at || au.created_at,
          last_seen_at: lastSeenStr,
          is_super_admin: (au.email ?? "").toLowerCase() === SUPER_ADMIN_EMAIL,
          is_suspended: isSusp,
          suspended_until: prof?.suspended_until || null,
          suspension_reason: prof?.suspension_reason || null,
          is_banned: Boolean(prof?.is_banned) || Boolean(au.banned_until && new Date(au.banned_until).getTime() > nowMs),
          ban_reason: prof?.ban_reason || null,
          post_count: postCountByUser.get(au.id) || 0,
          comment_count: commentCountByUser.get(au.id) || 0,
          box_count: boxCountByUser.get(au.id) || 0,
          ip_logs: userIps.slice(0, 4),
        };
      });

      // Build 14-day Daily Analytics Series
      const dayBuckets = new Map<
        string,
        {
          date: string;
          label: string;
          signups: number;
          posts: number;
          comments: number;
          chatMessages: number;
          pageViews: number;
          activeActors: Set<string>;
        }
      >();

      for (let i = 13; i >= 0; i--) {
        const d = new Date(nowMs - i * 86400000);
        const key = d.toISOString().slice(0, 10);
        const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
        dayBuckets.set(key, {
          date: key,
          label,
          signups: 0,
          posts: 0,
          comments: 0,
          chatMessages: 0,
          pageViews: 0,
          activeActors: new Set<string>(),
        });
      }

      enrichedUsers.forEach((u) => {
        const k = String(u.created_at || "").slice(0, 10);
        const b = dayBuckets.get(k);
        if (b) {
          b.signups++;
          b.activeActors.add(u.id);
        }
        const seenKey = String(u.last_seen_at || "").slice(0, 10);
        const sb = dayBuckets.get(seenKey);
        if (sb) sb.activeActors.add(u.id);
      });

      posts.forEach((p) => {
        const b = dayBuckets.get(String(p.created_at || "").slice(0, 10));
        if (b) {
          b.posts++;
          b.activeActors.add(p.user_id);
        }
      });

      comments.forEach((c) => {
        const b = dayBuckets.get(String(c.created_at || "").slice(0, 10));
        if (b) {
          b.comments++;
          b.activeActors.add(c.user_id);
        }
      });

      messages.forEach((m) => {
        const b = dayBuckets.get(String(m.created_at || "").slice(0, 10));
        if (b) {
          b.chatMessages++;
          if (m.msg_type !== "system") b.activeActors.add(m.user_id);
        }
      });

      const deviceCounts = { desktop: 0, mobile: 0, tablet: 0 };
      analytics.forEach((ev) => {
        const dev = (ev.device_type || "desktop") as "desktop" | "mobile" | "tablet";
        if (dev in deviceCounts) deviceCounts[dev]++;
        const b = dayBuckets.get(String(ev.created_at || "").slice(0, 10));
        if (b) {
          b.pageViews++;
          b.activeActors.add(ev.user_id || ev.session_key);
        }
      });

      if (deviceCounts.desktop + deviceCounts.mobile + deviceCounts.tablet === 0) {
        ipLogs.forEach((row: Record<string, unknown>) => {
          const ua = String(row.user_agent ?? "").toLowerCase();
          if (/ipad|tablet/.test(ua)) deviceCounts.tablet++;
          else if (/mobi|android|iphone/.test(ua)) deviceCounts.mobile++;
          else deviceCounts.desktop++;
        });
      }

      const dailySeries = Array.from(dayBuckets.values()).map((b) => ({
        date: b.date,
        label: b.label,
        signups: b.signups,
        posts: b.posts,
        comments: b.comments,
        chatMessages: b.chatMessages,
        pageViews: Math.max(b.pageViews, b.posts + b.comments + b.signups),
        activeUsers: b.activeActors.size,
      }));

      const reactionCountByPost = new Map<string, number>();
      reactions.forEach((r) =>
        reactionCountByPost.set(r.post_id, (reactionCountByPost.get(r.post_id) || 0) + 1)
      );
      const commentCountByPost = new Map<string, number>();
      comments.forEach((c) =>
        commentCountByPost.set(c.post_id, (commentCountByPost.get(c.post_id) || 0) + 1)
      );

      return jsonResp({
        kpis: {
          totalUsers: enrichedUsers.length,
          activeNow,
          dau24h,
          wau7d,
          totalPosts: posts.length,
          totalComments: comments.length,
          totalReactions: reactions.length,
          activeCrisps: crisps.length,
          totalBoxes: boxes.length,
          totalChatMessages: messages.length,
          suspendedUsers: suspendedCount,
          activeBans: bans.length,
        },
        dailySeries,
        deviceBreakdown: deviceCounts,
        users: enrichedUsers,
        posts: posts.slice(0, 120).map((p) => ({
          ...p,
          author_username: profileById.get(p.user_id)?.username || "Chef",
          box_name: p.box_id ? boxById.get(p.box_id)?.name || "Box" : null,
          reaction_count: reactionCountByPost.get(p.id) || 0,
          comment_count: commentCountByPost.get(p.id) || 0,
        })),
        comments: comments.slice(0, 100).map((c) => ({
          ...c,
          author_username: profileById.get(c.user_id)?.username || "Chef",
        })),
        crisps: crisps.map((cr) => ({
          ...cr,
          author_username: profileById.get(cr.user_id)?.username || "Chef",
        })),
        boxes: boxes.map((bx) => ({
          ...bx,
          creator_username: bx.created_by ? profileById.get(bx.created_by)?.username || "Chef" : "Chef",
          member_count: memberCountByBox.get(bx.id) || 0,
        })),
        messages: messages.slice(0, 100).map((m) => ({
          ...m,
          author_username: profileById.get(m.user_id)?.username || "Chef",
          box_name: boxById.get(m.box_id)?.name || "Box",
        })),
        bans,
        auditLogs,
      });
    }

    // =========================================================================
    // MODERATION & ENFORCEMENT ACTIONS
    // =========================================================================
    if (action === "warn_user") {
      const userId = String(body?.userId ?? "").trim();
      const title = String(body?.title ?? "Official Community Warning").trim().slice(0, 110);
      const message = String(body?.message ?? "").trim().slice(0, 950);
      if (!userId || !message) return jsonResp({ message: "User and warning message required." }, 400);

      await supabaseAdmin.from("v2_moderation_notices").insert({
        recipient_id: userId,
        severity: "warning",
        title,
        message,
      });

      await supabaseAdmin.from("v2_notifications").insert({
        recipient_id: userId,
        actor_id: null,
        type: "box_admin",
        summary: `⚠️ Official Admin Warning: ${title} — ${message}`.slice(0, 295),
      });

      await logAudit("WARN_USER", `${userId} · ${title}`);
      return jsonResp({ ok: true });
    }

    if (action === "suspend_user") {
      const userId = String(body?.userId ?? "").trim();
      const hours = Number(body?.hours ?? 24);
      const reason = String(body?.reason ?? "Violation of community guidelines.").trim().slice(0, 480);
      if (!userId) return jsonResp({ message: "Target user required." }, 400);
      if (userId === caller.id) return jsonResp({ message: "Cannot suspend Super Admin." }, 400);

      const suspendedUntil =
        hours > 0 ? new Date(Date.now() + hours * 3600000).toISOString() : null;

      await supabaseAdmin
        .from("v2_profiles")
        .update({
          is_suspended: true,
          suspended_until: suspendedUntil,
          suspension_reason: reason,
        })
        .eq("id", userId);

      await supabaseAdmin.from("v2_moderation_notices").insert({
        recipient_id: userId,
        severity: "suspension",
        title: "Account Suspended",
        message: `${reason}${
          suspendedUntil ? ` (Until ${new Date(suspendedUntil).toLocaleString()})` : " (Indefinite)"
        }`,
      });

      await logAudit("SUSPEND_USER", `${userId} (${hours > 0 ? hours + "h" : "indefinite"}): ${reason}`);
      return jsonResp({ ok: true });
    }

    if (action === "unsuspend_user") {
      const userId = String(body?.userId ?? "").trim();
      if (!userId) return jsonResp({ message: "Target user required." }, 400);

      await supabaseAdmin
        .from("v2_profiles")
        .update({
          is_suspended: false,
          suspended_until: null,
          suspension_reason: null,
        })
        .eq("id", userId);

      await logAudit("UNSUSPEND_USER", userId);
      return jsonResp({ ok: true });
    }

    if (action === "ban_user") {
      const userId = String(body?.userId ?? "").trim();
      const reason = String(body?.reason ?? "Permanently banned by Super Admin.").trim().slice(0, 480);
      const banEmail = body?.banEmail !== false;
      const banIp = body?.banIp !== false;

      if (!userId) return jsonResp({ message: "Target user required." }, 400);
      if (userId === caller.id) return jsonResp({ message: "Cannot ban Super Admin." }, 400);

      const { data: uRes } = await supabaseAdmin.auth.admin.getUserById(userId);
      const targetEmail = (uRes?.user?.email ?? "").toLowerCase();
      if (targetEmail === SUPER_ADMIN_EMAIL) {
        return jsonResp({ message: "Cannot ban Super Admin." }, 400);
      }

      const { data: prof } = await supabaseAdmin
        .from("v2_profiles")
        .select("username")
        .eq("id", userId)
        .maybeSingle();
      const label = `${prof?.username || "Chef"} (${targetEmail || userId})`;

      await supabaseAdmin
        .from("v2_profiles")
        .update({ is_banned: true, ban_reason: reason })
        .eq("id", userId);

      await supabaseAdmin.auth.admin.updateUserById(userId, { ban_duration: "876000h" });

      await supabaseAdmin.rpc("v2_service_admin_ban_op", {
        p_op: "add_ban",
        p_entity_type: "user_id",
        p_entity_value: userId,
        p_reason: reason,
        p_target_label: label,
      });

      if (banEmail && targetEmail) {
        await supabaseAdmin.rpc("v2_service_admin_ban_op", {
          p_op: "add_ban",
          p_entity_type: "email",
          p_entity_value: targetEmail,
          p_reason: reason,
          p_target_label: label,
        });
      }

      if (banIp) {
        await supabaseAdmin.rpc("v2_service_admin_ban_op", {
          p_op: "ban_user_ips",
          p_user_id: userId,
          p_reason: reason,
          p_target_label: `${label} Network`,
        });
      }

      await logAudit("PERMANENT_BAN_USER", `${label} · ${reason}`);
      return jsonResp({ ok: true });
    }

    if (action === "unban_user") {
      const userId = String(body?.userId ?? "").trim();
      if (!userId) return jsonResp({ message: "Target user required." }, 400);

      await supabaseAdmin
        .from("v2_profiles")
        .update({ is_banned: false, ban_reason: null, is_suspended: false, suspended_until: null })
        .eq("id", userId);

      await supabaseAdmin.auth.admin.updateUserById(userId, { ban_duration: "none" });
      await logAudit("UNBAN_USER", userId);
      return jsonResp({ ok: true });
    }

    if (action === "add_ban") {
      const entityType = body?.entityType === "ip_hash" ? "ip_hash" : "email";
      const entityValue = String(body?.entityValue ?? "").trim().toLowerCase();
      const reason = String(body?.reason ?? "Blocked by Super Admin.").trim().slice(0, 480);
      const targetLabel = String(body?.targetLabel ?? entityValue).trim().slice(0, 120);

      if (!entityValue) return jsonResp({ message: "Target email or IP hash is required." }, 400);
      if (entityType === "email" && entityValue === SUPER_ADMIN_EMAIL) {
        return jsonResp({ message: "Cannot ban Super Admin email." }, 400);
      }

      await supabaseAdmin.rpc("v2_service_admin_ban_op", {
        p_op: "add_ban",
        p_entity_type: entityType,
        p_entity_value: entityValue,
        p_reason: reason,
        p_target_label: targetLabel,
        p_admin_email: SUPER_ADMIN_EMAIL,
        p_audit_action: `ADD_${entityType.toUpperCase()}_BAN`,
        p_audit_target: `${entityValue} (${reason})`,
        p_admin_ip_hash: ipHash,
      });

      return jsonResp({ ok: true });
    }

    if (action === "unban_entity") {
      const banId = String(body?.banId ?? "").trim();
      if (!banId) return jsonResp({ message: "Ban ID required." }, 400);

      await supabaseAdmin.rpc("v2_service_admin_ban_op", {
        p_op: "unban",
        p_ban_id: banId,
        p_admin_email: SUPER_ADMIN_EMAIL,
        p_audit_action: "REVOKE_BAN",
        p_audit_target: banId,
        p_admin_ip_hash: ipHash,
      });

      return jsonResp({ ok: true });
    }

    if (action === "reset_user_password") {
      const userId = String(body?.userId ?? "").trim();
      const newPassword = String(body?.newPassword ?? "");
      if (!userId || newPassword.length < 8) {
        return jsonResp({ message: "User ID and password (min 8 chars) required." }, 400);
      }

      const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, {
        password: newPassword,
      });
      if (error) return jsonResp({ message: error.message }, 400);

      await logAudit("ADMIN_RESET_USER_PASSWORD", userId);
      return jsonResp({ ok: true });
    }

    if (action === "update_user_profile") {
      const userId = String(body?.userId ?? "").trim();
      const username = String(body?.username ?? "").trim().slice(0, 60);
      const rizz = String(body?.rizz ?? "").trim().slice(0, 280);
      if (!userId || username.length < 2) {
        return jsonResp({ message: "Valid username required." }, 400);
      }

      const { error } = await supabaseAdmin
        .from("v2_profiles")
        .update({ username, rizz })
        .eq("id", userId);
      if (error) return jsonResp({ message: error.message }, 400);

      await logAudit("EDIT_USER_PROFILE", `${userId} -> ${username}`);
      return jsonResp({ ok: true });
    }

    // =========================================================================
    // FULL CONTENT & BOX MANAGEMENT
    // =========================================================================
    if (action === "delete_post") {
      const postId = String(body?.postId ?? "").trim();
      await supabaseAdmin.from("v2_posts").delete().eq("id", postId);
      await logAudit("DELETE_POST", postId);
      return jsonResp({ ok: true });
    }

    if (action === "edit_post") {
      const postId = String(body?.postId ?? "").trim();
      const content = String(body?.content ?? "").trim().slice(0, 4000);
      if (!postId || !content) return jsonResp({ message: "Post ID and content required." }, 400);
      await supabaseAdmin.from("v2_posts").update({ content }).eq("id", postId);
      await logAudit("EDIT_POST", postId);
      return jsonResp({ ok: true });
    }

    if (action === "delete_comment") {
      const commentId = String(body?.commentId ?? "").trim();
      await supabaseAdmin.from("v2_comments").delete().eq("id", commentId);
      await logAudit("DELETE_COMMENT", commentId);
      return jsonResp({ ok: true });
    }

    if (action === "delete_crisp") {
      const crispId = String(body?.crispId ?? "").trim();
      await supabaseAdmin.from("v2_crisps").delete().eq("id", crispId);
      await logAudit("DELETE_CRISP", crispId);
      return jsonResp({ ok: true });
    }

    if (action === "delete_box") {
      const boxId = String(body?.boxId ?? "").trim();
      await supabaseAdmin.from("v2_boxes").delete().eq("id", boxId);
      await logAudit("DELETE_BOX", boxId);
      return jsonResp({ ok: true });
    }

    if (action === "delete_chat_message") {
      const messageId = String(body?.messageId ?? "").trim();
      await supabaseAdmin.from("v2_box_messages").delete().eq("id", messageId);
      await logAudit("DELETE_CHAT_MESSAGE", messageId);
      return jsonResp({ ok: true });
    }

    return jsonResp({ message: `Unknown admin action: ${action}` }, 400);
  } catch (err) {
    return jsonResp(
      { message: err instanceof Error ? err.message : "Admin service error." },
      500
    );
  }
});
