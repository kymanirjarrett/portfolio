# 1. Prerender pages with a small build script

Date: 2026-12-26. Status: accepted.

## Context

Every route shipped an empty `<div id="root">`. Most AI crawlers do not run JavaScript, so they saw no content, and every page shared one title and canonical URL.

## Options

- **React Router's prerendering.** The official route, but it needs the framework plugin. Its current version (8) requires React 19 and Vite 7, and the site is on React 18 and Vite 6.
- **vite-react-ssg.** Supports React 18 and Vite 6, but declares React Router 6 as its peer, and the site is on 7.
- **Vike.** A full framework with its own routing, and it needs Vite 7.
- **Our own script.** `renderToString` and `StaticRouter` are already installed.

## Decision

Our own script, `scripts/prerender.mjs`, which runs at the end of `npm run build`. It renders each page in `src/data/pages.ts`, fills in its head tags, and writes the sitemap and `llms.txt`. The browser hydrates the result.

## Consequences

- No new dependency, and the pages and animations stay as they were.
- The first render must match the HTML, so anything only the browser knows (screen size, WebGL, reduced motion) has to start from a fixed value. `useMediaQuery` handles this.
- A new page needs a route in `src/App.tsx` and an entry in `src/data/pages.ts`.
- Reconsider React Router's prerendering if the site moves to React 19.
