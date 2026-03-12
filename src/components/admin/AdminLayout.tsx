import { useState } from 'react';
import { Link, useLocation, Outlet, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { adminRoutes } from '@/lib/adminPath';
import { adminLogout, getAdminSession } from '@/lib/adminAuth';
import { getSiteSettings } from '@/lib/siteSettings';
import {
  LayoutDashboard, Package, ShoppingCart, FolderOpen, Ticket,
  Truck, ShieldAlert, FileText, Settings, LogOut, Menu, X, ChevronRight,
} from 'lucide-react';

const navItems = [
  { label: 'Dashboard', icon: LayoutDashboard, href: adminRoutes.dashboard },
  { label: 'Products', icon: Package, href: adminRoutes.products },
  { label: 'Orders', icon: ShoppingCart, href: adminRoutes.orders },
  { label: 'Categories', icon: FolderOpen, href: adminRoutes.categories },
  { label: 'Coupons', icon: Ticket, href: adminRoutes.coupons },
  { label: 'Courier', icon: Truck, href: adminRoutes.courier },
  { label: 'Fraud Checker', icon: ShieldAlert, href: adminRoutes.fraud },
  { label: 'Content', icon: FileText, href: adminRoutes.content },
  { label: 'Settings', icon: Settings, href: adminRoutes.settings },
];

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const session = getAdminSession();
  const settings = getSiteSettings();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    adminLogout();
    navigate(adminRoutes.login);
  };

  const isActive = (href: string) => {
    if (href === adminRoutes.dashboard) return location.pathname === href;
    return location.pathname.startsWith(href);
  };

  return (
    <>
      <Helmet>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div className="flex h-screen bg-secondary/30">
        {/* Sidebar */}
        <aside className={`fixed inset-y-0 left-0 z-50 w-60 bg-background border-r flex flex-col transition-transform md:relative md:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="flex items-center justify-between p-4 border-b">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-md bg-primary flex items-center justify-center">
                <span className="text-primary-foreground font-heading font-extrabold text-xs">iM</span>
              </div>
              <span className="font-heading font-bold text-sm">Admin Panel</span>
            </div>
            <button onClick={() => setSidebarOpen(false)} className="md:hidden"><X className="w-5 h-5" /></button>
          </div>

          <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
            {navItems.map(item => (
              <Link
                key={item.href}
                to={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive(item.href) ? 'bg-primary text-primary-foreground' : 'text-foreground/70 hover:bg-secondary hover:text-foreground'
                }`}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="p-3 border-t">
            <div className="text-xs text-muted-foreground mb-2 px-3 truncate">{session?.email}</div>
            <button onClick={handleLogout} className="flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors w-full">
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>
        </aside>

        {/* Overlay */}
        {sidebarOpen && <div className="fixed inset-0 z-40 bg-foreground/30 md:hidden" onClick={() => setSidebarOpen(false)} />}

        {/* Main content */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-12 border-b bg-background flex items-center px-4 gap-3 shrink-0">
            <button onClick={() => setSidebarOpen(true)} className="md:hidden"><Menu className="w-5 h-5" /></button>
            <h1 className="text-sm font-heading font-bold truncate">{settings.siteName} Admin</h1>
          </header>
          <main className="flex-1 overflow-y-auto p-4 md:p-6">
            <Outlet />
          </main>
        </div>
      </div>
    </>
  );
}
