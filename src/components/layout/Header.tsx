import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search, ShoppingCart, Menu, X, Globe, User, Truck } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { useMobileMenu } from '@/contexts/MobileMenuContext';
import { useCategories } from '@/hooks/useCategories';
import { useSiteSettings } from '@/lib/siteSettings';
import { useI18n } from '@/lib/i18n';
import { useCustomerAuth } from '@/contexts/CustomerAuthContext';
import InstantSearch from '@/components/search/InstantSearch';
import SiteLogo from '@/components/layout/SiteLogo';

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { itemCount } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const settings = useSiteSettings();
  const { open: openMenu, close: closeMenu } = useMobileMenu();
  const { data: categories = [] } = useCategories();
  const { lang, setLang, t } = useI18n();
  const { customer } = useCustomerAuth();

  const navLinks = [
    { label: t('nav.home'), href: '/' },
    { label: t('nav.shop'), href: '/shop' },
    { label: t('nav.contact'), href: '/contact' },
  ];

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => { closeMenu(); setSearchOpen(false); }, [location, closeMenu]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q) { navigate(`/shop?search=${encodeURIComponent(q)}`); setSearchQuery(''); setSearchOpen(false); }
  };

  const logoCfg = settings.headerLogo;
  const isMobile = typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false;
  const [mobileView, setMobileView] = useState(isMobile);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const handler = (e: MediaQueryListEvent) => setMobileView(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
  const logoHeight = mobileView ? logoCfg.heightMobile : logoCfg.heightDesktop;
  const logoMaxWidth = mobileView ? logoCfg.maxWidthMobile : logoCfg.maxWidthDesktop;
  const headerMinHeight = Math.max(mobileView ? 64 : 76, logoHeight + logoCfg.paddingY * 2);
  const logoContainerMaxWidth = mobileView
    ? `min(${logoMaxWidth}px, calc(100vw - 9.5rem))`
    : `${logoMaxWidth}px`;

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-700 ease-out ${
        scrolled
          ? 'bg-background/70 backdrop-blur-2xl backdrop-saturate-[1.8] shadow-[0_1px_0_0_hsl(var(--border)/0.15),0_4px_20px_-4px_hsl(0_0%_0%/0.06)]'
          : 'bg-background/95'
      }`}
      role="banner"
    >
      <div
        className="container relative flex min-h-16 items-center justify-between md:min-h-[76px]"
        style={{ minHeight: headerMinHeight, paddingTop: logoCfg.paddingY, paddingBottom: logoCfg.paddingY }}
      >
        {/* Left actions — mobile */}
        <div className="flex items-center gap-0.5 order-1 z-10 md:hidden">
          <button
            onClick={() => setSearchOpen(!searchOpen)}
            className={`p-2.5 rounded-full transition-all duration-500 ${searchOpen ? 'bg-primary/10 text-primary' : 'hover:bg-secondary/60'}`}
            aria-label={searchOpen ? t('search.close') : t('search.open')}
            aria-expanded={searchOpen}
          >
            {searchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
          </button>
          <button
            onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}
            className="p-2 rounded-full hover:bg-secondary/60 transition-all duration-500 text-xs font-bold text-muted-foreground hover:text-primary"
            aria-label={lang === 'bn' ? 'Switch to English' : 'বাংলায় পড়ুন'}
          >
            <Globe className="w-4 h-4" />
          </button>
        </div>

        {/* Logo */}
        <Link
          to="/"
          className="absolute left-1/2 order-2 flex h-full min-w-0 -translate-x-1/2 items-center gap-2.5 shrink-0 md:relative md:left-auto md:translate-x-0"
          style={{ height: logoHeight, maxWidth: logoContainerMaxWidth }}
          aria-label={`${settings.siteName} ${t('nav.home')}`}
        >
          <SiteLogo
            alt={settings.siteName}
            mode="contain"
            wrapperClassName="h-full w-full justify-center md:justify-start"
            imageClassName="h-full w-auto max-w-full"
            loading="eager"
            fetchPriority="high"
            fallbackIconClassName="h-10 w-10 rounded-2xl bg-gradient-to-br from-primary to-primary/80 shadow-sm md:h-11 md:w-11"
            fallbackInitialsClassName="text-base text-primary-foreground"
            fallbackTextClassName="font-heading bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-lg font-extrabold text-transparent sm:text-xl md:text-2xl"
            style={{ height: '100%', width: '100%', maxWidth: logoMaxWidth }}
          />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1" aria-label="প্রধান নেভিগেশন">
          {navLinks.map(l => (
            <Link
              key={l.href}
              to={l.href}
              className={`px-5 py-2.5 text-[13px] font-medium rounded-full transition-all duration-500 ${
                location.pathname === l.href
                  ? 'text-primary bg-primary/8'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'
              }`}
              aria-current={location.pathname === l.href ? 'page' : undefined}
            >
              {l.label}
            </Link>
          ))}
          <Link
            to="/track-order"
            className={`px-5 py-2.5 text-[13px] font-medium rounded-full transition-all duration-500 flex items-center gap-1.5 ${
              location.pathname === '/track-order'
                ? 'text-primary bg-primary/8'
                : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            {t('track.breadcrumb')}
          </Link>
          <div className="relative group">
            <button className="px-5 py-2.5 text-[13px] font-medium text-muted-foreground hover:text-foreground hover:bg-secondary/50 rounded-full transition-all duration-500" aria-haspopup="true">
              {t('nav.categories')}
            </button>
            <div className="absolute top-full left-0 pt-4 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-500 ease-out translate-y-3 group-hover:translate-y-0" role="menu">
              <div className="bg-background/80 backdrop-blur-2xl backdrop-saturate-[1.8] border border-border/20 rounded-2xl shadow-[0_20px_60px_-15px_hsl(0_0%_0%/0.1),0_4px_16px_-4px_hsl(0_0%_0%/0.05)] p-2.5 min-w-[240px]">
                {categories.map(c => (
                  <Link
                    key={c.slug}
                    to={`/shop?cat=${c.slug}`}
                    className="block px-4 py-3 text-[13px] rounded-xl hover:bg-secondary/50 transition-all duration-300"
                    role="menuitem"
                  >
                    {c.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </nav>

        {/* Desktop Search */}
        <InstantSearch
          value={searchQuery}
          onChange={setSearchQuery}
          onSubmit={() => { const q = searchQuery.trim(); if (q) { navigate(`/shop?search=${encodeURIComponent(q)}`); setSearchQuery(''); } }}
          onClose={() => {}}
          inputId="desktop-search"
          placeholder={t('search.placeholder')}
          className="flex-1 max-w-xs hidden md:block"
        />

        {/* Desktop lang */}
        <button
          onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}
          className="hidden md:flex p-2.5 rounded-full hover:bg-secondary/50 transition-all duration-500 text-xs font-semibold text-muted-foreground hover:text-primary items-center gap-1.5"
          aria-label={lang === 'bn' ? 'Switch to English' : 'বাংলায় পড়ুন'}
        >
          <Globe className="w-4 h-4" />
          <span>{t('lang.switch')}</span>
        </button>

        {/* Right actions */}
        <div className="flex items-center gap-0.5 order-3 z-10">
          <Link
            to={customer ? '/profile' : '/login'}
            className="relative p-2.5 rounded-full hover:bg-secondary/50 transition-all duration-500 hidden md:flex"
            aria-label={customer ? 'প্রোফাইল' : 'লগইন'}
          >
            <User className="w-5 h-5" />
            {customer && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-success rounded-full ring-2 ring-background" />
            )}
          </Link>
          <Link
            to="/cart"
            className="relative p-2.5 rounded-full hover:bg-secondary/50 transition-all duration-500"
            aria-label={`${t('nav.cart')}${itemCount > 0 ? ` (${itemCount})` : ''}`}
          >
            <ShoppingCart className="w-5 h-5" />
            {itemCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-primary text-primary-foreground text-[9px] font-bold rounded-full flex items-center justify-center animate-bounce-in ring-2 ring-background" aria-hidden="true">
                {itemCount}
              </span>
            )}
          </Link>
          <button onClick={openMenu} className="md:hidden p-2.5 rounded-full hover:bg-secondary/50 transition-all duration-500" aria-label={t('menu.open')}>
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Mobile search */}
      <div className={`md:hidden overflow-hidden transition-all duration-500 ease-out ${searchOpen ? 'max-h-20 border-t border-border/15' : 'max-h-0'}`}>
        <div className="p-3">
          <InstantSearch
            value={searchQuery}
            onChange={setSearchQuery}
            onSubmit={() => { const q = searchQuery.trim(); if (q) { navigate(`/shop?search=${encodeURIComponent(q)}`); setSearchQuery(''); setSearchOpen(false); } }}
            onClose={() => setSearchOpen(false)}
            inputId="mobile-search"
            placeholder={t('search.placeholder')}
            autoFocus={searchOpen}
          />
        </div>
      </div>
    </header>
  );
}
