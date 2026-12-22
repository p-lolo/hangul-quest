import {useState} from 'react'
import {Railway,locationOf} from './Terminal.tsx'
import {Play} from './GuideGame.tsx'
import {levels} from './Hints.tsx'
import {cities,code,courseFor,route} from './route.ts'
import {advice,cleared,earned,grade,open,percent,persist,resume,stars,update,type RecordBook} from './progress.ts'
import type {Course,Guided} from './guided.ts'
import './journey.css'
import {MapView} from './Atlas.tsx'

function rating(n:number){return '★'.repeat(n)+'☆'.repeat(3-n)}

type Jump=(i:number)=>void
function Outcome({run,before,book,jump,review,map,reviewUnsaved}:{reviewUnsaved:boolean,review:()=>void,map:()=>void,run:Guided,before:RecordBook,book:RecordBook,jump:Jump}){
  const i=run.course.stage!
  const city=Math.floor(i/5)
  const score=grade(run)
  if(!score) return <div className="results"><h2>ここでひと休み</h2>
    <p>冒険の記録はそのままです。完成した文字は振り返れます。</p><button onClick={()=>jump(i)}>再挑戦</button></div>
  const best=book[i]!
  const complete=earned(book,city)===15
  const finale=cleared(book) && !cleared(before)
  const unlocked=route.findIndex((_,j)=>open(book,j)&&!open(before,j))
  const gain=stars(best)-stars(before[i])
  const next=advice(book,city)
  const target=unlocked>=0?unlocked:complete?resume(book):next.index
  const destination=finale||complete&&cleared(book)?'旅行マップ':code(target)+' '+route[target].name
  return <div className="results trophy" aria-live="polite">
    {i%5===4 && <Railway city={locationOf(book)} move={unlocked>=0}/>}
    <h2>{finale?'🎉 韓国の旅、クリア！':i===9?'改札を通過！':code(i)+'　'+route[i].name+' クリア！'}</h2>
    {finale && <div className="souvenirs">{cities.map(({name},n)=>
      <span key={name}>✓ {name}　★{earned(book,n)}/15</span>)}</div>}
    <div className="gold">{rating(stars(score))} {score.crown && '👑'} {gain>0 && <b>＋{gain} 星</b>}</div>
    <p className="accuracy"><span>初回打鍵正確率　今回 {percent(score)}</span>
      <span>自己ベスト {percent(best)} {rating(stars(best))}{best.crown && ' 👑'}</span></p>
    {complete && <div className="celebrate">✦ {cities[city].name} コンプリート　★15 / 15 ✦</div>}
    {unlocked>=0?<p className="celebrate destination"><span>解放！</span> {cities[Math.floor(unlocked/5)].name}　{code(unlocked)} {route[unlocked].name}</p>:
      !complete && <p>{next.message}</p>}
    {reviewUnsaved&&<p role="status">直前の復習の履歴は未保存です。</p>}
    <div className="actions">
      {(target!==i || destination==='旅行マップ') && <button onClick={()=>jump(i)}>もう一度</button>}
      {!!run.missed.size && <button className="mint" onClick={review}>この{run.missed.size}問だけもくもく練習</button>}
      <button className="onward" onClick={()=>destination==='旅行マップ'?map():jump(target)}>次へ　{destination} →</button>
    </div>
  </div>
}

export function Adventure({book,setBook,home,direct,hint,saved,airport}:{airport:()=>void,book:RecordBook,setBook:(b:RecordBook,ok:boolean)=>void,
  home:()=>void,direct:boolean,hint:number,saved:boolean}){
  const [city,select]=useState(()=>locationOf(book))
  const [review,revisit]=useState<Course|null>(null)
  const [returned,setReturned]=useState(false)
  const [reviewUnsaved,warn]=useState(false)
  const [reviewHint,adjust]=useState(hint)
  const [level,choose]=useState(hint)
  const [game,set]=useState<{course:Course,id:number,before:RecordBook}|null>(()=>direct?
    {course:courseFor(resume(book),!book[0]),id:1,before:book}:null)
  function jump(i:number){
    if(!open(book,i)) return
    setReturned(false)
    warn(false)
    select(Math.floor(i/5))
    set({course:courseFor(i,!book[0],game?.course),id:(game?.id??0)+1,before:book})
  }
  function finish(run:Guided){
    const next=update(book,run.course.stage!,grade(run))
    setBook(next,persist(next))
    if(locationOf(next)>locationOf(book))return 'unlock' as const
  }
  return <main className={game?"journey voyage playing":"journey voyage"} onClickCapture={e=>{
    if(e.detail && !(e.target instanceof Element && e.target.closest('[aria-haspopup]')) && e.target instanceof HTMLElement) e.target.closest('button')?.blur()
  }}>
    {review && <Play key="review" course={review} level={reviewHint} choose={adjust} city={city}
      start={()=>{}} home={()=>revisit(null)} finish={(_run,ok)=>{warn(!ok);revisit(null)}} returning/>}
    {game?<div hidden={!!review} data-returned={returned}><Play key={game.id} course={game.course} level={level} choose={choose} start={()=>jump(game.course.stage!)}
      home={()=>set(null)} finish={finish} report={run=><Outcome reviewUnsaved={reviewUnsaved} run={run} before={game.before} book={book} jump={jump}
        map={()=>set(null)} review={()=>{
          setReturned(true)
          adjust(level)
          revisit({items:[...run.missed.keys()],count:run.missed.size,review:true})
        }}/>}/></div>:
      <>
        <header><strong>한글 Quest　旅行マップ</strong><button onClick={home}>ホームへ戻る</button></header>
        <MapView book={book} city={city} select={select} jump={jump} airport={airport}/>
        <div className="tripOptions">
          <label>開始時のヒント　<select value={level} onChange={e=>choose(Number(e.target.value))}>
            {[...levels,"思い出す（時間でヒント）"].map((name,i)=><option key={name} value={i+1}>{i+1} {name}</option>)}</select></label>
          <button onClick={()=>jump(resume(book))}>冒険を続ける　{code(resume(book))} →</button>
        </div>
      </>}
    {!saved && <footer role="status">このブラウザでは記録を保存できません。ページを閉じるまで遊べます。</footer>}
  </main>
}
