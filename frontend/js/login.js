// Login (Email OR Username) + Forgot Password + Recovery Link Unlock Flow for Alur Baksho V2

document.addEventListener('DOMContentLoaded', async () => {
  const redirected = await redirectIfAuthenticated();
  if (redirected) return;

  const loginForm = document.getElementById('login-form');
  const identifierInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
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
      const dlg = document.getElementById(btn.dataset.closeAuthDialog);
      if (dlg?.open) dlg.close();
    });
  });

  [forgotDialog, resetDialog].forEach((dlg) => {
    dlg?.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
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
    if (forgotDialog?.open) forgotDialog.close();
    if (resetFeedback) resetFeedback.hidden = true;
    if (resetDialog && !resetDialog.open) {
      resetDialog.showModal();
      setTimeout(() => newPasswordInput?.focus(), 60);
    }
  }

  // Surface clear explanation if user arrived with an expired/consumed hash error (#error=access_denied&error_code=otp_expired)
  if (window.location.hash && window.location.hash.includes('error=')) {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const errCode = hashParams.get('error_code') || '';
    const errDesc = hashParams.get('error_description') || '';
    window.history.replaceState({}, document.title, window.location.pathname);
    showError(
      errCode === 'otp_expired'
        ? 'That password reset link has expired or was already used (each reset link works once). Click "Forgot password?" to send a fresh link.'
        : errDesc || 'Authentication link could not be verified. Please request a new reset link.'
    );
  }

  // Open Forgot Password Modal
  forgotBtn?.addEventListener('click', () => {
    if (forgotFeedback) forgotFeedback.hidden = true;
    if (forgotEmailInput && identifierInput?.value.trim()) {
      forgotEmailInput.value = identifierInput.value.trim();
    }
    forgotDialog?.showModal();
    setTimeout(() => forgotEmailInput?.focus(), 50);
  });

  // Submit Forgot Password Request (supports Email OR Username via auth-v2)
  forgotForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (forgotFeedback) forgotFeedback.hidden = true;

    const identifier = (forgotEmailInput?.value || '').trim();
    if (identifier.length < 2) {
      showMessage(forgotFeedback, 'Please enter your email address or username.', false);
      return;
    }

    forgotSubmitBtn.disabled = true;
    forgotSubmitBtn.textContent = 'Sending link...';

    try {
      ensureSupabaseReady();
      const redirectTo = `${window.location.origin}${window.location.pathname}?recovery=1`;

      if (identifier.includes('@')) {
        const { error } = await supabaseClient.auth.resetPasswordForEmail(identifier.toLowerCase(), {
          redirectTo
        });
        if (error) {
          if (/rate limit|too many/i.test(error.message)) {
            throw new Error('Email rate limit reached (Supabase free mailer allows ~2 emails/hour). Please wait a bit and retry.');
          }
          throw new Error(error.message || 'Could not send reset email right now.');
        }
      } else {
        const res = await fetch(`${supabaseConfig.url}/functions/v1/auth-v2`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: supabaseConfig.key
          },
          body: JSON.stringify({ action: 'recover', identifier, redirectTo })
        });
        const payload = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(payload?.message || 'Could not send reset email right now.');
        }
      }

      showMessage(
        forgotFeedback,
        'Reset link sent! Check your inbox. (Tip: right-click "Reset password" in the email -> Copy link address and paste below if your Site URL still points to localhost:3000!)',
        true
      );
    } catch (err) {
      showMessage(forgotFeedback, err.message || 'Could not send reset email.', false);
    } finally {
      forgotSubmitBtn.disabled = false;
      forgotSubmitBtn.textContent = 'Send Reset Link';
    }
  });

  // Unlock recovery session from a pasted `localhost:3000/#access_token=...` or email `/auth/v1/verify?token=...` URL
  forgotPasteBtn?.addEventListener('click', async () => {
    const raw = (forgotPasteInput?.value || '').trim();
    if (!raw) {
      showMessage(forgotFeedback, 'Paste the reset link from your email or browser address bar first.', false);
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
        throw new Error('That link was already consumed or expired! Send a fresh Reset Link above, then right-click "Reset password" in Gmail -> Copy link address and paste it here.');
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

      throw new Error('Could not find a valid recovery token in that link. Copy the full "Reset password" link from your email and try again.');
    } catch (err) {
      showMessage(forgotFeedback, err.message || 'Invalid or expired reset link.', false);
    } finally {
      forgotPasteBtn.disabled = false;
    }
  });

  // Detect Password Recovery Session automatically when arriving via valid Redirect URL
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

  // Email OR Username + Password Sign In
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
      let authedUser = null;

      if (identifier.includes('@')) {
        const { data, error } = await client.auth.signInWithPassword({
          email: identifier.toLowerCase(),
          password
        });
        if (error || !data?.session?.user) {
          throw new Error(
            error?.message === 'Invalid login credentials'
              ? 'Incorrect email or password. Please double-check and try again.'
              : error?.message || 'Unable to sign in right now.'
          );
        }
        authedUser = data.session.user;
      } else {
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
        if (!res.ok || !payload?.session?.access_token) {
          throw new Error(payload?.message || 'Incorrect username or password.');
        }

        const { data: sessData, error: sessErr } = await client.auth.setSession({
          access_token: payload.session.access_token,
          refresh_token: payload.session.refresh_token
        });
        if (sessErr || !sessData?.session?.user) {
          throw new Error(sessErr?.message || 'Could not establish session.');
        }
        authedUser = sessData.session.user;
      }

      await syncUserProfile(authedUser);
      window.location.replace('feed.html');
    } catch (err) {
      hidePotatoLoader(0);
      showError(err.message || 'Unable to sign in right now.');
      submitButton.disabled = false;
      if (submitLabel) submitLabel.textContent = 'Sign in to Baksho';
    }
  });
});
