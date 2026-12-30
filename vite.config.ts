import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  const apiTarget = env.VITE_API_TARGET || env.VITE_API_BASE_URL || env.VITE_API_URL || 'http://127.0.0.1:8000'

  // Testing-tools code is included ONLY in explicitly non-production builds.
  // VITE_ENVIRONMENT wins; otherwise the Vite mode decides (dev server =
  // development, `vite build` = production). Injected as a literal boolean
  // so Rollup/esbuild dead-code-eliminates the whole testing module tree
  // from production bundles — no test accounts or test card strings ship.
  const buildEnvironment = (env.VITE_ENVIRONMENT || (mode === 'production' ? 'production' : 'development')).toLowerCase()
  const isNonProductionBuild = ['development', 'staging', 'test'].includes(buildEnvironment)

  return {
    plugins: [react()],
    base: '/',
    define: {
      __PG_NON_PRODUCTION_BUILD__: JSON.stringify(isNonProductionBuild),
    },
    server: {
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
          secure: false,
          rewrite: (path) => path.replace(/^\/api/, ''),
        },
      },
    },
    build: {
      outDir: 'dist',
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return

            if (id.includes('/recharts/')) {
              return 'charts'
            }

            if (
              id.includes('/react/') ||
              id.includes('/react-dom/') ||
              id.includes('/react-router-dom/') ||
              id.includes('/react-router/')
            ) {
              return 'vendor'
            }
          }
        }
      }
    }
  }
})
