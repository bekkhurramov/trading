import { defineConfig } from '@playwright/test'

import { existsSync } from 'node:fs'

// QA credentials stay in the Node test runner. Vite only exposes VITE_ variables.
if (existsSync('.env.test.local')) process.loadEnvFile('.env.test.local')

export default defineConfig({
  testDir:'./tests/browser',
  use:{baseURL:'http://127.0.0.1:4186',channel:process.env.PLAYWRIGHT_CHANNEL,actionTimeout:15000},
  webServer:{command:'npm run preview -- --host 127.0.0.1 --port 4186 --strictPort',url:'http://127.0.0.1:4186'}
})
