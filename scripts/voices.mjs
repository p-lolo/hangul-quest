// Node 24. No credentials, arbitrary text or renderer paths from the browser.
import {engine,config,authorize,conflictingGlosses,chars,renderer,reserve,retries} from './azure.mjs'
import {inventory} from '../src/resonance/catalog.ts'
import {createHash} from 'node:crypto'
import {mkdirSync,existsSync,readFileSync,renameSync,writeFileSync,rmdirSync,unlinkSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
const hash=data=>createHash('sha256').update(data).digest('hex')
const mode=process.argv[2]??'plan'
if(!['plan','sample','generate','inspect','release'].includes(mode))throw Error('plan | sample | generate | inspect | release')
const school=existsSync('src/academy/training.ts')?(await import('../src/academy/training.ts')).voiceSources:undefined
const refs=inventory(school)
const conflicts=conflictingGlosses(refs)
const tasks=new Map(),counts={}
for(const ref of refs){
 const area=ref.source.split('/')[0]
 counts[area]=(counts[area]??0)+1
 if(ref.exclude)continue
 const key=hash(JSON.stringify([config,ref.spoken]))
 ref.audio=key
 if(!tasks.has(key))tasks.set(key,{key,text:ref.spoken,ja:ref.ja,state:'hold',reason:'rights-unverified',source:'fixed',bytes:0,seconds:0,sha256:'',distribution:'none'})
}
const directory='private/resonance'
const plan='docs/resonance'
mkdirSync(plan,{recursive:true})
const save=(file,data)=>{writeFileSync(file+'.tmp',JSON.stringify(data)+'\n');renameSync(file+'.tmp',file)}
const load=file=>JSON.parse(readFileSync(file,'utf8'))
const output=(path)=>{const result=spawnSync('ffmpeg',['-v','error','-i',path,'-t','22','-f','s16le','-ac','1','-ar','24000','-'],{maxBuffer:2e6})
 if(result.status||result.stderr.length)throw Error('decode')
 return new Int16Array(result.stdout.buffer,result.stdout.byteOffset,result.stdout.length/2)}
function validate(task,file){
 if(!existsSync(file))throw Error('missing')
 const meta=spawnSync('ffprobe',['-v','error','-show_entries','stream=codec_name,sample_rate,channels,bit_rate','-of','csv=p=0',file])
 if(meta.status||String(meta.stdout).trim()!=='mp3,24000,1,48000')throw Error('format')
 const samples=output(file),seconds=samples.length/24000
 if(seconds<.15||seconds>20||seconds>3+task.text.length*1.1||seconds<task.text.length*.035)throw Error('duration')
 if(!samples.some(n=>Math.abs(n)>700))throw Error('silent')
 if(samples.some(n=>Math.abs(n)>=32760))throw Error('clipping')
 if([samples.slice(0,120),samples.slice(-120)].some(a=>a.some(n=>Math.abs(n)>400)))throw Error('edge')
 const bytes=readFileSync(file)
 if(readFileSync('src/resonance/pack.ts','utf8').includes(hash(bytes)))throw Error('private reference')
 return {sha256:hash(bytes),bytes:bytes.length,seconds}
}
const total=[...tasks.values()].reduce((n,t)=>n+chars(t.text),0)
console.log({total,maxUnits:total*retries})
if(mode==='plan'){
 save(plan+'/manifest.ndjson',{config,total,conflictingGlosses:[...conflicts],counts,unique:tasks.size,excluded:refs.filter(r=>r.exclude).length})
 writeFileSync(plan+'/index.ndjson',refs.map(r=>JSON.stringify(r)).join('\n')+'\n')
 writeFileSync(plan+'/pending.ndjson',[...tasks.values()].map(r=>JSON.stringify(r)).join('\n')+'\n')
}else{
 mkdirSync(directory,{recursive:true})
 const render=mode==='sample'||mode==='generate'
 const approval=mode==='inspect'?{}:load(directory+'/rights.json')
 if(mode!=='inspect')authorize(approval,mode)
 const lock=directory+'/active'
 mkdirSync(lock)
 process.once('exit',()=>rmdirSync(lock))
 const ledger=directory+'/spent.json'
 const representative='저는 일본 사람입니다.'
 const queue=[...tasks.values()].filter(t=>mode!=='sample'||t.text===representative)
 if(!queue.length)throw Error('no sample')
 if(mode==='generate'){
   const sample=queue.find(t=>t.text===representative)
   const review=load(directory+'/reviews.json')[sample.key]
   const checked=validate(sample,directory+'/'+sample.key+'.mp3')
   if(review?.pronunciation!==true||review.sha256!==checked.sha256||review.text!==sample.text||
      load(directory+'/'+sample.key+'.json').source!==engine)throw Error('sample approval mismatch')
 }
 const allowed=new Map(queue.map(t=>[t.key,t.text]))
 const speak=render?renderer({region:approval.region,key:process.env.AZURE_SPEECH_KEY,allowed,
   charge:text=>save(ledger,reserve(approval,existsSync(ledger)?load(ledger):undefined,text))}):null
 let missing=0
 for(const task of queue){
   const base=directory+'/'+task.key,mp3=base+'.mp3',record=base+'.json'
   try{
     const previous=load(record),checked=validate(task,mp3)
     if(previous.text!==task.text||previous.key!==task.key||previous.source!==engine||checked.sha256!==previous.sha256)throw Error('binding')
     Object.assign(task,checked,{source:engine,state:'checked',reason:'needs-human-review'})
     continue
   }catch(error){task.reason=existsSync(record)?(error instanceof SyntaxError?'binding':error.message):'missing'}
   missing+=chars(task.text)
   if(!render)continue
   const temp=base+'.part.mp3'
   try{
     const bytes=await speak(task)
     writeFileSync(temp,bytes)
     const checked=validate(task,temp)
     renameSync(temp,mp3)
     Object.assign(task,checked,{source:engine,state:'checked',reason:'needs-human-review'})
     save(record,task)
   }finally{if(existsSync(temp))unlinkSync(temp)}
 }
 console.log({cached:queue.length?queue.reduce((n,t)=>n+chars(t.text),0)-missing:0,needed:missing,worst:missing*retries})
 const seen=new Map()
 for(const t of tasks.values())if(t.sha256){
   const duplicate=seen.get(t.sha256)
   if(duplicate)for(const row of [t,duplicate])Object.assign(row,{state:'failed',reason:'same-file-different-text'})
   seen.set(t.sha256,t)
 }
 save(directory+(mode==='sample'?'/sample.json':'/status.json'),queue)
 if(mode==='release'){
   const reviews=load(directory+'/reviews.json')
   const clips=[]
   mkdirSync('voice-public',{recursive:true})
   for(const t of tasks.values()){
     const ok=reviews[t.key]
     if(t.state!=='checked'||ok?.pronunciation!==true||ok.sha256!==t.sha256||ok.text!==t.text)continue
     const file=t.sha256+'.mp3'
     writeFileSync('voice-public/'+file,readFileSync(directory+'/'+t.key+'.mp3'))
     clips.push({file,ko:t.text,ja:t.ja,listening:!conflicts.has(t.text)&&ok.unambiguous===true&&!!t.ja})
   }
   if(!clips.length)throw Error('no reviewed clips')
   writeFileSync('src/resonance/released.ts',"import type {Clip} from './lines.ts'\nexport const released:Clip[]="+JSON.stringify(clips)+'\n')
 }
 if(queue.some(t=>t.state!=='checked'))process.exitCode=1
}
console.log({counts,refs:refs.length,unique:tasks.size,excluded:refs.filter(r=>r.exclude).length})
