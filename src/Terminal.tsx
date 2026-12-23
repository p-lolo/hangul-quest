import {AcademyLink} from './academy/AcademyLink.tsx'
import {Board} from './RoomLinks.tsx'
import {Avatar,Companion} from './Avatar.tsx'
import {Passport} from './Passport.tsx'
import {useState} from 'react'
import {recommend} from './recommend.ts'
import {Tutor} from './learning.ts'
import {Recommended} from './GuideGame.tsx'
import type {Course} from './guided.ts'
import logo from './encore/trainLogo.webp'
import {HistoryButton} from './Journal.tsx'
import {Controls} from './Options.tsx'
import {advice,cleared,open,resume,stars,type RecordBook} from './progress.ts'
import {cities,code,route} from './route.ts'

export function locationOf(book:RecordBook){
  return open(book,10)?2:open(book,5)?1:0
}
export function Railway({city,move=false}:{city:number,move?:boolean}){
  return <div className={'railway'+(move?' arriving':'')} aria-label="旅行ルート">
    {cities.slice(0,3).map(({name},i)=><span key={name} aria-current={i===city?'location':undefined}>
      {i===city?'◆ ':i<city?'✓ ':''}{name}</span>)}
  </div>
}
export function Lounge({city}:{city:number}){
  return <div className="lounge" data-city={city}><b>{cities[city].name}　/　もくもく学習</b><Companion className="mascot"/></div>
}
type Go=(screen:string)=>void
export function Terminal({book,visit,study,label}:{book:RecordBook,visit:Go,study:()=>void,label:string}){
  const city=locationOf(book)
  const [passport,show]=useState(false)
  const i=resume(book)
  const [extra,play]=useState<Course|null>(null)
  function practice(){
    const pool=[...route[i].words,...route[i].lines]
    const picks=recommend(pool,new Tutor().profile.recall)
    play({pool,items:picks.map(p=>p.item),reasons:picks.map(p=>p.reason),count:picks.length})
  }
  if(extra)return <main className="journey playing"><Recommended course={extra} home={()=>play(null)}/></main>
  const finished=cleared(book)
  const subtitle=finished?'第1章クリア！ 明洞から旅を選ぶ':!book[0]?'仁川空港から出発':
    book[i]?advice(book,city).message:cities[city].name+' '+code(i)+' '+route[i].name+'から再開'
  return <main className="terminal" data-city={city}>
    <header className="sign"><b>✦　韓国魔法鉄道</b><Railway city={city}/>
      <b>★ {book.slice(0,15).reduce((n,b)=>n+stars(b),0)} / 45</b><div className="switches"><button aria-haspopup="dialog" onClick={()=>show(true)}>旅のパスポート</button><HistoryButton practice={practice} range={code(i)+' '+route[i].name}/><Controls/></div></header>
    {passport&&<Passport city={city} book={book} close={()=>show(false)}/>}
    <div className="platform">
      <Board book={book}/><div className="titlemark"><h1><img src={logo} alt="한글 Quest" fetchPriority="high"/></h1>
        <div>現在地　{cities[city].name}　·　<span lang="ko">{cities[city].ko}</span></div></div>
      <div className="platformLights" aria-hidden="true">
        {Array.from({length:24},(_,n)=><i key={n} style={{
          left:(n*73%100)+'%',top:12+n*57%69+'%',animationDelay:-n*.43+'s'
        }}>✦</i>)}
      </div>
      <div className="waiting" aria-hidden="true"><i className="passenger"><Avatar/></i><Companion className="mascot"/></div>
      <div className="departures">
        <div>
          <button className="pass" onClick={()=>visit(finished?'マップ':'冒険')}>
            <strong>⚔ アドベンチャー</strong><span>{subtitle} →</span>
            <span className="stamps">{cities.slice(0,3).map(({name},n)=>book[n*5+4] &&
              <span key={name} className="sealMark">✓ {name}</span>)}</span>
          </button>
          <button className="more" onClick={()=>visit('マップ')}>旅行マップ</button>
        </div>
        <div>
          <AcademyLink className="pass schoolPass"><strong>✦ 魔法学校</strong><span>自習室と8つの特訓 →</span></AcademyLink>
          <AcademyLink entry="stats" className="more">習熟度</AcademyLink>
        </div><div>
          <button className="pass mint" onClick={study}><strong>✎ もくもく学習</strong>
            <span>{label} →</span></button>
          <button className="more" onClick={()=>visit('練習')}>練習を選ぶ</button>
        </div>
      </div>
    </div>
  </main>
}

const menu=[
  ['ガイド練習','単語250語と旅行短文100文','半角英数'],
  ['基礎レッスン','母音・子音・音節・パッチムの入門','半角英数'],
  ['全キーレッスン','全13段階 · シフトや複合文字まで','半角英数'],
  ['単語の冒険','韓国語で入力して自分で回答','韓国語 IME'],
  ['フリープレイ','キー・カテゴリ・時間をカスタム','条件を選ぶ'],
  ['∞ エンドレス','基本26キーを好きなだけ','半角英数']
]
export function Menu({visit,city}:{visit:Go,city:number}){
  return <main className="studyMenu">
    <Lounge city={city}/>
    <div><header><h2>練習を選ぶ</h2><button onClick={()=>visit('ホーム')}>ホームへ戻る</button></header>
      <div className="choicesGrid">{menu.map(([name,detail,method],i)=>
        <button key={name} aria-label={name} onClick={()=>visit(name)}>
          <small>0{i+1}　/　{method}</small><b>{name}　→</b>{detail}</button>)}</div>
    </div>
  </main>
}
