import { useEffect, useState, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, ChevronRight, X, Truck } from 'lucide-react';
import { useMobileMenu } from '@/contexts/MobileMenuContext';
import { useCategories } from '@/hooks/useCategories';
import { useSiteSettings } from '@/lib/siteSettings';
import { useI18n } from '@/lib/i18n';

const NAV_KEYS = [
  { key: 'nav.home', href: '/' }, { key: 'nav.shop', href: '/shop' },
  { key: 'track.breadcrumb', href: '/track-order', icon: Truck },
  { key: 'nav.contact', href: '/contact' }, { key: 'nav.faq', href: '/faq' },
];

export default function MobileMenuDrawer() {
  const { t } = useI18n();
  const { isOpen, close } = useMobileMenu();
  const location = useLocation();
  const settings = useSiteSettings();
  const { data: categories = [] } = useCategories();
  const [phase, setPhase] = useState<'closed' | 'entering' | 'open' | 'leaving'>('closed');
  const [catOpen, setCatOpen] = useState(false);

  useEffect(() => {
    if (isOpen && phase === 'closed') {
      setPhase('entering');
      document.body.style.overflow = 'hidden';
      const t = setTimeout(() => setPhase('open'), 20);
      return () => clearTimeout(t);
    }
    if (!isOpen && (phase === 'open' || phase === 'entering')) {
      setPhase('leaving');
      const t = setTimeout(() => {
        setPhase('closed');
        setCatOpen(false);
        document.body.style.overflow = '';
      }, 300);
      return () => clearTimeout(t);
    }
  }, [isOpen]);

  const handleClose = useCallback(() => {
    if (phase === 'open') close();
  }, [phase, close]);

  if (phase === 'closed') return null;

  const isVisible = phase === 'open';

  return (
    <div className="fixed inset-0 z-[60] md:hidden" aria-modal="true" role="dialog" aria-label="মোবাইল মেনু">
      <div
        className={`absolute inset-0 bg-foreground/40 backdrop-blur-sm transition-opacity duration-300 ease-out ${isVisible ? 'opacity-100' : 'opacity-0'}`}
        onClick={handleClose}
      />
      <div
        className={`absolute right-0 top-0 bottom-0 w-[280px] bg-background shadow-2xl flex flex-col transition-transform duration-300 ease-out ${isVisible ? 'translate-x-0' : 'translate-x-full'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b bg-secondary/30">
          <div className="flex items-center gap-2">
            {settings.logoUrl ? (
              <img src={settings.logoUrl} alt="Menu" className="h-10 max-w-[140px] object-contain" />
            ) : (
              <>
                <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center"><span className="text-primary-foreground font-heading font-bold text-xs">iM</span></div>
                <span className="font-heading font-bold text-base">মেনু</span>
              </>
            )}
          </div>
          <button type="button" onClick={handleClose} className="p-2 rounded-full hover:bg-secondary transition-colors" aria-label="মেনু বন্ধ করুন"><X className="w-5 h-5" /></button>
        </div>
        <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
          {NAV_KEYS.map((l, i) => {
            const Icon = (l as any).icon;
            return (
              <Link key={l.href} to={l.href} onClick={handleClose}
                className={`flex items-center justify-between px-3 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${location.pathname === l.href ? 'bg-primary/10 text-primary' : 'hover:bg-secondary'}`}
                style={{ transitionDelay: isVisible ? `${60 + i * 40}ms` : '0ms', opacity: isVisible ? 1 : 0, transform: isVisible ? 'translateX(0)' : 'translateX(12px)' }}>
                <span className="flex items-center gap-2">
                  {Icon && <Icon className="w-4 h-4" />}
                  {t(l.key)}
                </span>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </Link>
            );
          })}
          <div className="pt-3 mt-3 border-t">
            <button
              type="button"
              onClick={() => setCatOpen(v => !v)}
              className="w-full flex items-center justify-between px-3 py-2 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider hover:bg-secondary rounded-xl transition-colors"
            >
              ক্যাটাগরি
              <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${catOpen ? 'rotate-180' : ''}`} />
            </button>
            <div
              className="overflow-hidden transition-[max-height,opacity] duration-300 ease-out"
              style={{ maxHeight: catOpen ? `${categories.length * 44 + 8}px` : '0px', opacity: catOpen ? 1 : 0 }}
            >
              {categories.map((c, i) => (
                <Link key={c.slug} to={`/shop?cat=${c.slug}`} onClick={handleClose}
                  className="flex items-center justify-between px-3 py-2.5 text-sm rounded-xl hover:bg-secondary transition-all duration-200"
                  style={{ transitionDelay: catOpen ? `${i * 30}ms` : '0ms', opacity: catOpen ? 1 : 0, transform: catOpen ? 'translateX(0)' : 'translateX(8px)' }}>
                  {c.name}<ChevronRight className="w-3.5 h-3.5 text-muted-foreground/60" />
                </Link>
              ))}
            </div>
          </div>
        </nav>
      </div>
    </div>
  );
}
