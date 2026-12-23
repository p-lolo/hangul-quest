// Optional, only to re-import approved artwork from PR #50. No Git access at build time.
import {execFileSync} from 'node:child_process'
import {mkdirSync,writeFileSync} from 'node:fs'
const ref='1749eef3b41feafe451d068be03afbaad5bdd1d9'
const read=name=>execFileSync('git',['show',ref+':collection-studio/web/'+name],{maxBuffer:4*1024*1024})
const {items,scenes}=JSON.parse(read('manifest.json'))
mkdirSync('src/collection',{recursive:true})
const copy=file=>writeFileSync('src/collection/'+file,read(file))
copy(scenes.mirror)
const rows=items.map(({id,name,group,rarity,design,mounts,mount,slots,illustration,files})=>{
  // Already composited poses share the exact anchors of the two editing layers.
  for(const [key,file] of Object.entries(files)){
    if(!key.includes('-')&&!(group==='cut'&&key==='icon'))copy(file.path)
  }
  return JSON.stringify({id,name,group,rarity,design,mounts,mount,size:files.part?.size,position:slots?.attic,illustration})
})
writeFileSync('src/catalog.ts','// Generated from '+ref+' by scripts/import-collection.mjs\nexport const catalog=[\n  '+rows.join(',\n  ')+'\n] as const\n')
