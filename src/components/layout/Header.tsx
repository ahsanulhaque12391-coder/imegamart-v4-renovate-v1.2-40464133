import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Search, Heart, ShoppingCart, Menu, X } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { categories } from '@/data/mockData';
import { Button } from '@/components/ui/button';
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
  }, [location]);

  const LogoContent = () => settings.logoUrl ? (
    <img src={settings.logoUrl} alt="I Mega Mart" className="h-8 max-w-[140px] object-contain" />
  ) : (
    <>
      <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
        <span className="text-primary-foreground font-heading font-extrabold text-sm">iM</span>
      </div>
      <span className="font-heading font-bold text-lg hidden sm:inline">I Mega Mart</span>
    </>
  );

  return (
    <header className={`sticky top-0 z-50 bg-background border-b transition-shadow duration-200 ${scrolled ? 'shadow-sm' : ''}`}>
      <div className="container flex items-center justify-between h-14 md:h-16 gap-3">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <LogoContent />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-6">
          {navLinks.map(l => (
            <Link key={l.href} to={l.href} className={`text-sm font-medium transition-colors hover:text-primary ${location.pathname === l.href ? 'text-primary' : 'text-foreground/80'}`}>
              {l.label}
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

        {/* Search */}
        <div className="flex-1 max-w-md hidden md:block">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="পণ্য খুঁজুন..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border rounded-lg bg-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1">
          <button onClick={() => setSearchOpen(!searchOpen)} className="md:hidden p-2 rounded-lg hover:bg-secondary transition-colors" aria-label="Search">
            <Search className="w-5 h-5" />
          </button>
          <Link to="/cart" className="relative p-2 rounded-lg hover:bg-secondary transition-colors" aria-label="Cart">
            <ShoppingCart className="w-5 h-5" />
            {itemCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-primary text-primary-foreground text-[10px] font-bold rounded-full flex items-center justify-center">{itemCount}</span>
            )}
          </Link>
          <button onClick={() => setMobileMenuOpen(true)} className="md:hidden p-2 rounded-lg hover:bg-secondary transition-colors" aria-label="Menu">
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Mobile Search */}
      {searchOpen && (
        <div className="md:hidden border-t p-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input type="text" placeholder="পণ্য খুঁজুন..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-sm border rounded-lg bg-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary/20" autoFocus />
          </div>
        </div>
      )}

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-foreground/50" onClick={() => setMobileMenuOpen(false)} />
          <div className="absolute right-0 top-0 bottom-0 w-72 bg-background shadow-xl flex flex-col">
            <div className="flex items-center justify-between p-4 border-b">
              <span className="font-heading font-bold">মেনু</span>
              <button onClick={() => setMobileMenuOpen(false)} className="p-1"><X className="w-5 h-5" /></button>
            </div>
            <nav className="flex-1 p-4 space-y-1">
              {navLinks.map(l => (
                <Link key={l.href} to={l.href} className={`block px-3 py-3 rounded-lg text-sm font-medium transition-colors ${location.pathname === l.href ? 'bg-primary/10 text-primary' : 'hover:bg-secondary'}`}>
                  {l.label}
                </Link>
              ))}
              <div className="pt-2 border-t mt-2">
                <p className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase">ক্যাটাগরি</p>
                {categories.map(c => (
                  <Link key={c.slug} to={`/shop?cat=${c.slug}`} className="block px-3 py-2.5 text-sm rounded-lg hover:bg-secondary transition-colors">
                    {c.name}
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
