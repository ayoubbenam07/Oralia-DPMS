import { resolve } from 'path'
import { defineConfig } from 'electron-vite'
import { loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const DEFAULT_API_BASE_URL = 'https://oralia-dpms-backend.vercel.app/api/v1'

function buildCspContent(apiBaseUrl: string, isDev: boolean): string {
  const connectSources = new Set<string>(["'self'"])
  try {
    const parsed = new URL(apiBaseUrl)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      connectSources.add(parsed.origin)
      connectSources.add(parsed.origin.replace(/^https:/, 'wss:').replace(/^http:/, 'ws:'))
    }
  } catch {
    const fallback = new URL(DEFAULT_API_BASE_URL)
    connectSources.add(fallback.origin)
    connectSources.add(fallback.origin.replace(/^https:/, 'wss:'))
  }
  if (isDev) {
    connectSources.add('http://localhost:5001')
    connectSources.add('ws://localhost:5001')
  }
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    `connect-src ${Array.from(connectSources).join(' ')}`
  ].join('; ')
}

function cspMetaPlugin(): Plugin {
  let cspContent = buildCspContent(DEFAULT_API_BASE_URL, false)
  return {
    name: 'oralia-csp-meta',
    configResolved(config) {
      const env = loadEnv(config.mode, __dirname, '')
      const apiBaseUrl =
        env.VITE_API_BASE_URL || process.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL
      cspContent = buildCspContent(apiBaseUrl, config.command === 'serve')
    },
    transformIndexHtml(html) {
      return html.replace(
        /(<meta\s+http-equiv="Content-Security-Policy"\s+content=")[^"]*(")/,
        `$1${cspContent}$2`
      )
    }
  }
}

export default defineConfig({
  main: {},
  preload: {},
  renderer: {
    resolve: {
      alias: {
        '@renderer': resolve('src/renderer/src')
      }
    },
    plugins: [react(), tailwindcss(), cspMetaPlugin()]
  }
})
