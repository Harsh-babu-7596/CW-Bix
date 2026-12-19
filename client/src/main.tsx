// Global styles first, so component styles (imported by each component) come after them.
import './styles/index.css';
import './lib/zod-setup';
import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import { storedLang } from './i18n';

const root = document.getElementById('root')!;
const lang = storedLang();
const path = location.pathname.replace(/\/+$/, '') || '/';
const app = <StrictMode><BrowserRouter><App lang={lang} /></BrowserRouter></StrictMode>;

// Prerendered HTML is English and belongs to one route. Anything else (Hindi, or a link
// that preselects a service centre) renders fresh.
if (root.firstElementChild && document.documentElement.dataset.route === path && !location.search && lang === 'en') hydrateRoot(root, app);
else { root.replaceChildren(); createRoot(root).render(app); }
