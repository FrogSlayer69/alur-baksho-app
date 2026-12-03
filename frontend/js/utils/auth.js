// Shared Authentication, Security Gate Verification, Avatar Chrome, & Logout Helpers for Alur Baksho V2

function renderAvatarElement(element, username, imageUrl) {
  if (!element) return;
  const initials = getInitials(username);
  element.innerHTML = '';

  if (imageUrl) {
    const img = document.createElement('img');
    img.src = imageUrl;
    img.alt = `${username || 'Member'} avatar`;
    img.loading = 'lazy';
    img.addEventListener('error', () => {
      element.textContent = initials;
    });
    element.appendChild(img);
  } else {
    element.textContent = initials;
  }
}

function isPasswordRecoveryUrl() {
  const hash = window.location.hash || '';
  const search = window.location.search || '';
  return (
    hash.includes('type=recovery') ||
    search.includes('type=recovery') ||
    search.includes('recovery=1')
  );
}

async function redirectIfAuthenticated() {
  if (!supabaseClient) {
    hidePotatoLoader();
    return false;
  }

  const gate = await checkPlatformAccessGate(null);
  if (gate?.blocked) return true;

  trackBakshoAnalytics('page_view', null, null);

  if (isPasswordRecoveryUrl()) {
    hidePotatoLoader();
    return false;
  }
  const { data } = await supabaseClient.auth.getSession();
  if (data?.session?.user) {
    const synced = await syncUserProfile(data.session.user);
    if (!synced) return true; // Blocked/suspended screen rendered
    window.location.replace('feed.html');
    return true;
  }
  clearStoredAuth();
  hidePotatoLoader();
  return false;
}

async function protectPage() {
  if (!supabaseClient) {
    clearStoredAuth();
    window.location.replace('index.html');
    return null;
  }

  const { data, error } = await supabaseClient.auth.getSession();
  if (error || !data?.session?.user) {
    clearStoredAuth();
    window.location.replace('index.html');
    return null;
  }

  const gate = await checkPlatformAccessGate(data.session.access_token);
  if (gate?.blocked) return null;

  const synced = await syncUserProfile(data.session.user);
  if (synced) {
    trackBakshoAnalytics('page_view', null, synced.id);
  }
  return synced;
}

async function handleLogout() {
  showPotatoLoader('Packing your baksho...');
  try {
    if (supabaseClient) {
      await supabaseClient.auth.signOut({ scope: 'local' });
    }
  } finally {
    clearStoredAuth();
    window.location.replace('index.html');
  }
}

function populateUserChrome(user) {
  if (!user) return;

  renderAvatarElement(document.getElementById('topbar-avatar'), user.username, user.userImageUrl);
  renderAvatarElement(document.getElementById('composer-avatar'), user.username, user.userImageUrl);
  renderAvatarElement(document.getElementById('let-me-cook-avatar'), user.username, user.userImageUrl);
  renderAvatarElement(document.getElementById('box-cook-avatar'), user.username, user.userImageUrl);
  renderAvatarElement(document.getElementById('rail-avatar'), user.username, user.userImageUrl);
  renderAvatarElement(document.getElementById('mobile-nav-avatar'), user.username, user.userImageUrl);
  renderAvatarElement(document.getElementById('mobile-sheet-avatar'), user.username, user.userImageUrl);

  const composerUsername = document.getElementById('composer-username');
  if (composerUsername) composerUsername.textContent = user.username;

  const railUsername = document.getElementById('rail-username');
  if (railUsername) railUsername.textContent = user.username;

  const railRizz = document.getElementById('rail-rizz');
  if (railRizz) {
    railRizz.textContent = user.rizz
      ? `"${user.rizz}"`
      : 'No rizz written yet — tap Edit Profile to drop yours.';
  }

  const sheetUsername = document.getElementById('mobile-sheet-username');
  if (sheetUsername) sheetUsername.textContent = user.username;

  const sheetRizz = document.getElementById('mobile-sheet-rizz');
  if (sheetRizz) {
    sheetRizz.textContent = user.rizz ? `"${user.rizz}"` : 'Tap Edit Profile & Rizz to add your bio.';
  }

  const railJoined = document.getElementById('rail-joined');
  if (railJoined && user.createdAt) {
    const joinedDate = new Date(user.createdAt);
    if (!Number.isNaN(joinedDate.getTime())) {
      railJoined.textContent = joinedDate.toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric'
      });
    }
  }

  document.querySelectorAll('[data-read-receipts-toggle]').forEach((toggle) => {
    toggle.checked = user.readReceiptsEnabled !== false;
  });

  // Reveal Super Admin Console entry ONLY for verified Super Admin
  document.querySelectorAll('[data-super-admin-only]').forEach((el) => {
    el.hidden = !user.isSuperAdmin;
  });
}

function wireLogoutButtons() {
  document.querySelectorAll('[data-logout-trigger], #logout-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      handleLogout();
    });
  });
}

window.renderAvatarElement = renderAvatarElement;
window.isPasswordRecoveryUrl = isPasswordRecoveryUrl;
window.redirectIfAuthenticated = redirectIfAuthenticated;
window.protectPage = protectPage;
window.handleLogout = handleLogout;
window.populateUserChrome = populateUserChrome;
window.wireLogoutButtons = wireLogoutButtons;
