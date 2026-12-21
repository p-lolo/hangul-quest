import {defineConfig} from '@playwright/test'
const url='http://127.0.0.1:4173'+(process.env.APP_BASE||'/hangul-quest/')
export default defineConfig({
  testDir:'tests',use:{baseURL:url},
  webServer:{command:'npm run preview -- --host 127.0.0.1 --strictPort',url}
})
