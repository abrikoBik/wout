import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), {
    name: 'workout-shell',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const icons = ['manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png']
      const files = [...Object.keys(bundle), ...icons].map(name => '/' + name)
      const version = createHash('sha256').update(JSON.stringify(files))
      for (const file of icons) version.update(readFileSync('public/' + file))
      version.update(bundle['index.html'].source)
      const source = readFileSync('sw.js', 'utf8')
        .replace('__VERSION__', version.digest('hex').slice(0, 16))
        .replace('__FILES__', JSON.stringify(files))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  }],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
      '/health': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
})
