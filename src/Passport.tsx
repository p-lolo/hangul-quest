import {Avatar} from './Avatar.tsx'
import {useLayoutEffect,useMemo,useRef,useState,type KeyboardEvent} from 'react'
import {createPortal} from 'react-dom'
import {itinerary,type RecordBook} from './progress.ts'
import {cities,code} from './route.ts'
import {postcards} from './scenery.ts'
import {historyPrefix,readHistory} from './history.ts'
import {rate} from './adventureScore.ts'
import {diary,passportPrefix,souvenir,stampNames,topStage} from './passport.ts'
import {useOptions} from './Options.tsx'
import {Stamp} from './Stamp.tsx'
import './passport.css'

function brass(key:number){
  return <svg key={key} viewBox="0 0 80 80" aria-hidden="true" className="giltCorner">
    <path d="M2 2H77L62 15H39Q36 36 15 39V62L2 77Z" fill="#e6a644" stroke="#fed690" strokeWidth="2"/>
    <path d="M6 7H63L51 12H34Q31 32 12 34V51L7 63Z" fill="#72362a" stroke="#ffe389" strokeWidth="2"/>
    <path d="M39 7q-21 0-20 16t21 2q7-7-1-10-5-1-4 4M7 39q0-21 16-20t2 21q-7 7-10-1-1-5 4-4" stroke="#fff0a2" strokeWidth="2" fill="none"/>
    <path d="M19 5l4 9 10 5-10 4-4 10-5-10-9-4 9-5Z" fill="#076870" stroke="#ffe47a" strokeWidth="2"/>
    <path d="M19 10l2 7 6 2-6 2-2 7-2-7-7-2 7-2Z" fill="#77ffe2"/>
  </svg>
}

function memories(book:RecordBook){
  let damaged=false
  let entries
  try{entries=readHistory(n=>{damaged=n>0})}catch{damaged=true}
  const places=cities.map((_,i)=>souvenir(i,book))
  return {entries,places,damaged}
}

function Enlarged({index,close}:{index:number,close:()=>void}){
  const big=useRef<HTMLDialogElement>(null)
  useLayoutEffect(()=>{
    const dlg=big.current!
    dlg.showModal()
    return ()=>dlg.close()
  },[])
  return <dialog className="memoryZoom" ref={big} aria-label="記念絵の拡大" onCancel={e=>{e.preventDefault();close()}}>
    <img alt={cities[index].name+'の記念絵'} src={postcards[index]}/>
    <button onClick={close}>拡大を閉じる　×</button>
  </dialog>
}

const perPage=6
const modes=['Easy','Normal','Hard'] as const
type Props={book:RecordBook,city:number,close:()=>void,award?:boolean}

