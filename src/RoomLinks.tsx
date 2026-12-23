import {createContext,useContext,useEffect,useRef,useState,useSyncExternalStore} from 'react'
import {Avatar,useGrowth} from './Avatar.tsx'
import {complete,level,missions,receipts,subscribe,threshold,titles,today,warning,type Growth} from './growth.ts'
import {localDay} from './trends.ts'
import {cities} from './route.ts'
import {loadBook,type RecordBook} from './progress.ts'
import {souvenir} from './passport.ts'
import {readHistory,type Receipt} from './history.ts'
import {audio} from './sound.ts'
export const panels=['着せ替え','旅の思い出','勉強机','魔法書','実績','お土産棚','ガチャ','今日の旅','メニュー'] as const
type Panel=typeof panels[number]
export type Door={source:HTMLButtonElement,back:string,city?:number,panel?:Panel}
function enter(door:Door){window.dispatchEvent(new CustomEvent('quest-room',{detail:door}))}
export const places=(book:RecordBook)=>cities.map((_,i)=>souvenir(i,book))
export function news(s:Growth,book:RecordBook){
  return [s.owned.length+(s.collection?.owned.length??0),level(s.xp),s.solo>=30,...places(book).map(x=>x.level)].join('.')
}
export function Notice(){
  const message=useSyncExternalStore(subscribe,warning)
  return message?<div className="saveWarning" role="alert">{message}</div>:null
}
function useDay(){
  const [day,set]=useState(()=>localDay())
  useEffect(()=>{
    const sync=()=>set(localDay())
    window.addEventListener('focus',sync)
    const t=setInterval(sync,5000)
    return ()=>{clearInterval(t);window.removeEventListener('focus',sync)}
  },[])
  return day
}
export function Progress({s}:{s:Growth}){
  const lv=level(s.xp)
  return <span className="traveller"><Avatar/><span><b>Lv.{lv}</b>　{titles[s.title]}
    <span className="xpLine">EXP <progress value={s.xp-threshold(lv)} max={threshold(lv+1)-threshold(lv)} aria-label="次のレベルまで"/>{threshold(lv+1)-s.xp}</span></span></span>
}
export function Goals({s}:{s:Growth}){
  const d=today(s,useDay())
  return <span className="dailyList"><b>✦ 今日の旅　{complete(d)?'達成！':'全達成で切符1枚'}</b>
    {missions(d).map(m=><span key={m.text} data-won={m.value===m.max}>{m.value===m.max?'✓':'◇'} {m.text}</span>)}
    <span>完成 {d.n}/{d.goal}　自力 {d.solo}/{Math.ceil(d.goal/5)}　冒険 {d.wins}面</span></span>
}
export function Board({book}:{book:RecordBook}){
  const s=useGrowth()
  const [past]=useState(()=>{try{return readHistory().map(e=>e.day)}catch{return []}})
  const days=new Set([...past,...Object.keys(s.days)]).size
  return <div className="questBoard">
    <button className="profile plaque" aria-haspopup="dialog" onClick={e=>enter({source:e.currentTarget,back:'ホーム'})}>
      <Progress s={s}/><span>練習 {days}日　✧ 切符 {s.tickets}枚</span>
      <span className="roomTag">マイルーム {s.seen!==news(s,book)&&'✦'}</span></button>
    <button className="goals plaque" aria-haspopup="dialog" onClick={e=>enter({source:e.currentTarget,back:'ホーム',panel:'今日の旅'})}><Goals s={s}/></button>
    <Notice/>
  </div>
}
export function RoomButton({city,back='冒険'}:{city?:number,back?:string}){
  const s=useGrowth()
  const [book]=useState(loadBook)
  return <button className="roomLink" aria-haspopup="dialog" onClick={e=>enter({source:e.currentTarget,back,city})}>マイルーム{s.seen!==news(s,book)&&' ✦'}</button>
}
export const AtDesk=createContext(false)
export function Earnings({record}:{record:Receipt}){
  const s=useGrowth()
  const desk=useContext(AtDesk)
  const reward=receipts.get(record)
  const city=record.adventureStage===undefined?undefined:Math.floor(record.adventureStage/5)
  const played=useRef(false)
  useEffect(()=>{
    if(!reward?.up||played.current)return
    played.current=true
    const timer=setTimeout(()=>{if(!document.querySelector('dialog[open]'))audio.chime(4)},520)
    return ()=>clearTimeout(timer)
  },[reward])
  return <div className="earnings">
    <Avatar/>
    {reward?.xp?<span>自力 {reward.solo}文字　<b>+{reward.xp} EXP</b>　{reward.up?'LEVEL UP! ':''}Lv.{level(s.xp)}　次まで {threshold(level(s.xp)+1)-s.xp}
      {reward.tickets>0&&<b>　{reward.daily?'今日の旅 達成！ ':''}切符 +{reward.tickets}</b>}
      {reward.example&&<span>　{reward.example}　前はヒント・打ち直しあり → 今回は自力！</span>}</span>:<span>Lv.{level(s.xp)}　次まで {threshold(level(s.xp)+1)-s.xp} EXP</span>}
    {!desk&&<RoomButton city={city} back="結果"/>}<Notice/>
  </div>
}
