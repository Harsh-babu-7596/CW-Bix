import { StrictMode } from 'react';
import { prerenderToNodeStream } from 'react-dom/static';
import { StaticRouter } from 'react-router-dom';
import { text } from 'node:stream/consumers';
import { App } from './App';
export { headHtml, publicRoutes } from './lib/seo';

/**
 * Used only at build time by scripts/prerender.mjs. Waits for lazy pages before returning.
 * React moves any Suspense boundary over progressiveChunkSize (about 12 KB) into a hidden block that a script
 * reveals later; with JavaScript off (some crawlers, link previews) the page would look empty. Infinity keeps it inline.
 */
export async function render(path: string) {
  const { prelude } = await prerenderToNodeStream(
    <StrictMode><StaticRouter location={path}><App lang="en" /></StaticRouter></StrictMode>,
    { progressiveChunkSize: Number.POSITIVE_INFINITY },
  );
  const html = await text(prelude);
  if (/<div hidden id="S:\d+">/.test(html)) throw new Error(`Prerender of ${path} still has content that needs a script to show`);
  return html;
}
