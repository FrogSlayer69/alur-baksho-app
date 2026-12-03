// Login (Email OR Username) + Password Focus Warning + Forgot Password + localhost:3000 Recovery Unlock Flow

document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('login-form');
  const identifierInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const passwordWarning = document.getElementById('password-focus-warning');
  const errorBox = document.getElementById('login-error');
  const submitButton = document.getElementById('login-submit');
  const submitLabel = submitButton?.querySelector('span');

  const forgotBtn = document.getElementById('forgot-password-btn');
  const forgotDialog = document.getElementById('forgot-password-dialog');
  const forgotForm = document.getElementById('forgot-password-form');
  const forgotEmailInput = document.getElementById('forgot-email-input');
  const forgotFeedback = document.getElementById('forgot-feedback');
  const forgotSubmitBtn = document.getElementById('forgot-submit-btn');
  const forgotPasteInput = document.getElementById('forgot-paste-url-input');
  const forgotPasteBtn = document.getElementById('forgot-paste-verify-btn');

  const resetDialog = document.getElementById('reset-password-dialog');
  const resetForm = document.getElementById('reset-password-form');
  const newPasswordInput = document.getElementById('new-password-input');
  const confirmPasswordInput = document.getElementById('confirm-password-input');
  const resetFeedback = document.getElementById('reset-feedback');
  const resetSubmitBtn = document.getElementById('reset-submit-btn');

  function openDialogSafe(dlg) {
    if (!dlg) return;
    try {
      if (!dlg.open) dlg.showModal();
    } catch (_) {
      dlg.setAttribute('open', '');
    }
  }

  function closeDialogSafe(dlg) {
    if (!dlg) return;
    try {
      if (dlg.open) dlg.close();
    } catch (_) {}
    dlg.removeAttribute('open');
  }

  // Show warning banner when user focuses password field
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

  document.querySelectorAll('[data-close-auth-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeDialogSafe(document.getElementById(btn.dataset.closeAuthDialog));
    });
  });

  [forgotDialog, resetDialog].forEach((dlg) => {
    dlg?.addEventListener('click', (e) => {
      if (e.target === dlg) closeDialogSafe(dlg);
    });
  });

  function showError(msg) {
    if (!errorBox) return;
    errorBox.textContent = msg;
    errorBox.hidden = false;
  }

  function showMessage(box, msg, isSuccess) {
    if (!box) return;
    box.textContent = msg;
    box.className = `form-message ${isSuccess ? 'form-message-success' : 'form-message-error'}`;
    box.hidden = false;
  }

  function openRecoveryResetDialog() {
    closeDialogSafe(forgotDialog);
    if (resetFeedback) resetFeedback.hidden = true;
    openDialogSafe(resetDialog);
    setTimeout(() => newPasswordInput?.focus(), 60);
  }

  // Open Forgot Password Modal immediately on click (attached synchronously on DOMContentLoaded!)
  forgotBtn?.addEventListener('click', () => {
    if (forgotFeedback) forgotFeedback.hidden = true;
    if (forgotEmailInput && identifierInput?.value.trim()) {
      forgotEmailInput.value = identifierInput.value.trim();
    }
    openDialogSafe(forgotDialog);
    setTimeout(() => forgotEmailInput?.focus(), 50);
  });

  // Surface clear explanation if user arrived with an expired/consumed hash error
  if (window.location.hash && window.location.hash.includes('error=')) {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const errCode = hashParams.get('error_code') || '';
    const errDesc = hashParams.get('error_description') || '';
    window.history.replaceState({}, document.title, window.location.pathname);
    showError(
      errCode === 'otp_expired'
        ? 'That password reset link has expired or was already used (each reset link works once). Click "Forgot password?" to request a fresh link.'
        : errDesc || 'Authentication link could not be verified. Please request a new reset link.'
    );
  }

  // Submit Forgot Password Request via auth-v2 (verifies delivery honestly for Email OR Username)
  forgotForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (forgotFeedback) forgotFeedback.hidden = true;

    const identifier = (forgotEmailInput?.value || '').trim();
    if (identifier.length < 2) {
      showMessage(forgotFeedback, 'Please enter your email address or username.', false);
      return;
    }

    forgotSubmitBtn.disabled = true;
    forgotSubmitBtn.textContent = 'Checking...';

    try {
      ensureSupabaseReady();
      const res = await fetch(`${supabaseConfig.url}/functions/v1/auth-v2`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: supabaseConfig.key
        },
        body: JSON.stringify({
          action: 'recover',
          identifier,
          appOrigin: window.location.origin
        })
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          payload?.message ||
            'Automated email recovery is currently unavailable for this account. Please contact the Admin to reset your password.'
        );
      }

      showMessage(
        forgotFeedback,
        payload?.message ||
          'Reset request submitted! If the link in your email opens localhost:3000/#access_token=..., copy that full URL and paste it in the Unlock box below.',
        true
      );
    } catch (err) {
      showMessage(forgotFeedback, err.message || 'Could not send reset email.', false);
    } finally {
      forgotSubmitBtn.disabled = false;
      forgotSubmitBtn.textContent = 'Send Reset Link';
    }
  });

  // Unlock recovery session from a pasted `localhost:3000/#access_token=...` or `/auth/v1/verify?token=...` URL
  forgotPasteBtn?.addEventListener('click', async () => {
    const raw = (forgotPasteInput?.value || '').trim();
    if (!raw) {
      showMessage(forgotFeedback, 'Paste the full URL from your browser address bar or email link first.', false);
      return;
    }

    forgotPasteBtn.disabled = true;
    try {
      const client = ensureSupabaseReady();
      let parsedUrl = null;
      try {
        parsedUrl = new URL(raw);
      } catch (_) {}

      const hashStr = parsedUrl ? parsedUrl.hash.replace(/^#/, '') : raw.replace(/^#/, '');
      const hashParams = new URLSearchParams(hashStr);
      const searchParams = parsedUrl ? parsedUrl.searchParams : new URLSearchParams(raw);

      if (hashParams.get('error_code') === 'otp_expired' || searchParams.get('error_code') === 'otp_expired') {
        throw new Error(
          'That link was already consumed or expired! Request a fresh link above, click it once, and paste the localhost:3000/#access_token=... URL here.'
        );
      }

      const accessToken = hashParams.get('access_token');
      const refreshToken = hashParams.get('refresh_token');
      const tokenHash = searchParams.get('token_hash') || searchParams.get('token');

      if (accessToken && refreshToken) {
        const { error } = await client.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken
        });
        if (error) throw new Error(error.message);
        openRecoveryResetDialog();
        return;
      }

      if (tokenHash) {
        const { error } = await client.auth.verifyOtp({
          token_hash: tokenHash,
          type: 'recovery'
        });
        if (error) throw new Error(error.message);
        openRecoveryResetDialog();
        return;
      }

      throw new Error(
        'Could not find a valid recovery token in that URL. Copy the full address bar URL (including #access_token=...) and try again.'
      );
    } catch (err) {
      showMessage(forgotFeedback, err.message || 'Invalid or expired reset link.', false);
    } finally {
      forgotPasteBtn.disabled = false;
    }
  });

  // Submit New Password from Recovery Dialog
  resetForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (resetFeedback) resetFeedback.hidden = true;

    const nextPass = newPasswordInput?.value || '';
    const confirmPass = confirmPasswordInput?.value || '';

    if (nextPass.length < 8) {
      showMessage(resetFeedback, 'Choose a new password with at least 8 characters.', false);
      return;
    }
    if (nextPass !== confirmPass) {
      showMessage(resetFeedback, 'Passwords do not match. Please double-check.', false);
      return;
    }

    resetSubmitBtn.disabled = true;
    resetSubmitBtn.textContent = 'Updating password...';

    try {
      const client = ensureSupabaseReady();
      const { data, error } = await client.auth.updateUser({ password: nextPass });
      if (error) throw new Error(error.message || 'Could not update password.');

      const user = data?.user || (await client.auth.getUser()).data?.user;
      if (user) {
        await syncUserProfile(user);
      }
      window.location.replace('feed.html');
    } catch (err) {
      showMessage(resetFeedback, err.message || 'Could not update password.', false);
      resetSubmitBtn.disabled = false;
      resetSubmitBtn.textContent = 'Update Password & Sign In';
    }
  });

  // Email OR Username + Password Sign-In (routed via auth-v2 so IP/Email bans & Suspensions are enforced!)
  loginForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (errorBox) errorBox.hidden = true;

    const identifier = (identifierInput?.value || '').trim();
    const password = passwordInput?.value || '';

    if (!identifier || !password) {
      showError('Please enter your email or username and password.');
      return;
    }

    submitButton.disabled = true;
    if (submitLabel) submitLabel.textContent = 'Opening Baksho...';
    showPotatoLoader('Unlocking your baksho...');

    try {
      const client = ensureSupabaseReady();
      const res = await fetch(`${supabaseConfig.url}/functions/v1/auth-v2`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: supabaseConfig.key
        },
        body: JSON.stringify({
          action: 'login',
          identifier,
          password
        })
      });

      const payload = await res.json().catch(() => ({}));
      if (res.status === 403 && payload?.blocked) {
        renderAccessBlockedScreen({
          blocked: true,
          kind: payload.kind,
          reason: String(payload.message || '').replace(/^Account Suspended:\s*|^Access Permanently Restricted:\s*/i, ''),
          suspended_until: payload.suspended_until || null
        });
        return;
      }

      if (!res.ok || !payload?.session?.access_token) {
        throw new Error(payload?.message || 'Incorrect email/username or password.');
      }

      const { data: sessData, error: sessErr } = await client.auth.setSession({
        access_token: payload.session.access_token,
        refresh_token: payload.session.refresh_token
      });
      if (sessErr || !sessData?.session?.user) {
        throw new Error(sessErr?.message || 'Could not establish session.');
      }

      const synced = await syncUserProfile(sessData.session.user);
      if (synced) {
        window.location.replace('feed.html');
      }
    } catch (err) {
      hidePotatoLoader(0);
      showError(err.message || 'Unable to sign in right now.');
      submitButton.disabled = false;
      if (submitLabel) submitLabel.textContent = 'Sign in to Baksho';
    }
  });

  // Async session & recovery URL check (runs after UI handlers are already active!)
  (async () => {
    const redirected = await redirectIfAuthenticated();
    if (redirected) return;

    if (supabaseClient) {
      supabaseClient.auth.onAuthStateChange((event) => {
        if (event === 'PASSWORD_RECOVERY') {
          openRecoveryResetDialog();
        }
      });

      const urlParams = new URLSearchParams(window.location.search);
      const urlTokenHash = urlParams.get('token_hash');
      if (urlTokenHash && (urlParams.get('type') === 'recovery' || urlParams.get('recovery') === '1')) {
        const { error } = await supabaseClient.auth.verifyOtp({
          token_hash: urlTokenHash,
          type: 'recovery'
        });
        if (!error) {
          openRecoveryResetDialog();
        }
      } else if (typeof isPasswordRecoveryUrl === 'function' && isPasswordRecoveryUrl()) {
        const { data } = await supabaseClient.auth.getSession();
        if (data?.session) {
          openRecoveryResetDialog();
        }
      }
    }
  })();
});
