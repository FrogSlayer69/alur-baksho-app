// Direct Browser Image Validation, Client-Side Compression, & Upload to `alur-baksho-v2-media`

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_RAW_FILE_BYTES = 10 * 1024 * 1024; // 10 MB before client resize
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;    // 5 MB bucket limit
const MAX_IMAGE_DIMENSION = 1600;

function validateImageFile(file) {
  if (!file) return null;
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Please choose a JPG, PNG, WebP, or GIF image.');
  }
  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error('Please choose an image smaller than 10 MB.');
  }
  return true;
}

function loadImageElement(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read the selected image file.'));
    };
    img.src = objectUrl;
  });
}

async function optimizeImageForUpload(file) {
  validateImageFile(file);

  if (file.type === 'image/gif') {
    if (file.size > MAX_UPLOAD_BYTES) {
      throw new Error('Animated GIFs must be 5 MB or smaller.');
    }
    return { blob: file, contentType: 'image/gif', ext: 'gif' };
  }

  if (file.size <= 1.4 * 1024 * 1024) {
    const extMap = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
    return { blob: file, contentType: file.type, ext: extMap[file.type] || 'jpg' };
  }

  const img = await loadImageElement(file);
  let { width, height } = img;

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
    throw new Error('Image is still larger than 5 MB after compression. Try a smaller photo.');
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
window.uploadImageToBaksho = uploadImageToBaksho;
