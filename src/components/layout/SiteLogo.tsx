import { useSiteSettings } from '@/lib/siteSettings';

interface SiteLogoProps {
  alt?: string;
  wrapperClassName?: string;
  imageClassName?: string;
  fallbackIconClassName?: string;
  fallbackInitialsClassName?: string;
  fallbackTextClassName?: string;
  textLabel?: string;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low' | 'auto';
  mode?: 'contain' | 'squareCropTop';
  style?: React.CSSProperties;
}

function joinClasses(...classes: Array<string | undefined | false>) {
  return classes.filter(Boolean).join(' ');
}

function getInitials(siteName: string) {
  const compact = Array.from(siteName.replace(/\s+/g, ''));
  return (compact.slice(0, 2).join('') || 'IM').toUpperCase();
}

export default function SiteLogo({
  alt,
  wrapperClassName,
  imageClassName,
  fallbackIconClassName,
  fallbackInitialsClassName,
  fallbackTextClassName,
  textLabel,
  loading = 'lazy',
  fetchPriority,
  mode = 'contain',
  style,
}: SiteLogoProps) {
  const settings = useSiteSettings();

  if (settings.logoUrl) {
    if (mode === 'squareCropTop') {
      return (
        <span className={joinClasses('flex min-w-0 shrink-0 items-center', wrapperClassName)} style={style}>
          <span className="relative block aspect-square h-full overflow-hidden">
            <img
              src={settings.logoUrl}
              alt={alt ?? settings.siteName}
              className={joinClasses('absolute inset-0 h-full w-full object-cover object-top', imageClassName)}
              loading={loading}
              fetchPriority={fetchPriority}
            />
          </span>
          {textLabel ? <span className={fallbackTextClassName}>{textLabel}</span> : null}
        </span>
      );
    }

    return (
      <span className={joinClasses('flex min-w-0 shrink-0 items-center', wrapperClassName)} style={style}>
        <img
          src={settings.logoUrl}
          alt={alt ?? settings.siteName}
          className={joinClasses('block max-h-full max-w-full shrink-0 object-contain object-left', imageClassName)}
          loading={loading}
          fetchPriority={fetchPriority}
        />
        {textLabel ? <span className={fallbackTextClassName}>{textLabel}</span> : null}
      </span>
    );
  }

  return (
    <>
      <div className={joinClasses('flex shrink-0 items-center justify-center', fallbackIconClassName)} aria-hidden="true">
        <span className={joinClasses('font-heading font-extrabold tracking-tight', fallbackInitialsClassName)}>
          {getInitials(settings.siteName)}
        </span>
      </div>
      <span className={fallbackTextClassName}>{textLabel ?? settings.siteName}</span>
    </>
  );
}
