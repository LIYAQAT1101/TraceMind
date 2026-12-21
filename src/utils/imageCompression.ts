import type { UploadedImage } from '../types';

export const MAX_IMAGE_DIMENSION = 1280;
export const DEFAULT_JPEG_QUALITY = 0.8;
export const MAX_COMPRESSED_BYTES = 4 * 1024 * 1024; // 4 MB safety limit after compression

export interface ResizedDimensions {
  width: number;
  height: number;
}

/**
 * Computes aspect-ratio-preserving dimensions bounded by maxDimension
 * without upscaling smaller images.
 */
export function computeResizedDimensions(
  width: number,
  height: number,
  maxDimension: number = MAX_IMAGE_DIMENSION,
): ResizedDimensions {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error('Image dimensions are invalid.');
  }
  const safeMax = Math.max(1, Math.round(maxDimension));
  const longestSide = Math.max(width, height);
  if (longestSide <= safeMax) {
    return {
      width: Math.max(1, Math.round(width)),
      height: Math.max(1, Math.round(height)),
    };
  }
  const scale = safeMax / longestSide;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/**
 * Estimates the decoded byte length of a raw base64 string.
 */
export function estimateBase64Bytes(base64: string): number {
  const cleaned = base64.trim();
  if (!cleaned) return 0;
  let padding = 0;
  if (cleaned.endsWith('==')) padding = 2;
  else if (cleaned.endsWith('=')) padding = 1;
  return Math.max(0, Math.floor((cleaned.length * 3) / 4) - padding);
}

/**
 * Normalizes an uploaded filename to a .jpg extension to match JPEG output.
 */
export function toJpegFilename(originalName: string): string {
  const trimmed = originalName.trim();
  if (!trimmed) return 'photo.jpg';
  const withoutExt = trimmed.replace(/\.(png|jpe?g|webp)$/i, '');
  return `${withoutExt || 'photo'}.jpg`;
}

function loadImageElement(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read that image. Please try another file.'));
    };
    img.src = objectUrl;
  });
}

/**
 * Resizes and compresses an uploaded image to JPEG using an HTML5 Canvas
 * before enforcing the post-compression size limit.
 */
export async function compressImageToJpeg(
  file: File,
  options: {
    maxDimension?: number;
    quality?: number;
    maxBytes?: number;
  } = {},
): Promise<UploadedImage> {
  const maxDimension = options.maxDimension ?? MAX_IMAGE_DIMENSION;
  const quality = options.quality ?? DEFAULT_JPEG_QUALITY;
  const maxBytes = options.maxBytes ?? MAX_COMPRESSED_BYTES;

  const img = await loadImageElement(file);
  const naturalWidth = img.naturalWidth || img.width;
  const naturalHeight = img.naturalHeight || img.height;
  const { width, height } = computeResizedDimensions(naturalWidth, naturalHeight, maxDimension);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not optimize that image in this browser. Please try another photo.');
  }

  // Fill white so transparent PNG/WebP drawings remain legible in JPEG output.
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  let base64 = dataUrl.split(',')[1] ?? '';
  let sizeBytes = estimateBase64Bytes(base64);

  if (sizeBytes > maxBytes) {
    const fallbackDims = computeResizedDimensions(naturalWidth, naturalHeight, Math.min(maxDimension, 1024));
    canvas.width = fallbackDims.width;
    canvas.height = fallbackDims.height;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, fallbackDims.width, fallbackDims.height);
    ctx.drawImage(img, 0, 0, fallbackDims.width, fallbackDims.height);
    const fallbackQuality = Math.min(quality, 0.65);
    dataUrl = canvas.toDataURL('image/jpeg', fallbackQuality);
    base64 = dataUrl.split(',')[1] ?? '';
    sizeBytes = estimateBase64Bytes(base64);
  }

  if (!base64) {
    throw new Error('Could not read that image. Please try another file.');
  }

  if (sizeBytes > maxBytes) {
    throw new Error('Photo must be under 4 MB after compression. Try taking a closer crop.');
  }

  return {
    dataUrl,
    base64,
    mimeType: 'image/jpeg',
    name: toJpegFilename(file.name),
    sizeBytes,
  };
}
