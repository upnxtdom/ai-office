import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { parseConfig } from './src/config/schema.ts'

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env }
  const file = env.OFFICE_CONFIG || 'office.config.json'
  const config = parseConfig(JSON.parse(readFileSync(resolve(file), 'utf8')), file)
  const source = JSON.stringify(config)
  return {
    plugins: [react(), {
      name: 'office-config',
      configureServer(server) {
        server.middlewares.use('/office-config.json', (_req, res) => {
          res.setHeader('Content-Type', 'application/json')
          res.end(source)
        })
      },
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'office-config.json', source })
      },
    }],
  }
})
