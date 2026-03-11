import { Link, useLocation } from 'react-router-dom';
import { Home, ShoppingBag, ShoppingCart, Menu } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';

const tabs = [
  { label: 'হোম', href: '/', icon: Home },
  { label: 'শপ', href: '/shop', icon: ShoppingBag },
  { label: 'কার্ট', href: '/cart', icon: ShoppingCart, showBadge: true },
  { label: 'মেনু', href: '/menu', icon: Menu },
];

export default function MobileBottomNav() {
  const location = useLocation();
  const { itemCount } = useCart();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-background border-t md:hidden">
      <div className="flex items-center justify-around h-14">
        {tabs.map(tab => {
          const isActive = tab.href === '/' ? location.pathname === '/' : location.pathname.startsWith(tab.href);
          return (
            <Link key={tab.href} to={tab.href} className={`flex flex-col items-center justify-center gap-0.5 flex-1 h-full relative transition-colors ${isActive ? 'text-primary' : 'text-muted-foreground'}`}>
              <div className="relative">
                <tab.icon className="w-5 h-5" />
                {tab.showBadge && itemCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 w-4 h-4 bg-primary text-primary-foreground text-[9px] font-bold rounded-full flex items-center justify-center">{itemCount}</span>
                )}
              </div>
              <span className="text-[10px] font-medium">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
