// Node 24. A renderer is an explicitly approved local executable, never an API in the game.
import {inventory} from '../src/resonance/catalog.ts'
import {createHash} from 'node:crypto'
import {mkdirSync,existsSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
import {spawnSync,execFile} from 'node:child_process'
import {promisify} from 'node:util'
const run=promisify(execFile)
const hash=data=>createHash('sha256').update(data).digest('hex')
const mode=process.argv[2]??'plan'
if(!['plan','generate','inspect','release'].includes(mode))throw Error('plan | generate | inspect | release')
const config={language:'ko-KR',voice:'SunHiNeural',rate:'-5%',pitch:'+0Hz',volume:'+0%',format:'mp3/24000/mono/48',version:1}
const school=existsSync('src/academy/training.ts')?(await import('../src/academy/training.ts')).voiceSources:undefined
const refs=inventory(school)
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
 return {sha256:hash(bytes),bytes:bytes.length,seconds}
}
if(mode==='plan'){
 save(plan+'/manifest.ndjson',{config,counts,unique:tasks.size,excluded:refs.filter(r=>r.exclude).length})
 writeFileSync(plan+'/index.ndjson',refs.map(r=>JSON.stringify(r)).join('\n')+'\n')
 writeFileSync(plan+'/pending.ndjson',[...tasks.values()].map(r=>JSON.stringify(r)).join('\n')+'\n')
}else{
 mkdirSync(directory,{recursive:true})
 const approval=mode==='inspect'?{}:load(directory+'/rights.json')
 if(mode!=='inspect'&&(approval.batch!==true||approval.store!==true||!approval.evidence||!approval.engine))throw Error('batch and storage permission required')
 if(mode==='release'&&(approval.web!==true||approval.download!==true))throw Error('distribution not approved')
 const queue=[...tasks.values()]
 async function worker(){
  while(queue.length){
   const task=queue.shift(),base=directory+'/'+task.key,mp3=base+'.mp3',record=base+'.json'
   let previous
   try{previous=load(record)}catch{/* missing or interrupted */}
   const binding=previous?.text===task.text&&previous.key===task.key&&previous.source===(approval.engine??previous.source)
   try{
     const checked=validate(task,mp3)
     if(!binding||checked.sha256!==previous.sha256)throw Error('binding')
     Object.assign(task,checked,{source:previous.source,state:'checked',reason:'needs-human-review'})
     continue
   }catch(error){task.reason=error.message}
   if(mode!=='generate')continue
   for(let attempt=0;attempt<3;attempt++){
    const temp=base+'.part.mp3'
    try{
      await run(approval.renderer,[JSON.stringify({...config,text:task.text}),temp],{timeout:45000})
      const checked=validate(task,temp)
      renameSync(temp,mp3)
      Object.assign(task,checked,{source:approval.engine,state:'checked',reason:'needs-human-review'})
      break
    }catch{task.state='failed';task.reason='render-or-decode';await new Promise(r=>setTimeout(r,300*(attempt+1)))}
   }
   save(record,task)
  }
 }
 await Promise.all([worker(),worker()])
 const seen=new Map()
 for(const t of tasks.values())if(t.sha256){
   const duplicate=seen.get(t.sha256)
   if(duplicate)for(const row of [t,duplicate])Object.assign(row,{state:'failed',reason:'same-file-different-text'})
   seen.set(t.sha256,t)
 }
 save(directory+'/status.json',[...tasks.values()])
 if(mode==='release'){
   const reviews=load(directory+'/reviews.json')
   const clips=[]
   mkdirSync('voice-public',{recursive:true})
   for(const t of tasks.values()){
     const ok=reviews[t.key]
     if(t.state!=='checked'||ok?.pronunciation!==true||ok.sha256!==t.sha256||ok.text!==t.text)continue
     const file=t.sha256+'.mp3'
     writeFileSync('voice-public/'+file,readFileSync(directory+'/'+t.key+'.mp3'))
     clips.push({file,ko:t.text,ja:t.ja,listening:ok.unambiguous===true&&!!t.ja})
   }
   if(!clips.length)throw Error('no reviewed clips')
   writeFileSync('src/resonance/released.ts',"import type {Clip} from './lines.ts'\nexport const released:Clip[]="+JSON.stringify(clips)+'\n')
 }
 if([...tasks.values()].some(t=>t.state!=='checked'))process.exitCode=1
}
console.log({counts,refs:refs.length,unique:tasks.size,excluded:refs.filter(r=>r.exclude).length})
