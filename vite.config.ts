import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'url'
import vercel from './vercel.json' with { type: 'json' }

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  // The same headers as the live site, so the browser tests catch a policy that blocks something.
  preview: {
    headers: Object.fromEntries(vercel.headers[0].headers.map(({ key, value }) => [key, value])),
  },
  build: {
    target: 'esnext',
    rolldownOptions: {
      output: {
        // three.js is deliberately left out of the groups. Naming it here made
        // Vite preload it from index.html, defeating the lazy import of the
        // scenes. Left alone, it stays in the lazy chunks.
        // The prerender build leaves packages out, so it has nothing to group.
        codeSplitting: isSsrBuild || {
          groups: [
            {
              name: 'react-vendor',
              test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/,
            },
          ],
        },
      },
    },
  },
}))
