import {defineConfig} from '@playwright/test'
const port=Number(process.env.ACADEMY_TEST_PORT||4173)
const url='http://127.0.0.1:'+port+(process.env.APP_BASE||'/hangul-quest/')
export default defineConfig({
  testDir:'tests',use:{baseURL:url},
  webServer:{command:'npm run preview -- --host 127.0.0.1 --strictPort --port '+port,url}
})
