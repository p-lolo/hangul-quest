import { build } from 'vite'
await build({
  configFile: false,
  envDir: false,
  publicDir: false,
  base: '/',
  build: { outDir: 'server/dialogue/dist', rollupOptions: { input: 'dialogue.html' } },
})
