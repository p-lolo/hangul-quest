import {useEffect,useRef,useState,useSyncExternalStore} from 'react'
import {useOptions} from '../Options.tsx'
import {accept} from '../lesson.ts'
import {lines,type Role} from './lines.ts'
import {speech,speeds,statusText,type Status} from './player.ts'
import {openPack} from './pack.ts'
import './voice.css'

export function useClips(){return useSyncExternalStore(speech.subscribe,speech.getRevision)}
export function Pack({loaded}:{loaded?:()=>void}){
 const [message,set]=useState('')
 const picker=useRef<HTMLInputElement>(null)
 const {prefs}=useOptions()
 const owner=useRef(Symbol()).current
 useEffect(()=>()=>speech.stopFor(owner),[owner])
 useClips()
 return <div className="pack">
 <input ref={picker} hidden type="file" multiple accept=".zip,.wav,.mp3" onChange={async e=>{
   const files=Array.from(e.currentTarget.files??[])
   e.currentTarget.value=''
   if(!files.length)return
   try{
     const clips=await openPack(files)
     speech.install(clips)
     set('3音声を読み込みました')
     loaded?.()
   }catch{set('専用ZIPか、展開した3音声をまとめて選択してください。')}
 }}/>
 <button onClick={()=>picker.current?.click()}>♫ 音声ZIPを選ぶ</button>
 {speech.has(lines.lesson[0])?<button onClick={()=>{speech.install([]);set('')}}>取り外す</button>:null}
 <small role="status">{message||'端末内だけで使用。再読込で解除されます。'}</small>
 {speech.has(lines.lesson[0])&&<div className="clipShelf">{(['lesson','opening','teacher'] as const).map((k,i)=>
 <button key={k} onClick={()=>{speech.speak(k==='lesson'?lines[k][0]:k,k==='lesson'?speeds[prefs.speed]:1,s=>set(statusText[s]),false,owner)}}>{['教材','主人公','先生'][i]} ▶</button>)}</div>}
 </div>
}
export function Pronounce({ko,next='',battle=false,correct=false,manual=false}:{ko:string,next?:string,battle?:boolean,correct?:boolean,manual?:boolean}){
 const {prefs,visible}=useOptions()
 const [state,set]=useState<Status>('idle')
 const revision=useClips()
 const owner=useRef(Symbol()).current
 const rate=speeds[prefs.speed]
 const auto=correct?prefs.onCorrect:battle?prefs.autoBattle:prefs.autoStudy
 useEffect(()=>{
   if(visible||manual)return
   set('idle')
   speech.prepare([ko,...next.split('|').filter(Boolean)])
   let ready=true
   if(auto&&speech.has(ko))queueMicrotask(()=>{if(ready)speech.speak(ko,rate,set,false,owner)})
   function shortcut(e:KeyboardEvent){
     if(e.code!=='F8'||!accept(e)||document.hidden||e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable]'))return
     e.preventDefault()
     speech.speak(ko,rate,set,false,owner)
   }
   window.addEventListener('keydown',shortcut)
   return ()=>{ready=false;window.removeEventListener('keydown',shortcut);speech.stopFor(owner)}
 },[ko,next,auto,visible,rate,revision,manual,correct,owner])
 useEffect(()=>()=>{if(manual)speech.stopFor(owner);else speech.leave()},[manual,owner])
 const available=speech.has(ko)
 return <button className="pronounce" title={available?'発音を聞く':'この教材の発音は未収録です'} disabled={!available}
 onClick={e=>{e.currentTarget.blur();speech.speak(ko,rate,set,false,owner)}}>
 {available?'▶ '+(statusText[state]||(manual?'発音':'発音 F8')):'未収録'}</button>
}
export function Caption({role,paused=false}:{role:Role,paused?:boolean}){
 const [shown,show]=useState(false)
 const opened=useRef(false)
 const owner=useRef(Symbol()).current
 useEffect(()=>{
   if(paused||role==='opening'&&opened.current){show(false);return}
   let ready=true
   show(true)
   let timer=setTimeout(()=>show(false),role==='teacher'?4600:role==='opening'?4100:3000)
   queueMicrotask(()=>{
     if(!ready)return
     if(role==='opening')opened.current=true
     speech.speak(role,1,status=>{
       if(!ready)return
       if(status==='playing'){clearTimeout(timer);show(true)}
       if(status==='complete'||status==='idle'||status==='error'||status==='silent'){
         clearTimeout(timer)
         timer=setTimeout(()=>show(false),status==='complete'?250:3000)
       }
     },true,owner)
   })
   return ()=>{ready=false;clearTimeout(timer);speech.stopFor(owner)}
 },[role,paused,owner])
 return shown?<div className="voiceLine" role="status"><b lang="ko">{lines[role][0]}</b><span>{lines[role][1]}</span></div>:null
}
