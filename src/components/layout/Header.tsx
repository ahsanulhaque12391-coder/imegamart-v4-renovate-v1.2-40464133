import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search, ShoppingCart, Menu, X, ChevronRight } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { categories } from '@/data/mockData';
import { getSiteSettings } from '@/lib/siteSettings';

const navLinks = [
  { label: 'হোম', href: '/' },
  { label: 'শপ', href: '/shop' },
  { label: 'যোগাযোগ', href: '/contact' },
];

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { itemCount } = useCart();
  const location = useLocation();
  const settings = getSiteSettings();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
  }, [location]);

  const LogoContent = () => settings.logoUrl ? (
    <img src={settings.logoUrl} alt="I Mega Mart" className="h-8 max-w-[140px] object-contain" />
  ) : (
    <>
      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-sm">
        <span className="text-primary-foreground font-heading font-extrabold text-sm tracking-tight">iM</span>
      </div>
      <span className="font-heading font-bold text-lg hidden sm:inline">I Mega Mart</span>
    </>
  );

  return (
    <header className={`sticky top-0 z-50 bg-background/95 backdrop-blur-md border-b transition-all duration-300 ${scrolled ? 'shadow-md border-border/50' : 'border-border'}`}>
      <div className="container flex items-center justify-between h-14 md:h-16 gap-3">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <LogoContent />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-6">
          {navLinks.map(l => (
            <Link key={l.href} to={l.href} className={`text-sm font-medium transition-colors hover:text-primary relative py-1 ${location.pathname === l.href ? 'text-primary' : 'text-foreground/80'}`}>
              {l.label}
              {location.pathname === l.href && (
                <span className="absolute -bottom-[18px] left-0 right-0 h-0.5 bg-primary rounded-full" />
              )}
            </Link>
          ))}
          <div className="relative group">
            <button className="text-sm font-medium text-foreground/80 hover:text-primary transition-colors">ক্যাটাগরি</button>
            <div className="absolute top-full left-0 pt-2 hidden group-hover:block">
              <div className="bg-background border rounded-lg shadow-lg p-2 min-w-[180px]">
                {categories.map(c => (
                  <Link key={c.slug} to={`/shop?cat=${c.slug}`} className="block px-3 py-2 text-sm rounded-md hover:bg-secondary transition-colors">
                    {c.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </nav>

        {/* Desktop Search */}
        <div className="flex-1 max-w-md hidden md:block">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="পণ্য খুঁজুন..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border rounded-full bg-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-0.5">
          <button
            onClick={() => setSearchOpen(!searchOpen)}
            className={`md:hidden p-2.5 rounded-full transition-colors ${searchOpen ? 'bg-primary/10 text-primary' : 'hover:bg-secondary'}`}
            aria-label="Search"
          >
            {searchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
          </button>
          <Link to="/cart" className="relative p-2.5 rounded-full hover:bg-secondary transition-colors" aria-label="Cart">
            <ShoppingCart className="w-5 h-5" />
            {itemCount > 0 && (
              <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 bg-primary text-primary-foreground text-[10px] font-bold rounded-full flex items-center justify-center animate-fade-in">
                {itemCount}
              </span>
            )}
          </Link>
          <button onClick={() => setMobileMenuOpen(true)} className="md:hidden p-2.5 rounded-full hover:bg-secondary transition-colors" aria-label="Menu">
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Mobile Search - Slide Down */}
      <div className={`md:hidden overflow-hidden transition-all duration-300 ${searchOpen ? 'max-h-20 border-t' : 'max-h-0'}`}>
        <div className="p-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="পণ্য খুঁজুন..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-sm border rounded-full bg-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary/20"
              autoFocus={searchOpen}
            />
          </div>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-foreground/40 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
          <div className="absolute right-0 top-0 bottom-0 w-[280px] bg-background shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
            {/* Menu Header */}
            <div className="flex items-center justify-between p-4 border-b bg-secondary/30">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                  <span className="text-primary-foreground font-heading font-bold text-xs">iM</span>
                </div>
                <span className="font-heading font-bold text-base">মেনু</span>
              </div>
              <button onClick={() => setMobileMenuOpen(false)} className="p-2 rounded-full hover:bg-secondary transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Nav Links */}
            <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
              {navLinks.map(l => (
                <Link
                  key={l.href}
                  to={l.href}
                  className={`flex items-center justify-between px-3 py-3 rounded-xl text-sm font-medium transition-colors ${
                    location.pathname === l.href
                      ? 'bg-primary/10 text-primary'
                      : 'hover:bg-secondary'
                  }`}
                >
                  {l.label}
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </Link>
              ))}

              {/* Categories */}
              <div className="pt-3 mt-3 border-t">
                <p className="px-3 py-2 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">ক্যাটাগরি</p>
                {categories.map(c => (
                  <Link
                    key={c.slug}
                    to={`/shop?cat=${c.slug}`}
                    className="flex items-center justify-between px-3 py-2.5 text-sm rounded-xl hover:bg-secondary transition-colors"
                  >
                    {c.name}
                    <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/60" />
                  </Link>
                ))}
              </div>
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
