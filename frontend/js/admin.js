// Alur Baksho V2 — Zero-Trust Super Admin Command Center (`frogslayergoesheaven@gmail.com` + PBKDF2 Step-Up Vault)

(function () {
  const VAULT_SESSION_KEY = 'ab_v2_admin_vault_token';
  const STRICT_ADMIN_EMAIL = 'frogslayergoesheaven@gmail.com';

  document.addEventListener('DOMContentLoaded', async () => {
    const bootGuard = document.getElementById('admin-boot-guard');
    const vaultScreen = document.getElementById('admin-vault-screen');
    const consoleShell = document.getElementById('admin-console-shell');
    const toastEl = document.getElementById('toast');

    let toastTimer = null;
    function showToast(msg) {
      if (!toastEl) return;
      toastEl.textContent = msg;
      toastEl.classList.add('show');
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => toastEl.classList.remove('show'), 3000);
    }

    function redirectUnauthorized() {
      try {
        sessionStorage.removeItem(VAULT_SESSION_KEY);
      } catch (_) {}
      window.location.replace('feed.html');
    }

    // Keep startup failures visible. A temporary Auth/API error must not look
    // like an unexplained redirect away from the Admin Command Center.
    function showBootError(message) {
      if (!bootGuard) return;
      bootGuard.replaceChildren();

      const card = document.createElement('section');
      card.className = 'admin-vault-card';

      const heading = document.createElement('h2');
      heading.textContent = 'Unable to open Admin Command Center';
      heading.style.margin = '0 0 8px';

      const detail = document.createElement('p');
      detail.textContent = String(message || 'An unexpected verification error occurred.');
      detail.style.cssText = 'margin:0 0 16px;color:var(--text-secondary);font-size:13px;line-height:1.55;overflow-wrap:anywhere;';

      const retryButton = document.createElement('button');
      retryButton.type = 'button';
      retryButton.className = 'button button-primary button-wide';
      retryButton.textContent = 'Retry Verification';
      retryButton.addEventListener('click', () => window.location.reload());

      card.append(heading, detail, retryButton);
      bootGuard.appendChild(card);
      bootGuard.hidden = false;
    }

    if (!supabaseClient || !supabaseConfig?.url) {
      window.location.replace('index.html');
      return;
    }

    const { data: sessionRes, error: sessionError } = await supabaseClient.auth.getSession();
    const session = sessionRes?.session;
    if (sessionError || !session?.access_token) {
      window.location.replace('index.html');
      return;
    }

    // getSession() reads the locally stored session. Fetch the user from the
    // Auth server so this gate uses current app_metadata, not a stale JWT copy.
    let verifiedUser = null;
    try {
      const { data: verifiedUserData, error: verifiedUserError } =
        await supabaseClient.auth.getUser(session.access_token);
      if (verifiedUserError) throw verifiedUserError;
      verifiedUser = verifiedUserData?.user || null;
    } catch (error) {
      showBootError(error?.message || 'Supabase could not verify your current session.');
      return;
    }

    if (!verifiedUser) {
      showBootError('Supabase did not return a verified user for this session. Please retry or sign in again.');
      return;
    }

    if (String(verifiedUser.email || '').toLowerCase() !== STRICT_ADMIN_EMAIL) {
      redirectUnauthorized();
      return;
    }

    if (verifiedUser.app_metadata?.role !== 'super_admin') {
      showBootError(
        'This account is not currently marked as Super Admin by Supabase Auth. Sign out and sign back in after the administrator role has been confirmed.'
      );
      return;
    }

    function getVaultToken() {
      try {
        return sessionStorage.getItem(VAULT_SESSION_KEY) || '';
      } catch (_) {
        return '';
      }
    }

    function setVaultToken(tok) {
      try {
        if (tok) sessionStorage.setItem(VAULT_SESSION_KEY, tok);
        else sessionStorage.removeItem(VAULT_SESSION_KEY);
      } catch (_) {}
    }

    async function callAdminApi(action, payload = {}) {
      const { data: freshSess } = await supabaseClient.auth.getSession();
      const jwt = freshSess?.session?.access_token || session.access_token;
      const headers = {
        'Content-Type': 'application/json',
        apikey: supabaseConfig.key,
        Authorization: `Bearer ${jwt}`
      };
      const vt = getVaultToken();
      if (vt) headers['x-admin-vault-token'] = vt;

      const res = await fetch(`${supabaseConfig.url}/functions/v1/admin-v2`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ action, ...payload })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const fallbackMessage =
          res.status === 403 && action === 'vault_status'
            ? 'Supabase rejected this account for Super Admin access.'
            : `Admin request failed (${res.status})`;
        const err = new Error(data?.message || fallbackMessage);
        err.status = res.status;
        throw err;
      }
      return data;
    }

    // Resolve all Vault controls before the async status call can render the gate.
    // openVaultGateUI() may be invoked as soon as vault_status returns.
    const vaultForm = document.getElementById('admin-vault-form');
    const vaultPassInput = document.getElementById('vault-passphrase-input');
    const vaultConfirmWrap = document.getElementById('vault-confirm-wrap');
    const vaultConfirmInput = document.getElementById('vault-confirm-input');
    const vaultErrorEl = document.getElementById('vault-error');
    const vaultSubmitBtn = document.getElementById('vault-submit-btn');

    // Dashboard state must also exist before an already-unlocked startup can
    // call bootUnlockedDashboard() from the first status response.
    let overviewData = null;
    let activeTab = 'analytics';
    let activeChartMetric = 'activeUsers';
    let activeContentSubtab = 'posts';
    let modalSubmitHandler = null;

    // Verify server-side Zero-Trust clearance + Vault status
    let vaultConfigured = false;
    let isReconfiguringVault = false;
    try {
      const statusData = await callAdminApi('vault_status');
      if (!statusData?.authorized) {
        showBootError('The Admin API did not confirm Super Admin authorization. Please retry; your account and data have not been changed.');
        return;
      }
      vaultConfigured = Boolean(statusData.vaultConfigured);
      document.getElementById('vault-admin-email').textContent = statusData.adminEmail || STRICT_ADMIN_EMAIL;

      bootGuard.hidden = true;
      if (statusData.unlocked && vaultConfigured) {
        await bootUnlockedDashboard();
      } else {
        // A missing Vault record must always show the first-time setup form,
        // even if an old browser tab still has a cached Vault token.
        openVaultGateUI(vaultConfigured, false);
      }
    } catch (error) {
      showBootError(error?.message || 'The Admin API could not be reached. Check your connection and retry.');
      return;
    }

    // =========================================================================
    // STEP-UP ADMIN VAULT GATE UI
    // =========================================================================
    function openVaultGateUI(configured, reconfiguring = false) {
      isReconfiguringVault = reconfiguring;
      consoleShell.hidden = true;
      vaultScreen.hidden = false;
      vaultErrorEl.hidden = true;
      vaultPassInput.value = '';
      vaultConfirmInput.value = '';

      const heading = document.getElementById('vault-heading');
      const label = document.getElementById('vault-label');

      if (!configured || reconfiguring) {
        heading.textContent = reconfiguring
          ? 'Set New Admin Vault Passphrase'
          : 'Initialize Your Admin Vault';
        label.textContent = 'Create Private Vault Passphrase (min 6 chars)';
        vaultConfirmWrap.hidden = false;
        vaultSubmitBtn.textContent = '🛡️ Save Passphrase & Unlock';
      } else {
        heading.textContent = 'Unlock Command Center';
        label.textContent = 'Admin Vault Passphrase';
        vaultConfirmWrap.hidden = true;
        vaultSubmitBtn.textContent = '🔓 Unlock Admin Vault';
      }
      setTimeout(() => vaultPassInput.focus(), 50);
    }

    vaultForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      vaultErrorEl.hidden = true;
      const passphrase = vaultPassInput.value;

      if (!vaultConfigured || isReconfiguringVault) {
        if (passphrase.length < 6) {
          vaultErrorEl.textContent = 'Choose a Vault passphrase with at least 6 characters.';
          vaultErrorEl.hidden = false;
          return;
        }
        if (passphrase !== vaultConfirmInput.value) {
          vaultErrorEl.textContent = 'Vault passphrases do not match.';
          vaultErrorEl.hidden = false;
          return;
        }
      }

      vaultSubmitBtn.disabled = true;
      try {
        const action = !vaultConfigured || isReconfiguringVault ? 'vault_setup' : 'vault_unlock';
        const res = await callAdminApi(action, { passphrase });
        if (res?.vaultToken) {
          setVaultToken(res.vaultToken);
          vaultConfigured = true;
          isReconfiguringVault = false;
          await bootUnlockedDashboard();
          showToast('🔓 Admin Vault unlocked.');
        }
      } catch (err) {
        vaultErrorEl.textContent = err.message || 'Vault verification failed.';
        vaultErrorEl.hidden = false;
      } finally {
        vaultSubmitBtn.disabled = false;
      }
    });

    // Recover a forgotten Vault passphrase only after a fresh Supabase
    // password sign-in. The account password never leaves Supabase Auth.
    const vaultForgotBtn = document.getElementById('vault-forgot-btn');
    const vaultRecoveryForm = document.getElementById('vault-recovery-form');
    const vaultAccountPassword = document.getElementById('vault-account-password');
    const vaultNewPassphrase = document.getElementById('vault-new-passphrase');
    const vaultNewPassphraseConfirm = document.getElementById('vault-new-passphrase-confirm');
    const vaultRecoverySubmit = document.getElementById('vault-recovery-submit');

    vaultForgotBtn?.addEventListener('click', () => {
      vaultRecoveryForm.hidden = !vaultRecoveryForm.hidden;
      if (!vaultRecoveryForm.hidden) vaultAccountPassword.focus();
    });

    vaultRecoveryForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const accountPassword = vaultAccountPassword.value;
      const newPassphrase = vaultNewPassphrase.value;
      if (!accountPassword) {
        vaultErrorEl.textContent = 'Enter your Alur Baksho account password.';
        vaultErrorEl.hidden = false;
        return;
      }
      if (newPassphrase.length < 8 || newPassphrase.length > 128) {
        vaultErrorEl.textContent = 'Choose a new Vault passphrase between 8 and 128 characters.';
        vaultErrorEl.hidden = false;
        return;
      }
      if (newPassphrase !== vaultNewPassphraseConfirm.value) {
        vaultErrorEl.textContent = 'The new Vault passphrases do not match.';
        vaultErrorEl.hidden = false;
        return;
      }

      vaultRecoverySubmit.disabled = true;
      vaultErrorEl.hidden = true;
      try {
        const { data: signedIn, error: signInError } = await supabaseClient.auth.signInWithPassword({
          email: STRICT_ADMIN_EMAIL,
          password: accountPassword
        });
        if (signInError || !signedIn?.session) {
          throw new Error(signInError?.message || 'Account password verification failed.');
        }

        const recovery = await callAdminApi('vault_recover', { passphrase: newPassphrase });
        if (!recovery?.vaultToken) throw new Error('Vault recovery did not return a valid Admin session.');
        setVaultToken(recovery.vaultToken);
        vaultConfigured = true;
        vaultRecoveryForm.reset();
        vaultPassInput.value = '';
        vaultConfirmInput.value = '';
        vaultRecoveryForm.hidden = true;
        await bootUnlockedDashboard();
        showToast('Admin Vault passphrase recovered successfully.');
      } catch (error) {
        vaultErrorEl.textContent = error?.message || 'Vault recovery failed. Your existing Vault was not changed unless recovery completed successfully.';
        vaultErrorEl.hidden = false;
      } finally {
        vaultRecoverySubmit.disabled = false;
        vaultAccountPassword.value = '';
      }
    });

    // =========================================================================
    // DASHBOARD STATE & RENDERERS
    // =========================================================================
    async function bootUnlockedDashboard() {
      vaultScreen.hidden = true;
      consoleShell.hidden = false;
      await refreshOverviewData();
    }

    async function refreshOverviewData() {
      const refreshBtn = document.getElementById('admin-refresh-btn');
      if (refreshBtn) refreshBtn.disabled = true;
      try {
        overviewData = await callAdminApi('overview');
        renderKpis();
        renderInteractiveChart();
        renderDeviceBreakdown();
        renderAuditTable('admin-recent-audit-preview', (overviewData.auditLogs || []).slice(0, 12));
        renderUsersTable();
        renderBansTable();
        renderContentSubtab();
        renderBoxesAndChatTables();
      } catch (err) {
        if (err.status === 401) {
          setVaultToken('');
          openVaultGateUI(true, false);
        }
        showToast(err.message || 'Could not load overview.');
      } finally {
        if (refreshBtn) refreshBtn.disabled = false;
      }
    }

    function renderKpis() {
      const k = overviewData?.kpis || {};
      const grid = document.getElementById('admin-kpi-grid');
      if (!grid) return;

      const cards = [
        { label: 'Active Now (5m)', val: k.activeNow ?? 0, sub: `${k.dau24h ?? 0} active in 24h` },
        { label: '7-Day Active (WAU)', val: k.wau7d ?? 0, sub: `${k.totalUsers ?? 0} total chefs` },
        { label: 'Total Chefs', val: k.totalUsers ?? 0, sub: 'Registered accounts' },
        { label: 'Cooked Potatoes', val: k.totalPosts ?? 0, sub: `${k.totalReactions ?? 0} reactions` },
        { label: 'Total Comments', val: k.totalComments ?? 0, sub: 'Public + Anonymous' },
        { label: '24h Hot Crisps', val: k.activeCrisps ?? 0, sub: 'Live stories right now' },
        { label: 'Boxes & Chat', val: k.totalBoxes ?? 0, sub: `${k.totalChatMessages ?? 0} chat msgs` },
        { label: 'Firewall & Bans', val: k.activeBans ?? 0, sub: `${k.suspendedUsers ?? 0} suspended` }
      ];

      grid.innerHTML = cards
        .map(
          (c) => `
            <article class="admin-kpi-card">
              <span>${escapeHtml(c.label)}</span>
              <strong>${Number(c.val).toLocaleString()}</strong>
              <small>${escapeHtml(c.sub)}</small>
            </article>
          `
        )
        .join('');
    }

    function renderInteractiveChart() {
      const wrap = document.getElementById('admin-svg-chart-container');
      if (!wrap || !overviewData?.dailySeries?.length) return;

      const series = overviewData.dailySeries;
      const metricLabels = {
        activeUsers: 'Active Chefs',
        pageViews: 'Page Views & Events',
        signups: 'New Signups',
        posts: 'Potatoes Cooked',
        chatMessages: 'Box Chat Messages'
      };

      const values = series.map((d) => Number(d[activeChartMetric] || 0));
      const maxVal = Math.max(4, ...values);
      const totalPeriod = values.reduce((a, b) => a + b, 0);

      const W = 680;
      const H = 225;
      const padL = 36;
      const padR = 18;
      const padT = 20;
      const padB = 34;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;

      const pts = series.map((d, idx) => {
        const x = padL + (idx / Math.max(1, series.length - 1)) * plotW;
        const y = padT + plotH - (Number(d[activeChartMetric] || 0) / maxVal) * plotH;
        return { x, y, val: Number(d[activeChartMetric] || 0), label: d.label };
      });

      const polylinePts = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
      const areaPath = `M ${pts[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${pts
        .map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
        .join(' L ')} L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

      const gridLines = [0, 0.25, 0.5, 0.75, 1]
        .map((ratio) => {
          const y = padT + plotH - ratio * plotH;
          const v = Math.round(ratio * maxVal);
          return `
            <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="var(--border-subtle)" stroke-dasharray="3 3" />
            <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="var(--text-faint)" font-size="10" font-weight="700">${v}</text>
          `;
        })
        .join('');

      const xLabels = pts
        .map((p, idx) => {
          if (idx % 2 !== 0 && idx !== pts.length - 1) return '';
          return `<text x="${p.x.toFixed(1)}" y="${H - 10}" text-anchor="middle" fill="var(--text-muted)" font-size="10" font-weight="700">${escapeHtml(p.label)}</text>`;
        })
        .join('');

      const dots = pts
        .map(
          (p) => `
            <g>
              <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.2" fill="var(--btn-solid-bg)" stroke="var(--bg-surface)" stroke-width="2">
                <title>${escapeHtml(p.label)}: ${p.val} ${escapeHtml(metricLabels[activeChartMetric] || '')}</title>
              </circle>
            </g>
          `
        )
        .join('');

      wrap.innerHTML = `
        <div style="display:flex;align-items:baseline;gap:8px;margin-bottom:6px;">
          <strong style="font:800 22px 'Manrope',sans-serif;">${totalPeriod.toLocaleString()}</strong>
          <span style="font-size:12px;color:var(--text-muted);">${escapeHtml(metricLabels[activeChartMetric] || '')} across last 14 days</span>
        </div>
        <svg class="admin-svg-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="14-day analytics chart">
          <defs>
            <linearGradient id="adminChartGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="var(--accent-strong)" stop-opacity="0.36"/>
              <stop offset="100%" stop-color="var(--accent-strong)" stop-opacity="0.01"/>
            </linearGradient>
          </defs>
          ${gridLines}
          <path d="${areaPath}" fill="url(#adminChartGrad)"></path>
          <polyline fill="none" stroke="var(--accent-strong)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" points="${polylinePts}"></polyline>
          ${dots}
          ${xLabels}
        </svg>
      `;
    }

    function renderDeviceBreakdown() {
      const el = document.getElementById('admin-device-breakdown');
      if (!el || !overviewData) return;
      const d = overviewData.deviceBreakdown || { desktop: 0, mobile: 0, tablet: 0 };
      const sum = Math.max(1, (d.desktop || 0) + (d.mobile || 0) + (d.tablet || 0));

      const rows = [
        { label: '💻 Desktop', count: d.desktop || 0 },
        { label: '📱 Mobile Phone', count: d.mobile || 0 },
        { label: '📟 Tablet', count: d.tablet || 0 }
      ];

      el.innerHTML = rows
        .map((r) => {
          const pct = Math.round((r.count / sum) * 100);
          return `
            <div class="device-bar-row">
              <div class="device-bar-top">
                <span>${r.label}</span>
                <span>${r.count} (${pct}%)</span>
              </div>
              <div class="device-bar-track">
                <div class="device-bar-fill" style="width:${pct}%;"></div>
              </div>
            </div>
          `;
        })
        .join('');
    }

    function renderUsersTable() {
      const wrap = document.getElementById('admin-users-table-wrap');
      if (!wrap || !overviewData) return;
      const q = (document.getElementById('admin-user-search')?.value || '').trim().toLowerCase();

      const filtered = (overviewData.users || []).filter((u) => {
        if (!q) return true;
        const ipMatch = (u.ip_logs || []).some(
          (ip) =>
            String(ip.ip_masked || '').toLowerCase().includes(q) ||
            String(ip.ip_hash || '').toLowerCase().includes(q)
        );
        return (
          String(u.username || '').toLowerCase().includes(q) ||
          String(u.email || '').toLowerCase().includes(q) ||
          String(u.id || '').toLowerCase().includes(q) ||
          ipMatch
        );
      });

      wrap.innerHTML = `
        <table class="admin-table">
          <thead>
            <tr>
              <th>Chef</th>
              <th>Email</th>
              <th>Status</th>
              <th>Activity</th>
              <th>Recent IP / Hash</th>
              <th>Controls</th>
            </tr>
          </thead>
          <tbody>
            ${filtered
              .map((u) => {
                const statusBadge = u.is_super_admin
                  ? `<span class="status-chip super">🛡️ SUPER ADMIN</span>`
                  : u.is_banned
                  ? `<span class="status-chip ban">🚫 BANNED</span>`
                  : u.is_suspended
                  ? `<span class="status-chip warn">⏸️ SUSPENDED</span>`
                  : `<span class="status-chip ok">● ACTIVE</span>`;

                const latestIp = u.ip_logs?.[0];
                const ipHtml = latestIp
                  ? `<div><strong>${escapeHtml(latestIp.ip_masked || 'logged')}</strong></div>
                     <div class="mono-hash" title="${escapeHtml(latestIp.ip_hash || '')}">${escapeHtml(String(latestIp.ip_hash || '').slice(0, 14))}…</div>`
                  : `<span style="color:var(--text-faint);">No recent edge log</span>`;

                return `
                  <tr>
                    <td>
                      <strong>${escapeHtml(u.username)}</strong>
                      <div style="font-size:11px;color:var(--text-muted);">${escapeHtml((u.rizz || '').slice(0, 40))}</div>
                    </td>
                    <td>${escapeHtml(u.email || '—')}</td>
                    <td>${statusBadge}</td>
                    <td>
                      <div>${u.post_count} posts · ${u.comment_count} cmts · ${u.box_count} boxes</div>
                      <small style="color:var(--text-faint);">Seen ${u.last_seen_at ? escapeHtml(new Date(u.last_seen_at).toLocaleDateString()) : '—'}</small>
                    </td>
                    <td>${ipHtml}</td>
                    <td>
                      <div class="admin-row-actions">
                        <button type="button" class="post-action" data-u-edit="${escapeHtml(u.id)}">✏️ Edit</button>
                        <button type="button" class="post-action" data-u-pw="${escapeHtml(u.id)}">🔑 Password</button>
                        ${
                          !u.is_super_admin
                            ? `
                              <button type="button" class="post-action" data-u-warn="${escapeHtml(u.id)}">⚠️ Warn</button>
                              ${
                                u.is_suspended
                                  ? `<button type="button" class="post-action" data-u-unsuspend="${escapeHtml(u.id)}">▶ Unsuspend</button>`
                                  : `<button type="button" class="post-action" data-u-suspend="${escapeHtml(u.id)}">⏸️ Suspend</button>`
                              }
                              ${
                                u.is_banned
                                  ? `<button type="button" class="post-action" data-u-unban="${escapeHtml(u.id)}">🔓 Unban</button>`
                                  : `<button type="button" class="post-action delete" data-u-ban="${escapeHtml(u.id)}">🚫 Ban Email+IP</button>`
                              }
                            `
                            : ''
                        }
                      </div>
                    </td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      `;
    }

    function renderBansTable() {
      const wrap = document.getElementById('admin-bans-table-wrap');
      if (!wrap || !overviewData) return;
      const bans = overviewData.bans || [];

      if (!bans.length) {
        wrap.innerHTML = `<p style="margin:6px 0;color:var(--text-faint);font-size:13px;">No active email, user, or IP bans in the firewall.</p>`;
        return;
      }

      wrap.innerHTML = `
        <table class="admin-table">
          <thead>
            <tr>
              <th>Type</th>
              <th>Target / Value</th>
              <th>Reason</th>
              <th>Created</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${bans
              .map(
                (b) => `
                  <tr>
                    <td><span class="status-chip ban">${escapeHtml(String(b.entity_type || '').toUpperCase())}</span></td>
                    <td>
                      <strong>${escapeHtml(b.target_label || b.entity_value)}</strong>
                      <div class="mono-hash">${escapeHtml(b.entity_value)}</div>
                    </td>
                    <td>${escapeHtml(b.reason || '—')}</td>
                    <td>${b.created_at ? escapeHtml(new Date(b.created_at).toLocaleString()) : '—'}</td>
                    <td>
                      <button type="button" class="post-action" data-revoke-ban="${escapeHtml(b.id)}">Revoke Ban</button>
                    </td>
                  </tr>
                `
              )
              .join('')}
          </tbody>
        </table>
      `;
    }

    function renderContentSubtab() {
      const wrap = document.getElementById('admin-content-table-wrap');
      if (!wrap || !overviewData) return;

      if (activeContentSubtab === 'posts') {
        const posts = overviewData.posts || [];
        wrap.innerHTML = `
          <table class="admin-table">
            <thead>
              <tr>
                <th>Author</th>
                <th>Scope</th>
                <th>Story Content</th>
                <th>Engagement</th>
                <th>Controls</th>
              </tr>
            </thead>
            <tbody>
              ${posts
                .map(
                  (p) => `
                    <tr>
                      <td><strong>${escapeHtml(p.author_username)}</strong></td>
                      <td>${p.box_name ? `<span class="env-genre-pill">📦 ${escapeHtml(p.box_name)}</span>` : '🌍 Global'}</td>
                      <td style="max-width:420px;">
                        <div>${escapeHtml(String(p.content || '').slice(0, 140))}</div>
                        ${p.image_url ? `<a href="${escapeHtml(p.image_url)}" target="_blank" rel="noopener" style="font-size:11px;color:var(--accent-strong);">📷 View Image${p.protect_media ? ' (🛡️ Protected)' : ''}</a>` : ''}
                      </td>
                      <td>🔥 ${p.reaction_count} · 💬 ${p.comment_count}</td>
                      <td>
                        <div class="admin-row-actions">
                          <button type="button" class="post-action" data-adm-edit-post="${escapeHtml(p.id)}">✏️ Edit</button>
                          <button type="button" class="post-action delete" data-adm-del-post="${escapeHtml(p.id)}">🗑️ Delete</button>
                        </div>
                      </td>
                    </tr>
                  `
                )
                .join('')}
            </tbody>
          </table>
        `;
      } else if (activeContentSubtab === 'comments') {
        const comments = overviewData.comments || [];
        wrap.innerHTML = `
          <table class="admin-table">
            <thead>
              <tr>
                <th>Real Author (Admin View)</th>
                <th>Visibility</th>
                <th>Comment</th>
                <th>Created</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${comments
                .map(
                  (c) => `
                    <tr>
                      <td><strong>${escapeHtml(c.author_username)}</strong></td>
                      <td>${c.is_anonymous ? '<span class="status-chip warn">🕵️ ANONYMOUS</span>' : 'Public'}</td>
                      <td style="max-width:440px;">${escapeHtml(c.content)}</td>
                      <td>${c.created_at ? escapeHtml(new Date(c.created_at).toLocaleString()) : '—'}</td>
                      <td><button type="button" class="post-action delete" data-adm-del-comment="${escapeHtml(c.id)}">🗑️ Delete</button></td>
                    </tr>
                  `
                )
                .join('')}
            </tbody>
          </table>
        `;
      } else {
        const crisps = overviewData.crisps || [];
        if (!crisps.length) {
          wrap.innerHTML = `<p style="margin:6px 0;color:var(--text-faint);">No active 24-hour Crisps right now.</p>`;
          return;
        }
        wrap.innerHTML = `
          <table class="admin-table">
            <thead>
              <tr>
                <th>Author</th>
                <th>Backdrop / Media</th>
                <th>Music</th>
                <th>Expires</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${crisps
                .map(
                  (cr) => `
                    <tr>
                      <td><strong>${escapeHtml(cr.author_username)}</strong></td>
                      <td>
                        ${escapeHtml(cr.bg_preset || 'sunset')}
                        ${cr.image_url ? ` · <a href="${escapeHtml(cr.image_url)}" target="_blank" rel="noopener" style="color:var(--accent-strong);">📷 Photo</a>` : ''}
                      </td>
                      <td>${cr.music_track?.title ? `🎵 ${escapeHtml(cr.music_track.title)}` : '—'}</td>
                      <td>${cr.expires_at ? escapeHtml(new Date(cr.expires_at).toLocaleTimeString()) : '—'}</td>
                      <td><button type="button" class="post-action delete" data-adm-del-crisp="${escapeHtml(cr.id)}">🗑️ Delete</button></td>
                    </tr>
                  `
                )
                .join('')}
            </tbody>
          </table>
        `;
      }
    }

    function renderAuditTable(containerId, logs) {
      const wrap = document.getElementById(containerId);
      if (!wrap) return;
      if (!logs?.length) {
        wrap.innerHTML = `<p style="margin:6px 0;color:var(--text-faint);">No audit events logged yet.</p>`;
        return;
      }
      wrap.innerHTML = `
        <table class="admin-table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Action</th>
              <th>Target</th>
              <th>Actor</th>
            </tr>
          </thead>
          <tbody>
            ${logs
              .map(
                (l) => `
                  <tr>
                    <td>${l.created_at ? escapeHtml(new Date(l.created_at).toLocaleString()) : '—'}</td>
                    <td><strong>${escapeHtml(l.action || '')}</strong></td>
                    <td>${escapeHtml(l.target_summary || '—')}</td>
                    <td>${escapeHtml(l.admin_email || '')}</td>
                  </tr>
                `
              )
              .join('')}
          </tbody>
        </table>
      `;
    }

    function renderBoxesAndChatTables() {
      const boxesWrap = document.getElementById('admin-boxes-table-wrap');
      const msgsWrap = document.getElementById('admin-messages-table-wrap');
      if (!overviewData) return;

      if (boxesWrap) {
        boxesWrap.innerHTML = `
          <table class="admin-table">
            <thead>
              <tr>
                <th>Box</th>
                <th>Environment</th>
                <th>Rules</th>
                <th>Members</th>
                <th>Creator</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${(overviewData.boxes || [])
                .map(
                  (bx) => `
                    <tr>
                      <td><strong>${escapeHtml(bx.accent_emoji || '🥔')} ${escapeHtml(bx.name)}</strong></td>
                      <td><span class="env-genre-pill">${escapeHtml(bx.environment || 'regular')}</span></td>
                      <td>Approval: ${bx.require_admin_approval ? 'ON' : 'OFF'} · JoinMsg: ${bx.show_join_leave_msgs !== false ? 'ON' : 'OFF'}</td>
                      <td>${bx.member_count}</td>
                      <td>${escapeHtml(bx.creator_username)}</td>
                      <td><button type="button" class="post-action delete" data-adm-del-box="${escapeHtml(bx.id)}">🗑️ Delete Box</button></td>
                    </tr>
                  `
                )
                .join('')}
            </tbody>
          </table>
        `;
      }

      if (msgsWrap) {
        msgsWrap.innerHTML = `
          <table class="admin-table">
            <thead>
              <tr>
                <th>Box</th>
                <th>Sender</th>
                <th>Message</th>
                <th>Time</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${(overviewData.messages || [])
                .slice(0, 60)
                .map(
                  (m) => `
                    <tr>
                      <td><strong>${escapeHtml(m.box_name)}</strong></td>
                      <td>${escapeHtml(m.author_username)} ${m.msg_type === 'system' ? '<span class="env-genre-pill">SYS</span>' : ''}</td>
                      <td style="max-width:420px;">${escapeHtml(String(m.content || '').slice(0, 140))}</td>
                      <td>${m.created_at ? escapeHtml(new Date(m.created_at).toLocaleString()) : '—'}</td>
                      <td><button type="button" class="post-action delete" data-adm-del-msg="${escapeHtml(m.id)}">🗑️ Delete</button></td>
                    </tr>
                  `
                )
                .join('')}
            </tbody>
          </table>
        `;
      }

      renderAuditTable('admin-full-audit-wrap', overviewData.auditLogs || []);
    }

    // =========================================================================
    // ACTION MODAL & INTERACTIVE CONTROLS
    // =========================================================================
    const actionDialog = document.getElementById('admin-action-dialog');
    const modalTitle = document.getElementById('admin-modal-title');
    const modalEyebrow = document.getElementById('admin-modal-eyebrow');
    const modalFields = document.getElementById('admin-modal-fields');
    const modalError = document.getElementById('admin-modal-error');
    const modalSubmit = document.getElementById('admin-modal-submit-btn');

    function openActionModal({ eyebrow, title, submitLabel, fieldsHtml, onSubmit }) {
      modalEyebrow.textContent = eyebrow || 'ADMIN ACTION';
      modalTitle.textContent = title;
      modalSubmit.textContent = submitLabel || 'Confirm';
      modalFields.innerHTML = fieldsHtml;
      modalError.hidden = true;
      modalSubmitHandler = onSubmit;
      actionDialog.showModal();
    }

    document.getElementById('admin-modal-close-btn')?.addEventListener('click', () => actionDialog.close());
    document.getElementById('admin-modal-cancel-btn')?.addEventListener('click', () => actionDialog.close());

    document.getElementById('admin-action-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!modalSubmitHandler) return;
      modalError.hidden = true;
      modalSubmit.disabled = true;
      try {
        await modalSubmitHandler();
        actionDialog.close();
        await refreshOverviewData();
      } catch (err) {
        modalError.textContent = err.message || 'Action failed.';
        modalError.hidden = false;
      } finally {
        modalSubmit.disabled = false;
      }
    });

    // Tab switching
    document.querySelectorAll('[data-admin-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.adminTab;
        document.querySelectorAll('[data-admin-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        ['analytics', 'users', 'firewall', 'content', 'boxes'].forEach((k) => {
          const sec = document.getElementById(`admin-tab-${k}`);
          if (sec) sec.hidden = k !== activeTab;
        });
      });
    });

    document.querySelectorAll('[data-chart-metric]').forEach((pill) => {
      pill.addEventListener('click', () => {
        activeChartMetric = pill.dataset.chartMetric;
        document.querySelectorAll('[data-chart-metric]').forEach((p) => p.classList.toggle('active', p === pill));
        renderInteractiveChart();
      });
    });

    document.querySelectorAll('[data-content-subtab]').forEach((pill) => {
      pill.addEventListener('click', () => {
        activeContentSubtab = pill.dataset.contentSubtab;
        document.querySelectorAll('[data-content-subtab]').forEach((p) => p.classList.toggle('active', p === pill));
        renderContentSubtab();
      });
    });

    document.getElementById('admin-user-search')?.addEventListener('input', renderUsersTable);
    document.getElementById('admin-refresh-btn')?.addEventListener('click', refreshOverviewData);

    document.getElementById('admin-lock-vault-btn')?.addEventListener('click', () => {
      setVaultToken('');
      openVaultGateUI(true, false);
      showToast('🔒 Admin Vault locked.');
    });

    document.getElementById('admin-change-vault-btn')?.addEventListener('click', () => {
      openVaultGateUI(true, true);
    });

    document.getElementById('admin-manual-ban-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const entityType = document.getElementById('ban-entity-type').value;
      const entityValue = document.getElementById('ban-entity-value').value.trim();
      const reason = document.getElementById('ban-entity-reason').value.trim();
      if (!entityValue || !reason) return;
      try {
        await callAdminApi('add_ban', { entityType, entityValue, reason });
        e.target.reset();
        await refreshOverviewData();
        showToast('🚫 Added permanent firewall rule.');
      } catch (err) {
        showToast(err.message);
      }
    });

    // Delegated Table Actions
    document.addEventListener('click', async (e) => {
      const findUser = (uid) => (overviewData?.users || []).find((u) => u.id === uid);

      const warnBtn = e.target.closest('[data-u-warn]');
      if (warnBtn) {
        const u = findUser(warnBtn.dataset.uWarn);
        if (!u) return;
        openActionModal({
          eyebrow: 'OFFICIAL WARNING',
          title: `Warn ${u.username}`,
          submitLabel: '⚠️ Send Warning Alert',
          fieldsHtml: `
            <label class="field-label">Warning Title</label>
            <input type="text" id="m-warn-title" class="dialog-input" value="Official Community Warning" required>
            <label class="field-label">Message (pops up live on user's screen)</label>
            <textarea id="m-warn-msg" rows="3" placeholder="Explain clearly what needs to stop..." required></textarea>
          `,
          onSubmit: async () => {
            await callAdminApi('warn_user', {
              userId: u.id,
              title: document.getElementById('m-warn-title').value,
              message: document.getElementById('m-warn-msg').value
            });
            showToast(`⚠️ Sent official warning to ${u.username}.`);
          }
        });
        return;
      }

      const suspBtn = e.target.closest('[data-u-suspend]');
      if (suspBtn) {
        const u = findUser(suspBtn.dataset.uSuspend);
        if (!u) return;
        openActionModal({
          eyebrow: 'ACCOUNT SUSPENSION',
          title: `Suspend ${u.username}`,
          submitLabel: '⏸️ Suspend Chef',
          fieldsHtml: `
            <label class="field-label">Duration</label>
            <select id="m-susp-hours" class="dialog-input">
              <option value="6">6 Hours</option>
              <option value="24" selected>24 Hours (1 Day)</option>
              <option value="72">72 Hours (3 Days)</option>
              <option value="168">7 Days</option>
              <option value="0">Indefinite (Until manually unsuspended)</option>
            </select>
            <label class="field-label">Reason (displayed to user)</label>
            <textarea id="m-susp-reason" rows="3" placeholder="Reason for suspension..." required></textarea>
          `,
          onSubmit: async () => {
            await callAdminApi('suspend_user', {
              userId: u.id,
              hours: Number(document.getElementById('m-susp-hours').value),
              reason: document.getElementById('m-susp-reason').value
            });
            showToast(`⏸️ Suspended ${u.username}.`);
          }
        });
        return;
      }

      const unsuspBtn = e.target.closest('[data-u-unsuspend]');
      if (unsuspBtn) {
        await callAdminApi('unsuspend_user', { userId: unsuspBtn.dataset.uUnsuspend });
        await refreshOverviewData();
        showToast('▶ Account unsuspended.');
        return;
      }

      const banBtn = e.target.closest('[data-u-ban]');
      if (banBtn) {
        const u = findUser(banBtn.dataset.uBan);
        if (!u) return;
        openActionModal({
          eyebrow: 'PERMANENT FIREWALL BAN',
          title: `Ban ${u.username} (${u.email})`,
          submitLabel: '🚫 Permanently Ban User',
          fieldsHtml: `
            <label class="field-label">Ban Reason</label>
            <textarea id="m-ban-reason" rows="2" required>Severe violation of Alur Baksho rules.</textarea>
            <label style="display:flex;gap:8px;align-items:center;font-size:12.5px;font-weight:700;">
              <input type="checkbox" id="m-ban-email" checked> Block email address from ever re-registering
            </label>
            <label style="display:flex;gap:8px;align-items:center;font-size:12.5px;font-weight:700;">
              <input type="checkbox" id="m-ban-ip" checked> Block all recorded IP networks for this user
            </label>
          `,
          onSubmit: async () => {
            await callAdminApi('ban_user', {
              userId: u.id,
              reason: document.getElementById('m-ban-reason').value,
              banEmail: document.getElementById('m-ban-email').checked,
              banIp: document.getElementById('m-ban-ip').checked
            });
            showToast(`🚫 Permanently banned ${u.username}.`);
          }
        });
        return;
      }

      const unbanUserBtn = e.target.closest('[data-u-unban]');
      if (unbanUserBtn) {
        await callAdminApi('unban_user', { userId: unbanUserBtn.dataset.uUnban });
        await refreshOverviewData();
        showToast('🔓 Lifted user account ban (check Firewall tab for any IP/email blocks).');
        return;
      }

      const pwBtn = e.target.closest('[data-u-pw]');
      if (pwBtn) {
        const u = findUser(pwBtn.dataset.uPw);
        if (!u) return;
        openActionModal({
          eyebrow: 'ADMIN PASSWORD ASSISTANCE',
          title: `Set Password for ${u.username}`,
          submitLabel: '🔑 Update User Password',
          fieldsHtml: `
            <label class="field-label">New Password (min 8 chars)</label>
            <input type="text" id="m-new-pw" class="dialog-input" placeholder="e.g. TempPotato2026!" required>
          `,
          onSubmit: async () => {
            await callAdminApi('reset_user_password', {
              userId: u.id,
              newPassword: document.getElementById('m-new-pw').value
            });
            showToast(`🔑 Updated password for ${u.username}.`);
          }
        });
        return;
      }

      const editUserBtn = e.target.closest('[data-u-edit]');
      if (editUserBtn) {
        const u = findUser(editUserBtn.dataset.uEdit);
        if (!u) return;
        openActionModal({
          eyebrow: 'EDIT CHEF PROFILE',
          title: `Edit ${u.username}`,
          submitLabel: 'Save Profile',
          fieldsHtml: `
            <label class="field-label">Username</label>
            <input type="text" id="m-edit-uname" class="dialog-input" value="${escapeHtml(u.username)}" required>
            <label class="field-label">Rizz Bio</label>
            <textarea id="m-edit-rizz" rows="3">${escapeHtml(u.rizz || '')}</textarea>
          `,
          onSubmit: async () => {
            await callAdminApi('update_user_profile', {
              userId: u.id,
              username: document.getElementById('m-edit-uname').value,
              rizz: document.getElementById('m-edit-rizz').value
            });
            showToast(`Updated ${u.username}.`);
          }
        });
        return;
      }

      const revokeBanBtn = e.target.closest('[data-revoke-ban]');
      if (revokeBanBtn) {
        await callAdminApi('unban_entity', { banId: revokeBanBtn.dataset.revokeBan });
        await refreshOverviewData();
        showToast('✅ Firewall rule revoked.');
        return;
      }

      const editPostBtn = e.target.closest('[data-adm-edit-post]');
      if (editPostBtn) {
        const p = (overviewData?.posts || []).find((x) => x.id === editPostBtn.dataset.admEditPost);
        if (!p) return;
        openActionModal({
          eyebrow: 'EDIT POST CONTENT',
          title: `Edit Post by ${p.author_username}`,
          submitLabel: 'Save Post',
          fieldsHtml: `
            <textarea id="m-adm-post-text" rows="5" required>${escapeHtml(p.content || '')}</textarea>
          `,
          onSubmit: async () => {
            await callAdminApi('edit_post', {
              postId: p.id,
              content: document.getElementById('m-adm-post-text').value
            });
            showToast('Post updated.');
          }
        });
        return;
      }

      const delPostBtn = e.target.closest('[data-adm-del-post]');
      if (delPostBtn && window.confirm('Permanently delete this post?')) {
        await callAdminApi('delete_post', { postId: delPostBtn.dataset.admDelPost });
        await refreshOverviewData();
        showToast('🗑️ Post deleted.');
        return;
      }

      const delCommentBtn = e.target.closest('[data-adm-del-comment]');
      if (delCommentBtn && window.confirm('Delete this comment?')) {
        await callAdminApi('delete_comment', { commentId: delCommentBtn.dataset.admDelComment });
        await refreshOverviewData();
        showToast('🗑️ Comment deleted.');
        return;
      }

      const delCrispBtn = e.target.closest('[data-adm-del-crisp]');
      if (delCrispBtn && window.confirm('Delete this 24h Crisp?')) {
        await callAdminApi('delete_crisp', { crispId: delCrispBtn.dataset.admDelCrisp });
        await refreshOverviewData();
        showToast('🗑️ Crisp deleted.');
        return;
      }

      const delBoxBtn = e.target.closest('[data-adm-del-box]');
      if (delBoxBtn && window.confirm('Delete this Box and all its private posts & chat?')) {
        await callAdminApi('delete_box', { boxId: delBoxBtn.dataset.admDelBox });
        await refreshOverviewData();
        showToast('🗑️ Box deleted.');
        return;
      }

      const delMsgBtn = e.target.closest('[data-adm-del-msg]');
      if (delMsgBtn && window.confirm('Delete this chat message?')) {
        await callAdminApi('delete_chat_message', { messageId: delMsgBtn.dataset.admDelMsg });
        await refreshOverviewData();
        showToast('🗑️ Chat message deleted.');
      }
    });
  });
})();
