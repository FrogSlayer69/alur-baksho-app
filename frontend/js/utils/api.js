// Shared Supabase V2 Client, Profile Cache, & Signature Potato-in-Box Loader Controller.

const USER_STORAGE_KEY = 'ab_v2_user';
const PAGE_BOOT_TIME = performance.now();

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
    .select('id, username, avatar_url, rizz, created_at')
    .eq('id', authUser.id)
    .maybeSingle();

  if (error) {
    console.warn('v2_profiles lookup warning:', error.message);
  }

  const fallbackName =
    authUser.user_metadata?.username ||
    (authUser.email ? authUser.email.split('@')[0] : 'Potato Chef');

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
          rizz: initialRizz
        },
        { onConflict: 'id' }
      )
      .select('id, username, avatar_url, rizz, created_at')
      .maybeSingle();

    const normalizedCreated = {
      id: authUser.id,
      username: createdProfile?.username || finalName,
      userImageUrl: createdProfile?.avatar_url || authUser.user_metadata?.user_image_url || null,
      rizz: createdProfile?.rizz ?? initialRizz,
      createdAt: createdProfile?.created_at || authUser.created_at || new Date().toISOString()
    };
    setStoredUser(normalizedCreated);
    return normalizedCreated;
  }

  const normalized = {
    id: authUser.id,
    username: profile.username || fallbackName,
    userImageUrl: profile.avatar_url || null,
    rizz: profile.rizz || '',
    createdAt: profile.created_at || authUser.created_at || new Date().toISOString()
  };

  setStoredUser(normalized);
  return normalized;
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

window.showPotatoLoader = showPotatoLoader;
window.hidePotatoLoader = hidePotatoLoader;
