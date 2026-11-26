import { resolve } from 'path'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin({ exclude: ['node-thermal-printer', 'detect-port'] })],
    build: {
      lib: {
        entry: resolve(__dirname, 'electron/main.ts'),
        fileName: () => 'index.js'
      }
    }
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    build: {
      lib: {
        entry: resolve(__dirname, 'electron/preload.ts'),
        fileName: () => 'index.js'
      }
    }
  },
  renderer: {
    root: resolve(__dirname),
    resolve: {
      alias: {
        '@': resolve(__dirname, 'src')
      }
    },
    plugins: [react()],
    // In development the screens come from this server; /api is forwarded to the POS service so the
    // login cookie and every request share one origin, exactly as in the packaged app.
    server: { proxy: { '/api': { target: 'http://127.0.0.1:5292', changeOrigin: false } } },
    build: {
      rollupOptions: {
        input: resolve(__dirname, 'index.html')
      }
    }
  }
})
