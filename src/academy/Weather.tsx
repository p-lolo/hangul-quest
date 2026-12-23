import {useEffect,useState} from 'react'
import {Avatar,Companion,useGrowth} from '../Avatar.tsx'
import {audio} from '../sound.ts'
import {useOptions} from '../Options.tsx'
const skies=['自動','朝','昼','夕','夜','雨']
function sky(){try{return localStorage.getItem('quest.sky')||'自動'}catch{return '自動'}}
export function Student(){
 const s=useGrowth(),gear=s.collection?.equipped
 const dressed=!!(s.look||s.jewel||gear?.wear||gear?.head)
 return <div className="student" data-dressed={dressed}>
   {dressed&&<Avatar/>}
   {gear?.pet&&<Companion className="studyPet"/>}
 </div>
}
export function StudyBackdrop({n}:{n:number}){
 const [time,set]=useState(sky)
 const h=new Date().getHours(),{prefs}=useOptions()
 const light=time==='自動'?h<5||h>=19?'夜':h<10?'朝':h<16?'昼':'夕':time
 const [notice,show]=useState('')
 useEffect(()=>{
   if(!n||n%10)return
   show(n%100===0?'✦ '+n+'文字！　拍手！':n%50===0?'✿ 花が咲いた！':'✧ '+n+'文字　次のページへ')
   audio.school(0,n%50===0)
   if(n%100===0)audio.applause()
   const t=setTimeout(()=>show(''),1700)
   return ()=>clearTimeout(t)
 },[Math.floor(n/10)])
 return <div className="deskSky" data-sky={light} data-motion={prefs.motion&&!prefs.effects}>
   <div className="deskPlate"/><Student/>
   <span className="dream">z ᶻ</span>
   <select aria-label="自習室の景色" value={time} onChange={e=>{set(e.target.value);e.target.blur();try{localStorage.setItem('quest.sky',e.target.value)}catch{/* session only */}}}>{skies.map(t=><option key={t}>{t}</option>)}</select>
   {notice&&<div key={notice}><b className="flower">{notice}</b>
     {prefs.motion&&!prefs.effects&&<i className={notice.includes('次の')?'pageCurl':'petalShower'}>{notice.includes('次の')?'':'✿　　　❀　　　　✿　　　❀'}</i>}</div>}
 </div>
}
