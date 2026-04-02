import imageCompression from 'browser-image-compression';

export interface OptimizeOptions {
  /** Max width in pixels (default: 1200) */
  maxWidth?: number;
  /** Max file size in MB (default: 0.5) */
  maxSizeMB?: number;
  /** Convert to WebP if supported (default: true) */
  useWebP?: boolean;
  /** Quality 0-1 (default: 0.8) */
  quality?: number;
}

const DEFAULT_OPTIONS: Required<OptimizeOptions> = {
  maxWidth: 1920,
  maxSizeMB: 1.5,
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
async function convertToWebP(file: File | Blob, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) { resolve(file); return; }
      ctx.drawImage(img, 0, 0);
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
 * Optimize an image file: compress + optionally convert to WebP.
 * Returns an object URL ready to use in <img> or <OptimizedImage>.
 */
export async function optimizeImage(
  file: File,
  options?: OptimizeOptions
): Promise<{ url: string; dataUrl: string; blob: Blob; fileName: string; originalSize: number; optimizedSize: number }> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const originalSize = file.size;

  // Step 1: Compress with browser-image-compression
  const compressed = await imageCompression(file, {
    maxSizeMB: opts.maxSizeMB,
    maxWidthOrHeight: opts.maxWidth,
    useWebWorker: true,
    initialQuality: opts.quality,
  });

  // Step 2: Convert to WebP if supported and requested
  let finalBlob: Blob = compressed;
  let ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';

  if (opts.useWebP && supportsWebP() && !file.type.includes('webp')) {
    finalBlob = await convertToWebP(compressed, opts.quality);
    ext = 'webp';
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
