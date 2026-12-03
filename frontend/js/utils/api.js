// Shared Supabase V2 Client, Profile Cache, Security Gate, Analytics, Presence, & Potato-in-Box Loader.

const USER_STORAGE_KEY = 'ab_v2_user';
const SESSION_TRACK_KEY = 'ab_v2_sess_id';
const PAGE_BOOT_TIME = performance.now();
const ONLINE_RECENCY_MS = 2 * 60 * 1000; // 2 minutes heartbeat window
const SUPER_ADMIN_EMAIL = 'frogslayergoesheaven@gmail.com';

function getSupabaseConfig() {
  const cfg = window.ALUR_BAKSHO_CONFIG || {};
  const url = String(cfg.supabaseUrl || '').trim();
  const key = String(cfg.supabasePublishableKey || '').trim();

  if (!url || !key || url.includes('YOUR_PROJECT_REF') || key.includes('YOUR_SUPABASE_PUBLISHABLE_KEY')) {
    console.error(
      'Alur Baksho V2 is missing Supabase credentials. Copy frontend/js/config.example.js to frontend/js/config.js.'
    );
    return null;
  }

  return {
    url: url.replace(/\/+$/, ''),
    key,
    bucket: String(cfg.storageBucket || 'alur-baksho-v2-media').trim(),
    registerFunction: String(cfg.registerFunction || 'register-v2').trim()
  };
}

const supabaseConfig = getSupabaseConfig();

const supabaseClient =
  supabaseConfig && window.supabase
    ? window.supabase.createClient(supabaseConfig.url, supabaseConfig.key, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      })
    : null;

function ensureSupabaseReady() {
  if (!supabaseClient) {
    throw new Error(
      'Supabase is not configured yet. Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY or update frontend/js/config.js.'
    );
  }
  return supabaseClient;
}

function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    localStorage.removeItem(USER_STORAGE_KEY);
    return null;
  }
}

function setStoredUser(user) {
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

function clearStoredAuth() {
  localStorage.removeItem(USER_STORAGE_KEY);
}

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderAccessBlockedScreen(gateInfo = {}) {
  hidePotatoLoader(0);
  const isSuspended = gateInfo.kind === 'suspended';
  const title = isSuspended ? '⏸️ Account Suspended' : '🚫 Access Permanently Restricted';
  const subtitle = isSuspended
    ? 'Your Alur Baksho chef account has been temporarily suspended by the platform administrator.'
    : 'This account, email address, or network has been restricted from accessing Alur Baksho.';
  const untilLine =
    isSuspended && gateInfo.suspended_until
      ? `<p style="margin:8px 0 0;font-size:12.5px;color:var(--text-muted);"><strong>Suspension lifts:</strong> ${escapeHtml(
          new Date(gateInfo.suspended_until).toLocaleString()
        )}</p>`
      : '';

  document.body.innerHTML = `
    <main style="min-height:100vh;display:grid;place-items:center;padding:24px;background:var(--bg-page);color:var(--text-primary);">
      <section style="max-width:460px;width:100%;padding:28px;border-radius:22px;border:1px solid var(--danger-border);background:var(--bg-surface);box-shadow:var(--shadow-dialog);text-align:center;">
        <div style="font-size:40px;margin-bottom:8px;">${isSuspended ? '⏸️' : '🛡️'}</div>
        <h1 style="margin:0 0 8px;font:800 24px/1.2 'Manrope',sans-serif;">${title}</h1>
        <p style="margin:0 0 16px;color:var(--text-secondary);font-size:13.5px;line-height:1.55;">${subtitle}</p>
        <div style="padding:13px 15px;border-radius:13px;background:var(--danger-bg);border:1px solid var(--danger-border);color:var(--danger-text);text-align:left;font-size:13px;line-height:1.5;">
          <strong>Moderator Note:</strong> ${escapeHtml(gateInfo.reason || 'Policy violation.')}
          ${untilLine}
        </div>
        <div style="margin-top:18px;display:flex;justify-content:center;gap:10px;">
          <button type="button" id="blocked-signout-btn" class="button button-outline">Sign out / Switch account</button>
        </div>
      </section>
    </main>
  `;

  document.getElementById('blocked-signout-btn')?.addEventListener('click', async () => {
    try {
      await supabaseClient?.auth.signOut({ scope: 'local' });
    } catch (_) {}
    clearStoredAuth();
    window.location.replace('index.html');
  });
}

async function checkPlatformAccessGate(accessToken = null) {
  if (!supabaseConfig?.url) return { blocked: false };
  try {
    const headers = {
      'Content-Type': 'application/json',
      apikey: supabaseConfig.key
    };
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }
    const res = await fetch(`${supabaseConfig.url}/functions/v1/auth-v2`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ action: 'gate' })
    });
    if (!res.ok) return { blocked: false };
    const payload = await res.json().catch(() => ({ blocked: false }));
    if (payload?.blocked) {
      if (payload.kind !== 'suspended') {
        clearStoredAuth();
      }
      renderAccessBlockedScreen(payload);
      return payload;
    }
    return payload;
  } catch (_) {
    return { blocked: false };
  }
}

