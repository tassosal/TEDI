import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const tlsDir = path.resolve(__dirname, '../eventhub-api/src/main/resources/tls')
const useHttps = process.env.VITE_HTTPS === 'true'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: useHttps ? {
    https: {
      cert: fs.readFileSync(path.join(tlsDir, 'localhost-cert.pem')),
      key: fs.readFileSync(path.join(tlsDir, 'localhost-key.pem'))
    }
  } : undefined
})
