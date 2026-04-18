import { useSiteSettings } from '@/lib/siteSettings';

interface SiteLogoProps {
  alt?: string;
  className?: string;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low' | 'auto';
}

function getInitials(siteName: string) {
  const compact = Array.from(siteName.replace(/\s+/g, ''));
  return (compact.slice(0, 2).join('') || 'IM').toUpperCase();
}

export default function SiteLogo({
  alt,
  className,
  loading = 'eager',
  fetchPriority = 'high',
}: SiteLogoProps) {
  const settings = useSiteSettings();

  if (settings.logoUrl) {
    return (
      <img
        src={settings.logoUrl}
        alt={alt ?? settings.siteName}
        className={className ?? 'h-auto w-auto max-h-10 max-w-[140px] object-contain'}
        loading={loading}
        fetchPriority={fetchPriority}
      />
    );
  }

  return (
    <>
      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary/80 shadow-sm"
        aria-hidden="true"
      >
        <span className="font-heading text-sm font-extrabold tracking-tight text-primary-foreground">
          {getInitials(settings.siteName)}
        </span>
      </div>
      <span className="font-heading text-base font-bold text-foreground md:text-lg">
        {settings.siteName}
      </span>
    </>
  );
}
