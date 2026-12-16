import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' — относительные пути: сайт работает и в подпапке GitHub Pages
// (https://имя.github.io/репозиторий/), и на своём домене, и локально.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 900,
  },
})
