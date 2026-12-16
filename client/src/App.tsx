import { lazy, Suspense } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { LangProvider, type Lang } from './i18n';
import { useSeo } from './lib/seo';
import { Layout } from './components/layout/Layout';
import { ErrorBoundary } from './components/routing/ErrorBoundary';
import { PageSkeleton } from './components/routing/PageSkeleton';
import { ScrollManager } from './components/routing/ScrollManager';

// Each page downloads only when it is opened.
const HomePage = lazy(() => import('./pages/home/HomePage'));
const BrandPage = lazy(() => import('./pages/brand/BrandPage'));
const BookingPage = lazy(() => import('./pages/booking/BookingPage'));
const TrackPage = lazy(() => import('./pages/track/TrackPage'));
const NotFoundPage = lazy(() => import('./pages/not-found/NotFoundPage'));
const AdminApp = lazy(() => import('./admin/AdminApp'));

/** The public website. Add a new page here, in lib/seo.ts (title and description) and in scripts/prerender.mjs. */
function PublicSite() {
  const { pathname } = useLocation();
  const path = pathname.replace(/\/+$/, '') || '/';
  useSeo(path);
  return (
    <Layout>
      <ScrollManager />
      <ErrorBoundary key={path}>
        <Suspense fallback={<PageSkeleton />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/epson-service-center" element={<BrandPage id="epson" />} />
            <Route path="/hp-service-center" element={<BrandPage id="hp" />} />
            <Route path="/book-appointment" element={<BookingPage />} />
            <Route path="/track-service" element={<TrackPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </Layout>
  );
}

/** The admin area has its own layout and is never prerendered. */
function Root() {
  const { pathname } = useLocation();
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return <Suspense fallback={null}><Routes><Route path="/admin/*" element={<AdminApp />} /></Routes></Suspense>;
  }
  return <PublicSite />;
}

export function App({ lang }: { lang: Lang }) {
  return (
    <LangProvider initial={lang}>
      <MotionConfig reducedMotion="user"><Root /></MotionConfig>
    </LangProvider>
  );
}