export function Passport({book,city,close,award=false}:Props){
  const dialog=useRef<HTMLDialogElement>(null)
  const [picked,pick]=useState(city)
  const [zoom,enlarge]=useState(false)
  const scroll=useRef<HTMLDivElement>(null)
  const [opened,turnPage]=useState(award)
  const [version,refresh]=useState(0)
  const {entries,places,damaged}=useMemo(()=>memories(book),[book,version])
  const {prefs}=useOptions()
  useLayoutEffect(()=>{
    const dlg=dialog.current!
    dlg.showModal()
    return ()=>dlg.close()
  },[])
  useLayoutEffect(()=>{
    function changed(e:StorageEvent){
      if(!e.key||e.key.startsWith(passportPrefix)||e.key.startsWith(historyPrefix))refresh(v=>v+1)
    }
    window.addEventListener('storage',changed)
    return ()=>window.removeEventListener('storage',changed)
  },[])
  const place=places[picked],area=cities[picked]
  const position=itinerary.indexOf(picked)
  const page=Math.floor(position/perPage)
  const pages=Math.ceil(cities.length/perPage)
  const [ko,ja,...notes]=diary[picked]
  function select(index:number,reveal=false){
    if(itinerary[index]!==picked)turnPage(false)
    pick(itinerary[index])
    if(reveal)scroll.current?.scrollTo(0,0)
  }
  // A page turn may remove the focused stamp, picture or translation.
  // Restore focus during commit so the very next key still reaches the dialog.
  const focusStamp=useRef(false)
  useLayoutEffect(()=>{
    if(focusStamp.current||document.activeElement===document.body){
      dialog.current?.querySelector<HTMLButtonElement>('.stampGrid [aria-pressed=true]')?.focus()
    }
    focusStamp.current=false
  },[picked])
  function keyboard(e:KeyboardEvent<HTMLDialogElement>){
    if(zoom||e.ctrlKey||e.metaKey||e.altKey)return
    const by={ArrowLeft:-1,ArrowRight:1,ArrowUp:-3,ArrowDown:3,PageUp:-perPage,PageDown:perPage}
    if(!Object.hasOwn(by,e.key))return
    e.preventDefault()
    e.stopPropagation()
    const next=Math.max(0,Math.min(cities.length-1,position+by[e.key as keyof typeof by]))
    if(next!==position){
      focusStamp.current=true
      select(next)
    }
  }
  return createPortal(<dialog className="passport" ref={dialog} aria-label="旅のパスポート"
    data-animate={prefs.motion&&!prefs.effects} onKeyDown={keyboard}
    onCancel={e=>{e.preventDefault();if(e.target===dialog.current)close()}}>
    <div className="passportTop"><Avatar/>
      <h2>旅のパスポート</h2>
      <span>{opened?'初クリア記念':'旅の思い出'}　{places.filter(p=>p.won).length} / {cities.length}</span>
      <button onClick={close}>{opened?'スキップ':'閉じる'}　×</button>
    </div>
    <div className="folioScroll" ref={scroll}>
      <div className="passportCover">
        {[0,1,2,3].map(brass)}
        <div className="passportLeaves">
          <div className="stampPage">
            <h3 className="folioTitle">スタンプ帳</h3>
            <div className="stampGrid" role="group" aria-label="エリアのスタンプ">
              {itinerary.slice(page*perPage,(page+1)*perPage).map((i,slot)=>{
                const {name}=cities[i]
                const level=places[i].level
                return <button key={i} onClick={e=>select(page*perPage+slot,!!e.detail)} aria-pressed={i===picked} data-award={opened&&i===city}
                  aria-label={name+'　'+stampNames[level]}>
                  <Stamp city={i} level={level}/>
                  <span>{name}</span>
                </button>
              })}
            </div>
            <div className="stampFlip">
              <button onClick={()=>select((page-1)*perPage)} disabled={!page}>‹ 前のページ</button>
              <span>{page+1} / {pages}</span>
              <button onClick={()=>select((page+1)*perPage)} disabled={page+1===pages}>次のページ ›</button>
            </div>
            <div className="sealLegend">訪問で青、ボス撃破でカラー<br/>★15で金、王冠5つでホログラム</div>
          </div>
          <div className="spiral" aria-hidden="true">{Array.from({length:8},(_,i)=><i key={i}/>)}</div>
          <div className="diaryPage" data-unlocked={place.won} data-award={opened}>
            <div className="diaryTitle">
              <button aria-label="前のエリア" disabled={position===0} onClick={()=>select(position-1)}>‹</button>
              <h3 className="folioTitle" aria-live="polite">{area.name}　<span lang="ko">{area.ko}</span></h3>
              <button aria-label="次のエリア" disabled={position===cities.length-1} onClick={()=>select(position+1)}>›</button>
            </div>
            {place.won?<button className="diaryPicture" aria-haspopup="dialog" aria-label={area.name+'の記念絵を拡大'} onClick={()=>enlarge(true)}>
              <img alt={area.name+'の記念絵'} src={postcards[picked]}/>
              <span>＋ 拡大</span>
            </button>:<div className="diaryPicture locked">
              <Stamp city={picked} level={place.level}/>
              {place.day||place.stars?'旅の一場面を集めよう':'まだ見ぬ旅の景色'}
            </div>}
            {place.won?<div className="diaryNote">
              <h4>旅の日記</h4>
              <p lang="ko">{ko.split(/(?<=[.!?]) /).map(line=><span key={line}>{line}</span>)}</p>
              <details key={picked}><summary>日本語訳・ことば</summary><p>{ja}</p>
                {notes.map(note=><span key={note}>{note}</span>)}
              </details>
            </div>:<p className="diaryHint">この街のボスを倒すと、記念絵と日記が開きます。<br/>どの難易度でも集められます。</p>}
            <div className="stampStats">
              <div><b>{stampNames[place.level]}</b>　<span>★ {place.stars}/15</span>　<span>王冠 {place.crowns}/5</span></div>
              <div className="stampDates"><span>初訪問 {place.day??'記録なし'}</span><span>初クリア {place.clearDay??'記録なし'}</span></div>
              <div className="passportRanks">{modes.map(mode=>{
                const best=entries&&topStage(entries,picked,mode)
                return <div key={mode}><b>{mode}</b>
                  <div>{best?code(best.stage)+' '+best.rank+' '+rate(best.points,best.max):damaged?'読込不可':'未挑戦'}</div></div>
              })}</div>
              <div>{damaged?'一部の履歴を読み込めませんでした。':'この街で最も得点率の高い面を表示'}</div>
            </div>
          </div>
        </div>
      </div>
      {award&&<button className="stampContinue" onClick={close}>旅を続ける　→</button>}
    </div>
    {zoom&&<Enlarged index={picked} close={()=>enlarge(false)}/>}
  </dialog>,document.body)
}
