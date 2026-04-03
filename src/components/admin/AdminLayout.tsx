import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, Outlet, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { getAdminRoutes } from '@/lib/adminPath';
import { adminLogout, getAdminSession } from '@/lib/adminAuth';
import { getSiteSettings, useSiteSettingsStore } from '@/lib/siteSettings';
import {
  LayoutDashboard, Package, ShoppingCart, FolderOpen, Ticket,
  Truck, ShieldAlert, FileText, Settings, LogOut, Menu, X,
  Activity, HardDrive, CreditCard, ScrollText, Palette, MessageSquare, Mail,
} from 'lucide-react';

function useAdminRoutes() {
  const adminPath = useSiteSettingsStore((s) => (s.settings as any).adminPath);
  return useMemo(() => getAdminRoutes(adminPath), [adminPath]);
}

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const session = getAdminSession();
  const settings = getSiteSettings();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const role = session?.role || 'admin';
  const routes = useAdminRoutes();

  const navItems = useMemo(() => [
    { label: 'Dashboard', icon: LayoutDashboard, href: routes.dashboard },
    { label: 'Products', icon: Package, href: routes.products },
    { label: 'Orders', icon: ShoppingCart, href: routes.orders },
    { label: 'Categories', icon: FolderOpen, href: routes.categories },
    { label: 'Coupons', icon: Ticket, href: routes.coupons },
    { label: 'Courier & Payment', icon: Truck, href: routes.courier },
    { label: 'Transactions', icon: CreditCard, href: routes.payments },
    { label: 'Fraud Checker', icon: ShieldAlert, href: routes.fraud },
    { label: 'Content', icon: FileText, href: routes.content },
    { label: 'Reviews', icon: MessageSquare, href: routes.reviews },
    { label: 'Subscribers', icon: Mail, href: routes.subscribers },
    { label: 'System Monitor', icon: Activity, href: routes.systemMonitor },
    { label: 'System Logs', icon: ScrollText, href: routes.systemLogs },
    { label: 'Backups', icon: HardDrive, href: routes.backups },
    { label: 'Themes', icon: Palette, href: routes.themes },
    { label: 'Settings', icon: Settings, href: routes.settings },
  ], [routes]);

  const visibleNavItems = useMemo(() => navItems.filter(item => {
    if (role === 'admin') return true;
    if (role === 'moderator') return ![routes.settings, routes.backups, routes.systemLogs, routes.systemMonitor, routes.themes].includes(item.href);
    return [routes.dashboard, routes.orders].includes(item.href);
  }), [role, navItems, routes]);

  useEffect(() => {
    const allowed = visibleNavItems.some(item => item.href === routes.dashboard ? location.pathname === routes.dashboard : location.pathname.startsWith(item.href));
    if (!allowed) {
      navigate(routes.dashboard, { replace: true });
    }
  }, [location.pathname, navigate, visibleNavItems, routes]);

  const handleLogout = () => {
    void adminLogout();
    navigate(routes.login);
  };

  const isActive = (href: string) => {
    if (href === routes.dashboard) return location.pathname === href;
    return location.pathname.startsWith(href);
  };

  return (
    <>
      <Helmet>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div className="flex h-screen bg-secondary/30">
        {/* Sidebar */}
        <aside className={`fixed inset-y-0 left-0 z-50 w-60 bg-card border-r flex flex-col transition-transform md:relative md:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="flex items-center justify-between px-4 py-3.5 border-b">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0">
                <span className="text-primary-foreground font-heading font-extrabold text-xs">iM</span>
              </div>
              <span className="font-heading font-bold text-sm">Admin Panel</span>
            </div>
            <button onClick={() => setSidebarOpen(false)} className="md:hidden p-1.5 rounded-lg hover:bg-secondary transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="flex-1 p-2.5 space-y-0.5 overflow-y-auto">
            {visibleNavItems.map(item => (
              <Link
                key={item.href}
                to={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive(item.href) ? 'bg-primary text-primary-foreground' : 'text-foreground/70 hover:bg-secondary hover:text-foreground'
                }`}
              >
                <item.icon className="w-4 h-4 shrink-0" />
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="p-3 border-t">
            <div className="text-xs text-muted-foreground mb-1 px-3 truncate">{session?.email}</div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-primary px-3 mb-2.5">{role}</div>
            <button onClick={handleLogout} className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors w-full">
              <LogOut className="w-4 h-4 shrink-0" /> Logout
            </button>
          </div>
        </aside>

        {/* Overlay */}
        {sidebarOpen && <div className="fixed inset-0 z-40 bg-foreground/30 md:hidden" onClick={() => setSidebarOpen(false)} />}

        {/* Main content */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 border-b bg-card flex items-center px-4 gap-3 shrink-0">
            <button onClick={() => setSidebarOpen(true)} className="md:hidden p-1.5 rounded-lg hover:bg-secondary transition-colors">
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="!text-sm !mb-0 font-heading font-bold truncate">{settings.siteName} Admin</h1>
          </header>
          <main className="flex-1 overflow-y-auto p-4 md:p-6">
            <Outlet />
          </main>
        </div>
      </div>
    </>
  );
}