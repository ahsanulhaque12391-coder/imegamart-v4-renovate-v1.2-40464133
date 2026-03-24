import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search, ShoppingCart, Menu, X } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { useMobileMenu } from '@/contexts/MobileMenuContext';
import { useCategories } from '@/hooks/useCategories';
import { getSiteSettings } from '@/lib/siteSettings';

const navLinks = [
  { label: 'হোম', href: '/' },
  { label: 'শপ', href: '/shop' },
  { label: 'যোগাযোগ', href: '/contact' },
];

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { itemCount } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const settings = getSiteSettings();
  const { open: openMenu, close: closeMenu } = useMobileMenu();
  const { data: categories = [] } = useCategories();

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

  const LogoContent = () => settings.logoUrl ? (
    <img src={settings.logoUrl} alt={settings.siteName} className="h-10 sm:h-12 md:h-14 max-w-[180px] md:max-w-[220px] object-contain" width="180" height="56" />
  ) : (
    <>
      <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-sm" aria-hidden="true">
        <span className="text-primary-foreground font-heading font-extrabold text-sm md:text-base tracking-tight">{settings.siteName.substring(0, 2)}</span>
      </div>
      <span className="font-heading font-bold text-base sm:text-lg md:text-xl">{settings.siteName}</span>
    </>
  );

  return (
    <header className={`sticky top-0 z-50 bg-background/95 backdrop-blur-md border-b transition-shadow duration-300 ${scrolled ? 'shadow-md border-border/50' : 'border-border'}`} role="banner">
      <div className="container flex items-center justify-between h-16 md:h-[72px] gap-3">
        <Link to="/" className="flex items-center gap-2.5 shrink-0" aria-label={`${settings.siteName} হোমপেজ`}><LogoContent /></Link>
        <nav className="hidden md:flex items-center gap-6" aria-label="প্রধান নেভিগেশন">
          {navLinks.map(l => (
            <Link key={l.href} to={l.href} className={`text-sm font-medium transition-colors hover:text-primary relative py-1 ${location.pathname === l.href ? 'text-primary' : 'text-foreground/80'}`} aria-current={location.pathname === l.href ? 'page' : undefined}>
              {l.label}
              {location.pathname === l.href && <span className="absolute -bottom-[18px] left-0 right-0 h-0.5 bg-primary rounded-full" aria-hidden="true" />}
            </Link>
          ))}
          <div className="relative group">
            <button className="text-sm font-medium text-foreground/80 hover:text-primary transition-colors py-1" aria-haspopup="true">ক্যাটাগরি</button>
            <div className="absolute top-full left-0 pt-1 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 ease-in-out translate-y-1 group-hover:translate-y-0" role="menu">
              <div className="bg-background border rounded-lg shadow-lg p-2 min-w-[180px]">
                {categories.map(c => <Link key={c.slug} to={`/shop?cat=${c.slug}`} className="block px-3 py-2 text-sm rounded-md hover:bg-secondary transition-colors" role="menuitem">{c.name}</Link>)}
              </div>
            </div>
          </div>
        </nav>
        <form onSubmit={handleSearch} className="flex-1 max-w-md hidden md:block" role="search">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <label htmlFor="desktop-search" className="sr-only">পণ্য খুঁজুন</label>
            <input id="desktop-search" type="search" placeholder="পণ্য খুঁজুন..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border rounded-full bg-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
          </div>
        </form>
        <div className="flex items-center gap-0.5">
          <button onClick={() => setSearchOpen(!searchOpen)} className={`md:hidden p-2.5 rounded-full transition-colors ${searchOpen ? 'bg-primary/10 text-primary' : 'hover:bg-secondary'}`} aria-label={searchOpen ? 'সার্চ বন্ধ করুন' : 'পণ্য খুঁজুন'} aria-expanded={searchOpen}>
            {searchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
          </button>
          <Link to="/cart" className="relative p-2.5 rounded-full hover:bg-secondary transition-colors" aria-label={`কার্ট${itemCount > 0 ? ` (${itemCount} আইটেম)` : ''}`}>
            <ShoppingCart className="w-5 h-5" />
            {itemCount > 0 && <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 bg-primary text-primary-foreground text-[10px] font-bold rounded-full flex items-center justify-center animate-fade-in" aria-hidden="true">{itemCount}</span>}
          </Link>
          <button onClick={openMenu} className="md:hidden p-2.5 rounded-full hover:bg-secondary transition-colors" aria-label="মেনু খুলুন"><Menu className="w-5 h-5" /></button>
        </div>
      </div>
      <div className={`md:hidden overflow-hidden transition-all duration-300 ${searchOpen ? 'max-h-20 border-t' : 'max-h-0'}`}>
        <form onSubmit={handleSearch} className="p-3" role="search">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <label htmlFor="mobile-search" className="sr-only">পণ্য খুঁজুন</label>
            <input id="mobile-search" type="search" placeholder="পণ্য খুঁজুন..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-sm border rounded-full bg-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary/20" autoFocus={searchOpen} />
          </div>
        </form>
      </div>
    </header>
  );
}