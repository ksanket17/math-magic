import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // GitHub Pages serves from /<repo-name>/ — set via env var in CI
  base: process.env.VITE_BASE_PATH || '/',
  // Let Vite pre-bundle TF.js — avoids 2000+ unbundled module requests in dev
  optimizeDeps: {
    include: ['@tensorflow/tfjs']
  },
  build: {
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      output: {
        manualChunks: {
          tensorflow: ['@tensorflow/tfjs']
        }
      }
    }
  }
})
