export const MAX_WORK_PHOTOS = 2;
export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
const MAX_DIMENSION_PX = 1280;
const PRIMARY_QUALITY = 0.72;
const FALLBACK_QUALITY = 0.58;
const FALLBACK_THRESHOLD_BYTES = 350 * 1024;

export interface CompressedImageResult {
  base64DataUrl: string;
  fileName: string;
  originalKb: number;
  compressedKb: number;
  width: number;
  height: number;
}

export function validateWorkPhotoFile(file: Pick<File, 'type' | 'name'>): string | null {
  const mime = (file.type || '').toLowerCase();
  const name = (file.name || '').toLowerCase();

  if (mime.startsWith('video/') || /\.(mp4|mov|avi|mkv|webm|3gp|m4v)$/.test(name)) {
    return 'Photos only — videos are not supported.';
  }

  const validMime = (ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(mime);
  const validExt = /\.(jpe?g|png|webp)$/.test(name);
  if (!validMime && !validExt) {
    return 'Unsupported format. Please choose a JPEG, PNG, or WebP photo.';
  }

  return null;
}

export function calculateScaledDimensions(
  srcWidth: number,
  srcHeight: number,
  maxEdge = MAX_DIMENSION_PX,
): { width: number; height: number } {
  const safeW = Math.max(1, Math.round(srcWidth));
  const safeH = Math.max(1, Math.round(srcHeight));
  const longest = Math.max(safeW, safeH);
  if (longest <= maxEdge) {
    return { width: safeW, height: safeH };
  }
  const scale = maxEdge / longest;
  return {
    width: Math.max(1, Math.round(safeW * scale)),
    height: Math.max(1, Math.round(safeH * scale)),
  };
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  const b64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const padding = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((b64.length * 3) / 4) - padding);
}

function toJpegFileName(originalName: string): string {
  const base = originalName.replace(/\.[^.]+$/, '') || 'field-photo';
  return `${base}.jpg`;
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read the selected photo. Please try another image.'));
    };
    img.src = objectUrl;
  });
}

/**
 * Compresses a JPEG/PNG/WebP image client-side via HTML5 Canvas:
 * max 1280px longest edge, JPEG quality 0.72 (fallback 0.58 if still > 350 KB).
 */
export async function compressImageFile(file: File): Promise<CompressedImageResult> {
  const validationError = validateWorkPhotoFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const img = await loadImageElement(file);
  const { width, height } = calculateScaledDimensions(img.naturalWidth, img.naturalHeight);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image compression is unavailable in this browser.');
  }

  // Fill white backing before JPEG encoding so PNG transparency does not turn black
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  let dataUrl = canvas.toDataURL('image/jpeg', PRIMARY_QUALITY);
  let byteLength = estimateDataUrlBytes(dataUrl);

  if (byteLength > FALLBACK_THRESHOLD_BYTES) {
    dataUrl = canvas.toDataURL('image/jpeg', FALLBACK_QUALITY);
    byteLength = estimateDataUrlBytes(dataUrl);
  }

  return {
    base64DataUrl: dataUrl,
    fileName: toJpegFileName(file.name),
    originalKb: Math.max(1, Math.round(file.size / 1024)),
    compressedKb: Math.max(1, Math.round(byteLength / 1024)),
    width,
    height,
  };
}

export function formatKbLabel(kb: number): string {
  if (kb >= 1024) {
    return `${(kb / 1024).toFixed(1)} MB`;
  }
  return `${Math.round(kb)} KB`;
}
