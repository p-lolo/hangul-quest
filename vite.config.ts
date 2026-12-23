import {defineConfig} from 'vite'
import tailwind from '@tailwindcss/vite'
export default defineConfig({
  base: process.env.APP_BASE || '/hangul-quest/',
  build: process.env.QUEST_SINGLE ? {cssCodeSplit:false,rollupOptions:{output:{inlineDynamicImports:true}}} : {},
  publicDir: false,
  plugins: [tailwind()]
})
