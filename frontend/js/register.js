// Instant Registration + Security Gates + Interactive Avatar Focus Editor + Rizz Bio for Alur Baksho V2

document.addEventListener('DOMContentLoaded', () => {
  const registerForm = document.getElementById('register-form');
  const usernameInput = document.getElementById('username');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const passwordWarning = document.getElementById('register-password-warning');
  const rizzInput = document.getElementById('rizz');
  const imageFileInput = document.getElementById('register-image-file');
  const fileNameLabel = document.getElementById('register-file-name');
  const avatarPreview = document.getElementById('register-avatar-preview');
  const focusFileBtn = document.getElementById('register-file-focus');
  const clearFileBtn = document.getElementById('register-file-clear');
  const errorBox = document.getElementById('register-error');
  const successBox = document.getElementById('register-success');
  const submitButton = document.getElementById('register-submit');
  const submitLabel = submitButton?.querySelector('span');
  const honeypotInput = document.getElementById('register-website-hp');
  const formOpenedAt = Date.now();

  let previewUrl = null;
  let activeAvatarFile = null;
  let originalAvatarFile = null;

  passwordInput?.addEventListener('focus', () => {
    if (passwordWarning) passwordWarning.hidden = false;
  });

  document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.togglePassword);
      if (!target) return;
      const show = target.type === 'password';
      target.type = show ? 'text' : 'password';
      btn.textContent = show ? 'Hide' : 'Show';
    });
  });

  function clearSelectedAvatar() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = null;
    }
    activeAvatarFile = null;
    originalAvatarFile = null;
    if (imageFileInput) imageFileInput.value = '';
    if (fileNameLabel) fileNameLabel.textContent = 'JPG, PNG, WebP or GIF (max 8 MB)';
    if (avatarPreview) {
      avatarPreview.hidden = true;
      avatarPreview.removeAttribute('src');
    }
    if (focusFileBtn) focusFileBtn.hidden = true;
    if (clearFileBtn) clearFileBtn.hidden = true;
  }

  function applyAvatarFilePreview(file) {
    activeAvatarFile = file;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = URL.createObjectURL(file);
    fileNameLabel.textContent = file.name;
    avatarPreview.src = previewUrl;
    avatarPreview.hidden = false;
    if (focusFileBtn) focusFileBtn.hidden = file.type === 'image/gif';
    clearFileBtn.hidden = false;
  }

  imageFileInput?.addEventListener('change', async () => {
    errorBox.hidden = true;
    const file = imageFileInput.files?.[0];
    if (!file) {
      clearSelectedAvatar();
      return;
    }
    try {
      originalAvatarFile = file;
      const result = await openImageFocusEditor(file, { mode: 'avatar', forceOpen: false });
      applyAvatarFilePreview(result.file);
    } catch (err) {
      clearSelectedAvatar();
      errorBox.textContent = err.message;
      errorBox.hidden = false;
    }
  });

  focusFileBtn?.addEventListener('click', async () => {
    const source = originalAvatarFile || activeAvatarFile;
    if (!source) return;
    try {
      const result = await openImageFocusEditor(source, { mode: 'avatar', forceOpen: true });
      applyAvatarFilePreview(result.file);
    } catch (err) {
      showError(err.message);
    }
  });

  clearFileBtn?.addEventListener('click', clearSelectedAvatar);

  function showError(msg) {
    successBox.hidden = true;
    errorBox.textContent = msg;
    errorBox.hidden = false;
  }

  registerForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorBox.hidden = true;
    successBox.hidden = true;

    const username = usernameInput.value.trim();
    const email = emailInput.value.trim().toLowerCase();
    const password = passwordInput.value;
    const rizz = rizzInput.value.trim().slice(0, 280);
    const avatarFile = activeAvatarFile || imageFileInput?.files?.[0] || null;

    if (username.length < 3) {
      showError('Your username must be at least 3 characters.');
      return;
    }
    const nameGateErr = validateTextSecurityGate(username, 60, 'Username');
    if (nameGateErr) {
      showError(nameGateErr);
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      showError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      showError('Choose a password with at least 8 characters.');
      return;
    }
    const rizzGateErr = validateTextSecurityGate(rizz, 280, 'Rizz bio');
    if (rizzGateErr) {
      showError(rizzGateErr);
      return;
    }

    submitButton.disabled = true;
    if (submitLabel) submitLabel.textContent = 'Cooking your profile...';
    showPotatoLoader('Warming up your new baksho...');

    try {
      const client = ensureSupabaseReady();
      const fnName = supabaseConfig?.registerFunction || 'register-v2';

      const endpoint = `${supabaseConfig.url}/functions/v1/${fnName}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: supabaseConfig.key
        },
        body: JSON.stringify({
          username,
          email,
          password,
          rizz,
          website_url: honeypotInput?.value || '',
          form_elapsed_ms: Math.max(0, Date.now() - formOpenedAt)
        })
      });

      const payload = await res.json().catch(() => ({}));
      if (res.status === 403 && payload?.blocked) {
        renderAccessBlockedScreen({
          blocked: true,
          kind: payload.kind || 'ip_ban',
          reason: payload.message || 'Registration restricted.'
        });
        return;
      }
      if (!res.ok) {
        throw new Error(payload?.message || 'Could not create your account.');
      }

      const { data: signInData, error: signInError } = await client.auth.signInWithPassword({
        email,
        password
      });

      if (signInError || !signInData?.session?.user) {
        throw new Error(signInError?.message || 'Account created, please sign in on the login page.');
      }

      const authUser = signInData.session.user;
      let uploadedAvatarUrl = null;

      if (avatarFile) {
        if (submitLabel) submitLabel.textContent = 'Uploading photo...';
        uploadedAvatarUrl = await uploadImageToBaksho(avatarFile, authUser.id, 'avatar');
      }

      await client
        .from('v2_profiles')
        .upsert(
          {
            id: authUser.id,
            username,
            rizz,
            read_receipts_enabled: true,
            ...(uploadedAvatarUrl ? { avatar_url: uploadedAvatarUrl } : {})
          },
          { onConflict: 'id' }
        );

      const synced = await syncUserProfile(authUser);
      if (synced) {
        window.location.replace('feed.html');
      }
    } catch (err) {
      hidePotatoLoader(0);
      showError(err.message || 'Could not create your account.');
      submitButton.disabled = false;
      if (submitLabel) submitLabel.textContent = 'Enter Alur Baksho';
    }
  });

  redirectIfAuthenticated();
});
