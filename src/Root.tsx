import { lazy, Suspense, useRef } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { CODES } from './lib/i18n';
import { Header, Footer } from './components/Chrome';
import { HeadSync, useReveal, ScrollProgress } from './components/Bits';
import Home from './pages/Home';
import { About, Mission, Director, Board, Team, Reports, Awards, Funders, Partners } from './pages/About';
import { Programs, Program } from './pages/Programs';
import { Events, AlbumPage, News, Donate, Contact, Volunteer, Booking, Help, Legal } from './pages/Other';
import NotFound from './pages/NotFound';
import CustomPage from './pages/CustomPage';
import Sections from './components/Sections';
import { useLang } from './lib/i18n';
import { useEditVersion, edit } from './editor/flag';
import { isHidden } from './lib/content';

// The visual editor exists only in the editor build (VITE_EDITOR=1); the public site never loads it.
const EditorUI = import.meta.env.VITE_EDITOR ? lazy(() => import('./editor/Editor')) : null;
const SignInPill = import.meta.env.VITE_EDITOR ? lazy(() => import('./editor/Editor').then((m) => ({ default: m.SignInPill }))) : null;

const PAGES: [string, React.ReactNode][] = [
  ['', <Home />], ['/about', <About />], ['/about/mission', <Mission />], ['/about/executive-director', <Director />], ['/about/board', <Board />],
  ['/about/team', <Team />], ['/about/annual-reports', <Reports />], ['/about/awards', <Awards />], ['/about/funders', <Funders />], ['/about/partners', <Partners />],
  ['/services', <Programs />], ['/services/:id', <Program />], ['/events', <Events />], ['/events/:id', <AlbumPage />], ['/news', <News />],
  ['/donate', <Donate />], ['/volunteer', <Volunteer />], ['/booking', <Booking />], ['/contact', <Contact />], ['/help', <Help />],
  ['/accessibility', <Legal k="accessibility" />], ['/privacy', <Legal k="privacy" />], ['/terms', <Legal k="terms" />],
  ['/p/:slug', <CustomPage />],
];

export default function Root() {
  useReveal();
  useEditVersion(); // the visual editor re-renders the site after each edit
  const { base } = useLang();
  // After the first page, each new page fades in (the first one is already on screen from the prerendered HTML).
  const { pathname } = useLocation();
  const first = useRef(pathname);
  const moved = useRef(false);
  if (pathname !== first.current) moved.current = true;
  return (
    <>
      <HeadSync />
      <ScrollProgress />
      <Header />
      <main id="main" key={moved.current ? pathname : undefined} className={moved.current ? 'page-in' : undefined}>
        {isHidden(base) && !edit.active ? <NotFound /> : <>
        {isHidden(base) && <p data-editor-ui className="wrap mt-4 rounded-2xl bg-[#fdecea] p-4 font-bold text-[#9f2219]">This page is hidden: visitors see “page not found”. Use + Add → Hidden pages to show it again.</p>}
        <Routes>
          {PAGES.flatMap(([p, el]) => CODES.map((l) => <Route key={l + p} path={l === 'en' ? p || '/' : `/${l}${p}`} element={el} />))}
          <Route path="*" element={<NotFound />} />
        </Routes>
        <Sections path={base} />
        </>}
      </main>
      <Footer />
      {EditorUI && edit.active && <Suspense fallback={null}><EditorUI /></Suspense>}
      {SignInPill && !edit.active && <Suspense fallback={null}><SignInPill /></Suspense>}
    </>
  );
}
