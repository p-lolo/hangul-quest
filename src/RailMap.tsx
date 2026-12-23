import {RoomButton} from './RoomLinks.tsx'
import {souvenir} from './passport.ts'
import {type KeyboardEvent} from 'react'
import {lines,finishedLine,resume,open,earned,stars,allClear,type RecordBook} from './progress.ts'
import {cities,code,route} from './route.ts'
import {hub,maps} from './scenery.ts'
import './voyage.css'

export function Story({text}:{text?:string}){
  if(!text?.includes('｜'))return text
  const [hero,friend]=text.split('｜')
  return <span className="banter"><span>「{hero}」</span><span>「{friend}」</span></span>
}

export function arrows(e:KeyboardEvent<HTMLElement>,selector:string){
  if(!['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].includes(e.key))return
  const options=Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>(selector))
  const at=options.indexOf(e.target as HTMLButtonElement)
  if(at===-1)return
  e.preventDefault()
  const forward=e.key==='ArrowRight'||e.key==='ArrowDown'
  options[(at+(forward?1:-1)+options.length)%options.length].focus()
}

export function Junction({book,choose,home,passport,focus}:{book:RecordBook,choose:(c:number)=>void,home:()=>void,passport:()=>void,focus:number}){
  return <div className="junction" style={{backgroundImage:'url("'+hub+'")'}}
    onKeyDown={e=>arrows(e,'.branch')}>
    <div className="junctionHead">
      <button onClick={home}>ホームへ戻る</button>
      <div><h1>明洞発　星の鉄道</h1><span>{allClear(book)?'全旅程クリア！':'旅程図　行き先を選ぼう'}　★ {book.reduce((n,b)=>n+stars(b),0)} / {route.length*3}　王冠 {book.filter(b=>b?.crown).length}/{route.length}</span></div>
      <RoomButton/><button aria-haspopup="dialog" onClick={passport}>旅のパスポート</button>
    </div>
    <svg className="junctionRail" aria-hidden="true" viewBox="0 0 1200 720" preserveAspectRatio="none">
      {['M600 478Q558 418 380 430T200 372','M600 478V372','M600 478Q642 418 820 430T1000 372'].map((d,i)=>
        <g key={d} style={{animationDelay:i*.1+'s'}}>
          <path d={d} pathLength="100" stroke="#ffba31" strokeWidth="17"/>
          <path d={d} pathLength="100" stroke="#893810" strokeWidth="12"/>
          <path d={d} pathLength="100" stroke="#fffbd0" strokeWidth="8" strokeDasharray=".3 5" strokeLinecap="round"/>
        </g>)}
    </svg>
    <div className="branchRow">
      {lines.slice(1).map(({name,stops},j)=>{
        const next=resume(book,j+1)
        const city=Math.floor(next/5)
        const won=finishedLine(book,j+1)
        const progress=stops.reduce((a,c)=>a+earned(book,c),0)
        return <button className="branch" key={name} autoFocus={j+1===(focus||1)}
          data-line={j+1} onClick={()=>choose(city)}>
          <span>✦　{name}　✦</span>
          <b>{cities[city].name}</b>
          <small>{won?'攻略済・再訪':progress?'続き '+code(next):souvenir(city,book).level?'訪問済':'未訪問'}　★ {progress}/{stops.length*15}</small>
        </button>
      })}
    </div>
    <button className="revisit" onClick={()=>choose(2)}>明洞　<span>第1章へ戻る</span></button>
  </div>
}

export function LineMap({book,line,city,select}:{book:RecordBook,line:number,city:number,select:(n:number)=>void}){
  const {stops,name}=lines[line]
  const target=Math.floor(resume(book,line)/5)
  const finished=finishedLine(book,line)
  return <div className="lineMap" data-route={line} style={{backgroundImage:'url("'+maps[line]+'")'}}>
    <div className="railList" data-line={line} onKeyDown={e=>arrows(e,'button')}>
      <b>{name}　／　{finished?'攻略済み・再訪':cities[target].name+'へ'}</b>
      <div className="trackLights" aria-hidden="true">
        {stops.map(c=><i key={c} data-lit={open(book,c*5)} data-selected={c===city}/>)}
      </div>
      {stops.map(c=><button key={c} aria-current={c===target?'step':undefined} aria-pressed={c===city} onClick={()=>select(c)}>
        <span>{cities[c].name}</span>
        <small>{!open(book,c*5)?'未解放':book[c*5+4]?'★ '+earned(book,c)+'/15':book[c*5]?'挑戦中':souvenir(c,book).level?'訪問済':'未訪問'}</small>
      </button>)}
    </div>
  </div>
}
