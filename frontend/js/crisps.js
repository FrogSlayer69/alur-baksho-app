// Alur Baksho V2 — 24-Hour Box-Mates "Hot Crisps" (Photo Rotate/Zoom/Pan + Millions of Songs & Open-Source Beats + Stickers)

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
  const VIEW_DURATION_MS = 8000;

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

  function normalizeTransform(raw) {
    const t = raw && typeof raw === 'object' ? raw : {};
    return {
      zoom: Math.min(3, Math.max(0.5, Number(t.zoom) || 1)),
      rotate: ((Number(t.rotate) || 0) % 360 + 360) % 360,
      x: Math.min(80, Math.max(-80, Number(t.x) || 0)),
      y: Math.min(80, Math.max(-80, Number(t.y) || 0))
    };
  }

  function applyPhotoTransformStyle(imgEl, rawTransform) {
    if (!imgEl) return;
    const t = normalizeTransform(rawTransform);
    imgEl.style.transform = `translate(${t.x}%, ${t.y}%) rotate(${t.rotate}deg) scale(${t.zoom})`;
  }

  // Lightweight Web Audio Open-Source Synth Player for `builtin:*` CC0 tracks
  function createBuiltinSynthLoop(presetId) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    const ctx = new AudioCtx();
    let timer = null;
    let stopped = false;

    const scales = {
      'builtin:lofi-rain': { notes: [261.63, 311.13, 349.23, 392.0, 466.16], tempo: 620, wave: 'triangle' },
      'builtin:adda-groove': { notes: [293.66, 329.63, 392.0, 440.0, 523.25], tempo: 420, wave: 'sine' },
      'builtin:chai-breeze': { notes: [246.94, 293.66, 369.99, 440.0, 493.88], tempo: 540, wave: 'triangle' },
      'builtin:neon-drive': { notes: [220.0, 261.63, 329.63, 392.0, 440.0], tempo: 320, wave: 'sawtooth' }
    };
    const cfg = scales[presetId] || scales['builtin:lofi-rain'];
    let step = 0;
    const master = ctx.createGain();
    master.gain.value = 0.08;
    master.connect(ctx.destination);

    function tick() {
      if (stopped) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = cfg.wave;
      osc.frequency.value = cfg.notes[step % cfg.notes.length];
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.9, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + cfg.tempo / 1000);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + cfg.tempo / 1000 + 0.03);
      step++;
    }

    tick();
    timer = window.setInterval(tick, cfg.tempo);

    return {
      setMuted(m) {
        master.gain.value = m ? 0 : 0.08;
      },
      stop() {
        stopped = true;
        window.clearInterval(timer);
        ctx.close().catch(() => {});
      }
    };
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
    const stageMusicBadge = document.getElementById('crisp-stage-music-badge');
    const photoInput = document.getElementById('crisp-photo-input');
    const fitToggleBtn = document.getElementById('crisp-fit-toggle-btn');
    const clearPhotoBtn = document.getElementById('crisp-clear-photo-btn');
    const photoTransformBar = document.getElementById('crisp-photo-transform-bar');
    const rotLeftBtn = document.getElementById('crisp-rot-left-btn');
    const rotRightBtn = document.getElementById('crisp-rot-right-btn');
    const photoResetBtn = document.getElementById('crisp-photo-reset-btn');
    const photoZoomRange = document.getElementById('crisp-photo-zoom-range');
    const photoZoomVal = document.getElementById('crisp-photo-zoom-val');

    const addTextBtn = document.getElementById('crisp-add-text-btn');
    const toggleMusicBtn = document.getElementById('crisp-toggle-music-btn');
    const musicDrawer = document.getElementById('crisp-music-drawer');
    const musicSearchInput = document.getElementById('crisp-music-search-input');
    const musicResultsEl = document.getElementById('crisp-music-results');
    const clearMusicBtn = document.getElementById('crisp-clear-music-btn');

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
    const viewerProgress = document.getElementById('crisp-progress-bars');
    const viewerAuthor = document.getElementById('crisp-viewer-author');
    const viewerAvatar = document.getElementById('crisp-viewer-avatar');
    const viewerUsername = document.getElementById('crisp-viewer-username');
    const viewerTime = document.getElementById('crisp-viewer-time');
    const viewerMuteBtn = document.getElementById('crisp-viewer-mute-btn');
    const viewerMusicPill = document.getElementById('crisp-viewer-music-pill');
    const viewerDeleteBtn = document.getElementById('crisp-viewer-delete-btn');
    const viewerStage = document.getElementById('crisp-viewer-stage');
    const viewerPhoto = document.getElementById('crisp-viewer-photo');
    const viewerOverlays = document.getElementById('crisp-viewer-overlays');
    const viewerPrevBtn = document.getElementById('crisp-prev-btn');
    const viewerNextBtn = document.getElementById('crisp-next-btn');
    const viewerReactBar = document.getElementById('crisp-viewer-react-bar');

    if (!stripSection || !trackEl) {
      return { setVisible() {}, refresh: async () => {} };
    }

    const SEEN_COOKIE_KEY = `ab_v2_seen_crisps_${currentUser.id}`;
    let seenCrispIds = new Set();
    try {
      const rawSeen = localStorage.getItem(SEEN_COOKIE_KEY);
      if (rawSeen) seenCrispIds = new Set(JSON.parse(rawSeen));
    } catch (_) {}

    function persistSeenCrisps() {
      try {
        localStorage.setItem(SEEN_COOKIE_KEY, JSON.stringify(Array.from(seenCrispIds).slice(-120)));
      } catch (_) {}
    }

    let activeCrisps = [];
    let groupedChefs = [];

    // Studio state
    let draftBgPreset = 'sunset-roast';
    let draftImageFit = 'cover';
    let draftPhotoFile = null;
    let draftPhotoPreviewUrl = null;
    let draftTransform = { zoom: 1, rotate: 0, x: 0, y: 0 };
    let draftMusicTrack = null;
    let draftOverlays = [];
    let selectedOverlayId = null;

    let draggingOverlayId = null;
    let draggingPhoto = false;
    let photoLastX = 0;
    let photoLastY = 0;

    let stickerSearchTimer = null;
    let stickerSearchAbort = null;
    let initialStickersLoaded = false;

    let musicSearchTimer = null;
    let musicResultsCache = [];
    let initialMusicLoaded = false;
    let activeAudioCleanup = null;
    let previewingTrackId = null;

    // Viewer state
    let viewerGroupIdx = 0;
    let viewerCrispIdx = 0;
    let viewerRaf = null;
    let viewerElapsedMs = 0;
    let viewerLastTick = 0;
    let viewerPaused = false;
    let viewerMuted = false;

    function stopAllMusicAudio() {
      previewingTrackId = null;
      if (activeAudioCleanup) {
        try {
          activeAudioCleanup();
        } catch (_) {}
        activeAudioCleanup = null;
      }
    }

    function playTrackAudio(track, muted = false, onEnded = null) {
      stopAllMusicAudio();
      if (!track?.audio_url) return;

      if (String(track.audio_url).startsWith('builtin:')) {
        const synth = createBuiltinSynthLoop(track.audio_url);
        if (!synth) return;
        synth.setMuted(muted);
        activeAudioCleanup = () => synth.stop();
        activeAudioCleanup.setMuted = (m) => synth.setMuted(m);
        return;
      }

      const audio = new Audio(track.audio_url);
      audio.loop = true;
      audio.volume = muted ? 0 : 0.75;
      audio.muted = muted;
      audio.play().catch(() => {});
      if (onEnded) audio.addEventListener('ended', onEnded);

      const cleanup = () => {
        audio.pause();
        audio.removeAttribute('src');
      };
      cleanup.setMuted = (m) => {
        audio.muted = m;
        audio.volume = m ? 0 : 0.75;
      };
      activeAudioCleanup = cleanup;
    }

    function buildGroupedChefs() {
      const nowMs = Date.now();
      // Strictly show ONLY own Crisps and Box-mates' Crisps!
      const valid = activeCrisps.filter(
        (c) =>
          new Date(c.expires_at).getTime() > nowMs &&
          (c.user_id === currentUser.id || isFriendUser(c.user_id))
      );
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
        const hasMusic = Boolean(latest.music_track?.title);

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
            ${
              group.crisps.length > 1
                ? `<span class="crisp-card-count-pill">${group.crisps.length}</span>`
                : hasMusic
                ? `<span class="crisp-card-count-pill" title="Includes music">🎵</span>`
                : ''
            }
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
        .select('id, user_id, image_url, bg_preset, image_fit, media_transform, music_track, overlays, created_at, expires_at')
        .gt('expires_at', nowIso)
        .order('created_at', { ascending: true })
        .limit(100);

      if (!error && data) {
        activeCrisps = data;
      }
      renderStrip();
    }

    // =========================================================================
    // CRISP STUDIO EDITOR (PHOTO ROTATE/ZOOM/PAN, MUSIC, TEXT, & STICKERS)
    // =========================================================================
    function getSelectedOverlay() {
      return draftOverlays.find((o) => o.id === selectedOverlayId) || null;
    }

    function syncEditorStage() {
      applyBgClass(editorStage, draftBgPreset);

      bgSwatches?.querySelectorAll('[data-crisp-bg]').forEach((dot) => {
        dot.classList.toggle('active', dot.dataset.crispBg === draftBgPreset);
      });

      if (draftPhotoPreviewUrl) {
        stagePhoto.src = draftPhotoPreviewUrl;
        stagePhoto.hidden = false;
        stagePhoto.classList.toggle('fit-cover', draftImageFit === 'cover');
        stagePhoto.classList.toggle('fit-contain', draftImageFit === 'contain');
        applyPhotoTransformStyle(stagePhoto, draftTransform);
        if (fitToggleBtn) {
          fitToggleBtn.hidden = false;
          fitToggleBtn.textContent = `Fit: ${draftImageFit === 'cover' ? 'Cover' : 'Contain'}`;
        }
        if (clearPhotoBtn) clearPhotoBtn.hidden = false;
        if (photoTransformBar) photoTransformBar.hidden = false;
        if (photoZoomRange) photoZoomRange.value = String(Math.round(draftTransform.zoom * 100));
        if (photoZoomVal) photoZoomVal.textContent = `${Math.round(draftTransform.zoom * 100)}%`;
      } else {
        stagePhoto.hidden = true;
        stagePhoto.removeAttribute('src');
        stagePhoto.style.transform = '';
        if (fitToggleBtn) fitToggleBtn.hidden = true;
        if (clearPhotoBtn) clearPhotoBtn.hidden = true;
        if (photoTransformBar) photoTransformBar.hidden = true;
      }

      if (stageMusicBadge) {
        if (draftMusicTrack) {
          stageMusicBadge.hidden = false;
          stageMusicBadge.innerHTML = `🎵 <span>${escapeHtml(draftMusicTrack.title)}</span>`;
        } else {
          stageMusicBadge.hidden = true;
        }
      }
      if (clearMusicBtn) clearMusicBtn.hidden = !draftMusicTrack;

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
          document.querySelectorAll('[data-crisp-color]').forEach((c) => {
            c.classList.toggle('active', c.dataset.crispColor === (sel.color || '#ffffff'));
          });
        } else {
          inspectorLabel.textContent = sel.type === 'emoji' ? 'Emoji Sticker' : 'Tenor Sticker';
          textControls.hidden = true;
        }
      }
    }

    function resetDraftStudio() {
      stopAllMusicAudio();
      draftBgPreset = 'sunset-roast';
      draftImageFit = 'cover';
      draftPhotoFile = null;
      draftTransform = { zoom: 1, rotate: 0, x: 0, y: 0 };
      draftMusicTrack = null;
      if (draftPhotoPreviewUrl) {
        URL.revokeObjectURL(draftPhotoPreviewUrl);
        draftPhotoPreviewUrl = null;
      }
      if (photoInput) photoInput.value = '';
      if (musicDrawer) musicDrawer.hidden = true;
      draftOverlays = [];
      selectedOverlayId = null;
      if (editorError) editorError.hidden = true;
      syncEditorStage();
    }

    async function fetchMusicCatalog(queryText = '') {
      if (!musicResultsEl || !supabaseConfig?.url) return;
      musicResultsEl.innerHTML = `<div style="padding:10px;text-align:center;color:var(--text-faint);font-size:11.5px;">Searching songs...</div>`;
      try {
        const res = await fetch(
          `${supabaseConfig.url}/functions/v1/music-v2?q=${encodeURIComponent(queryText.trim())}`
        );
        const payload = await res.json();
        musicResultsCache = Array.isArray(payload?.results) ? payload.results : [];
        renderMusicResults();
      } catch (_) {
        musicResultsEl.innerHTML = `<div style="padding:10px;text-align:center;color:var(--danger-text);font-size:11.5px;">Could not load music right now.</div>`;
      }
    }

    function renderMusicResults() {
      if (!musicResultsEl) return;
      if (!musicResultsCache.length) {
        musicResultsEl.innerHTML = `<div style="padding:10px;text-align:center;color:var(--text-faint);font-size:11.5px;">No tracks found — try another artist or song!</div>`;
        return;
      }

      musicResultsEl.innerHTML = musicResultsCache
        .slice(0, 14)
        .map((t) => {
          const isSelected = draftMusicTrack?.id === t.id;
          const isPreviewing = previewingTrackId === t.id;
          return `
            <div class="crisp-music-row ${isSelected ? 'is-selected' : ''}">
              <button type="button" class="crisp-music-preview-btn" data-preview-music-id="${escapeHtml(t.id)}" title="Preview clip">
                ${isPreviewing ? '⏸' : '▶'}
              </button>
              <div class="crisp-music-meta" data-select-music-id="${escapeHtml(t.id)}">
                <strong>${escapeHtml(t.title)}</strong>
                <small>${escapeHtml(t.artist)}</small>
              </div>
              <button type="button" class="post-action" data-select-music-id="${escapeHtml(t.id)}">
                ${isSelected ? '✓ Added' : 'Use'}
              </button>
            </div>
          `;
        })
        .join('');
    }

    async function fetchCrispTenorStickers(queryText = '') {
      if (!tenorGrid || !supabaseConfig?.url) return;
      if (stickerSearchAbort) stickerSearchAbort.abort();
      const controller = new AbortController();
      stickerSearchAbort = controller;

      tenorGrid.innerHTML = `<div style="grid-column:1/-1;padding:10px;text-align:center;color:var(--text-faint);font-size:11.5px;">Loading stickers...</div>`;
      try {
        const q = queryText.trim() || 'cute potato vibe';
        const res = await fetch(
          `${supabaseConfig.url}/functions/v1/tenor-v2?q=${encodeURIComponent(q)}&type=sticker`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error('Tenor unavailable');
        const payload = await res.json();
        const items = Array.isArray(payload?.results) ? payload.results : [];
        if (!items.length) {
          tenorGrid.innerHTML = `<div style="grid-column:1/-1;padding:10px;text-align:center;color:var(--text-faint);font-size:11.5px;">No stickers found</div>`;
          return;
        }
        tenorGrid.innerHTML = items
          .slice(0, 18)
          .map(
            (it) => `
              <button type="button" class="crisp-tenor-pick" data-crisp-tenor-url="${escapeHtml(it.url)}" title="${escapeHtml(it.title || 'Add sticker')}">
                <img src="${escapeHtml(it.url)}" alt="${escapeHtml(it.title || 'Sticker')}" loading="lazy">
              </button>
            `
          )
          .join('');
      } catch (err) {
        if (err?.name === 'AbortError') return;
        tenorGrid.innerHTML = '';
      }
    }

    function openCrispEditor() {
      resetDraftStudio();
      editorDialog?.showModal();
      if (!initialStickersLoaded) {
        initialStickersLoaded = true;
        fetchCrispTenorStickers('');
      }
    }

    editorDialog?.addEventListener('close', stopAllMusicAudio);

    photoInput?.addEventListener('change', async () => {
      const file = photoInput.files?.[0];
      if (!file) return;
      try {
        await verifyImageMagicBytes(file);
        if (draftPhotoPreviewUrl) URL.revokeObjectURL(draftPhotoPreviewUrl);
        draftPhotoFile = file;
        draftPhotoPreviewUrl = URL.createObjectURL(file);
        draftTransform = { zoom: 1, rotate: 0, x: 0, y: 0 };
        syncEditorStage();
      } catch (err) {
        photoInput.value = '';
        showToast(err.message);
      }
    });

    fitToggleBtn?.addEventListener('click', () => {
      draftImageFit = draftImageFit === 'cover' ? 'contain' : 'cover';
      syncEditorStage();
    });

    clearPhotoBtn?.addEventListener('click', () => {
      draftPhotoFile = null;
      draftTransform = { zoom: 1, rotate: 0, x: 0, y: 0 };
      if (draftPhotoPreviewUrl) URL.revokeObjectURL(draftPhotoPreviewUrl);
      draftPhotoPreviewUrl = null;
      if (photoInput) photoInput.value = '';
      syncEditorStage();
    });

    rotLeftBtn?.addEventListener('click', () => {
      draftTransform.rotate = (draftTransform.rotate - 90 + 360) % 360;
      syncEditorStage();
    });

    rotRightBtn?.addEventListener('click', () => {
      draftTransform.rotate = (draftTransform.rotate + 90) % 360;
      syncEditorStage();
    });

    photoResetBtn?.addEventListener('click', () => {
      draftTransform = { zoom: 1, rotate: 0, x: 0, y: 0 };
      syncEditorStage();
    });

    photoZoomRange?.addEventListener('input', () => {
      draftTransform.zoom = Math.min(3, Math.max(0.5, Number(photoZoomRange.value) / 100));
      if (photoZoomVal) photoZoomVal.textContent = `${Math.round(draftTransform.zoom * 100)}%`;
      applyPhotoTransformStyle(stagePhoto, draftTransform);
    });

    editorStage?.addEventListener(
      'wheel',
      (e) => {
        if (!draftPhotoPreviewUrl) return;
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.08 : -0.08;
        draftTransform.zoom = Math.min(3, Math.max(0.5, draftTransform.zoom + delta));
        syncEditorStage();
      },
      { passive: false }
    );

    toggleMusicBtn?.addEventListener('click', () => {
      if (!musicDrawer) return;
      musicDrawer.hidden = !musicDrawer.hidden;
      if (!musicDrawer.hidden && !initialMusicLoaded) {
        initialMusicLoaded = true;
        fetchMusicCatalog('');
      }
    });

    musicSearchInput?.addEventListener('input', () => {
      clearTimeout(musicSearchTimer);
      musicSearchTimer = setTimeout(() => {
        fetchMusicCatalog(musicSearchInput.value);
      }, 280);
    });

    musicResultsEl?.addEventListener('click', (e) => {
      const prevBtn = e.target.closest('[data-preview-music-id]');
      if (prevBtn) {
        const tid = prevBtn.dataset.previewMusicId;
        const track = musicResultsCache.find((t) => t.id === tid);
        if (!track) return;
        if (previewingTrackId === tid) {
          stopAllMusicAudio();
        } else {
          playTrackAudio(track, false);
          previewingTrackId = tid;
        }
        renderMusicResults();
        return;
      }

      const selBtn = e.target.closest('[data-select-music-id]');
      if (selBtn) {
        const tid = selBtn.dataset.selectMusicId;
        const track = musicResultsCache.find((t) => t.id === tid);
        if (!track) return;
        draftMusicTrack = track;
        playTrackAudio(track, false);
        previewingTrackId = tid;
        renderMusicResults();
        syncEditorStage();
        showToast(`🎵 Attached "${track.title}"`);
      }
    });

    clearMusicBtn?.addEventListener('click', () => {
      draftMusicTrack = null;
      stopAllMusicAudio();
      renderMusicResults();
      syncEditorStage();
    });

    addTextBtn?.addEventListener('click', () => {
      if (draftOverlays.length >= 12) {
        showToast('Max 12 layers per Crisp!');
        return;
      }
      const id = `ov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      draftOverlays.push({
        id,
        type: 'text',
        content: 'Fresh out the baksho 🔥',
        x: 50,
        y: 50,
        scale: 100,
        color: '#ffffff',
        font: 'sans',
        pill: 'glass'
      });
      selectedOverlayId = id;
      syncEditorStage();
      setTimeout(() => {
        layerTextInput?.focus();
        layerTextInput?.select();
      }, 30);
    });

    bgSwatches?.addEventListener('click', (e) => {
      const dot = e.target.closest('[data-crisp-bg]');
      if (!dot) return;
      draftBgPreset = dot.dataset.crispBg;
      syncEditorStage();
    });

    layerTextInput?.addEventListener('input', () => {
      const sel = getSelectedOverlay();
      if (!sel || sel.type !== 'text') return;
      sel.content = layerTextInput.value;
      const domEl = stageOverlays.querySelector(`[data-crisp-ov-id="${sel.id}"]`);
      if (domEl) domEl.textContent = sel.content || 'Tap to type';
    });

    document.querySelectorAll('[data-crisp-font]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sel = getSelectedOverlay();
        if (!sel || sel.type !== 'text') return;
        sel.font = btn.dataset.crispFont;
        syncEditorStage();
      });
    });

    cyclePillBtn?.addEventListener('click', () => {
      const sel = getSelectedOverlay();
      if (!sel || sel.type !== 'text') return;
      const idx = PILL_STYLES.indexOf(sel.pill || 'glass');
      sel.pill = PILL_STYLES[(idx + 1) % PILL_STYLES.length];
      syncEditorStage();
    });

    document.getElementById('crisp-color-dots')?.addEventListener('click', (e) => {
      const dot = e.target.closest('[data-crisp-color]');
      const sel = getSelectedOverlay();
      if (!dot || !sel || sel.type !== 'text') return;
      sel.color = dot.dataset.crispColor;
      syncEditorStage();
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
      syncEditorStage();
    });

    document.querySelectorAll('[data-crisp-emoji-sticker]').forEach((chip) => {
      chip.addEventListener('click', () => {
        if (draftOverlays.length >= 12) {
          showToast('Max 12 layers per Crisp!');
          return;
        }
        const id = `ov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        draftOverlays.push({
          id,
          type: 'emoji',
          content: chip.dataset.crispEmojiSticker,
          x: 34 + Math.round(Math.random() * 32),
          y: 34 + Math.round(Math.random() * 32),
          scale: 110
        });
        selectedOverlayId = id;
        syncEditorStage();
      });
    });

    tenorSearchInput?.addEventListener('input', () => {
      clearTimeout(stickerSearchTimer);
      stickerSearchTimer = setTimeout(() => {
        fetchCrispTenorStickers(tenorSearchInput.value);
      }, 260);
    });

    tenorGrid?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-crisp-tenor-url]');
      if (!btn) return;
      if (draftOverlays.length >= 12) {
        showToast('Max 12 layers per Crisp!');
        return;
      }
      const id = `ov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      draftOverlays.push({
        id,
        type: 'sticker',
        content: btn.dataset.crispTenorUrl,
        x: 50,
        y: 50,
        scale: 100
      });
      selectedOverlayId = id;
      syncEditorStage();
    });

    // Pointer drag for Overlays AND Photo Panning inside 9:16 Stage
    editorStage?.addEventListener('pointerdown', (e) => {
      const itemEl = e.target.closest('[data-crisp-ov-id]');
      if (itemEl) {
        const id = itemEl.dataset.crispOvId;
        selectedOverlayId = id;
        draggingOverlayId = id;
        draggingPhoto = false;
        editorStage.setPointerCapture?.(e.pointerId);
        syncEditorStage();
        return;
      }

      selectedOverlayId = null;
      if (draftPhotoPreviewUrl) {
        draggingPhoto = true;
        photoLastX = e.clientX;
        photoLastY = e.clientY;
        editorStage.setPointerCapture?.(e.pointerId);
      }
      syncEditorStage();
    });

    editorStage?.addEventListener('pointermove', (e) => {
      const rect = editorStage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      if (draggingOverlayId) {
        const ov = draftOverlays.find((o) => o.id === draggingOverlayId);
        if (!ov) return;
        const pctX = ((e.clientX - rect.left) / rect.width) * 100;
        const pctY = ((e.clientY - rect.top) / rect.height) * 100;
        ov.x = Math.round(Math.min(92, Math.max(8, pctX)) * 10) / 10;
        ov.y = Math.round(Math.min(92, Math.max(8, pctY)) * 10) / 10;
        const domEl = stageOverlays.querySelector(`[data-crisp-ov-id="${ov.id}"]`);
        if (domEl) {
          domEl.style.left = `${ov.x}%`;
          domEl.style.top = `${ov.y}%`;
        }
        return;
      }

      if (draggingPhoto && draftPhotoPreviewUrl) {
        const dxPct = ((e.clientX - photoLastX) / rect.width) * 100;
        const dyPct = ((e.clientY - photoLastY) / rect.height) * 100;
        photoLastX = e.clientX;
        photoLastY = e.clientY;
        draftTransform.x = Math.min(80, Math.max(-80, draftTransform.x + dxPct));
        draftTransform.y = Math.min(80, Math.max(-80, draftTransform.y + dyPct));
        applyPhotoTransformStyle(stagePhoto, draftTransform);
      }
    });

    const endDrag = () => {
      draggingOverlayId = null;
      draggingPhoto = false;
    };
    editorStage?.addEventListener('pointerup', endDrag);
    editorStage?.addEventListener('pointercancel', endDrag);

    // Publish 24-Hour Crisp
    publishBtn?.addEventListener('click', async () => {
      if (editorError) editorError.hidden = true;
      const cleanedOverlays = draftOverlays.filter(
        (o) => o.type !== 'text' || String(o.content || '').trim().length > 0
      );

      if (!draftPhotoFile && cleanedOverlays.length === 0 && !draftMusicTrack) {
        if (editorError) {
          editorError.textContent = 'Add a photo, text, music, or sticker before sharing your Crisp!';
          editorError.hidden = false;
        }
        return;
      }

      publishBtn.disabled = true;
      const origLabel = publishBtn.textContent;
      publishBtn.textContent = draftPhotoFile ? 'Uploading Crisp...' : 'Sharing...';

      try {
        stopAllMusicAudio();
        const client = ensureSupabaseReady();
        let uploadedUrl = null;
        if (draftPhotoFile) {
          uploadedUrl = await uploadImageToBaksho(draftPhotoFile, currentUser.id, 'crisp');
        }

        const expiresIso = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
        const { error } = await client.from('v2_crisps').insert({
          user_id: currentUser.id,
          image_url: uploadedUrl,
          bg_preset: draftBgPreset,
          image_fit: draftImageFit,
          media_transform: normalizeTransform(draftTransform),
          music_track: draftMusicTrack || null,
          overlays: cleanedOverlays,
          expires_at: expiresIso
        });

        if (error) throw new Error(error.message);

        trackBakshoAnalytics?.('crisp_share', 'feed.html', currentUser.id);
        editorDialog?.close();
        await loadActiveCrisps();
        showToast('🥔 Crisp shared with your Box-mates for 24 hours!');
      } catch (err) {
        if (editorError) {
          editorError.textContent = err.message || 'Could not publish Crisp.';
          editorError.hidden = false;
        }
      } finally {
        publishBtn.disabled = false;
        publishBtn.textContent = origLabel;
      }
    });

    // =========================================================================
    // CRISP VIEWER (FULL-BLEED PHONE SCREEN + MUSIC PLAYBACK + SEGMENTED BARS)
    // =========================================================================
    function stopViewerLoop() {
      if (viewerRaf) {
        cancelAnimationFrame(viewerRaf);
        viewerRaf = null;
      }
    }

    function renderCurrentViewerSlide() {
      const group = groupedChefs[viewerGroupIdx];
      if (!group || !group.crisps.length) {
        stopViewerLoop();
        stopAllMusicAudio();
        viewerDialog?.close();
        return;
      }

      const crisp = group.crisps[viewerCrispIdx];
      if (!crisp) return;

      seenCrispIds.add(crisp.id);
      persistSeenCrisps();

      renderAvatarElement(viewerAvatar, group.username, group.avatarUrl);
      viewerUsername.textContent = group.username;
      viewerTime.textContent = `${calculateTimeDifference(crisp.created_at)} · ${formatHoursLeft(crisp.expires_at)}`;
      viewerAuthor.dataset.viewerUserId = group.userId;

      const isMine = group.userId === currentUser.id;
      if (viewerDeleteBtn) viewerDeleteBtn.hidden = !isMine;
      if (viewerReactBar) viewerReactBar.hidden = isMine;

      applyBgClass(viewerStage, crisp.bg_preset);
      if (crisp.image_url) {
        viewerPhoto.src = crisp.image_url;
        viewerPhoto.hidden = false;
        viewerPhoto.classList.toggle('fit-cover', crisp.image_fit !== 'contain');
        viewerPhoto.classList.toggle('fit-contain', crisp.image_fit === 'contain');
        applyPhotoTransformStyle(viewerPhoto, crisp.media_transform);
      } else {
        viewerPhoto.hidden = true;
        viewerPhoto.removeAttribute('src');
        viewerPhoto.style.transform = '';
      }

      const overlays = Array.isArray(crisp.overlays) ? crisp.overlays : [];
      viewerOverlays.innerHTML = overlays.map((ov) => renderOverlayItemMarkup(ov, false)).join('');

      // Music badge & playback
      if (crisp.music_track?.title) {
        if (viewerMusicPill) {
          viewerMusicPill.hidden = false;
          viewerMusicPill.innerHTML = `<span class="music-eq-dot"></span> 🎵 <strong>${escapeHtml(
            crisp.music_track.title
          )}</strong> <small>· ${escapeHtml(crisp.music_track.artist || '')}</small>`;
        }
        if (viewerMuteBtn) {
          viewerMuteBtn.hidden = false;
          viewerMuteBtn.textContent = viewerMuted ? '🔇' : '🔊';
        }
        playTrackAudio(crisp.music_track, viewerMuted);
      } else {
        stopAllMusicAudio();
        if (viewerMusicPill) viewerMusicPill.hidden = true;
        if (viewerMuteBtn) viewerMuteBtn.hidden = true;
      }

      viewerProgress.innerHTML = group.crisps
        .map(
          (_, idx) => `
            <div class="crisp-prog-seg">
              <div class="crisp-prog-fill" data-prog-idx="${idx}" style="width:${idx < viewerCrispIdx ? '100%' : '0%'};"></div>
            </div>
          `
        )
        .join('');

      viewerElapsedMs = 0;
      viewerLastTick = performance.now();
      startViewerLoop();
      renderStrip();
    }

    function advanceViewer(delta) {
      const group = groupedChefs[viewerGroupIdx];
      if (!group) return;

      const nextIdx = viewerCrispIdx + delta;
      if (nextIdx >= 0 && nextIdx < group.crisps.length) {
        viewerCrispIdx = nextIdx;
        renderCurrentViewerSlide();
      } else if (delta > 0 && viewerGroupIdx + 1 < groupedChefs.length) {
        viewerGroupIdx += 1;
        viewerCrispIdx = 0;
        renderCurrentViewerSlide();
      } else if (delta < 0 && viewerGroupIdx - 1 >= 0) {
        viewerGroupIdx -= 1;
        viewerCrispIdx = Math.max(0, groupedChefs[viewerGroupIdx].crisps.length - 1);
        renderCurrentViewerSlide();
      } else if (delta > 0) {
        stopViewerLoop();
        stopAllMusicAudio();
        viewerDialog?.close();
      }
    }

    function startViewerLoop() {
      stopViewerLoop();
      const step = (now) => {
        if (!viewerDialog?.open) return;
        const dt = Math.max(0, now - viewerLastTick);
        viewerLastTick = now;
        if (!viewerPaused) {
          viewerElapsedMs += dt;
          const pct = Math.min(100, (viewerElapsedMs / VIEW_DURATION_MS) * 100);
          const activeBar = viewerProgress.querySelector(`[data-prog-idx="${viewerCrispIdx}"]`);
          if (activeBar) activeBar.style.width = `${pct}%`;
          if (viewerElapsedMs >= VIEW_DURATION_MS) {
            advanceViewer(1);
            return;
          }
        }
        viewerRaf = requestAnimationFrame(step);
      };
      viewerRaf = requestAnimationFrame(step);
    }

    function openCrispGroup(groupIdx) {
      if (!groupedChefs[groupIdx]) return;
      viewerGroupIdx = groupIdx;
      const firstUnseen = groupedChefs[groupIdx].crisps.findIndex((c) => !seenCrispIds.has(c.id));
      viewerCrispIdx = firstUnseen >= 0 ? firstUnseen : 0;
      viewerPaused = false;
      if (!viewerDialog.open) viewerDialog.showModal();
      renderCurrentViewerSlide();
    }

    viewerMuteBtn?.addEventListener('click', () => {
      viewerMuted = !viewerMuted;
      viewerMuteBtn.textContent = viewerMuted ? '🔇' : '🔊';
      if (activeAudioCleanup?.setMuted) {
        activeAudioCleanup.setMuted(viewerMuted);
      }
    });

    // Arrow controls are independent of the story tap surface. Stop their pointer
    // events here so a tap cannot accidentally be interpreted as a stage tap.
    [viewerPrevBtn, viewerNextBtn].forEach((button) => {
      button?.addEventListener('pointerdown', (event) => {
        event.stopPropagation();
        viewerPaused = true;
      });
      button?.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        advanceViewer(button === viewerPrevBtn ? -1 : 1);
      });
    });

    // Instagram-style story navigation: left half = previous, right half = next.
    // Ignore controls and author/music/reaction UI so their taps keep their own action.
    viewerStage?.addEventListener('click', (event) => {
      if (event.target.closest('button, a, input, [data-crisp-ov-id]')) return;
      const rect = viewerStage.getBoundingClientRect();
      const isRightHalf = event.clientX >= rect.left + rect.width / 2;
      advanceViewer(isRightHalf ? 1 : -1);
    });

    viewerStage?.addEventListener('pointerdown', (event) => {
      if (event.target.closest('button, a, input')) return;
      viewerPaused = true;
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => {
      viewerStage?.addEventListener(ev, () => {
        viewerPaused = false;
      });
    });

    viewerDialog?.addEventListener('close', () => {
      stopViewerLoop();
      stopAllMusicAudio();
    });

    viewerAuthor?.addEventListener('click', () => {
      const uid = viewerAuthor.dataset.viewerUserId;
      if (uid) {
        viewerDialog?.close();
        openUserProfileCard?.(uid);
      }
    });

    viewerDeleteBtn?.addEventListener('click', async () => {
      const group = groupedChefs[viewerGroupIdx];
      const crisp = group?.crisps?.[viewerCrispIdx];
      if (!crisp) return;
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
      stopAllMusicAudio();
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
