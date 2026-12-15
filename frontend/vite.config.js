import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode, isSsrBuild }) => {
  return {
    plugins: [react()],
    esbuild: {
      drop: mode === 'production' ? ['console', 'debugger'] : [],
    },
    build: {
      outDir: 'dist',
      assetsDir: 'assets',
      // The prerender build (--ssr) runs in Node and keeps React external, so no vendor chunk there.
      rollupOptions: isSsrBuild ? {} : {
        output: {
          manualChunks: {
            vendor: ['react', 'react-dom', 'react-router-dom']
          }
        }
      }
    },
    // Bundle these into the prerender build: they ship CommonJS that Node cannot import by name.
    ssr: {
      noExternal: ['react-helmet-async', 'react-datepicker', 'react-phone-number-input', 'framer-motion', 'date-fns']
    },
    server: {
      port: 3000,
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:5001',
          changeOrigin: true
        }
      }
    }
  }
})


