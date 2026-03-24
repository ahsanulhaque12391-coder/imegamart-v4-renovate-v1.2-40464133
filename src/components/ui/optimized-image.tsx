import { useState, useRef, useEffect, forwardRef, type ImgHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface OptimizedImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string;
  alt: string;
  /** Widths for srcSet generation (Unsplash/CDN URLs only) */
  widths?: number[];
  /** Show shimmer placeholder while loading */
  placeholder?: boolean;
  /** Aspect ratio class e.g. "aspect-square" */
  aspectRatio?: string;
}

const FALLBACK_IMAGE_SRC = '/placeholder.svg';

/**
 * Generates srcSet for Unsplash URLs by appending width params.
 * For other URLs, returns undefined (browser uses src).
 */
function buildSrcSet(src: string, widths: number[]): string | undefined {
  if (!src || !src.includes('unsplash.com')) return undefined;
  const base = src.replace(/[?&]w=\d+/g, '');
  const separator = base.includes('?') ? '&' : '?';
  return widths
    .map(w => `${base}${separator}w=${w}&q=75&auto=format ${w}w`)
    .join(', ');
}

function buildSizes(widths: number[]): string {
  const sorted = [...widths].sort((a, b) => a - b);
  if (sorted.length <= 1) return '100vw';
  // Generate responsive sizes hints
  return sorted
    .slice(0, -1)
    .map(w => `(max-width: ${w}px) ${w}px`)
    .concat([`${sorted[sorted.length - 1]}px`])
    .join(', ');
}

/** Optimized src with quality & format params for Unsplash */
function optimizedSrc(src: string, width?: number): string {
  if (!src) return FALLBACK_IMAGE_SRC;
  if (!src.includes('unsplash.com')) return src;
  const url = src.replace(/[?&]w=\d+/g, '');
  const sep = url.includes('?') ? '&' : '?';
  const w = width || 800;
  return `${url}${sep}w=${w}&q=80&auto=format`;
}

const OptimizedImage = forwardRef<HTMLDivElement, OptimizedImageProps>(({
  src,
  alt,
  widths = [320, 640, 960, 1280],
  placeholder = true,
  aspectRatio,
  className,
  loading = 'lazy',
  decoding = 'async',
  ...rest
}, ref) => {
  const normalizedSrc = typeof src === 'string' && src.trim().length > 0 ? src.trim() : FALLBACK_IMAGE_SRC;
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setLoaded(false);
    setError(false);

    if (imgRef.current?.complete && imgRef.current?.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [normalizedSrc]);

  const srcSet = buildSrcSet(normalizedSrc, widths);
  const sizes = srcSet ? buildSizes(widths) : undefined;
  const optimSrc = optimizedSrc(normalizedSrc);

  if (error) {
    return (
      <div ref={ref} className={cn('bg-secondary flex items-center justify-center text-muted-foreground text-xs', aspectRatio, className)}>
        ছবি লোড হয়নি
      </div>
    );
  }

  return (
    <div ref={ref} className={cn('relative overflow-hidden', aspectRatio, className)}>
      {placeholder && !loaded && (
        <div className="absolute inset-0 bg-secondary animate-pulse" />
      )}
      <img
        ref={imgRef}
        src={optimSrc}
        srcSet={srcSet}
        sizes={sizes}
        alt={alt}
        loading={loading}
        decoding={decoding as 'sync' | 'async' | 'auto'}
        onLoad={() => setLoaded(true)}
        onError={() => setError(true)}
        className={cn(
          'w-full h-full object-cover transition-opacity duration-300',
          loaded ? 'opacity-100' : 'opacity-0',
        )}
        {...rest}
      />
    </div>
  );
});

OptimizedImage.displayName = 'OptimizedImage';

export default OptimizedImage;
