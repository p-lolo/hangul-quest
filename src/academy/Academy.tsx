import {Student} from "./Weather.tsx"
import {lazy,Suspense,useState,useLayoutEffect,useRef,type ReactNode} from 'react'
import {createPortal} from 'react-dom'
import {audio} from '../sound.ts'
import {useOptions} from '../Options.tsx'
import {categories,vocabulary} from '../vocabulary.ts'
import {glyph} from '../questions.ts'
import {codes} from './mastery.ts'
import {advise,goals,halls,icons,records,times,tracks,Training,ranks} from './training.ts'
import {Dashboard} from './Dashboard.tsx'
import {Session} from './Session.tsx'

const Chapel=lazy(()=>import('../resonance/Chapel.tsx'))
type Entry='map'|'stats'|'study'|'weak'
export function AcademyLink({entry='map',children,className}:{entry?:Entry,children:ReactNode,className?:string}){
 const [open,set]=useState(false)
 return <><button className={className} onClick={()=>set(true)} aria-haspopup="dialog">{children}</button>
 {open&&createPortal(<Academy entry={entry} exit={()=>set(false)}/>,document.body)}</>
}
const order=[5,7,6,1,0,2,3,4,8]
function Academy({entry,exit}:{entry:Entry,exit:()=>void}){
 const [listen,open]=useState(false)
 const [id,pick]=useState(entry==='weak'?1:0)
 const [page,view]=useState(entry==='map'||entry==='stats'?entry:'intro')
 const [list,toggle]=useState(()=>innerWidth<600)
 const [key,choose]=useState(()=>advise().k)
 const [track,select]=useState(0),[category,range]=useState(categories[0])
 const [ime,compose]=useState(false),[offset,adjust]=useState(0)
 const [loop,repeat]=useState(false)
 const [level,saveLevel]=useState(1)
 const [game,play]=useState<Training>()
 const {prefs,update}=useOptions()
 const dialog=useRef<HTMLDialogElement>(null)
 useLayoutEffect(()=>{
   const el=dialog.current!,old=audio.currentScene()
   el.showModal()
   return ()=>{el.close();audio.change(old)}
 },[])
 useLayoutEffect(()=>{
   if(listen)return
   if(!game)audio.change(page==='intro'?7+id:16)
   const el=dialog.current!
   el.scrollTop=0
   if(!game)el.querySelector<HTMLElement>(page==='map'?'.campus [aria-pressed=true]':'.primary')?.focus({preventScroll:true})
 },[page,game,id,listen])
 const tip=advise(),book=records()
 function start(){
   const items=!id&&track===6?vocabulary.filter(q=>q.category===category):undefined
   const g=new Training(id,key,track,id===8&&ime,offset,items,game?.freeGuide??level)
   g.continuous=!id&&loop
   play(g)
 }
 function back(){
   if(game){if(!game.id)saveLevel(game.freeGuide);play(undefined);return}
   if(page==='map')exit()
   else view('map')
 }
 function visit(n:number){pick(n);view('intro')}
 const best=book.scores[id===8&&ime?'ime':id]
 return <dialog className="academyHall" data-still={!prefs.motion||!!prefs.effects} ref={dialog} aria-label="魔法学校" onCancel={e=>{e.preventDefault();if(listen)open(false);else if(!game)back()}}
 onKeyDown={e=>{
   if(listen||game||page!=='map')return
   const delta=({ArrowUp:-3,ArrowDown:3,ArrowLeft:-1,ArrowRight:1} as Record<string,number>)[e.key]
   if(delta){e.preventDefault();pick(order[(order.indexOf(id)+delta+9)%9])}
   if(e.key==='Enter'&&e.target instanceof HTMLElement&&e.target.closest('.campus')){e.preventDefault();visit(id)}
 }}>
 {listen?<Suspense fallback={<button onClick={()=>open(false)}>校内へ</button>}><Chapel exit={()=>open(false)} study={()=>{open(false);select(0);visit(0)}}/></Suspense>:game?<Session g={game} retry={start} back={back}/>:<>
 <div className="academyBar"><h2>✦ {page==='map'?'魔法学校':page==='stats'?'習熟度':halls[id]}</h2>
 {page==='map'&&<><button className="gateLink" onClick={()=>open(true)}>♫ 共鳴の聖堂</button><button onClick={()=>toggle(!list)}>{list?'地図':'一覧'}</button><button onClick={()=>view('stats')}>習熟度</button></>}
 <button onClick={()=>update({muted:!prefs.muted})}>音 {prefs.muted?'なし':'あり'}</button>
 <button onClick={back}>{page==='map'?'戻る':'校内へ'}</button></div>
 {page==='map'?<>
 <div className="campus" data-list={list}>{order.map(n=><button key={n} aria-pressed={id===n} onClick={()=>{if(id===n)visit(n);else pick(n)}}><i>{icons[n]}</i>{halls[n]}{list&&<small>{times[n]}</small>}</button>)}</div>
 <div className="faculty"><i className="teacher"/><div><span>校長先生　✦　{tip.msg}</span>
 <button onClick={()=>{choose(tip.k);select(0);visit(tip.id)}}>おすすめへ</button>
 <p>{goals[id]}</p><small>{times[id]}　{best===undefined?'初挑戦':'最高 '+best+(['文字','文字','打','連続','文字','文字','拍','文字','文字'][id])}　学校ランク {ranks[book.best]??'未受験'}</small></div>
 <button className="primary" onClick={()=>visit(id)}>{halls[id]} へ</button><Student/></div>
 </>:page==='stats'?<Dashboard train={k=>{choose(k);visit(1)}}/>:
 <div className="hallIntro" data-hall={id}><div className="hallPlate"/>
 <div className="schoolPanel">
 <i className="teacher"/><h2>{icons[id]}　{times[id]}</h2><p>{goals[id]}</p>
 {!id&&<div className="courseList">{tracks.map((t,n)=><button key={t} aria-pressed={track===n} onClick={()=>select(n)}>{t}</button>)}</div>}
 {!id&&<label><input type="checkbox" checked={loop} onChange={e=>repeat(e.target.checked)}/>　終了を押すまで続ける</label>}
 {!id&&track===6&&<label>範囲 <select value={category} onChange={e=>range(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>}
 {(id===1||!id&&track===3)&&<label>練習キー <select value={key} onChange={e=>choose(e.target.value)}>{codes.map(k=><option key={k} value={k}>{glyph(k)} ／ {k===k.toUpperCase()?'Shift + ':''}{k.toUpperCase()}</option>)}</select></label>}
 {!id&&track===2&&<p>苦手・復習時期・新しいキーを考慮して10語を選びます。</p>}
 {id===5&&<p>ヒントなしでの完走だけを記録します。</p>}
 {id===4&&<p>{book.ghost.length?'前回 '+(book.ghost.at(-1)!/1000).toFixed(1)+'秒':'初回走であなたの残像を記録します。'}</p>}
 {id===6&&<label>100 BPM　±120ms　拍の補正 {offset} ms　<input type="range" min="-240" max="240" step="10" value={offset} onChange={e=>adjust(+e.target.value)}/></label>}
 {id===8&&<div><button aria-pressed={ime} onClick={()=>compose(true)}>韓国語IME</button><button aria-pressed={!ime} onClick={()=>compose(false)}>組立練習</button></div>}
 {id===7&&<><p>第1版　✦　最高 {ranks[book.best]??'未受験'}　途中終了は記録外</p>
 <small>E級の目安　10正打・正打率40%・自力率20%以上</small></>}
 <small>{id===8&&ime?'韓国語入力に切り替えてください':'半角英数で入力　·　두벌식 配列'}</small>
 <button className="primary" onClick={start}>✦ はじめる</button></div></div>}
 </>}
 </dialog>
}
