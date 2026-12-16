import { StrictMode } from 'react';
import { prerenderToNodeStream } from 'react-dom/static';
import { StaticRouter } from 'react-router-dom';
import { text } from 'node:stream/consumers';
import { App } from './App';
export { headHtml, publicRoutes } from './lib/seo';

/** Used only at build time by scripts/prerender.mjs. Waits for lazy pages before returning. */
export async function render(path: string) {
  const { prelude } = await prerenderToNodeStream(
    <StrictMode><StaticRouter location={path}><App lang="en" /></StaticRouter></StrictMode>,
  );
  return text(prelude);
}
