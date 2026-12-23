import {released} from '../src/resonance/released.ts'
import {createHash} from 'node:crypto'
import {mkdirSync,writeFileSync,readdirSync,readFileSync} from 'node:fs'
const approved=new Set()
for(const {file} of released){
  if(!/^[a-f0-9]{64}\.mp3$/.test(file))throw Error('Invalid voice path')
  const bytes=readFileSync('voice-public/'+file)
  const digest=createHash('sha256').update(bytes).digest('hex')
  if(!bytes.length||bytes.length>2500000||digest+'.mp3'!==file||readFileSync('src/resonance/pack.ts','utf8').includes(digest))throw Error('Unapproved voice asset')
  mkdirSync('dist/voice',{recursive:true})
  writeFileSync('dist/voice/'+file,bytes)
  approved.add(file)
}
for(const path of readdirSync('dist',{recursive:true,withFileTypes:true})){
  if(path.isDirectory())continue
  const image=path.parentPath==='dist/assets' && /^(nightAtlas|nightStages|folio|dokkaebi|magic|mimic|hero|cosmetic-slime|gate-golem)-[\w-]+\.webp$/.test(path.name)
  const card=path.parentPath==='dist/assets' && /^(chapel|campus|desk|teacher|halls|stages|mirror|csb-(?:wear|head|room|pet|fx|cut)-[0-9]{2}-(?:stand|idle|attack|jump|icon|part|item|friend|motion|still|portrait|trail)|room|looks|costumes|fork|(?:view|boss|card|map)[0-9]+|trainLogo|[12]0[AB]|30[ABR])-[\w-]+\.webp$/.test(path.name)
  const font=path.parentPath==='dist/assets' && /^(Hangul|Rounded)-[\w-]+\.woff2$/.test(path.name)
  const voice=path.parentPath==='dist/voice'&&approved.has(path.name)
  if(!voice && !card && !font && !image && !(path.parentPath==='dist'&&path.name==='index.html'||path.parentPath==='dist/assets'&&/^[\w-]+\.(js|css)$/.test(path.name)))throw Error('Unexpected build asset')
  const content=readFileSync(path.parentPath+'/'+path.name,'utf8')
  if(/ANKINIZE_API_KEY|HQ_PRIVATE_CANARY|BEGIN [A-Z ]*PRIVATE KEY|github_pat_|ghp_|ankinize\.com\/api/i.test(content))
    throw Error('Private marker in build')
}
