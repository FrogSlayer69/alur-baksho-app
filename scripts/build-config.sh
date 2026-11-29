#!/bin/sh
set -eu

if [ -n "${SUPABASE_URL:-}" ] && [ -n "${SUPABASE_PUBLISHABLE_KEY:-}" ]; then
  cat > frontend/js/config.js <<EOF
window.ALUR_BAKSHO_CONFIG = {
  supabaseUrl: '${SUPABASE_URL}',
  supabasePublishableKey: '${SUPABASE_PUBLISHABLE_KEY}',
  storageBucket: 'alur-baksho-v2-media',
  registerFunction: 'register-v2'
};
EOF
  echo "Generated frontend/js/config.js from Netlify environment variables."
else
  echo "Using committed frontend/js/config.js."
fi
