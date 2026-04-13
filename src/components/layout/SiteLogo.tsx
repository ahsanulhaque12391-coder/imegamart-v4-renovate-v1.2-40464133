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
}: SiteLogoProps) {
  const settings = useSiteSettings();

  if (settings.logoUrl) {
    return (
      <span className={joinClasses('flex shrink-0 items-center overflow-visible', wrapperClassName)}>
        <img
          src={settings.logoUrl}
          alt={alt ?? settings.siteName}
          className={joinClasses('block h-full w-auto max-w-full object-contain object-center', imageClassName)}
          loading={loading}
          fetchPriority={fetchPriority}
        />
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