function getAnalyticsSessionKey() {
  try {
    let key = sessionStorage.getItem(SESSION_TRACK_KEY);
    if (!key) {
      key = `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
      sessionStorage.setItem(SESSION_TRACK_KEY, key);
    }
    return key;
  } catch (_) {
    return `s_${Date.now().toString(36)}`;
  }
}

function detectDeviceType() {
  const w = window.innerWidth || 1200;
  if (w <= 640) return 'mobile';
  if (w <= 1024) return 'tablet';
  return 'desktop';
}

function trackBakshoAnalytics(eventType = 'page_view', pagePath = null, userId = null) {
  if (!supabaseClient) return;
  try {
    const resolvedPath = pagePath || window.location.pathname.split('/').pop() || 'index.html';
    supabaseClient
      .from('v2_analytics_events')
      .insert({
        user_id: userId || null,
        session_key: getAnalyticsSessionKey(),
        event_type: eventType,
        page_path: String(resolvedPath).slice(0, 75),
        device_type: detectDeviceType()
      })
      .then(() => {});
  } catch (_) {}
}

function validateTextSecurityGate(rawText = '', maxChars = 4000, fieldLabel = 'Text') {
  const text = String(rawText || '');
  if (text.length > maxChars) {
    return `Security Gate: ${fieldLabel} exceeds the ${maxChars.toLocaleString()}-character limit.`;
  }
  if (/(.)\1{35,}/.test(text)) {
    return `Security Gate: ${fieldLabel} contains excessive repeated characters (spam filter).`;
  }
  if (/[\u0300-\u036f]{6,}/.test(text)) {
    return `Security Gate: ${fieldLabel} contains corrupted or Zalgo flood characters.`;
  }
  const lineCount = text.split('\n').length;
  if (lineCount > 34) {
    return `Security Gate: Too many blank/new lines in ${fieldLabel.toLowerCase()} (max 34 lines).`;
  }
  const urlMatches = text.match(/https?:\/\//gi) || [];
  if (urlMatches.length > 6) {
    return `Security Gate: Maximum 6 links allowed per ${fieldLabel.toLowerCase()}.`;
  }
  return null;
}

async function syncUserProfile(authUser) {
  const client = ensureSupabaseReady();
  if (!authUser) {
    clearStoredAuth();
    return null;
  }

  const { data: profile, error } = await client
    .from('v2_profiles')
    .select(
      'id, username, avatar_url, rizz, read_receipts_enabled, last_seen_at, created_at, is_suspended, suspended_until, suspension_reason, is_banned, ban_reason'
    )
    .eq('id', authUser.id)
    .maybeSingle();

  if (error) {
    console.warn('v2_profiles lookup warning:', error.message);
  }

  if (profile?.is_banned) {
    clearStoredAuth();
    renderAccessBlockedScreen({
      blocked: true,
      kind: 'user_ban',
      reason: profile.ban_reason || 'Account permanently restricted by administrator.'
    });
    return null;
  }

  if (
    profile?.is_suspended &&
    (!profile.suspended_until || new Date(profile.suspended_until).getTime() > Date.now())
  ) {
    renderAccessBlockedScreen({
      blocked: true,
      kind: 'suspended',
      reason: profile.suspension_reason || 'Account temporarily suspended.',
      suspended_until: profile.suspended_until
    });
    return null;
  }

  const fallbackName =
    authUser.user_metadata?.username ||
    (authUser.email ? authUser.email.split('@')[0] : 'Potato Chef');

  const nowIso = new Date().toISOString();
  const isSuperAdmin =
    String(authUser.email || '').toLowerCase() === SUPER_ADMIN_EMAIL &&
    authUser.app_metadata?.role === 'super_admin';

  if (!profile) {
    const safeName = String(fallbackName).trim().slice(0, 60);
    const finalName = safeName.length >= 2 ? safeName : 'Potato Chef';
    const initialRizz = String(authUser.user_metadata?.rizz || '').trim().slice(0, 280);

    const { data: createdProfile } = await client
      .from('v2_profiles')
      .upsert(
        {
          id: authUser.id,
          username: finalName,
          avatar_url: authUser.user_metadata?.user_image_url || null,
          rizz: initialRizz,
          read_receipts_enabled: true,
          last_seen_at: nowIso
        },
        { onConflict: 'id' }
      )
      .select('id, username, avatar_url, rizz, read_receipts_enabled, last_seen_at, created_at')
      .maybeSingle();

    const normalizedCreated = {
      id: authUser.id,
      email: authUser.email || '',
      isSuperAdmin,
      username: createdProfile?.username || finalName,
      userImageUrl: createdProfile?.avatar_url || authUser.user_metadata?.user_image_url || null,
      rizz: createdProfile?.rizz ?? initialRizz,
      readReceiptsEnabled: createdProfile?.read_receipts_enabled !== false,
      lastSeenAt: createdProfile?.last_seen_at || nowIso,
      createdAt: createdProfile?.created_at || authUser.created_at || nowIso
    };
    setStoredUser(normalizedCreated);
    return normalizedCreated;
  }

  client
    .from('v2_profiles')
    .update({ last_seen_at: nowIso })
    .eq('id', authUser.id)
    .then(() => {});

  const normalized = {
    id: authUser.id,
    email: authUser.email || '',
    isSuperAdmin,
    username: profile.username || fallbackName,
    userImageUrl: profile.avatar_url || null,
    rizz: profile.rizz || '',
    readReceiptsEnabled: profile.read_receipts_enabled !== false,
    lastSeenAt: nowIso,
    createdAt: profile.created_at || authUser.created_at || nowIso
  };

  setStoredUser(normalized);
  return normalized;
}

function isTimestampRecentlyActive(isoString) {
  if (!isoString) return false;
  const ts = new Date(isoString).getTime();
  if (Number.isNaN(ts)) return false;
  return Date.now() - ts <= ONLINE_RECENCY_MS;
}

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'AB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function showPotatoLoader(labelText) {
  const loader = document.getElementById('potato-loader');
  if (!loader) return;
  if (labelText) {
    const label = loader.querySelector('.potato-loader-label');
    if (label) label.textContent = labelText;
  }
  loader.classList.remove('is-hidden');
}

function hidePotatoLoader(minVisibleMs = 460) {
  const loader = document.getElementById('potato-loader');
  if (!loader) return;
  const elapsed = performance.now() - PAGE_BOOT_TIME;
  const wait = Math.max(0, minVisibleMs - elapsed);
  window.setTimeout(() => {
    loader.classList.add('is-hidden');
  }, wait);
}

window.SUPER_ADMIN_EMAIL = SUPER_ADMIN_EMAIL;
window.ONLINE_RECENCY_MS = ONLINE_RECENCY_MS;
window.isTimestampRecentlyActive = isTimestampRecentlyActive;
window.checkPlatformAccessGate = checkPlatformAccessGate;
window.renderAccessBlockedScreen = renderAccessBlockedScreen;
window.trackBakshoAnalytics = trackBakshoAnalytics;
window.validateTextSecurityGate = validateTextSecurityGate;
window.showPotatoLoader = showPotatoLoader;
window.hidePotatoLoader = hidePotatoLoader;
