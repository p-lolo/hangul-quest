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
 const {update}=useOptions()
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
 {speech.has('lesson')||speech.has(lines.lesson[0])?<button onClick={()=>{speech.install([]);set('')}}>取り外す</button>:null}
 <small role="status">{message||'端末内だけで使用。再読込で解除されます。'}</small>
 {speech.has(lines.lesson[0])&&<div className="clipShelf">{(['lesson','opening','teacher'] as const).map((k,i)=>
 <button key={k} onClick={()=>{update({muted:false});setTimeout(()=>speech.speak(k==='lesson'?lines[k][0]:k),30)}}>{['教材','主人公','先生'][i]} ▶</button>)}</div>}
 </div>
}
export function Pronounce({ko,next='',battle=false,correct=false,manual=false}:{ko:string,next?:string,battle?:boolean,correct?:boolean,manual?:boolean}){
 const {prefs,visible}=useOptions()
 const [state,set]=useState<Status>('idle')
 const revision=useClips()
 const rate=speeds[prefs.speed]
 const auto=correct?prefs.onCorrect:battle?prefs.autoBattle:prefs.autoStudy
 useEffect(()=>{
   if(visible)return
   set('idle')
   speech.prepare([ko,...next.split('|').filter(Boolean)])
   if(auto&&!manual&&speech.has(ko))speech.speak(ko,rate,set)
   function shortcut(e:KeyboardEvent){
     if(e.code!=='F8'||!accept(e)||document.hidden||e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable]'))return
     e.preventDefault()
     speech.speak(ko,rate,set)
   }
   if(!manual)window.addEventListener('keydown',shortcut)
   return ()=>{window.removeEventListener('keydown',shortcut);speech.stop()}
 },[ko,next,auto,visible,rate,revision,manual])
 useEffect(()=>()=>speech.leave(),[])
 const available=speech.has(ko)
 return <button className="pronounce" title={available?'発音を聞く':'この教材の発音は未収録です'} disabled={!available}
 onClick={e=>{e.currentTarget.blur();speech.speak(ko,rate,set)}}>
 {available?'▶ '+(statusText[state]||(manual?'発音':'発音 F8')):'未収録'}</button>
}
export function Caption({role,paused=false}:{role:Role,paused?:boolean}){
 const [shown,show]=useState(false)
 const opened=useRef(false)
 useEffect(()=>{
   if(paused||role==='opening'&&opened.current){show(false);return}
   if(role==='opening')opened.current=true
   show(true)
   speech.speak(role,1,undefined,true)
   const t=setTimeout(()=>show(false),3600)
   return ()=>{clearTimeout(t);speech.stop()}
 },[role,paused])
 return shown?<div className="voiceLine" role="status"><b lang="ko">{lines[role][0]}</b><span>{lines[role][1]}</span></div>:null
}
