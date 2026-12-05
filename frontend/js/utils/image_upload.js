// Direct Browser Image Security Gate, Interactive Focus-Point & Framing Editor, Client-Side Compression, & Upload

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_RAW_FILE_BYTES = 8 * 1024 * 1024;  // Security Gate: 8 MB max raw file
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;    // 5 MB bucket limit
const MAX_SOURCE_DIMENSION = 7000;           // Security Gate: block decompression bombs
const MAX_SOURCE_MEGAPIXELS = 28 * 1000000;  // 28 MP max
const MAX_IMAGE_DIMENSION = 1600;

function validateImageFile(file) {
  if (!file) return null;
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Security Gate: Only valid JPG, PNG, WebP, or GIF images are allowed.');
  }
  if (file.size <= 0) {
    throw new Error('Security Gate: Selected image file is empty.');
  }
  if (file.size > MAX_RAW_FILE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    throw new Error(`Security Gate: Image is too large (${sizeMb} MB). Maximum allowed size is 8 MB.`);
  }
  return true;
}

async function verifyImageMagicBytes(file) {
  validateImageFile(file);
  const slice = await file.slice(0, 12).arrayBuffer();
  const bytes = new Uint8Array(slice);
  if (bytes.length < 4) {
    throw new Error('Security Gate: Corrupted or truncated image file blocked.');
  }

  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng =
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  const isGif =
    bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38;
  const isWebp =
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50;

  if (!isJpeg && !isPng && !isGif && !isWebp) {
    throw new Error(
      'Security Gate: File signature does not match a genuine JPG, PNG, WebP, or GIF image.'
    );
  }
  return true;
}

function loadImageElement(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      if (
        img.naturalWidth > MAX_SOURCE_DIMENSION ||
        img.naturalHeight > MAX_SOURCE_DIMENSION ||
        img.naturalWidth * img.naturalHeight > MAX_SOURCE_MEGAPIXELS
      ) {
        reject(
          new Error(
            `Security Gate: Image dimensions (${img.naturalWidth}×${img.naturalHeight}) exceed the safe 7000px / 28MP limit.`
          )
        );
        return;
      }
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Security Gate: Could not decode the selected image file.'));
    };
    img.src = objectUrl;
  });
}

function isImageAspectUneasy(width, height, mode = 'post') {
  if (!width || !height) return false;
  const ratio = width / height;
  if (mode === 'avatar') {
    return ratio < 0.86 || ratio > 1.16;
  }
  // Post feed card frame max-height is 460px (~4:3 to 16:9 sweet spot)
  return ratio < 0.78 || ratio > 1.9;
}

// Interactive Focus-Point & Framing Modal (works on Register, Edit Profile, Home & Box Composers)
function ensureFocusEditorDialog() {
  let dlg = document.getElementById('baksho-focus-editor-dialog');
  if (dlg) return dlg;

  dlg = document.createElement('dialog');
  dlg.id = 'baksho-focus-editor-dialog';
  dlg.className = 'app-dialog focus-editor-modal';
  dlg.innerHTML = `
    <div class="dialog-heading" style="margin-bottom:12px;">
      <div>
        <span class="eyebrow">FRAME &amp; FOCUS POINT</span>
        <h2 id="focus-editor-title">Adjust Photo Framing</h2>
      </div>
      <button type="button" class="dialog-close" id="focus-editor-cancel-x" aria-label="Close">✕</button>
    </div>
    <p id="focus-editor-hint" style="margin:0 0 12px;color:var(--text-muted);font-size:12.5px;line-height:1.45;">
      Drag the photo to position the focus spot right inside the frame, or zoom &amp; rotate below.
    </p>
    <div class="focus-stage-wrap">
      <div id="focus-stage-viewport" class="focus-stage-viewport is-post">
        <img id="focus-stage-img" alt="Framing preview" draggable="false">
        <div class="focus-stage-crosshair" aria-hidden="true"></div>
      </div>
    </div>
    <div class="focus-controls-bar">
      <label style="display:flex;align-items:center;gap:8px;flex:1;min-width:150px;font-size:12px;font-weight:700;">
        <span>🔍 Zoom</span>
        <input type="range" id="focus-zoom-range" min="100" max="300" value="100" style="flex:1;">
        <span id="focus-zoom-label" style="min-width:36px;text-align:right;">1.0×</span>
      </label>
      <div style="display:flex;gap:6px;">
        <button type="button" class="post-action" id="focus-rot-left-btn" title="Rotate -90°">↺ -90°</button>
        <button type="button" class="post-action" id="focus-rot-right-btn" title="Rotate +90°">↻ +90°</button>
        <button type="button" class="post-action" id="focus-reset-btn">Reset</button>
      </div>
    </div>
    <div class="focus-position-controls">
      <label>↔ Horizontal <input type="range" id="focus-x-range" min="0" max="100" value="50"><span id="focus-x-label">50%</span></label>
      <label>↕ Vertical <input type="range" id="focus-y-range" min="0" max="100" value="50"><span id="focus-y-label">50%</span></label>
    </div>
    <div class="dialog-actions" style="margin-top:14px;">
      <button type="button" class="button button-outline" id="focus-keep-original-btn">Use As-Is</button>
      <button type="button" class="button button-dark" id="focus-apply-btn">Apply Focus Frame</button>
    </div>
  `;
  document.body.appendChild(dlg);
  return dlg;
}

