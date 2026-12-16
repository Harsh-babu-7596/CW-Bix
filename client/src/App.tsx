import { Component, lazy, Suspense, useEffect, type ReactNode } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { LangProvider, useLang, type Lang } from './i18n';
import { useSeo } from './lib/seo';
import { Layout } from './components/Layout';

const Home = lazy(() => import('./pages/Home'));
const Brand = lazy(() => import('./pages/Brand'));
const Booking = lazy(() => import('./pages/Booking'));
const Track = lazy(() => import('./pages/Track'));
const NotFound = lazy(() => import('./pages/NotFound'));
const AdminApp = lazy(() => import('./admin/AdminApp'));

function CrashMessage() {
  const { t } = useLang();
  return (
    <div className="wrap grid min-h-[60vh] place-content-center gap-5 text-center">
      <p className="text-lg">{t.common.crash}</p>
      <button className="btn btn-primary mx-auto" onClick={() => location.reload()}>{t.common.reload}</button>
    </div>
  );
}
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <CrashMessage /> : this.props.children; }
}

function PageSkeleton() {
  const { t } = useLang();
  return (
    <div className="wrap grid min-h-[70vh] content-start gap-6 py-20" role="status" aria-label={t.common.loading}>
      <div className="skeleton h-14 w-3/4" /><div className="skeleton h-6 w-1/2" /><div className="skeleton h-72" />
    </div>
  );
}

/** Goes to #section once the page that contains it has loaded, otherwise to the top. */
function ScrollManager() {
  const { pathname, hash, key } = useLocation();
  useEffect(() => {
    if (!hash) { if (key !== 'default') window.scrollTo({ top: 0, behavior: 'instant' }); return; }
    let tries = 0;
    const timer = setInterval(() => {
      const el = document.getElementById(hash.slice(1));
      if (el) el.scrollIntoView();
      if (el || ++tries > 40) clearInterval(timer);
    }, 50);
    return () => clearInterval(timer);
  }, [pathname, hash, key]);
  return null;
}

function Pages() {
  const { pathname } = useLocation();
  const path = pathname.replace(/\/+$/, '') || '/';
  useSeo(path);
  return (
    <Layout>
      <ScrollManager />
      <Boundary key={path}>
        <Suspense fallback={<PageSkeleton />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/epson-service-center" element={<Brand id="epson" />} />
            <Route path="/hp-service-center" element={<Brand id="hp" />} />
            <Route path="/book-appointment" element={<Booking />} />
            <Route path="/track-service" element={<Track />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </Boundary>
    </Layout>
  );
}

/** The admin area has its own layout and is never prerendered. */
function Root() {
  const { pathname } = useLocation();
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return <Suspense fallback={null}><Routes><Route path="/admin/*" element={<AdminApp />} /></Routes></Suspense>;
  }
  return <Pages />;
}

export function App({ lang }: { lang: Lang }) {
  return (
    <LangProvider initial={lang}>
      <MotionConfig reducedMotion="user"><Root /></MotionConfig>
    </LangProvider>
  );
}
