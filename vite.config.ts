import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'url'
import vercel from './vercel.json'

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
    rollupOptions: {
      output: {
        // three.js is deliberately left out of manualChunks. Naming it here made
        // Vite preload it from index.html, defeating the lazy import of the
        // scenes. Left alone, Rollup keeps it in the lazy chunks.
        // The prerender build leaves packages out, so it has nothing to group.
        manualChunks: isSsrBuild
          ? undefined
          : { 'react-vendor': ['react', 'react-dom', 'react-router-dom'] },
      },
    },
  },
}))
