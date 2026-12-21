import {defineConfig} from 'vite'
import tailwind from '@tailwindcss/vite'
export default defineConfig({
  base: process.env.APP_BASE || '/hangul-quest/',
  publicDir: false,
  plugins: [tailwind()]
})
