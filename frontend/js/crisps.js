// Alur Baksho V2 — 24-Hour "Hot Crisps" (Facebook-Style Ephemeral Stories with Photo, Gradients, Draggable Text & Stickers)

(function () {
  const CRISP_BG_PRESETS = [
    'sunset-roast',
    'crimson-chili',
    'golden-alu',
    'matcha-garden',
    'midnight-neon',
    'ocean-breeze',
    'plum-dream',
    'espresso-dark'
  ];

  const PILL_STYLES = ['glass', 'none', 'light', 'accent'];
  const PILL_LABELS = { glass: 'Glass', none: 'None', light: 'Light', accent: 'Accent' };
  const VIEW_DURATION_MS = 6000;

  function applyBgClass(el, preset) {
    if (!el) return;
    const safePreset = CRISP_BG_PRESETS.includes(preset) ? preset : 'sunset-roast';
    CRISP_BG_PRESETS.forEach((p) => el.classList.remove(`crisp-bg-${p}`));
    el.classList.add(`crisp-bg-${safePreset}`);
  }

  function formatHoursLeft(expiresAtIso) {
    const msLeft = new Date(expiresAtIso).getTime() - Date.now();
    if (msLeft <= 0) return 'Expiring';
    const hrs = Math.max(1, Math.ceil(msLeft / 3600000));
    return `${hrs}h left`;
  }

  function renderOverlayItemMarkup(ov, isSelected = false) {
    const x = Math.min(92, Math.max(8, Number(ov.x) || 50));
    const y = Math.min(92, Math.max(8, Number(ov.y) || 50));
    const scale = Math.min(2.2, Math.max(0.6, (Number(ov.scale) || 100) / 100));
    const selCls = isSelected ? 'is-selected' : '';

    if (ov.type === 'emoji') {
      return `
        <div class="crisp-overlay-item crisp-overlay-emoji ${selCls}" data-crisp-ov-id="${escapeHtml(ov.id)}" style="left:${x}%;top:${y}%;--ov-scale:${scale};">
          ${escapeHtml(ov.content || '🥔')}
        </div>
      `;
    }

    if (ov.type === 'sticker') {
      return `
        <div class="crisp-overlay-item crisp-overlay-tenor ${selCls}" data-crisp-ov-id="${escapeHtml(ov.id)}" style="left:${x}%;top:${y}%;--ov-scale:${scale};">
          <img src="${escapeHtml(ov.content || '')}" alt="Sticker" loading="lazy">
        </div>
      `;
    }

    const font = ['sans', 'display', 'serif', 'mono'].includes(ov.font) ? ov.font : 'sans';
    const pill = PILL_STYLES.includes(ov.pill) ? ov.pill : 'glass';
    const color = /^#[0-9a-fA-F]{3,8}$/.test(ov.color || '') ? ov.color : '#ffffff';

    return `
      <div class="crisp-overlay-item crisp-overlay-text crisp-font-${font} crisp-pill-${pill} ${selCls}" data-crisp-ov-id="${escapeHtml(ov.id)}" style="left:${x}%;top:${y}%;--ov-scale:${scale};color:${color};">
        ${escapeHtml(ov.content || 'Tap to type')}
      </div>
    `;
  }

  window.initBakshoCrisps = function initBakshoCrisps(deps) {
    const { currentUser, getProfileById, isFriendUser, openUserProfileCard, showToast } = deps;

    const stripSection = document.getElementById('crisps-strip-section');
    const trackEl = document.getElementById('crisps-track');
    const prevArrow = document.getElementById('crisps-scroll-prev');
    const nextArrow = document.getElementById('crisps-scroll-next');

    const editorDialog = document.getElementById('crisp-editor-dialog');
    const editorStage = document.getElementById('crisp-editor-stage');
    const stagePhoto = document.getElementById('crisp-stage-photo');
    const stageOverlays = document.getElementById('crisp-stage-overlays');
    const photoInput = document.getElementById('crisp-photo-input');
    const fitToggleBtn = document.getElementById('crisp-fit-toggle-btn');
    const clearPhotoBtn = document.getElementById('crisp-clear-photo-btn');
    const addTextBtn = document.getElementById('crisp-add-text-btn');
    const bgSwatches = document.getElementById('crisp-bg-swatches');
    const inspectorBox = document.getElementById('crisp-layer-inspector');
    const inspectorLabel = document.getElementById('crisp-inspector-label');
    const textControls = document.getElementById('crisp-text-controls');
    const layerTextInput = document.getElementById('crisp-layer-text-input');
    const cyclePillBtn = document.getElementById('crisp-cycle-pill-btn');
    const scaleRange = document.getElementById('crisp-layer-scale-range');
    const deleteLayerBtn = document.getElementById('crisp-delete-layer-btn');
    const tenorSearchInput = document.getElementById('crisp-tenor-sticker-input');
    const tenorGrid = document.getElementById('crisp-tenor-sticker-grid');
    const editorError = document.getElementById('crisp-editor-error');
    const publishBtn = document.getElementById('crisp-publish-btn');

    const viewerDialog = document.getElementById('crisp-viewer-dialog');
    const progressBarsEl = document.getElementById('crisp-progress-bars');
    const viewerAuthorEl = document.getElementById('crisp-viewer-author');
    const viewerAvatarEl = document.getElementById('crisp-viewer-avatar');
    const viewerUsernameEl = document.getElementById('crisp-viewer-username');
    const viewerTimeEl = document.getElementById('crisp-viewer-time');
    const viewerDeleteBtn = document.getElementById('crisp-viewer-delete-btn');
    const viewerStage = document.getElementById('crisp-viewer-stage');
    const viewerPhoto = document.getElementById('crisp-viewer-photo');
    const viewerOverlays = document.getElementById('crisp-viewer-overlays');
    const viewerPrevBtn = document.getElementById('crisp-prev-btn');
    const viewerNextBtn = document.getElementById('crisp-next-btn');
    const viewerReactBar = document.getElementById('crisp-viewer-react-bar');

    if (!stripSection || !trackEl) {
      return { setVisible: () => {}, refresh: async () => {} };
    }

    const SEEN_STORAGE_KEY = `ab_v2_seen_crisps_${currentUser.id}`;
    let seenCrispIds = new Set();
    try {
      const parsed = JSON.parse(localStorage.getItem(SEEN_STORAGE_KEY) || '[]');
      if (Array.isArray(parsed)) seenCrispIds = new Set(parsed);
    } catch (_) {}

    function markCrispSeen(crispId) {
      if (!crispId || seenCrispIds.has(crispId)) return;
      seenCrispIds.add(crispId);
      try {
        localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify(Array.from(seenCrispIds).slice(-200)));
      } catch (_) {}
    }

    let activeCrisps = []; // raw rows with expires_at > now
    let groupedChefs = []; // [{ userId, username, avatarUrl, crisps: [...] }]

    // Editor state
    let draftBg = 'sunset-roast';
    let draftImageFit = 'cover';
    let draftPhotoFile = null;
    let draftPhotoPreviewUrl = null;
    let draftOverlays = [];
    let selectedOverlayId = null;
    let draggingState = null;
    let tenorStickerTimer = null;
    let initialStickersLoaded = false;

    // Viewer state
    let viewerGroupIdx = 0;
    let viewerCrispIdx = 0;
    let viewerRaf = null;
    let viewerElapsedMs = 0;
    let viewerLastTick = 0;
    let viewerPaused = false;

    function buildGroupedChefs() {
      const nowMs = Date.now();
      const valid = activeCrisps.filter((c) => new Date(c.expires_at).getTime() > nowMs);
      const map = new Map();

      valid.forEach((row) => {
        if (!map.has(row.user_id)) {
          const prof = getProfileById(row.user_id);
          map.set(row.user_id, {
            userId: row.user_id,
            username: prof?.username || (row.user_id === currentUser.id ? currentUser.username : 'Chef'),
            avatarUrl: prof?.avatar_url || (row.user_id === currentUser.id ? currentUser.userImageUrl : null),
            crisps: []
          });
        }
        map.get(row.user_id).crisps.push(row);
      });

      map.forEach((g) => {
        g.crisps.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
      });

      const groups = Array.from(map.values());
      groups.sort((a, b) => {
        if (a.userId === currentUser.id) return -1;
        if (b.userId === currentUser.id) return 1;
        const aFriend = isFriendUser(a.userId) ? 1 : 0;
        const bFriend = isFriendUser(b.userId) ? 1 : 0;
        if (aFriend !== bFriend) return bFriend - aFriend;
        const aLatest = new Date(a.crisps[a.crisps.length - 1].created_at).getTime();
        const bLatest = new Date(b.crisps[b.crisps.length - 1].created_at).getTime();
        return bLatest - aLatest;
      });

      groupedChefs = groups;
    }

    function syncScrollArrows() {
      if (!trackEl) return;
      const maxScroll = trackEl.scrollWidth - trackEl.clientWidth;
      if (prevArrow) prevArrow.hidden = trackEl.scrollLeft <= 6;
      if (nextArrow) nextArrow.hidden = maxScroll <= 6 || trackEl.scrollLeft >= maxScroll - 6;
    }

    function renderStrip() {
      buildGroupedChefs();

      const myPhotoHtml = currentUser.userImageUrl
        ? `<img src="${escapeHtml(currentUser.userImageUrl)}" alt="${escapeHtml(currentUser.username)}">`
        : `<span>${escapeHtml(getInitials(currentUser.username))}</span>`;

      let html = `
        <button type="button" class="crisp-card crisp-create-card" data-open-crisp-editor role="listitem">
          <div class="crisp-create-top">${myPhotoHtml}</div>
          <span class="crisp-create-plus" aria-hidden="true">+</span>
          <div class="crisp-create-bottom">Create crisp</div>
        </button>
      `;

      groupedChefs.forEach((group, gIdx) => {
        const latest = group.crisps[group.crisps.length - 1];
        const allSeen = group.crisps.every((c) => seenCrispIds.has(c.id));
        const overlays = Array.isArray(latest.overlays) ? latest.overlays : [];
        const firstText = overlays.find((o) => o.type === 'text');
        const firstEmoji = overlays.find((o) => o.type === 'emoji');

        const avatarInner = group.avatarUrl
          ? `<div class="avatar"><img src="${escapeHtml(group.avatarUrl)}" alt="${escapeHtml(group.username)}"></div>`
          : `<div class="avatar">${escapeHtml(getInitials(group.username))}</div>`;

        html += `
          <button type="button" class="crisp-card crisp-story-card" data-open-crisp-group="${gIdx}" role="listitem">
            <div class="crisp-card-bg crisp-bg-${escapeHtml(CRISP_BG_PRESETS.includes(latest.bg_preset) ? latest.bg_preset : 'sunset-roast')}">
              ${latest.image_url ? `<img src="${escapeHtml(latest.image_url)}" alt="Crisp by ${escapeHtml(group.username)}" loading="lazy">` : ''}
            </div>
            <div class="crisp-card-scrim"></div>
            <div class="crisp-card-avatar-ring ${allSeen ? 'is-seen' : ''}">
              ${avatarInner}
            </div>
            ${group.crisps.length > 1 ? `<span class="crisp-card-count-pill">${group.crisps.length}</span>` : ''}
            ${
              !latest.image_url && (firstText || firstEmoji)
                ? `<div class="crisp-card-preview-snippet">
                    ${firstEmoji ? `<span style="font-size:22px;margin-bottom:3px;">${escapeHtml(firstEmoji.content)}</span>` : ''}
                    ${firstText ? `<span>${escapeHtml(String(firstText.content || '').slice(0, 38))}</span>` : ''}
                  </div>`
                : ''
            }
            <span class="crisp-card-author-name">${escapeHtml(group.userId === currentUser.id ? 'Your Crisp' : group.username)}</span>
          </button>
        `;
      });

      trackEl.innerHTML = html;
      requestAnimationFrame(syncScrollArrows);
    }

    async function loadActiveCrisps() {
      const client = ensureSupabaseReady();
      const nowIso = new Date().toISOString();
      const { data, error } = await client
        .from('v2_crisps')
        .select('id, user_id, image_url, bg_preset, image_fit, overlays, created_at, expires_at')
        .gt('expires_at', nowIso)
        .order('created_at', { ascending: true })
        .limit(100);

      if (!error && data) {
        activeCrisps = data;
      }
      renderStrip();
    }

    // =========================================================================
    // CRISP STUDIO EDITOR
    // =========================================================================
    function getSelectedOverlay() {
      return draftOverlays.find((o) => o.id === selectedOverlayId) || null;
    }

    function renderEditorStage() {
      applyBgClass(editorStage, draftBg);

      if (draftPhotoPreviewUrl) {
        stagePhoto.src = draftPhotoPreviewUrl;
        stagePhoto.hidden = false;
        stagePhoto.className = `crisp-stage-photo fit-${draftImageFit}`;
        fitToggleBtn.hidden = false;
        fitToggleBtn.textContent = draftImageFit === 'cover' ? 'Fit: Cover' : 'Fit: Contain';
        clearPhotoBtn.hidden = false;
      } else {
        stagePhoto.hidden = true;
        stagePhoto.removeAttribute('src');
        fitToggleBtn.hidden = true;
        clearPhotoBtn.hidden = true;
      }

      bgSwatches?.querySelectorAll('[data-crisp-bg]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.crispBg === draftBg);
      });

      stageOverlays.innerHTML = draftOverlays
        .map((ov) => renderOverlayItemMarkup(ov, ov.id === selectedOverlayId))
        .join('');

      const sel = getSelectedOverlay();
      if (!sel) {
        inspectorBox.hidden = true;
      } else {
        inspectorBox.hidden = false;
        scaleRange.value = String(sel.scale || 100);
        if (sel.type === 'text') {
          inspectorLabel.textContent = 'Text Layer';
          textControls.hidden = false;
          layerTextInput.value = sel.content || '';
          cyclePillBtn.textContent = `Pill: ${PILL_LABELS[sel.pill] || 'Glass'}`;
          document.querySelectorAll('[data-crisp-font]').forEach((b) => {
            b.classList.toggle('active', b.dataset.crispFont === (sel.font || 'sans'));
          });
          document.querySelectorAll('[data-crisp-color]').forEach((b) => {
            b.classList.toggle('active', b.dataset.crispColor === (sel.color || '#ffffff'));
          });
        } else {
          inspectorLabel.textContent = 'Sticker Layer';
          textControls.hidden = true;
        }
      }
    }

    async function fetchCrispTenorStickers(query = '') {
      if (!tenorGrid || !supabaseConfig?.url) return;
      tenorGrid.innerHTML = `<div style="grid-column:1/-1;text-align:center;font-size:11px;color:var(--text-faint);padding:8px;">Loading stickers...</div>`;
      try {
        const res = await fetch(
          `${supabaseConfig.url}/functions/v1/tenor-v2?q=${encodeURIComponent(query.trim() || 'cute potato vibe')}&type=sticker`
        );
        const payload = await res.json();
        const items = Array.isArray(payload?.results) ? payload.results.slice(0, 18) : [];
        tenorGrid.innerHTML = items
          .map(
            (st) => `
              <button type="button" class="crisp-tenor-pick" data-add-tenor-sticker="${escapeHtml(st.url)}" title="${escapeHtml(st.title || 'Sticker')}">
                <img src="${escapeHtml(st.url)}" alt="Sticker" loading="lazy">
              </button>
            `
          )
          .join('');
      } catch (_) {
        tenorGrid.innerHTML = '';
      }
    }

    function openCrispEditor() {
      draftBg = 'sunset-roast';
      draftImageFit = 'cover';
      if (draftPhotoPreviewUrl) URL.revokeObjectURL(draftPhotoPreviewUrl);
      draftPhotoFile = null;
      draftPhotoPreviewUrl = null;
      if (photoInput) photoInput.value = '';
      draftOverlays = [];
      selectedOverlayId = null;
      if (editorError) editorError.hidden = true;
      renderEditorStage();
      editorDialog?.showModal();

      if (!initialStickersLoaded) {
        initialStickersLoaded = true;
        fetchCrispTenorStickers('');
      }
    }

    photoInput?.addEventListener('change', () => {
      const file = photoInput.files?.[0];
      if (!file) return;
      try {
        validateImageFile(file);
        if (draftPhotoPreviewUrl) URL.revokeObjectURL(draftPhotoPreviewUrl);
        draftPhotoFile = file;
        draftPhotoPreviewUrl = URL.createObjectURL(file);
        renderEditorStage();
      } catch (err) {
        photoInput.value = '';
        showToast(err.message);
      }
    });

    fitToggleBtn?.addEventListener('click', () => {
      draftImageFit = draftImageFit === 'cover' ? 'contain' : 'cover';
      renderEditorStage();
    });

    clearPhotoBtn?.addEventListener('click', () => {
      if (draftPhotoPreviewUrl) URL.revokeObjectURL(draftPhotoPreviewUrl);
      draftPhotoFile = null;
      draftPhotoPreviewUrl = null;
      if (photoInput) photoInput.value = '';
      renderEditorStage();
    });

    bgSwatches?.addEventListener('click', (e) => {
      const dot = e.target.closest('[data-crisp-bg]');
      if (!dot) return;
      draftBg = dot.dataset.crispBg;
      renderEditorStage();
    });

    addTextBtn?.addEventListener('click', () => {
      if (draftOverlays.length >= 12) {
        showToast('Up to 12 layers per Crisp.');
        return;
      }
      const id = `ov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      draftOverlays.push({
        id,
        type: 'text',
        content: 'Crispy vibes 🥔',
        x: 50,
        y: 42 + (draftOverlays.length % 3) * 8,
        font: 'display',
        pill: 'glass',
        color: '#ffffff',
        scale: 100
      });
      selectedOverlayId = id;
      renderEditorStage();
      setTimeout(() => {
        layerTextInput?.focus();
        layerTextInput?.select();
      }, 30);
    });

    document.querySelectorAll('[data-crisp-emoji-sticker]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (draftOverlays.length >= 12) return;
        const id = `ov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        draftOverlays.push({
          id,
          type: 'emoji',
          content: btn.dataset.crispEmojiSticker,
          x: 50,
          y: 55,
          scale: 110
        });
        selectedOverlayId = id;
        renderEditorStage();
      });
    });

    tenorSearchInput?.addEventListener('input', () => {
      clearTimeout(tenorStickerTimer);
      tenorStickerTimer = setTimeout(() => {
        fetchCrispTenorStickers(tenorSearchInput.value);
      }, 260);
    });

    tenorGrid?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-add-tenor-sticker]');
      if (!btn || draftOverlays.length >= 12) return;
      const id = `ov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      draftOverlays.push({
        id,
        type: 'sticker',
        content: btn.dataset.addTenorSticker,
        x: 50,
        y: 56,
        scale: 105
      });
      selectedOverlayId = id;
      renderEditorStage();
    });

    layerTextInput?.addEventListener('input', () => {
      const sel = getSelectedOverlay();
      if (!sel || sel.type !== 'text') return;
      sel.content = layerTextInput.value;
      const domEl = stageOverlays.querySelector(`[data-crisp-ov-id="${sel.id}"]`);
      if (domEl) domEl.textContent = sel.content || ' ';
    });

    document.querySelectorAll('[data-crisp-font]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sel = getSelectedOverlay();
        if (!sel || sel.type !== 'text') return;
        sel.font = btn.dataset.crispFont;
        renderEditorStage();
      });
    });

    cyclePillBtn?.addEventListener('click', () => {
      const sel = getSelectedOverlay();
      if (!sel || sel.type !== 'text') return;
      const idx = PILL_STYLES.indexOf(sel.pill || 'glass');
      sel.pill = PILL_STYLES[(idx + 1) % PILL_STYLES.length];
      if (sel.pill === 'light' && sel.color === '#ffffff') sel.color = '#181210';
      if (sel.pill !== 'light' && sel.color === '#181210') sel.color = '#ffffff';
      renderEditorStage();
    });

    document.querySelectorAll('[data-crisp-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sel = getSelectedOverlay();
        if (!sel || sel.type !== 'text') return;
        sel.color = btn.dataset.crispColor;
        renderEditorStage();
      });
    });

    scaleRange?.addEventListener('input', () => {
      const sel = getSelectedOverlay();
      if (!sel) return;
      sel.scale = Number(scaleRange.value) || 100;
      const domEl = stageOverlays.querySelector(`[data-crisp-ov-id="${sel.id}"]`);
      if (domEl) domEl.style.setProperty('--ov-scale', String(sel.scale / 100));
    });

    deleteLayerBtn?.addEventListener('click', () => {
      if (!selectedOverlayId) return;
      draftOverlays = draftOverlays.filter((o) => o.id !== selectedOverlayId);
      selectedOverlayId = draftOverlays[draftOverlays.length - 1]?.id || null;
      renderEditorStage();
    });

    // Pointer-drag overlays smoothly anywhere on the 9:16 stage (works on both mouse & touch)
    stageOverlays?.addEventListener('pointerdown', (e) => {
      const itemEl = e.target.closest('[data-crisp-ov-id]');
      if (!itemEl) {
        selectedOverlayId = null;
        renderEditorStage();
        return;
      }
      e.preventDefault();
      const id = itemEl.dataset.crispOvId;
      selectedOverlayId = id;
      renderEditorStage();

      const ov = getSelectedOverlay();
      if (!ov) return;
      const rect = editorStage.getBoundingClientRect();
      draggingState = { id, rect };
    });

    window.addEventListener('pointermove', (e) => {
      if (!draggingState) return;
      const ov = draftOverlays.find((o) => o.id === draggingState.id);
      if (!ov) return;
      const { rect } = draggingState;
      const xPct = ((e.clientX - rect.left) / rect.width) * 100;
      const yPct = ((e.clientY - rect.top) / rect.height) * 100;
      ov.x = Math.round(Math.min(90, Math.max(10, xPct)) * 10) / 10;
      ov.y = Math.round(Math.min(90, Math.max(10, yPct)) * 10) / 10;
      const domEl = stageOverlays.querySelector(`[data-crisp-ov-id="${ov.id}"]`);
      if (domEl) {
        domEl.style.left = `${ov.x}%`;
        domEl.style.top = `${ov.y}%`;
      }
    });

    window.addEventListener('pointerup', () => {
      draggingState = null;
    });

    publishBtn?.addEventListener('click', async () => {
      if (editorError) editorError.hidden = true;
      const cleanedOverlays = draftOverlays.filter(
        (o) => o.type !== 'text' || String(o.content || '').trim().length > 0
      );

      if (!draftPhotoFile && cleanedOverlays.length === 0) {
        if (editorError) {
          editorError.textContent = 'Add a photo, text caption, or sticker before sharing your Crisp!';
          editorError.hidden = false;
        }
        return;
      }

      publishBtn.disabled = true;
      publishBtn.textContent = draftPhotoFile ? 'Uploading Crisp...' : 'Frying Crisp...';

      try {
        const client = ensureSupabaseReady();
        let uploadedUrl = null;
        if (draftPhotoFile) {
          uploadedUrl = await uploadImageToBaksho(draftPhotoFile, currentUser.id, 'crisp');
        }

        const expiresIso = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
        const { error } = await client.from('v2_crisps').insert({
          user_id: currentUser.id,
          image_url: uploadedUrl,
          bg_preset: draftBg,
          image_fit: draftImageFit,
          overlays: cleanedOverlays,
          expires_at: expiresIso
        });

        if (error) throw new Error(error.message);

        editorDialog?.close();
        await loadActiveCrisps();
        showToast('🔥 Hot Crisp live for the next 24 hours!');
      } catch (err) {
        if (editorError) {
          editorError.textContent = err.message || 'Could not publish Crisp.';
          editorError.hidden = false;
        }
      } finally {
        publishBtn.disabled = false;
        publishBtn.textContent = '🥔 Share Crisp (24h)';
      }
    });

    // =========================================================================
    // FULL 24H CRISP VIEWER
    // =========================================================================
    function stopViewerLoop() {
      if (viewerRaf) {
        cancelAnimationFrame(viewerRaf);
        viewerRaf = null;
      }
    }

    function stepViewer(delta) {
      const group = groupedChefs[viewerGroupIdx];
      if (!group) {
        viewerDialog?.close();
        return;
      }

      const nextIdx = viewerCrispIdx + delta;
      if (nextIdx >= 0 && nextIdx < group.crisps.length) {
        viewerCrispIdx = nextIdx;
        renderActiveViewerSlide();
      } else if (delta > 0 && viewerGroupIdx + 1 < groupedChefs.length) {
        viewerGroupIdx += 1;
        viewerCrispIdx = 0;
        renderActiveViewerSlide();
      } else if (delta < 0 && viewerGroupIdx - 1 >= 0) {
        viewerGroupIdx -= 1;
        viewerCrispIdx = groupedChefs[viewerGroupIdx].crisps.length - 1;
        renderActiveViewerSlide();
      } else {
        viewerDialog?.close();
      }
    }

    function startViewerLoop() {
      stopViewerLoop();
      viewerElapsedMs = 0;
      viewerLastTick = performance.now();

      const tick = (now) => {
        if (!viewerDialog?.open) {
          stopViewerLoop();
          return;
        }
        const dt = now - viewerLastTick;
        viewerLastTick = now;

        if (!viewerPaused) {
          viewerElapsedMs += dt;
          const pct = Math.min(100, (viewerElapsedMs / VIEW_DURATION_MS) * 100);
          const activeFill = progressBarsEl?.querySelector(`[data-prog-idx="${viewerCrispIdx}"]`);
          if (activeFill) activeFill.style.width = `${pct}%`;

          if (viewerElapsedMs >= VIEW_DURATION_MS) {
            stepViewer(1);
            return;
          }
        }
        viewerRaf = requestAnimationFrame(tick);
      };

      viewerRaf = requestAnimationFrame(tick);
    }

    function renderActiveViewerSlide() {
      const group = groupedChefs[viewerGroupIdx];
      const crisp = group?.crisps?.[viewerCrispIdx];
      if (!group || !crisp) {
        viewerDialog?.close();
        return;
      }

      markCrispSeen(crisp.id);
      renderStrip();

      progressBarsEl.innerHTML = group.crisps
        .map(
          (_, idx) => `
            <div class="crisp-prog-seg">
              <div class="crisp-prog-fill" data-prog-idx="${idx}" style="width:${idx < viewerCrispIdx ? '100%' : '0%'};"></div>
            </div>
          `
        )
        .join('');

      renderAvatarElement(viewerAvatarEl, group.username, group.avatarUrl);
      viewerUsernameEl.textContent = group.username;
      viewerTimeEl.textContent = `${calculateTimeDifference(crisp.created_at)} · ${formatHoursLeft(crisp.expires_at)}`;
      viewerAuthorEl.dataset.crispAuthorId = group.userId;

      const isMine = crisp.user_id === currentUser.id;
      viewerDeleteBtn.hidden = !isMine;
      viewerReactBar.hidden = isMine;

      applyBgClass(viewerStage, crisp.bg_preset || 'sunset-roast');
      if (crisp.image_url) {
        viewerPhoto.src = crisp.image_url;
        viewerPhoto.className = `crisp-stage-photo fit-${crisp.image_fit === 'contain' ? 'contain' : 'cover'}`;
        viewerPhoto.hidden = false;
      } else {
        viewerPhoto.hidden = true;
        viewerPhoto.removeAttribute('src');
      }

      const overlays = Array.isArray(crisp.overlays) ? crisp.overlays : [];
      viewerOverlays.innerHTML = overlays.map((ov) => renderOverlayItemMarkup(ov, false)).join('');

      startViewerLoop();
    }

    function openCrispGroup(groupIdx) {
      if (!groupedChefs[groupIdx]) return;
      viewerGroupIdx = groupIdx;
      const firstUnseen = groupedChefs[groupIdx].crisps.findIndex((c) => !seenCrispIds.has(c.id));
      viewerCrispIdx = firstUnseen >= 0 ? firstUnseen : 0;
      if (!viewerDialog.open) viewerDialog.showModal();
      renderActiveViewerSlide();
    }

    viewerDialog?.addEventListener('close', stopViewerLoop);
    viewerStage?.addEventListener('pointerdown', () => { viewerPaused = true; });
    window.addEventListener('pointerup', () => { viewerPaused = false; });

    viewerPrevBtn?.addEventListener('click', () => stepViewer(-1));
    viewerNextBtn?.addEventListener('click', () => stepViewer(1));

    viewerAuthorEl?.addEventListener('click', () => {
      const uid = viewerAuthorEl.dataset.crispAuthorId;
      if (uid) {
        viewerDialog?.close();
        openUserProfileCard(uid);
      }
    });

    viewerDeleteBtn?.addEventListener('click', async () => {
      const group = groupedChefs[viewerGroupIdx];
      const crisp = group?.crisps?.[viewerCrispIdx];
      if (!crisp || crisp.user_id !== currentUser.id) return;
      viewerPaused = true;
      if (!window.confirm('Delete this Crisp permanently?')) {
        viewerPaused = false;
        return;
      }
      const client = ensureSupabaseReady();
      const { error } = await client.from('v2_crisps').delete().eq('id', crisp.id).eq('user_id', currentUser.id);
      viewerPaused = false;
      if (error) {
        showToast(error.message || 'Could not delete Crisp.');
        return;
      }
      await loadActiveCrisps();
      showToast('Crisp deleted.');
      viewerDialog?.close();
    });

    viewerReactBar?.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-crisp-react]');
      if (!btn) return;
      const emoji = btn.dataset.crispReact;
      const group = groupedChefs[viewerGroupIdx];
      const crisp = group?.crisps?.[viewerCrispIdx];
      if (!crisp || !group || group.userId === currentUser.id) return;

      const client = ensureSupabaseReady();
      await client.from('v2_notifications').insert({
        recipient_id: group.userId,
        actor_id: currentUser.id,
        type: 'reaction',
        subtype: 'crisp_react',
        summary: `${currentUser.username} reacted ${emoji} to your 24h Crisp!`
      });
      showToast(`Sent ${emoji} to ${group.username}'s Crisp!`);
    });

    // Strip clicks & horizontal scroll buttons
    trackEl.addEventListener('click', (e) => {
      if (e.target.closest('[data-open-crisp-editor]')) {
        openCrispEditor();
        return;
      }
      const groupCard = e.target.closest('[data-open-crisp-group]');
      if (groupCard) {
        openCrispGroup(Number(groupCard.dataset.openCrispGroup));
      }
    });

    trackEl.addEventListener('scroll', syncScrollArrows);
    window.addEventListener('resize', syncScrollArrows);
    prevArrow?.addEventListener('click', () => {
      trackEl.scrollBy({ left: -240, behavior: 'smooth' });
    });
    nextArrow?.addEventListener('click', () => {
      trackEl.scrollBy({ left: 240, behavior: 'smooth' });
    });

    // Realtime subscription for live Crisps
    if (supabaseClient) {
      supabaseClient
        .channel('v2-crisps-live')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'v2_crisps' }, () => {
          loadActiveCrisps();
        })
        .subscribe();
    }

    return {
      setVisible(show) {
        stripSection.hidden = !show;
        if (show) requestAnimationFrame(syncScrollArrows);
      },
      refresh: loadActiveCrisps
    };
  };
})();
