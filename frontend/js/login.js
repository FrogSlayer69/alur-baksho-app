// Login Form Logic for Alur Baksho V2

document.addEventListener('DOMContentLoaded', async () => {
  const redirected = await redirectIfAuthenticated();
  if (redirected) return;

  const loginForm = document.getElementById('login-form');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const errorBox = document.getElementById('login-error');
  const submitButton = document.getElementById('login-submit');
  const submitLabel = submitButton?.querySelector('span');

  document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.togglePassword);
      if (!target) return;
      const show = target.type === 'password';
      target.type = show ? 'text' : 'password';
      btn.textContent = show ? 'Hide' : 'Show';
    });
  });

  function showError(msg) {
    errorBox.textContent = msg;
    errorBox.hidden = false;
  }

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
