// Alur Baksho V2 — "Cook Alur Dom" WebRTC Group Voice, Video, Dual 50/50 Camera, & Screen-Share Engine
// Signaled over Supabase Realtime Presence + Broadcast (100% compatible with Netlify HTTPS!)

(function () {
  const ICE_SERVERS = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ];

  window.initAlurDomCalls = function initAlurDomCalls(deps) {
    const { currentUser, getBoxById, showToast } = deps;

    const confirmDialog = document.getElementById('alur-dom-confirm-dialog');
    const confirmStartBtn = document.getElementById('confirm-start-alur-dom-btn');
    const liveBanner = document.getElementById('alur-dom-live-banner');
    const liveBannerTitle = document.getElementById('alur-dom-banner-title');
    const liveBannerSub = document.getElementById('alur-dom-banner-sub');
    const joinBannerBtn = document.getElementById('join-alur-dom-banner-btn');

    const callOverlay = document.getElementById('alur-dom-call-overlay');
    const roomTitleEl = document.getElementById('alur-dom-room-title');
    const hostBadgeEl = document.getElementById('alur-dom-host-badge');
    const minimizeBtn = document.getElementById('alur-dom-minimize-btn');
    const fullscreenBtn = document.getElementById('alur-dom-fullscreen-btn');
    const tilesGrid = document.getElementById('alur-dom-tiles-grid');

    const micBtn = document.getElementById('alur-dom-mic-btn');
    const camOffBtn = document.getElementById('alur-dom-cam-off-btn');
    const camFrontBtn = document.getElementById('alur-dom-cam-front-btn');
    const camBackBtn = document.getElementById('alur-dom-cam-back-btn');
    const camDualBtn = document.getElementById('alur-dom-cam-dual-btn');
    const screenBtn = document.getElementById('alur-dom-screen-btn');
    const hangupBtn = document.getElementById('alur-dom-hangup-btn');

    const supported = Boolean(
      window.RTCPeerConnection &&
        navigator.mediaDevices &&
        typeof navigator.mediaDevices.getUserMedia === 'function'
    );

    if (!supported || !callOverlay) {
      document.getElementById('start-alur-dom-btn')?.setAttribute('hidden', '');
      return { watchBox() {}, promptStart() {}, cleanup() {} };
    }

    let watchedBoxId = null;
    let watchChannel = null;
    let activeCallBoxId = null;
    let callChannel = null;

    let inCall = false;
    let hostUserId = null;
    let micEnabled = true;
    let videoMode = 'off'; // 'off' | 'front' | 'back' | 'dual' | 'screen'

    let localAudioStream = null;
    let localVideoCleanup = null;
    let currentVideoTrack = null;

    const peerConnections = new Map(); // remoteUserId -> RTCPeerConnection
    const remoteStreams = new Map();   // remoteUserId -> MediaStream
    let participantsMap = new Map();   // userId -> { userId, username, avatarUrl, joinedAt, micOn, videoMode, isHost }

    function stopLocalVideoSource() {
      if (localVideoCleanup) {
        try {
          localVideoCleanup();
        } catch (_) {}
        localVideoCleanup = null;
      }
      if (currentVideoTrack) {
        try {
          currentVideoTrack.stop();
        } catch (_) {}
        currentVideoTrack = null;
      }
    }

    async function replaceOutgoingVideoTrack(newTrack) {
      currentVideoTrack = newTrack || null;
      for (const [, pc] of peerConnections.entries()) {
        const sender = pc.getSenders().find((s) => s.track?.kind === 'video' || (!s.track && s._isVideoSlot));
        if (sender) {
          await sender.replaceTrack(newTrack || null).catch(() => {});
        } else if (newTrack) {
          const stream = new MediaStream([newTrack, ...(localAudioStream ? localAudioStream.getAudioTracks() : [])]);
          pc.addTrack(newTrack, stream);
          negotiateWithPeer(pc._remoteUid, true);
        }
      }
      renderCallTiles();
      syncControlButtons();
      broadcastPresenceTrack();
    }

    async function setCameraOrScreenMode(targetMode) {
      if (!inCall) return;

      if (targetMode === videoMode && targetMode !== 'off') {
        targetMode = 'off';
      }

      stopLocalVideoSource();

      if (targetMode === 'off') {
        videoMode = 'off';
        await replaceOutgoingVideoTrack(null);
        return;
      }

      try {
        if (targetMode === 'screen') {
          if (!navigator.mediaDevices.getDisplayMedia) {
            showToast('Screen sharing is not supported on this browser.');
            return;
          }
          const dispStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
          const vTrack = dispStream.getVideoTracks()[0];
          vTrack.addEventListener('ended', () => {
            if (videoMode === 'screen') setCameraOrScreenMode('off');
          });
          localVideoCleanup = () => dispStream.getTracks().forEach((t) => t.stop());
          videoMode = 'screen';
          await replaceOutgoingVideoTrack(vTrack);
          return;
        }

        if (targetMode === 'front' || targetMode === 'back') {
          const facing = targetMode === 'front' ? 'user' : { ideal: 'environment' };
          const camStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: facing, width: { ideal: 640 }, height: { ideal: 480 } },
            audio: false
          });
          const vTrack = camStream.getVideoTracks()[0];
          localVideoCleanup = () => camStream.getTracks().forEach((t) => t.stop());
          videoMode = targetMode;
          await replaceOutgoingVideoTrack(vTrack);
          return;
        }

        if (targetMode === 'dual') {
          // 50/50 Split Dual Camera Canvas Compositor (Front + Back simultaneously!)
          const devices = (await navigator.mediaDevices.enumerateDevices()).filter(
            (d) => d.kind === 'videoinput'
          );

          const frontStream = await navigator.mediaDevices.getUserMedia({
            video: devices[0]?.deviceId
              ? { deviceId: { exact: devices[0].deviceId }, width: 480, height: 480 }
              : { facingMode: 'user', width: 480, height: 480 },
            audio: false
          });

          let backStream = null;
          if (devices.length >= 2) {
            try {
              backStream = await navigator.mediaDevices.getUserMedia({
                video: { deviceId: { exact: devices[1].deviceId }, width: 480, height: 480 },
                audio: false
              });
            } catch (_) {
              showToast('Device hardware limits simultaneous dual cameras — showing mirrored split view.');
            }
          } else {
            showToast('Single camera detected — showing 50/50 split stage.');
          }

          const vidLeft = document.createElement('video');
          vidLeft.muted = true;
          vidLeft.playsInline = true;
          vidLeft.srcObject = frontStream;
          await vidLeft.play().catch(() => {});

          const vidRight = document.createElement('video');
          vidRight.muted = true;
          vidRight.playsInline = true;
          vidRight.srcObject = backStream || frontStream;
          await vidRight.play().catch(() => {});

          const canvas = document.createElement('canvas');
          canvas.width = 640;
          canvas.height = 360;
          const ctx = canvas.getContext('2d');
          let rafId = null;

          const drawSplit = () => {
            ctx.fillStyle = '#111';
            ctx.fillRect(0, 0, 640, 360);
            ctx.drawImage(vidLeft, 0, 0, 319, 360);
            if (backStream) {
              ctx.drawImage(vidRight, 321, 0, 319, 360);
            } else {
              ctx.save();
              ctx.translate(640, 0);
              ctx.scale(-1, 1);
              ctx.drawImage(vidRight, 0, 0, 319, 360);
              ctx.restore();
            }
            ctx.fillStyle = '#ff3b30';
            ctx.fillRect(319, 0, 2, 360);
            rafId = requestAnimationFrame(drawSplit);
          };
          drawSplit();

          const compositeStream = canvas.captureStream(20);
          const vTrack = compositeStream.getVideoTracks()[0];

          localVideoCleanup = () => {
            if (rafId) cancelAnimationFrame(rafId);
            frontStream.getTracks().forEach((t) => t.stop());
            backStream?.getTracks().forEach((t) => t.stop());
            compositeStream.getTracks().forEach((t) => t.stop());
          };

          videoMode = 'dual';
          await replaceOutgoingVideoTrack(vTrack);
        }
      } catch (err) {
        showToast(err?.message || 'Camera/screen permission denied.');
        videoMode = 'off';
        syncControlButtons();
      }
    }

    function syncControlButtons() {
      if (micBtn) {
        micBtn.classList.toggle('is-active', micEnabled);
        micBtn.textContent = micEnabled ? '🎙️ Mic On' : '🔇 Muted';
      }
      [camOffBtn, camFrontBtn, camBackBtn, camDualBtn].forEach((b) => {
        if (!b) return;
        b.classList.toggle('is-active', b.dataset.camMode === videoMode);
      });
      screenBtn?.classList.toggle('is-active', videoMode === 'screen');
      if (hostBadgeEl) {
        hostBadgeEl.textContent = hostUserId === currentUser.id ? '👑 You are Host' : '🍳 In Kitchen';
      }
    }

    function renderCallTiles() {
      if (!tilesGrid || !inCall) return;

      const entries = Array.from(participantsMap.values());
      if (!entries.some((e) => e.userId === currentUser.id)) {
        entries.unshift({
          userId: currentUser.id,
          username: currentUser.username,
          avatarUrl: currentUser.userImageUrl,
          micOn: micEnabled,
          videoMode
        });
      }

      const amIHost = hostUserId === currentUser.id;

      tilesGrid.innerHTML = entries
        .map((p) => {
          const isMe = p.userId === currentUser.id;
          const isTileHost = p.userId === hostUserId;
          const hasVideo = isMe
            ? Boolean(currentVideoTrack)
            : Boolean(remoteStreams.get(p.userId)?.getVideoTracks().some((t) => t.readyState === 'live'));

          return `
            <div class="alur-dom-tile ${hasVideo ? 'has-video' : ''}" data-call-tile="${escapeHtml(p.userId)}">
              <video class="alur-dom-video" data-tile-video="${escapeHtml(p.userId)}" autoplay playsinline ${isMe ? 'muted' : ''}></video>
              <div class="alur-dom-avatar-fallback">
                <div class="avatar avatar-large">${
                  p.avatarUrl
                    ? `<img src="${escapeHtml(p.avatarUrl)}" alt="${escapeHtml(p.username)}">`
                    : escapeHtml(getInitials(p.username))
                }</div>
              </div>
              <div class="alur-dom-tile-meta">
                <span>${isTileHost ? '👑 ' : ''}${escapeHtml(isMe ? `${p.username} (You)` : p.username)}</span>
                <span>${p.micOn === false ? '🔇' : '🎙️'}</span>
              </div>
              ${
                amIHost && !isMe
                  ? `<div class="alur-dom-host-actions">
                      <button type="button" class="chat-pop-btn" data-forward-host="${escapeHtml(p.userId)}" title="Forward Host role">👑 Host</button>
                      <button type="button" class="chat-pop-btn danger" data-kick-call-user="${escapeHtml(p.userId)}" title="Kick from Alur Dom">🥾 Kick</button>
                    </div>`
                  : ''
              }
            </div>
          `;
        })
        .join('');

      // Attach live MediaStreams to <video> elements
      entries.forEach((p) => {
        const videoEl = tilesGrid.querySelector(`[data-tile-video="${p.userId}"]`);
        if (!videoEl) return;
        if (p.userId === currentUser.id) {
          if (currentVideoTrack) {
            videoEl.srcObject = new MediaStream([currentVideoTrack]);
          } else {
            videoEl.srcObject = null;
          }
        } else {
          const rem = remoteStreams.get(p.userId);
          if (rem) {
            videoEl.srcObject = rem;
          }
        }
      });
    }

    async function negotiateWithPeer(remoteUid, isInitiator = false) {
      const pc = peerConnections.get(remoteUid);
      if (!pc || !callChannel) return;
      if (!isInitiator) return;

      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        callChannel.send({
          type: 'broadcast',
          event: 'webrtc-signal',
          payload: {
            from: currentUser.id,
            to: remoteUid,
            sdp: pc.localDescription
          }
        });
      } catch (_) {}
    }

    function ensurePeerConnection(remoteUid) {
      if (peerConnections.has(remoteUid)) return peerConnections.get(remoteUid);

      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      pc._remoteUid = remoteUid;

      if (localAudioStream) {
        localAudioStream.getAudioTracks().forEach((track) => {
          pc.addTrack(track, localAudioStream);
        });
      }
      if (currentVideoTrack) {
        const stream = new MediaStream([
          currentVideoTrack,
          ...(localAudioStream ? localAudioStream.getAudioTracks() : [])
        ]);
        pc.addTrack(currentVideoTrack, stream);
      }

      pc.onicecandidate = (ev) => {
        if (ev.candidate && callChannel) {
          callChannel.send({
            type: 'broadcast',
            event: 'webrtc-signal',
            payload: {
              from: currentUser.id,
              to: remoteUid,
              candidate: ev.candidate
            }
          });
        }
      };

      pc.ontrack = (ev) => {
        const stream = ev.streams?.[0] || new MediaStream([ev.track]);
        remoteStreams.set(remoteUid, stream);
        renderCallTiles();
      };

      peerConnections.set(remoteUid, pc);
      return pc;
    }

    function broadcastPresenceTrack() {
      if (!callChannel || !inCall) return;
      callChannel
        .track({
          userId: currentUser.id,
          username: currentUser.username,
          avatarUrl: currentUser.userImageUrl || null,
          joinedAt: participantsMap.get(currentUser.id)?.joinedAt || Date.now(),
          micOn: micEnabled,
          videoMode,
          claimedHost: hostUserId === currentUser.id
        })
        .catch(() => {});
    }

    function syncBannerFromPresenceState(stateObj) {
      const activeList = [];
      Object.keys(stateObj || {}).forEach((uid) => {
        const arr = stateObj[uid];
        if (Array.isArray(arr) && arr.length > 0) {
          activeList.push(arr[0]);
        }
      });

      if (!liveBanner) return;
      if (activeList.length === 0 || watchedBoxId !== activeCallBoxId && !watchedBoxId) {
        liveBanner.hidden = activeList.length === 0;
      }
      if (activeList.length > 0) {
        liveBanner.hidden = false;
        const names = activeList.map((a) => a.username || 'Chef').slice(0, 3).join(', ');
        liveBannerTitle.textContent = `🍳 Alur Dom is sizzling! (${activeList.length} in call)`;
        liveBannerSub.textContent = `Cooking live: ${names}`;
        joinBannerBtn.textContent = inCall ? '🍳 In Call' : '🍳 Join Alur Dom';
      } else {
        liveBanner.hidden = true;
      }
    }

    function syncCallParticipantsFromChannel(channel) {
      const state = channel.presenceState() || {};
      const nextMap = new Map();
      let explicitHost = null;
      let earliestUser = null;
      let earliestTs = Infinity;

      Object.keys(state).forEach((uid) => {
        const info = state[uid]?.[0];
        if (!info) return;
        nextMap.set(uid, info);
        if (info.claimedHost) explicitHost = uid;
        if ((info.joinedAt || Infinity) < earliestTs) {
          earliestTs = info.joinedAt || Date.now();
          earliestUser = uid;
        }
      });

      participantsMap = nextMap;
      if (explicitHost && nextMap.has(explicitHost)) {
        hostUserId = explicitHost;
      } else if (!hostUserId || !nextMap.has(hostUserId)) {
        hostUserId = earliestUser || currentUser.id;
      }

      syncBannerFromPresenceState(state);

      if (!inCall) return;

      // Clean up disconnected peers
      for (const [uid, pc] of peerConnections.entries()) {
        if (!nextMap.has(uid)) {
          pc.close();
          peerConnections.delete(uid);
          remoteStreams.delete(uid);
        }
      }

      // Connect to newly joined peers deterministically
      nextMap.forEach((_, uid) => {
        if (uid === currentUser.id) return;
        const isNew = !peerConnections.has(uid);
        const pc = ensurePeerConnection(uid);
        if (isNew && currentUser.id < uid) {
          negotiateWithPeer(uid, true);
        }
      });

      syncControlButtons();
      renderCallTiles();
    }

    async function joinAlurDomCall(boxId) {
      if (!boxId || !supabaseClient) return;
      if (inCall && activeCallBoxId === boxId) {
        callOverlay.hidden = false;
        callOverlay.classList.remove('is-minimized');
        return;
      }
      if (inCall) {
        leaveAlurDomCall();
      }

      try {
        localAudioStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      } catch (_) {
        // Allow joining in listen/text-fallback mode even if mic is unavailable on desktop test rig
        localAudioStream = null;
        micEnabled = false;
        showToast('Joined Alur Dom without microphone (mic unavailable or muted).');
      }

      activeCallBoxId = boxId;
      inCall = true;
      videoMode = 'off';
      const box = getBoxById(boxId);
      if (roomTitleEl) roomTitleEl.textContent = `Alur Dom · ${box?.name || 'Box'}`;

      if (watchChannel && watchedBoxId === boxId) {
        callChannel = watchChannel;
      } else {
        if (callChannel) supabaseClient.removeChannel(callChannel);
        callChannel = subscribeBoxCallChannel(boxId);
      }

      const existingCount = Object.keys(callChannel.presenceState() || {}).length;
      if (existingCount === 0) {
        hostUserId = currentUser.id;
      }

      const joinedAt = Date.now();
      participantsMap.set(currentUser.id, {
        userId: currentUser.id,
        username: currentUser.username,
        avatarUrl: currentUser.userImageUrl,
        joinedAt,
        micOn: micEnabled,
        videoMode: 'off',
        claimedHost: hostUserId === currentUser.id
      });

      await callChannel
        .track({
          userId: currentUser.id,
          username: currentUser.username,
          avatarUrl: currentUser.userImageUrl || null,
          joinedAt,
          micOn: micEnabled,
          videoMode: 'off',
          claimedHost: hostUserId === currentUser.id
        })
        .catch(() => {});

      callOverlay.hidden = false;
      callOverlay.classList.remove('is-minimized');
      syncControlButtons();
      renderCallTiles();
      trackBakshoAnalytics?.('alur_dom_call', 'feed.html', currentUser.id);
      showToast('🍳 Alur Dom is sizzling! You are live in the call.');
    }

    function leaveAlurDomCall(silent = false) {
      if (!inCall) return;
      inCall = false;

      stopLocalVideoSource();
      if (localAudioStream) {
        localAudioStream.getTracks().forEach((t) => t.stop());
        localAudioStream = null;
      }

      for (const [, pc] of peerConnections.entries()) {
        pc.close();
      }
      peerConnections.clear();
      remoteStreams.clear();

      if (callChannel) {
        callChannel.untrack().catch(() => {});
      }

      activeCallBoxId = null;
      videoMode = 'off';
      micEnabled = true;
      callOverlay.hidden = true;
      if (!silent) showToast('Left Alur Dom call.');
    }

    function subscribeBoxCallChannel(boxId) {
      const ch = supabaseClient.channel(`v2-alur-dom-${boxId}`, {
        config: { presence: { key: currentUser.id } }
      });

      ch.on('presence', { event: 'sync' }, () => syncCallParticipantsFromChannel(ch))
        .on('presence', { event: 'join' }, () => syncCallParticipantsFromChannel(ch))
        .on('presence', { event: 'leave' }, () => syncCallParticipantsFromChannel(ch))
        .on('broadcast', { event: 'webrtc-signal' }, async ({ payload }) => {
          if (!inCall || !payload || payload.to !== currentUser.id) return;
          const pc = ensurePeerConnection(payload.from);
          try {
            if (payload.sdp) {
              await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
              if (payload.sdp.type === 'offer') {
                const ans = await pc.createAnswer();
                await pc.setLocalDescription(ans);
                ch.send({
                  type: 'broadcast',
                  event: 'webrtc-signal',
                  payload: { from: currentUser.id, to: payload.from, sdp: pc.localDescription }
                });
              }
            } else if (payload.candidate) {
              await pc.addIceCandidate(new RTCIceCandidate(payload.candidate));
            }
          } catch (_) {}
        })
        .on('broadcast', { event: 'host-transfer' }, ({ payload }) => {
          if (!payload?.newHostId) return;
          hostUserId = payload.newHostId;
          syncControlButtons();
          renderCallTiles();
          if (hostUserId === currentUser.id) {
            broadcastPresenceTrack();
            showToast('👑 You are now the Host of Alur Dom!');
          }
        })
        .on('broadcast', { event: 'host-kick' }, ({ payload }) => {
          if (payload?.targetUserId === currentUser.id && inCall) {
            leaveAlurDomCall(true);
            showToast('🥾 You were removed from Alur Dom by the Host.');
          }
        })
        .subscribe();

      return ch;
    }

    function watchBox(boxId) {
      watchedBoxId = boxId;
      if (!boxId || !supabaseClient) {
        if (liveBanner) liveBanner.hidden = true;
        return;
      }

      if (inCall && activeCallBoxId === boxId && callChannel) {
        watchChannel = callChannel;
        syncBannerFromPresenceState(callChannel.presenceState());
        return;
      }

      if (watchChannel && watchChannel !== callChannel) {
        supabaseClient.removeChannel(watchChannel);
      }
      watchChannel = subscribeBoxCallChannel(boxId);
    }

    let pendingConfirmBoxId = null;
    function promptStart(boxId) {
      if (!boxId) return;
      if (inCall && activeCallBoxId === boxId) {
        callOverlay.hidden = false;
        callOverlay.classList.remove('is-minimized');
        return;
      }
      pendingConfirmBoxId = boxId;
      confirmDialog?.showModal();
    }

    confirmStartBtn?.addEventListener('click', async () => {
      confirmDialog?.close();
      if (pendingConfirmBoxId) {
        await joinAlurDomCall(pendingConfirmBoxId);
      }
    });

    joinBannerBtn?.addEventListener('click', () => {
      if (watchedBoxId) {
        promptStart(watchedBoxId);
      }
    });

    minimizeBtn?.addEventListener('click', () => {
      const min = callOverlay.classList.toggle('is-minimized');
      minimizeBtn.textContent = min ? '🗖 Expand' : '🗕 Minimize';
    });

    fullscreenBtn?.addEventListener('click', () => {
      const expanded = callOverlay.classList.toggle('is-fullscreen');
      callOverlay.classList.remove('is-minimized');
      fullscreenBtn.textContent = expanded ? '⤢ Exit full screen' : '⛶ Full screen';
      minimizeBtn.textContent = '🗕 Minimize';
    });

    micBtn?.addEventListener('click', () => {
      if (!localAudioStream) {
        showToast('No microphone detected on this device.');
        return;
      }
      micEnabled = !micEnabled;
      localAudioStream.getAudioTracks().forEach((t) => {
        t.enabled = micEnabled;
      });
      syncControlButtons();
      broadcastPresenceTrack();
      renderCallTiles();
    });

    [camOffBtn, camFrontBtn, camBackBtn, camDualBtn].forEach((btn) => {
      btn?.addEventListener('click', () => {
        setCameraOrScreenMode(btn.dataset.camMode || 'off');
      });
    });

    screenBtn?.addEventListener('click', () => {
      setCameraOrScreenMode('screen');
    });

    hangupBtn?.addEventListener('click', () => {
      leaveAlurDomCall(false);
    });

    tilesGrid?.addEventListener('click', (e) => {
      if (hostUserId !== currentUser.id || !callChannel) return;

      const fwdBtn = e.target.closest('[data-forward-host]');
      if (fwdBtn) {
        const nextHost = fwdBtn.dataset.forwardHost;
        hostUserId = nextHost;
        broadcastPresenceTrack();
        callChannel.send({
          type: 'broadcast',
          event: 'host-transfer',
          payload: { newHostId: nextHost }
        });
        syncControlButtons();
        renderCallTiles();
        showToast('👑 Forwarded Alur Dom Host crown!');
        return;
      }

      const kickBtn = e.target.closest('[data-kick-call-user]');
      if (kickBtn) {
        const targetUid = kickBtn.dataset.kickCallUser;
        callChannel.send({
          type: 'broadcast',
          event: 'host-kick',
          payload: { targetUserId: targetUid }
        });
        showToast('🥾 Removed member from Alur Dom.');
      }
    });

    return {
      watchBox,
      promptStart,
      cleanup() {
        leaveAlurDomCall(true);
        if (watchChannel && supabaseClient) {
          supabaseClient.removeChannel(watchChannel);
          watchChannel = null;
        }
      }
    };
  };
})();
