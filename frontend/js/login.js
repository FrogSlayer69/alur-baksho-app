// Login + Forgot Password + Password Recovery Flow for Alur Baksho V2

document.addEventListener('DOMContentLoaded', async () => {
  const redirected = await redirectIfAuthenticated();
  if (redirected) return;

  const loginForm = document.getElementById('login-form');
  const emailInput = document.getElementById('email');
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
    errorBox.textContent = msg;
    errorBox.hidden = false;
  }

  function showMessage(box, msg, isSuccess) {
    if (!box) return;
    box.textContent = msg;
    box.className = `form-message ${isSuccess ? 'form-message-success' : 'form-message-error'}`;
    box.hidden = false;
  }

  // Open Forgot Password Modal
  forgotBtn?.addEventListener('click', () => {
    if (forgotFeedback) forgotFeedback.hidden = true;
    if (forgotEmailInput && emailInput?.value.trim()) {
      forgotEmailInput.value = emailInput.value.trim();
    }
    forgotDialog?.showModal();
    setTimeout(() => forgotEmailInput?.focus(), 50);
  });

  // Submit Forgot Password Request
  forgotForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (forgotFeedback) forgotFeedback.hidden = true;

    const targetEmail = (forgotEmailInput?.value || '').trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(targetEmail)) {
      showMessage(forgotFeedback, 'Please enter a valid email address.', false);
      return;
    }

    forgotSubmitBtn.disabled = true;
    forgotSubmitBtn.textContent = 'Sending link...';

    try {
      const client = ensureSupabaseReady();
      const redirectTo = `${window.location.origin}${window.location.pathname}?recovery=1`;
      const { error } = await client.auth.resetPasswordForEmail(targetEmail, { redirectTo });

      if (error) {
        if (/rate limit|too many/i.test(error.message)) {
          throw new Error('Too many reset emails requested recently. Please wait a few minutes and try again.');
        }
        throw new Error(error.message || 'Could not send reset email right now.');
      }

      showMessage(
        forgotFeedback,
        'Reset link sent! Check your inbox (and spam folder) and open the link to set your new password.',
        true
      );
    } catch (err) {
      showMessage(forgotFeedback, err.message || 'Could not send reset email.', false);
    } finally {
      forgotSubmitBtn.disabled = false;
      forgotSubmitBtn.textContent = 'Send Reset Link';
    }
  });

  // Detect Password Recovery Session (when user opens the recovery link from email)
  function openRecoveryResetDialog() {
    if (resetFeedback) resetFeedback.hidden = true;
    if (resetDialog && !resetDialog.open) {
      resetDialog.showModal();
      setTimeout(() => newPasswordInput?.focus(), 60);
    }
  }

  if (supabaseClient) {
    supabaseClient.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        openRecoveryResetDialog();
      }
    });

    if (typeof isPasswordRecoveryUrl === 'function' && isPasswordRecoveryUrl()) {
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

  // Standard Email + Password Sign In
  loginForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorBox.hidden = true;

    const email = emailInput.value.trim().toLowerCase();
    const password = passwordInput.value;

    if (!email || !password) {
      showError('Please enter both your email address and password.');
      return;
    }

    submitButton.disabled = true;
    if (submitLabel) submitLabel.textContent = 'Opening Baksho...';
    showPotatoLoader('Unlocking your baksho...');

    try {
      const client = ensureSupabaseReady();
      const { data, error } = await client.auth.signInWithPassword({ email, password });

      if (error || !data?.session?.user) {
        throw new Error(
          error?.message === 'Invalid login credentials'
            ? 'Incorrect email or password. Please double-check and try again.'
            : error?.message || 'Unable to sign in right now.'
        );
      }

      await syncUserProfile(data.session.user);
      window.location.replace('feed.html');
    } catch (err) {
      hidePotatoLoader(0);
      showError(err.message || 'Unable to sign in right now.');
      submitButton.disabled = false;
      if (submitLabel) submitLabel.textContent = 'Sign in to Baksho';
    }
  });
});
