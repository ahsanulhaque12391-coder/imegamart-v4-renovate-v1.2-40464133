import { Navigate } from 'react-router-dom';
import { isAdminLoggedIn } from '@/lib/adminAuth';
import { adminRoutes } from '@/lib/adminPath';

export default function AdminGuard({ children }: { children: React.ReactNode }) {
  if (!isAdminLoggedIn()) {
    return <Navigate to={adminRoutes.login} replace />;
  }
  return <>{children}</>;
}
