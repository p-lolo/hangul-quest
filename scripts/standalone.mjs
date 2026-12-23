// Single-file preview, kept outside dist and the repository.
import {readFileSync,writeFileSync, readdirSync} from 'node:fs'
import {build} from 'vite'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
let root='dist'
if(readdirSync(root+'/assets').filter(n=>n.endsWith('.js')).length>1){
  process.env.QUEST_SINGLE='1'
  root=mkdtempSync(join(tmpdir(),'quest-bundle-'))
  process.on('exit',()=>rmSync(root,{recursive:true,force:true}))
  await build({build:{outDir:root},logLevel:'error'})
}
const read=name=>readFileSync(root+'/'+name,'utf8')
let html=read('index.html')
const dir=readdirSync(root+'/assets')
const asset=ext=>read('assets/'+dir.find(x=>x.endsWith(ext)))
let css=asset('.css'),js=asset('.js')
const data={}
for(const name of dir.filter(x=>/\.(png|webp|woff2)$/.test(x))){
  const type=name.endsWith('.woff2')?'font/woff2':name.endsWith('.webp')?'image/webp':'image/png'
  const uri='data:'+type+';base64,'+readFileSync(root+'/assets/'+name).toString('base64')
  const url='/hangul-quest/assets/'+name
  if(type==='font/woff2'){css=css.replaceAll(url,uri);continue}
  data[name]=uri
  js=js.replaceAll(JSON.stringify(url),'pictures['+JSON.stringify(name)+']')
  css=css.replaceAll(url,'PICTURE:'+name)
}
if((css+js).includes('/hangul-quest/assets/'))throw Error('Unresolved assets')
html=html.replace(/<link rel="stylesheet"[^>]+>/,'').replace(/<script [^>]+><\/script>/,()=>`<script type="module">
const pictures=${JSON.stringify(data)}
for(const key in pictures){
  // The voyage gallery has dozens of large sheets. Vite eagerly enumerates
  // file names, but only materialize a blob when the URL is actually used.
  const source=pictures[key]
  pictures[key]={toString:()=>materialize(key,source)}
}
function materialize(key,source){
  if(typeof pictures[key]==='string')return pictures[key]
  const encoded=source.split(",")[1]
  let bytes
  if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(encoded)
  else{
    const raw=atob(encoded)
    bytes=new Uint8Array(raw.length)
    for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
  }
  return pictures[key]=URL.createObjectURL(new Blob([bytes],{type:key.endsWith('.webp')?'image/webp':'image/png'}))
}
const sheet=document.createElement('style')
sheet.textContent=${JSON.stringify(css)}.replace(/PICTURE:([\\w-]+\\.(?:png|webp))/g,(_,name)=>pictures[name])
document.head.append(sheet);
${js.replaceAll('</script','<\\/script')}
</script>`)
writeFileSync('../Hangul-Quest-'+(process.argv[2]||'3I')+'.html',html)
