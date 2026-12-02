import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const DATA_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '.data')
const DATA_FILE = path.join(DATA_DIR, 'progress.json')

// Tiny key/value store on disk so progress survives a cleared browser and is
// shared between devices (desktop + phone on the same Wi-Fi).
//   GET  /__state -> { state: { key: { v, t } }, urls: [lan urls] }
//   POST /__state    { entries: { key: { v, t } } }   (newest timestamp wins)
function progressStore() {
  let state = {}
  try {
    state = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'))
  } catch {}
  let timer
  const save = () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      fs.mkdirSync(DATA_DIR, { recursive: true })
      fs.writeFile(DATA_FILE, JSON.stringify(state), () => {})
    }, 250)
  }
  const lanUrls = (port) =>
    Object.values(os.networkInterfaces())
      .flat()
      .filter((n) => n && n.family === 'IPv4' && !n.internal)
      .map((n) => `http://${n.address}:${port}`)

  return {
    name: 'progress-store',
    configureServer(server) {
      server.middlewares.use('/__state', (req, res) => {
        const json = (code, body) => {
          res.statusCode = code
          res.setHeader('Content-Type', 'application/json')
          res.setHeader('Cache-Control', 'no-store')
          res.end(JSON.stringify(body))
        }
        if (req.method === 'GET') return json(200, { state, urls: lanUrls(server.config.server.port) })
        if (req.method !== 'POST') return json(405, { error: 'method' })
        let body = ''
        req.on('data', (chunk) => {
          body += chunk
          if (body.length > 4_000_000) req.destroy()
        })
        req.on('end', () => {
          try {
            const { entries } = JSON.parse(body)
            for (const [key, entry] of Object.entries(entries)) {
              if (typeof entry?.t !== 'number') continue
              if (!state[key] || entry.t >= state[key].t) state[key] = { v: entry.v ?? null, t: entry.t }
            }
            save()
            json(200, { ok: true })
          } catch {
            json(400, { error: 'bad json' })
          }
        })
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), progressStore()],
  server: {
    host: true, // reachable from a phone on the same network
    port: 5177,
    strictPort: true,
    // Vite rejects unknown Host headers; allow ngrok's public hostnames.
    allowedHosts: ['.ngrok-free.app', '.ngrok-free.dev', '.ngrok.app', '.ngrok.dev', '.ngrok.io'],
    watch: { ignored: ['**/.data/**'] },
  },
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-dom/client',
      'react/jsx-runtime',
      'react/jsx-dev-runtime',
      '@babel/standalone',
      '@testing-library/dom',
      '@testing-library/user-event',
    ],
  },
  build: {
    rollupOptions: { input: ['index.html', 'runner.html'] },
  },
})