async function openImageFocusEditor(file, options = {}) {
  const { mode = 'post', forceOpen = false } = options;
  await verifyImageMagicBytes(file);
  if (file.type === 'image/gif') {
    return { file, focus: { x: 50, y: 50, zoom: 1 }, edited: false };
  }

  const img = await loadImageElement(file);
  const uneasy = isImageAspectUneasy(img.naturalWidth, img.naturalHeight, mode);
  if (!forceOpen && !uneasy) {
    return { file, focus: { x: 50, y: 50, zoom: 1 }, edited: false };
  }

  const dlg = ensureFocusEditorDialog();
  const viewport = dlg.querySelector('#focus-stage-viewport');
  const stageImg = dlg.querySelector('#focus-stage-img');
  const zoomRange = dlg.querySelector('#focus-zoom-range');
  const zoomLabel = dlg.querySelector('#focus-zoom-label');
  const focusXRange = dlg.querySelector('#focus-x-range');
  const focusYRange = dlg.querySelector('#focus-y-range');
  const focusXLabel = dlg.querySelector('#focus-x-label');
  const focusYLabel = dlg.querySelector('#focus-y-label');
  const titleEl = dlg.querySelector('#focus-editor-title');
  const hintEl = dlg.querySelector('#focus-editor-hint');

  titleEl.textContent = mode === 'avatar' ? 'Position Profile Photo' : 'Settle Post Image Focus';
  hintEl.textContent = uneasy
    ? 'This photo is taller or wider than the frame — drag to pick the exact spot you want centered!'
    : 'Drag to adjust the focus spot, zoom, or rotate.';

  viewport.className = `focus-stage-viewport ${mode === 'avatar' ? 'is-avatar' : 'is-post'}`;

  const previewUrl = URL.createObjectURL(file);
  stageImg.src = previewUrl;

  let focusX = 50; // 0..100%
  let focusY = 50; // 0..100%
  let zoom = 1;
  let rotateDeg = 0;

  function syncPreview() {
    zoomLabel.textContent = `${zoom.toFixed(1)}×`;
    focusXRange.value = String(Math.round(focusX));
    focusYRange.value = String(Math.round(focusY));
    focusXLabel.textContent = `${Math.round(focusX)}%`;
    focusYLabel.textContent = `${Math.round(focusY)}%`;

    // Pan the image element itself, not only object-position. This gives portrait
    // and landscape photos a real vertical and horizontal crop range.
    const rect = viewport.getBoundingClientRect();
    const maxShiftX = Math.max(0, (rect.width * (zoom - 1)) / 2);
    const maxShiftY = Math.max(0, (rect.height * (zoom - 1)) / 2);
    const shiftX = ((50 - focusX) / 50) * maxShiftX;
    const shiftY = ((50 - focusY) / 50) * maxShiftY;
    stageImg.style.objectPosition = '50% 50%';
    stageImg.style.transform = `translate(${shiftX}px, ${shiftY}px) rotate(${rotateDeg}deg) scale(${zoom})`;
  }

  zoomRange.value = '100';
  syncPreview();

  return new Promise((resolve) => {
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (e) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      viewport.setPointerCapture?.(e.pointerId);
    };

    const onPointerMove = (e) => {
      if (!dragging) return;
      const rect = viewport.getBoundingClientRect();
      const dxPct = ((e.clientX - lastX) / Math.max(1, rect.width)) * 100;
      const dyPct = ((e.clientY - lastY) / Math.max(1, rect.height)) * 100;
      lastX = e.clientX;
      lastY = e.clientY;
      if (zoom <= 1.001 && (Math.abs(dxPct) > 0.01 || Math.abs(dyPct) > 0.01)) {
        zoom = 1.25;
        zoomRange.value = '125';
      }
      focusX = Math.min(100, Math.max(0, focusX - dxPct * 1.35));
      focusY = Math.min(100, Math.max(0, focusY - dyPct * 1.35));
      syncPreview();
    };

    const onPointerUp = () => {
      dragging = false;
    };

    const onZoom = () => {
      zoom = Math.max(1, Math.min(3, Number(zoomRange.value) / 100));
      syncPreview();
    };
    const onFocusX = () => {
      focusX = Math.min(100, Math.max(0, Number(focusXRange.value)));
      if (Math.abs(focusX - 50) > 0.5 && zoom <= 1.001) {
        zoom = 1.25;
        zoomRange.value = '125';
      }
      syncPreview();
    };
    const onFocusY = () => {
      focusY = Math.min(100, Math.max(0, Number(focusYRange.value)));
      if (Math.abs(focusY - 50) > 0.5 && zoom <= 1.001) {
        zoom = 1.25;
        zoomRange.value = '125';
      }
      syncPreview();
    };

    const onRotLeft = () => {
      rotateDeg = (rotateDeg - 90 + 360) % 360;
      syncPreview();
    };
    const onRotRight = () => {
      rotateDeg = (rotateDeg + 90) % 360;
      syncPreview();
    };
    const onReset = () => {
      focusX = 50;
      focusY = 50;
      zoom = 1;
      rotateDeg = 0;
      zoomRange.value = '100';
      syncPreview();
    };

    const cleanup = () => {
      viewport.removeEventListener('pointerdown', onPointerDown);
      viewport.removeEventListener('pointermove', onPointerMove);
      viewport.removeEventListener('pointerup', onPointerUp);
      viewport.removeEventListener('pointercancel', onPointerUp);
      zoomRange.removeEventListener('input', onZoom);
      focusXRange.removeEventListener('input', onFocusX);
      focusYRange.removeEventListener('input', onFocusY);
      dlg.querySelector('#focus-rot-left-btn').removeEventListener('click', onRotLeft);
      dlg.querySelector('#focus-rot-right-btn').removeEventListener('click', onRotRight);
      dlg.querySelector('#focus-reset-btn').removeEventListener('click', onReset);
      dlg.querySelector('#focus-keep-original-btn').removeEventListener('click', onKeepOriginal);
      dlg.querySelector('#focus-cancel-x')?.removeEventListener('click', onKeepOriginal);
      dlg.querySelector('#focus-editor-cancel-x')?.removeEventListener('click', onKeepOriginal);
      dlg.querySelector('#focus-apply-btn').removeEventListener('click', onApply);
      URL.revokeObjectURL(previewUrl);
      if (dlg.open) dlg.close();
      dlg.removeAttribute('open');
    };

    const onKeepOriginal = () => {
      cleanup();
      resolve({ file, focus: { x: 50, y: 50, zoom: 1 }, edited: false });
    };

    const onApply = async () => {
      try {
        // Bake rotation / avatar crop onto canvas so the framed spot looks crisp everywhere
        const outW = mode === 'avatar' ? 512 : rotateDeg % 180 !== 0 ? img.naturalHeight : img.naturalWidth;
        const outH = mode === 'avatar' ? 512 : rotateDeg % 180 !== 0 ? img.naturalWidth : img.naturalHeight;
        const scaleCap = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(outW, outH));
        const finalW = Math.max(1, Math.round(outW * scaleCap));
        const finalH = Math.max(1, Math.round(outH * scaleCap));

        if (mode === 'avatar' || rotateDeg !== 0 || zoom > 1.02) {
          const canvas = document.createElement('canvas');
          const targetW = mode === 'avatar' ? 512 : finalW;
          const targetH = mode === 'avatar' ? 512 : finalH;
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');

          const rotSwap = rotateDeg % 180 !== 0;
          const srcEffW = rotSwap ? img.naturalHeight : img.naturalWidth;
          const srcEffH = rotSwap ? img.naturalWidth : img.naturalHeight;

          const coverScale = Math.max(targetW / srcEffW, targetH / srcEffH) * zoom;
          const drawW = img.naturalWidth * coverScale;
          const drawH = img.naturalHeight * coverScale;
          const effDrawW = rotSwap ? drawH : drawW;
          const effDrawH = rotSwap ? drawW : drawH;

          const overflowX = Math.max(0, effDrawW - targetW);
          const overflowY = Math.max(0, effDrawH - targetH);
          const shiftX = (0.5 - focusX / 100) * overflowX;
          const shiftY = (0.5 - focusY / 100) * overflowY;

          ctx.save();
          ctx.translate(targetW / 2 + shiftX, targetH / 2 + shiftY);
          ctx.rotate((rotateDeg * Math.PI) / 180);
          ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
          ctx.restore();

          const blob = await new Promise((resBlob) => canvas.toBlob(resBlob, 'image/jpeg', 0.9));
          if (blob) {
            const framedFile = new File(
              [blob],
              file.name.replace(/\.[^.]+$/, '') + '-framed.jpg',
              { type: 'image/jpeg' }
            );
            cleanup();
            resolve({
              file: framedFile,
              focus: { x: Math.round(focusX), y: Math.round(focusY), zoom: 1 },
              edited: true
            });
            return;
          }
        }

        cleanup();
        resolve({
          file,
          focus: { x: Math.round(focusX), y: Math.round(focusY), zoom: Number(zoom.toFixed(2)) },
          edited: true
        });
      } catch (_) {
        cleanup();
        resolve({ file, focus: { x: Math.round(focusX), y: Math.round(focusY), zoom: 1 }, edited: false });
      }
    };

    viewport.addEventListener('pointerdown', onPointerDown);
    viewport.addEventListener('pointermove', onPointerMove);
    viewport.addEventListener('pointerup', onPointerUp);
    viewport.addEventListener('pointercancel', onPointerUp);
    zoomRange.addEventListener('input', onZoom);
    focusXRange.addEventListener('input', onFocusX);
    focusYRange.addEventListener('input', onFocusY);
    dlg.querySelector('#focus-rot-left-btn').addEventListener('click', onRotLeft);
    dlg.querySelector('#focus-rot-right-btn').addEventListener('click', onRotRight);
    dlg.querySelector('#focus-reset-btn').addEventListener('click', onReset);
    dlg.querySelector('#focus-keep-original-btn').addEventListener('click', onKeepOriginal);
    dlg.querySelector('#focus-editor-cancel-x')?.addEventListener('click', onKeepOriginal);
    dlg.querySelector('#focus-apply-btn').addEventListener('click', onApply);

    try {
      dlg.showModal();
    } catch (_) {
      dlg.setAttribute('open', '');
    }
  });
}

