import { Link, useLocation } from 'react-router-dom';
import { Home, ShoppingBag, ShoppingCart, Menu } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { useMobileMenu } from '@/contexts/MobileMenuContext';
import { useI18n } from '@/lib/i18n';

export default function MobileBottomNav() {
  const location = useLocation();
  const { itemCount } = useCart();
  const { open: openMenu } = useMobileMenu();
  const { t } = useI18n();

  const tabs = [
    { label: t('nav.home'), href: '/', icon: Home },
    { label: t('nav.shop'), href: '/shop', icon: ShoppingBag },
    { label: t('nav.cart'), href: '/cart', icon: ShoppingCart, showBadge: true },
    { label: t('nav.menu'), href: null, icon: Menu, isMenu: true },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 md:hidden">
      <div className="bg-background/90 backdrop-blur-lg border-t border-border/60 shadow-[0_-2px_10px_rgba(0,0,0,0.06)]">
        <div className="flex items-center justify-around h-16 max-w-md mx-auto">
          {tabs.map(tab => {
            const isActive = !tab.isMenu && (
              tab.href === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(tab.href!)
            );

            if (tab.isMenu) {
              return (
                <button
                  key="menu"
                  onClick={openMenu}
                  className="flex flex-col items-center justify-center gap-1 flex-1 h-full text-muted-foreground transition-all duration-200"
                >
                  <div className="p-1.5 rounded-xl">
                    <Menu className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] leading-none font-medium">{tab.label}</span>
                </button>
              );
            }

            return (
              <Link
                key={tab.href}
                to={tab.href!}
                className={`flex flex-col items-center justify-center gap-1 flex-1 h-full relative transition-all duration-200 ${
                  isActive ? 'text-primary' : 'text-muted-foreground'
                }`}
              >
                <div className="relative">
                  {isActive && (
                    <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-1 h-1 bg-primary rounded-full" />
                  )}
                  <div className={`p-1.5 rounded-xl transition-colors duration-200 ${isActive ? 'bg-primary/10' : ''}`}>
                    <tab.icon className="w-5 h-5" strokeWidth={isActive ? 2.5 : 2} />
                  </div>
                  {tab.showBadge && itemCount > 0 && (
                    <span className="absolute -top-1 -right-1.5 min-w-[16px] h-4 px-1 bg-primary text-primary-foreground text-[9px] font-bold rounded-full flex items-center justify-center shadow-sm">
                      {itemCount}
                    </span>
                  )}
                </div>
                <span className={`text-[10px] leading-none transition-all ${isActive ? 'font-semibold' : 'font-medium'}`}>
                  {tab.label}
                </span>
              </Link>
            );
          })}
        </div>
        <div className="h-[env(safe-area-inset-bottom)]" />
      </div>
    </nav>
  );
}
