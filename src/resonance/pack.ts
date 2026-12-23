import {lines,type Clip} from './lines.ts'
// Explicitly selected personal listening files stay in memory. No paths are extracted to disk.
const expected=[
 ['SunHi5.mp3','lesson','e81e8ad44a47e50e0b47e71125c00b95df036bee1e3eb6637680699deda13c3d'],
 ['Hero.wav','opening','d369cda20157d9d082602f96bad9e718749024b15743db6b429ba91526876fde'],
 ['Teacher-plus5.wav','teacher','6e1808c73a755777af3abce5ee22bd5f919aa52b3bb98ff6f90daa0bc52de3cb']
] as const
async function unpack(raw:ArrayBuffer){
 const view=new DataView(raw), files=new Map<string,Blob>()
 for(let p=0;p+30<=view.byteLength&&view.getUint32(p,true)===0x04034b50;){
   const u=(i:number)=>view.getUint16(p+i,true)
   const method=u(8),len=view.getUint32(p+18,true),start=p+30+u(26)+u(28)
   const name=new TextDecoder().decode(raw.slice(p+30,p+30+u(26)))
   if(u(6)&9||start+len>raw.byteLength)throw Error()
   p=start+len
   if(!expected.some(([n])=>name==='references/'+n))continue
   if(files.has(name.slice(11)))throw Error()
   const data=new Blob([raw.slice(start,p)])
   if(!method){files.set(name.slice(11),data);continue}
   if(method!==8||len>1400000)throw Error()
   const reader=data.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
   const chunks:BlobPart[]=[]
   let total=0
   for(;;){
     const {value,done}=await reader.read()
     if(done)break
     total+=value.byteLength
     if(total>1400000){await reader.cancel();throw Error()}
     chunks.push(value.slice())
   }
   files.set(name.slice(11),new Blob(chunks))
 }
 return files
}
export async function openPack(input:File[]){
 if(!input.length||input.length>3||input.some(f=>f.size>3000000))throw Error()
 const files=input.length===1?await unpack(await input[0].arrayBuffer()):new Map(input.map(f=>[f.name,f]))
 const ready=await Promise.all(expected.map(async([name,key,hash])=>{
   const file=files.get(name)
   if(!file)throw Error()
   const bytes=await file.arrayBuffer()
   const digest=await crypto.subtle.digest('SHA-256',bytes)
   if(Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')!==hash)throw Error()
   return {key,blob:new Blob([bytes],{type:name.endsWith('.mp3')?'audio/mpeg':'audio/wav'})}
 }))
 return ready.map(({key,blob}):Clip=>({ko:lines[key][0],ja:lines[key][1],role:key==='lesson'?undefined:key,
   trimDb:key==='lesson'?-6:0,file:URL.createObjectURL(blob),listening:true}))
}
