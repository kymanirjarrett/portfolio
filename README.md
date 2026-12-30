# Portfolio

> My personal portfolio, built on React, TypeScript, Tailwind CSS, and three.js :)
>
> See it here: [kymanij.vercel.app](https://kymanij.vercel.app)

## Stack

- **App:** React 18, TypeScript, React Router, and Tailwind CSS, built with Vite and hosted on Vercel.
- **Graphics:** three.js through react-three-fiber and drei. The palm tree, the blocks that spell my name, the experience spiral, and the projects ribbon are real 3D scenes. The ribbon's bend and the water pointer are shaders I run on the graphics card. They load after the page is readable, and an image or plain HTML takes over where WebGL is missing.
- **Scroll motion:** Lenis smooths the scrolling. The spiral works out every card's place from the scroll position, so it plays forwards and backwards. The projects ribbon follows the wheel or a drag and never ends, and neither do each project's pictures.
- **Animations:** Page entrances are CSS keyframes. Exits use the browser's Web Animations API, timed by Motion. Everything calms down if you prefer reduced motion.
- **Search and AI:** Every page is prerendered to HTML at build time, so crawlers can read it without JavaScript ([why and how](docs/adr/0001-prerender-pages.md)).
- **Tests:** Vitest and Playwright, run by GitHub Actions on every pull request.

## Project structure

```mermaid
flowchart LR
  data["src/data<br/>typed content"] --> pages["src/pages<br/>one per route"]
  components["src/components<br/>UI and 3D scenes"] --> pages
  shared["src/hooks, src/lib<br/>shared logic"] --> components
  shared --> pages
  pages --> app["src/App.tsx<br/>routes and transitions"]
  app --> script["scripts/prerender.mjs"]
  script --> dist["dist<br/>HTML for every page"]
  tests["src/test, e2e"] -.-> app
```

## Routes

- `/` says hello
- `/experience` is my education and internships, on a spiral of postcards
- `/projects` is what I've built, on a ribbon of cards between the sand and the sea
- `/projects/<name>` opens one of them: what it is, how it works, and its pictures
- `/leadership` is what I do outside of code
