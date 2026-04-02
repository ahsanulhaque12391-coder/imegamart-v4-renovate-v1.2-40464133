import { lazy, Suspense, useEffect, memo, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes, useLocation, Navigate } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { CartProvider } from '@/contexts/CartContext';
import { MobileMenuProvider } from '@/contexts/MobileMenuContext';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import MobileBottomNav from '@/components/layout/MobileBottomNav';
import WhatsAppButton from '@/components/layout/WhatsAppButton';
import MobileMenuDrawer from '@/components/layout/MobileMenuDrawer';
import TrackingScripts from '@/components/TrackingScripts';
import ErrorBoundary from '@/components/ErrorBoundary';
import { ADMIN_PATH, getAdminPath } from '@/lib/adminPath';
import { loadSiteSettingsFromApi, applyFavicon, useSiteSettingsStore } from '@/lib/siteSettings';

// Public pages
const HomePage = lazy(() => import('./pages/Index'));
const ShopPage = lazy(() => import('./pages/ShopPage'));
const ProductPage = lazy(() => import('./pages/ProductPage'));
const CartPage = lazy(() => import('./pages/CartPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const FAQPage = lazy(() => import('./pages/FAQPage'));
const ShippingPolicy = lazy(() => import('./pages/ShippingPolicy'));
const ReturnPolicy = lazy(() => import('./pages/ReturnPolicy'));
const RefundPolicy = lazy(() => import('./pages/RefundPolicy'));
const NotFound = lazy(() => import('./pages/NotFound'));
const BkashCallback = lazy(() => import('./pages/BkashCallback'));

// Admin pages
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'));
const AdminForgotPassword = lazy(() => import('./pages/admin/AdminForgotPassword'));
const AdminResetPassword = lazy(() => import('./pages/admin/AdminResetPassword'));
const AdminLayout = lazy(() => import('./components/admin/AdminLayout'));
const AdminGuard = lazy(() => import('./components/admin/AdminGuard'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminProducts = lazy(() => import('./pages/admin/AdminProducts'));
const AdminOrders = lazy(() => import('./pages/admin/AdminOrders'));
const AdminCategories = lazy(() => import('./pages/admin/AdminCategories'));
const AdminCoupons = lazy(() => import('./pages/admin/AdminCoupons'));
const AdminCourier = lazy(() => import('./pages/admin/AdminCourier'));
const AdminFraudChecker = lazy(() => import('./pages/admin/AdminFraudChecker'));
const AdminContent = lazy(() => import('./pages/admin/AdminContent'));
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings'));
const AdminSystemMonitor = lazy(() => import('./pages/admin/AdminSystemMonitor'));
const AdminBackups = lazy(() => import('./pages/admin/AdminBackups'));
const AdminSystemLogs = lazy(() => import('./pages/admin/AdminSystemLogs'));
const AdminThemes = lazy(() => import('./pages/admin/AdminThemes'));
const AdminReviews = lazy(() => import('./pages/admin/AdminReviews'));
const AdminSubscribers = lazy(() => import('./pages/admin/AdminSubscribers'));

// Optimized QueryClient with deduplication & caching
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60_000, // 5 min default
      gcTime: 10 * 60_000, // 10 min garbage collection
      refetchOnWindowFocus: false,
      retry: 1,
      refetchOnMount: false, // prevents duplicate requests
    },
  },
});

function PageLoader() {
  return (
    <div className="container py-10">
      <div className="animate-pulse space-y-4">
        <div className="h-8 bg-secondary rounded w-1/3" />
        <div className="h-64 bg-secondary rounded" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <div key={i} className="h-48 bg-secondary rounded" />)}
        </div>
      </div>
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); }, [pathname]);
  return null;
}

function AppInitializer() {
  useEffect(() => {
    loadSiteSettingsFromApi().then((s) => {
      applyFavicon(s.faviconUrl);
    });
  }, []);
  return null;
}

function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col min-h-screen">
      <TrackingScripts />
      <Header />
      <div className="flex-1 pb-20 md:pb-0">
        <Suspense fallback={<PageLoader />}>{children}</Suspense>
      </div>
      <Footer />
      <MobileBottomNav />
      <MobileMenuDrawer />
      <WhatsAppButton />
    </div>
  );
}

const App = () => (
  <ErrorBoundary>
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <CartProvider>
          <MobileMenuProvider>
            <TooltipProvider>
              <Toaster />
              <BrowserRouter>
                <AppInitializer />
                <ScrollToTop />
                <Suspense fallback={<PageLoader />}>
                  <Routes>
                  {/* Public routes */}
                  <Route path="/" element={<PublicLayout><HomePage /></PublicLayout>} />
                  <Route path="/shop" element={<PublicLayout><ShopPage /></PublicLayout>} />
                  <Route path="/product/:slug" element={<PublicLayout><ProductPage /></PublicLayout>} />
                  <Route path="/cart" element={<PublicLayout><CartPage /></PublicLayout>} />
                  <Route path="/contact" element={<PublicLayout><ContactPage /></PublicLayout>} />
                  <Route path="/faq" element={<PublicLayout><FAQPage /></PublicLayout>} />
                  <Route path="/shipping-policy" element={<PublicLayout><ShippingPolicy /></PublicLayout>} />
                  <Route path="/return-policy" element={<PublicLayout><ReturnPolicy /></PublicLayout>} />
                  <Route path="/refund-policy" element={<PublicLayout><RefundPolicy /></PublicLayout>} />
                  <Route path="/bkash/callback" element={<PublicLayout><BkashCallback /></PublicLayout>} />

                  {/* Admin routes */}
                  <Route path={`${ADMIN_PATH}/login`} element={<AdminLogin />} />
                  <Route path={`${ADMIN_PATH}/forgot-password`} element={<AdminForgotPassword />} />
                  <Route path={`${ADMIN_PATH}/reset-password`} element={<AdminResetPassword />} />
                  <Route path={ADMIN_PATH} element={<AdminGuard><AdminLayout /></AdminGuard>}>
                    <Route index element={<AdminDashboard />} />
                    <Route path="products" element={<AdminProducts />} />
                    <Route path="orders" element={<AdminOrders />} />
                    <Route path="categories" element={<AdminCategories />} />
                    <Route path="coupons" element={<AdminCoupons />} />
                    <Route path="courier" element={<AdminCourier />} />
                    <Route path="fraud" element={<AdminFraudChecker />} />
                    <Route path="content" element={<AdminContent />} />
                    <Route path="settings" element={<AdminSettings />} />
                    <Route path="system-monitor" element={<AdminSystemMonitor />} />
                    <Route path="system-logs" element={<AdminSystemLogs />} />
                    <Route path="backups" element={<AdminBackups />} />
                    <Route path="themes" element={<AdminThemes />} />
                    <Route path="reviews" element={<AdminReviews />} />
                    <Route path="subscribers" element={<AdminSubscribers />} />
                  </Route>

                  {/* 404 */}
                  <Route path="*" element={<PublicLayout><NotFound /></PublicLayout>} />
                </Routes>
              </Suspense>
            </BrowserRouter>
            </TooltipProvider>
          </MobileMenuProvider>
        </CartProvider>
      </QueryClientProvider>
    </HelmetProvider>
  </ErrorBoundary>
);

export default App;
