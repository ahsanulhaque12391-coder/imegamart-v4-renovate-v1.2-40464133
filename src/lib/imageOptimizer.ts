import imageCompression from 'browser-image-compression';

export interface OptimizeOptions {
  /** Max width in pixels (default: 1200) */
  maxWidth?: number;
  /** Max height in pixels (default: undefined — free) */
  maxHeight?: number;
  /** Target aspect ratio width (default: undefined) */
  targetRatioW?: number;
  /** Target aspect ratio height (default: undefined) */
  targetRatioH?: number;
  /** Max file size in MB (default: 0.5) */
  maxSizeMB?: number;
  /** Convert to WebP if supported (default: true) */
  useWebP?: boolean;
  /** Quality 0-1 (default: 0.8) */
  quality?: number;
}

const DEFAULT_OPTIONS: Required<OptimizeOptions> = {
  maxWidth: 1200,
  maxHeight: 1500,
  targetRatioW: 4,
  targetRatioH: 5,
  maxSizeMB: 1.0,
  useWebP: true,
  quality: 0.92,
};

/**
 * Check if browser supports WebP encoding
 */
function supportsWebP(): boolean {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    return canvas.toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    return false;
  }
}

/**
 * Convert a File/Blob to WebP using canvas
 */
async function convertToWebP(file: File | Blob, quality: number, targetW?: number, targetH?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const finalW = targetW || img.naturalWidth;
      const finalH = targetH || img.naturalHeight;
      canvas.width = finalW;
      canvas.height = finalH;
      const ctx = canvas.getContext('2d');
      if (!ctx) { resolve(file); return; }
      // Center-crop to target dimensions
      const srcRatio = img.naturalWidth / img.naturalHeight;
      const dstRatio = finalW / finalH;
      let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
      if (srcRatio > dstRatio) {
        sw = Math.round(img.naturalHeight * dstRatio);
        sx = Math.round((img.naturalWidth - sw) / 2);
      } else if (srcRatio < dstRatio) {
        sh = Math.round(img.naturalWidth / dstRatio);
        sy = Math.round((img.naturalHeight - sh) / 2);
      }
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, finalW, finalH);
      canvas.toBlob(
        (blob) => {
          URL.revokeObjectURL(url);
          resolve(blob || file);
        },
        'image/webp',
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image for WebP conversion'));
    };
    img.src = url;
  });
}

/**
 * Center-crop and resize image to exact target dimensions using canvas
 */
async function cropAndResize(file: File | Blob, targetW: number, targetH: number, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) { resolve(file); return; }

      const srcRatio = img.naturalWidth / img.naturalHeight;
      const dstRatio = targetW / targetH;
      let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
      if (srcRatio > dstRatio) {
        sw = Math.round(img.naturalHeight * dstRatio);
        sx = Math.round((img.naturalWidth - sw) / 2);
      } else {
        sh = Math.round(img.naturalWidth / dstRatio);
        sy = Math.round((img.naturalHeight - sh) / 2);
      }
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
      canvas.toBlob(
        (blob) => { URL.revokeObjectURL(url); resolve(blob || file); },
        'image/jpeg',
        quality
      );
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Failed to crop image')); };
    img.src = url;
  });
}

/**
 * Optimize an image file: compress + optionally convert to WebP.
 * Returns an object URL ready to use in <img> or <OptimizedImage>.
 */
export async function optimizeImage(
  file: File,
  options?: OptimizeOptions
): Promise<{ url: string; dataUrl: string; blob: Blob; fileName: string; originalSize: number; optimizedSize: number }> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const originalSize = file.size;

  // Step 1: Center-crop to target aspect ratio + resize
  let processedFile: File | Blob = file;
  if (opts.targetRatioW && opts.targetRatioH) {
    processedFile = await cropAndResize(file, opts.maxWidth, opts.maxHeight, opts.quality);
  }

  // Step 2: Compress with browser-image-compression
  const compressed = await imageCompression(file, {
    maxSizeMB: opts.maxSizeMB,
    maxWidthOrHeight: opts.maxWidth,
    useWebWorker: true,
    initialQuality: opts.quality,
  });

  // Step 3: Convert to WebP if supported and requested (with target dimensions)
  let finalBlob: Blob = compressed;
  let ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';

  if (opts.useWebP && supportsWebP() && !file.type.includes('webp')) {
    finalBlob = await convertToWebP(processedFile, opts.quality, opts.maxWidth, opts.maxHeight);
    ext = 'webp';
  } else if (opts.targetRatioW && opts.targetRatioH) {
    finalBlob = processedFile;
  }

  const baseName = file.name.replace(/\.[^/.]+$/, '');
  const fileName = `${baseName}.${ext}`;
  const url = URL.createObjectURL(finalBlob);
  const dataUrl = await blobToDataUrl(finalBlob);

  return {
    url,
    dataUrl,
    blob: finalBlob,
    fileName,
    originalSize,
    optimizedSize: finalBlob.size,
  };
}

/**
 * Convert a Blob to a persistent base64 data URL (survives page reload)
 */
function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Optimize multiple image files at once.
 */
export async function optimizeImages(
  files: File[],
  options?: OptimizeOptions
) {
  return Promise.all(files.map(f => optimizeImage(f, options)));
}

/**
 * Format bytes to human readable string
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
