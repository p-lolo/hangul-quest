import {audio} from '../sound.ts'
import {defaults} from '../options.ts'
import {released} from './released.ts'
import {normalize,type Clip} from './lines.ts'

export const speeds=[.75,1,1.1,1.25]
type Status='idle'|'loading'|'playing'|'complete'|'error'|'silent'|'missing'
const source=(clip:Clip)=>clip.file.startsWith('blob:')?clip.file:import.meta.env.BASE_URL+'voice/'+clip.file
// Cache compressed blobs only. One HTMLMediaElement decodes at a time, preserving pitch.
export class AudioManager{
 private requests=new Map<string,{control:AbortController,promise:Promise<Blob>}>()
 private cache=new Map<string,Blob>()
 private clips=new Map(released.map(c=>[c.role??normalize(c.ko),c]))
 private playId=0
 private deadline?:ReturnType<typeof setTimeout>
 private owner?:symbol
 private prefs=defaults
 private active?:HTMLAudioElement
 private playing?:Clip
 private objectUrl=''
 private done?: (state:Status)=>void
 private lastLine=new Map<string,number>()
 private listeners=new Set<()=>void>()
 revision=0
 subscribe=(listener:()=>void)=>{this.listeners.add(listener);return ()=>{this.listeners.delete(listener)}}
 getRevision=()=>this.revision
 get fraction(){
   const a=this.active
   return a&&a.duration>0?a.currentTime/a.duration:0
 }
 get lessons(){return [...this.clips.values()].filter(c=>c.listening)}
 has(key:string){return this.clips.has(normalize(key))}
 install(clips:Clip[]){
   this.leave()
   for(const clip of this.clips.values())if(clip.file.startsWith('blob:'))URL.revokeObjectURL(clip.file)
   this.clips=new Map(released.map(c=>[c.role??normalize(c.ko),c]))
   for(const clip of clips)this.clips.set(clip.role??normalize(clip.ko),clip)
   this.revision++
   this.listeners.forEach(f=>f())
 }
 apply(p:typeof defaults){
   this.prefs=p
   if(this.playing){
     const v=this.volume(this.playing)
     if(!v)this.stop('silent')
     else if(this.active)this.active.volume=v
   }
 }
 private volume(c:Clip){
   const p=this.prefs
   const gain=c.trimDb??0
   return p.muted?0:Math.min(1,p.master*(c.role?p.character:p.speech)/10000*10**(gain/20))
 }
 private load(url:string){
   const hit=this.cache.get(url)
   if(hit){this.cache.delete(url);this.cache.set(url,hit);return Promise.resolve(hit)}
   const inflight=this.requests.get(url)
   if(inflight)return inflight.promise
   const control=new AbortController()
   const timeout=setTimeout(()=>control.abort(),9000)
   const promise=fetch(url,{signal:control.signal,credentials:'omit',redirect:'error'}).then(async r=>{
     if(!r.ok||Number(r.headers.get('content-length'))>2500000)throw Error('audio unavailable')
     const blob=await r.blob()
     if(control.signal.aborted||!blob.size||blob.size>2500000||!blob.type.startsWith('audio/'))throw Error('invalid audio')
     this.cache.set(url,blob)
     if(this.cache.size>12)this.cache.delete(this.cache.keys().next().value!)
     return blob
   }).finally(()=>{
     clearTimeout(timeout)
     if(this.requests.get(url)?.control===control)this.requests.delete(url)
   })
   this.requests.set(url,{control,promise})
   return promise
 }
 prepare(keys:string[]){
   const urls=new Set(keys.slice(0,3).flatMap(k=>{
     const clip=this.clips.get(normalize(k))
     return clip&&this.volume(clip)?[source(clip)]:[]
   }))
   for(const [url,entry] of this.requests)if(!urls.has(url)&&(!this.playing||source(this.playing)!==url)){
     entry.control.abort();this.requests.delete(url)
   }
   for(const url of urls)void this.load(url).catch(()=>{})
 }
 stop(state:Status='idle'){
   this.playId++
   clearTimeout(this.deadline)
   if(this.active){
     this.active.onended=this.active.onerror=this.active.onplaying=null
     this.active.pause()
     this.active.removeAttribute('src')
     this.active.load()
     this.active=undefined
   }
   if(this.objectUrl)URL.revokeObjectURL(this.objectUrl)
   this.objectUrl=''
   this.playing=undefined
   this.owner=undefined
   audio.duck(false)
   const callback=this.done
   this.done=undefined
   callback?.(state)
 }
 stopFor(owner:symbol){if(this.owner===owner)this.stop()}
 leave(){this.stop();this.prepare([]);this.cache.clear()}
 speak(key:string,rate=1,notify:(state:Status)=>void=()=>{},automatic=false,owner?:symbol,lesson=false){
   const selected=this.clips.get(normalize(key))
   const clip=selected&&lesson?{...selected,role:undefined}:selected
   if(!clip){notify('missing');return}
   if(!this.volume(clip)||document.hidden){notify('silent');return}
   if(clip.role&&automatic){
     const now=Date.now()
     if(this.playing||now-(this.lastLine.get(key)??0)<12000)return
     this.lastLine.set(key,now)
   }
   this.stop()
   this.playing=clip
   this.owner=owner
   this.done=notify
   notify('loading')
   const id=this.playId,url=source(clip)
   const fail=()=>{if(id===this.playId){this.cache.delete(url);this.stop('error')}}
   void this.load(url).then(blob=>{
     if(id!==this.playId)return
     const player=this.active=new Audio()
     this.objectUrl=URL.createObjectURL(blob)
     player.preservesPitch=true
     player.src=this.objectUrl
     player.playbackRate=rate
     player.volume=this.volume(clip)
     this.deadline=setTimeout(fail,12000)
     player.onplaying=()=>{
       if(id!==this.playId)return
       clearTimeout(this.deadline)
       this.deadline=setTimeout(fail,35000)
       audio.duck(true)
       notify('playing')
     }
     player.onerror=fail
     player.onended=()=>{if(id===this.playId)this.stop('complete')}
     return player.play()
   }).catch(fail)
 }
}
export const speech=new AudioManager()
export const statusText:Record<Status,string>={idle:'',silent:'消音中',loading:'読込中',playing:'再生中',missing:'未収録',complete:'',error:'再試行'}
export type {Status}
