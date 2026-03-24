import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, X } from 'lucide-react';
import { useMobileMenu } from '@/contexts/MobileMenuContext';
import { useCategories } from '@/hooks/useCategories';
import { getSiteSettings } from '@/lib/siteSettings';

const navLinks = [
  { label: 'হোম', href: '/' }, { label: 'শপ', href: '/shop' },
  { label: 'যোগাযোগ', href: '/contact' }, { label: 'FAQ', href: '/faq' },
];

export default function MobileMenuDrawer() {
  const { isOpen, close } = useMobileMenu();
  const location = useLocation();
  const settings = getSiteSettings();
  const { data: categories = [] } = useCategories();
  const [backdropReady, setBackdropReady] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    const previousTouchAction = document.body.style.touchAction;
    const timer = window.setTimeout(() => setBackdropReady(true), 120);

    document.body.style.overflow = 'hidden';
    document.body.style.touchAction = 'none';

    return () => {
      window.clearTimeout(timer);
      setBackdropReady(false);
      document.body.style.overflow = previousOverflow;
      document.body.style.touchAction = previousTouchAction;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] md:hidden" aria-modal="true" role="dialog">
      <div
        className={`absolute inset-0 bg-foreground/40 backdrop-blur-sm transition-opacity duration-200 ${backdropReady ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'}`}
        onClick={() => backdropReady && close()}
      />
      <div
        className="absolute right-0 top-0 bottom-0 w-[280px] bg-background shadow-2xl flex flex-col animate-in slide-in-from-right duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b bg-secondary/30">
          <div className="flex items-center gap-2">
            {settings.logoUrl ? (
              <img src={settings.logoUrl} alt="Menu" className="h-8 max-w-[120px] object-contain" />
            ) : (
              <>
                <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center"><span className="text-primary-foreground font-heading font-bold text-xs">iM</span></div>
                <span className="font-heading font-bold text-base">মেনু</span>
              </>
            )}
          </div>
          <button type="button" onClick={close} className="p-2 rounded-full hover:bg-secondary transition-colors" aria-label="মেনু বন্ধ করুন"><X className="w-5 h-5" /></button>
        </div>
        <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
          {navLinks.map(l => (
            <Link key={l.href} to={l.href} onClick={close}
              className={`flex items-center justify-between px-3 py-3 rounded-xl text-sm font-medium transition-colors ${location.pathname === l.href ? 'bg-primary/10 text-primary' : 'hover:bg-secondary'}`}>
              {l.label}<ChevronRight className="w-4 h-4 text-muted-foreground" />
            </Link>
          ))}
          <div className="pt-3 mt-3 border-t">
            <p className="px-3 py-2 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">ক্যাটাগরি</p>
            {categories.map(c => (
              <Link key={c.slug} to={`/shop?cat=${c.slug}`} onClick={close}
                className="flex items-center justify-between px-3 py-2.5 text-sm rounded-xl hover:bg-secondary transition-colors">
                {c.name}<ChevronRight className="w-3.5 h-3.5 text-muted-foreground/60" />
              </Link>
            ))}
          </div>
        </nav>
      </div>
    </div>
  );
}