async function optimizeImageForUpload(file) {
  await verifyImageMagicBytes(file);

  if (file.type === 'image/gif') {
    if (file.size > MAX_UPLOAD_BYTES) {
      throw new Error('Security Gate: Animated GIFs must be 5 MB or smaller.');
    }
    return { blob: file, contentType: 'image/gif', ext: 'gif' };
  }

  const img = await loadImageElement(file);
  if (file.size <= 1.4 * 1024 * 1024 && img.naturalWidth <= MAX_IMAGE_DIMENSION && img.naturalHeight <= MAX_IMAGE_DIMENSION) {
    const extMap = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
    return { blob: file, contentType: file.type, ext: extMap[file.type] || 'jpg' };
  }

  let width = img.naturalWidth;
  let height = img.naturalHeight;

  if (width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION) {
    const ratio = Math.min(MAX_IMAGE_DIMENSION / width, MAX_IMAGE_DIMENSION / height);
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, width, height);

  const outputType = file.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
  const ext = outputType === 'image/webp' ? 'webp' : 'jpg';

  const compressedBlob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to process image for upload.'))),
      outputType,
      0.86
    );
  });

  if (compressedBlob.size > MAX_UPLOAD_BYTES) {
    throw new Error('Security Gate: Image is still larger than 5 MB after compression. Try a smaller photo.');
  }

  return { blob: compressedBlob, contentType: outputType, ext };
}

