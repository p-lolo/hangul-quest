import {it,expect,vi,afterEach} from 'vitest'
import {ScoreRun} from '../adventureScore.ts'
import {route,courseFor} from '../route.ts'
import {split} from '../guided.ts'
import {audio} from '../sound.ts'
import {defaults,validate} from '../options.ts'
import {inventory} from './catalog.ts'
import {AudioManager} from './player.ts'
import {normalize} from './lines.ts'
import {openPack} from './pack.ts'

afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals()})
it('indexes the exact text for all stages, keeping scores independent of playback',()=>{
 const manager=new AudioManager()
 const refs=new Set(inventory().filter(r=>!r.exclude).map(r=>r.ko))
 expect(route).toHaveLength(100)
 for(const [index,stage] of route.entries()){
   expect([...stage.words,...stage.lines].every(i=>refs.has(i.ko))).toBe(true)
   const prompts=courseFor(index,false).items
   for(const d of ['Easy','Normal','Hard'] as const){
     const simulate=(prepare:boolean)=>{
       const run=new ScoreRun(d)
       run.running(true,0)
       for(const item of prompts){
         run.begin(split(item.ko).code.length,0)
         if(prepare)manager.prepare([item.ko])
         run.miss()
         run.complete(4500)
       }
       return run.result()
     }
     expect(simulate(true)).toEqual(simulate(false))
   }
 }
})
it('keeps pronunciation punctuation, excludes isolated letters, migrates old options',()=>{
 expect(normalize('  한국어   예요? '.normalize('NFD'))).toBe('한국어 예요?')
 expect(inventory().filter(i=>i.ko==='ㅏ').every(i=>!!i.exclude)).toBe(true)
 expect(validate({master:13,muted:false,speed:4})).toMatchObject({master:13,speech:80,speed:1,autoBattle:false})
})
it('rejects substitutions before installing a listening pack',async()=>{
 await expect(openPack(['Hero.wav','Teacher-plus5.wav','SunHi5.mp3'].map(n=>new File(['incorrect'],n)))).rejects.toThrow()
})
function setup(){
 const manager=new AudioManager()
 const clips=Array.from({length:15},(_,i)=>({ko:'문장'+i,ja:'文',file:i+'.mp3'}))
 const duck=vi.spyOn(audio,'duck')
 const fetch=vi.fn(async()=>new Response(new Blob(['test'],{type:'audio/mpeg'})))
 vi.stubGlobal('fetch',fetch)
 vi.stubGlobal('document',{hidden:false})
 const play=vi.fn()
 vi.stubGlobal('Audio',class{
   onplaying?:()=>void
   play(){play();this.onplaying?.()}
   pause(){} load(){} removeAttribute(){}
 })
 manager.install(clips)
 manager.apply({...defaults,muted:false})
 return {manager,fetch,duck,play}
}
it('deduplicates, plays only the latest request, restores music on mute',async()=>{
 const {manager,fetch,duck,play}=setup()
 manager.prepare(['문장0'])
 manager.speak('문장0')
 manager.speak('문장0')
 await vi.waitFor(()=>expect(play).toHaveBeenCalledOnce())
 expect(fetch).toHaveBeenCalledOnce()
 expect(fetch).toHaveBeenCalledWith(import.meta.env.BASE_URL+'voice/0.mp3',expect.anything())
 expect(duck).toHaveBeenLastCalledWith(true)
 manager.apply(defaults)
 expect(duck).toHaveBeenLastCalledWith(false)
 manager.leave()
})
it('ignores late responses after navigation and retries missing audio',async()=>{
 const {manager,fetch,play}=setup()
 const status=vi.fn()
 manager.speak('문장0')
 manager.leave()
 fetch.mockResolvedValueOnce(new Response(null,{status:404}))
 manager.speak('문장0',1,status)
 await vi.waitFor(()=>expect(status).toHaveBeenLastCalledWith('error'))
 expect(play).not.toHaveBeenCalled()
 manager.speak('문장0')
 await vi.waitFor(()=>expect(play).toHaveBeenCalledOnce())
 manager.leave()
})
it('limits both lookahead and compressed retention',async()=>{
 const {manager,fetch}=setup()
 for(let i=0;i<15;i+=3){
   manager.prepare(Array.from({length:4},(_,k)=>'문장'+(i+k)))
   await new Promise(r=>setTimeout(r,0))
 }
 expect(fetch).toHaveBeenCalledTimes(15)
 manager.prepare(['문장14','문장0'])
 expect(fetch).toHaveBeenCalledTimes(16)
 manager.leave()
})
