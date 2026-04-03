import { Link, useLocation } from 'react-router-dom';
import { Home, ShoppingBag, ShoppingCart, Menu, User } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { useMobileMenu } from '@/contexts/MobileMenuContext';
import { useI18n } from '@/lib/i18n';
import { useCustomerAuth } from '@/contexts/CustomerAuthContext';

export default function MobileBottomNav() {
  const location = useLocation();
  const { itemCount } = useCart();
  const { open: openMenu } = useMobileMenu();
  const { t } = useI18n();
  const { customer } = useCustomerAuth();

  const tabs = [
    { label: t('nav.home'), href: '/', icon: Home },
    { label: t('nav.shop'), href: '/shop', icon: ShoppingBag },
    { label: t('nav.cart'), href: '/cart', icon: ShoppingCart, showBadge: true },
    { label: customer ? 'প্রোফাইল' : 'লগইন', href: customer ? '/profile' : '/login', icon: User, isAccount: true },
    { label: t('nav.menu'), href: null, icon: Menu, isMenu: true },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 md:hidden">
      <div className="bg-background/95 backdrop-blur-xl border-t border-border/50 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
        <div className="flex items-center justify-around h-[60px] max-w-md mx-auto">
          {tabs.map((tab, i) => {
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
                  className="flex flex-col items-center justify-center gap-0.5 flex-1 h-full text-muted-foreground active:scale-95 transition-all duration-200"
                >
                  <div className="p-1.5 rounded-xl">
                    <Menu className="w-[22px] h-[22px]" />
                  </div>
                  <span className="text-[10px] leading-none font-medium">{tab.label}</span>
                </button>
              );
            }

            return (
              <Link
                key={tab.href}
                to={tab.href!}
                className={`flex flex-col items-center justify-center gap-0.5 flex-1 h-full relative active:scale-95 transition-all duration-200 ${
                  isActive ? 'text-primary' : 'text-muted-foreground'
                }`}
              >
                <div className="relative">
                  <div className={`p-1.5 rounded-xl transition-all duration-200 ${isActive ? 'bg-primary/10' : ''}`}>
                    <tab.icon className="w-[22px] h-[22px]" strokeWidth={isActive ? 2.5 : 1.8} />
                  </div>
                  {tab.showBadge && itemCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-[20px] h-5 px-1.5 bg-primary text-primary-foreground text-[9px] font-bold rounded-full flex items-center justify-center shadow-sm leading-none">
                      {itemCount > 99 ? '99+' : itemCount}
                    </span>
                  )}
                  {tab.isAccount && customer && (
                    <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-background" />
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