async function uploadImageToBaksho(file, userId, prefix = 'potato') {
  if (!file) return null;
  const client = ensureSupabaseReady();
  if (!userId) {
    throw new Error('You must be signed in to upload images.');
  }

  const bucketName = supabaseConfig?.bucket || 'alur-baksho-v2-media';
  const { blob, contentType, ext } = await optimizeImageForUpload(file);
  const randomSuffix = Math.random().toString(36).slice(2, 9);
  const storagePath = `${userId}/${prefix}-${Date.now()}-${randomSuffix}.${ext}`;

  const { error: uploadError } = await client.storage
    .from(bucketName)
    .upload(storagePath, blob, {
      contentType,
      cacheControl: '3600',
      upsert: false
    });

  if (uploadError) {
    throw new Error(uploadError.message || 'Could not upload image to storage.');
  }

  const { data } = client.storage.from(bucketName).getPublicUrl(storagePath);
  if (!data?.publicUrl) {
    throw new Error('Image uploaded, but public URL could not be generated.');
  }

  return data.publicUrl;
}

window.validateImageFile = validateImageFile;
window.verifyImageMagicBytes = verifyImageMagicBytes;
window.isImageAspectUneasy = isImageAspectUneasy;
window.openImageFocusEditor = openImageFocusEditor;
window.uploadImageToBaksho = uploadImageToBaksho;
