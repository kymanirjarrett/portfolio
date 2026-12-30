# Portfolio

> My personal portfolio, built on React, TypeScript, Tailwind CSS, and three.js :)\
> See it here: [kymanij.vercel.app](https://kymanij.vercel.app)

## Stack

- **App:** React 18, TypeScript, React Router, and Tailwind CSS, built with Vite and hosted on Vercel
- **Graphics:** three.js through react-three-fiber and drei
- **Smooth scrolling:** Lenis and Motion
- **Animations:** CSS keyframes for entrances and the Web Animations API for exits, with reduced motion supported
- **Tests:** Vitest and Playwright, run by GitHub Actions on every pull request

## Project structure

```
src/
  pages/        one file per page
  components/   UI and the 3D scenes
  data/         the text and content
  hooks/, lib/  shared logic
  test/         unit tests
e2e/            browser tests
scripts/        turns each page into HTML at build time
```

## Routes

- `/` landing page
- `/experience` education and internships
- `/projects` everything I've built
- `/projects/<name>` a breakdown modal of each project I've built
- `/leadership` what I do outside of code
