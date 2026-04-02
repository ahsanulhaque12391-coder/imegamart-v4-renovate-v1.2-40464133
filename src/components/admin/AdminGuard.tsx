import { Navigate } from 'react-router-dom';
import { isAdminLoggedIn } from '@/lib/adminAuth';
import { getAdminRoutes } from '@/lib/adminPath';
import { useSiteSettingsStore } from '@/lib/siteSettings';

export default function AdminGuard({ children }: { children: React.ReactNode }) {
  const adminPath = useSiteSettingsStore((s) => (s.settings as any).adminPath);
  const routes = getAdminRoutes(adminPath);
  
  if (!isAdminLoggedIn()) {
    return <Navigate to={routes.login} replace />;
  }
  return <>{children}</>;
}
