import { defineConfig, type Plugin, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'
import wilayahHandler from './api/wilayah.js'
import sekolahHandler from './api/sekolah.js'
import paymentCreateHandler from './api/payment/create.js'
import paymentWebhookHandler from './api/payment/webhook.js'
import simulatePaymentHandler from './api/dev/simulate-payment.js'

function localApi(): Plugin {
  return {
    name: 'local-api-proxy',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = req.url?.split('?')[0]
        if (pathname === '/api/wilayah') return void wilayahHandler(req, res)
        if (pathname === '/api/sekolah') return void sekolahHandler(req, res)
        if (pathname === '/api/payment/create') return void paymentCreateHandler(req, res)
        if (pathname === '/api/payment/webhook') return void paymentWebhookHandler(req, res)
        if (pathname === '/api/dev/simulate-payment') return void simulatePaymentHandler(req, res)
        next()
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  Object.assign(process.env, env)

  return {
  plugins: [react(), tailwindcss(), localApi()],
  server: {
    watch: {
      usePolling: true,
      interval: 500,
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  }
})
