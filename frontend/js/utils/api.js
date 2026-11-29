// Shared Supabase V2 Client, Profile Cache, Presence Helpers, & Signature Potato-in-Box Loader Controller.

const USER_STORAGE_KEY = 'ab_v2_user';
const PAGE_BOOT_TIME = performance.now();
const ONLINE_RECENCY_MS = 2 * 60 * 1000; // 2 minutes heartbeat window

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

async function syncUserProfile(authUser) {
  const client = ensureSupabaseReady();
  if (!authUser) {
    clearStoredAuth();
    return null;
  }

  const { data: profile, error } = await client
    .from('v2_profiles')
    .select('id, username, avatar_url, rizz, read_receipts_enabled, last_seen_at, created_at')
    .eq('id', authUser.id)
    .maybeSingle();

  if (error) {
    console.warn('v2_profiles lookup warning:', error.message);
  }

  const fallbackName =
    authUser.user_metadata?.username ||
    (authUser.email ? authUser.email.split('@')[0] : 'Potato Chef');

  const nowIso = new Date().toISOString();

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
          last_seen_at: nowIso
        },
        { onConflict: 'id' }
      )
      .select('id, username, avatar_url, rizz, read_receipts_enabled, last_seen_at, created_at')
      .maybeSingle();

    const normalizedCreated = {
      id: authUser.id,
      username: createdProfile?.username || finalName,
      userImageUrl: createdProfile?.avatar_url || authUser.user_metadata?.user_image_url || null,
      rizz: createdProfile?.rizz ?? initialRizz,
      readReceiptsEnabled: createdProfile?.read_receipts_enabled ?? true,
      lastSeenAt: createdProfile?.last_seen_at || nowIso,
      createdAt: createdProfile?.created_at || authUser.created_at || nowIso
    };
    setStoredUser(normalizedCreated);
    return normalizedCreated;
  }

  // Touch last_seen_at non-blockingly on session sync
  client
    .from('v2_profiles')
    .update({ last_seen_at: nowIso })
    .eq('id', authUser.id)
    .then(() => {});

  const normalized = {
    id: authUser.id,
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

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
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

window.ONLINE_RECENCY_MS = ONLINE_RECENCY_MS;
window.isTimestampRecentlyActive = isTimestampRecentlyActive;
window.showPotatoLoader = showPotatoLoader;
window.hidePotatoLoader = hidePotatoLoader;
