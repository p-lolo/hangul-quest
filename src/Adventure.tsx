import {localDay} from './trends.ts'
import {RoomButton} from './RoomLinks.tsx'
import {edit} from './growth.ts'
import {Junction,Story} from './RailMap.tsx'
import {audio} from './sound.ts'
import {prepare} from './scenery.ts'
import {visit,firstClear} from './passport.ts'
import {Passport} from './Passport.tsx'
import {useEffect,useRef,useState} from 'react'
import {Railway,locationOf} from './Terminal.tsx'
import {Play} from './GuideGame.tsx'
import type {Difficulty} from './adventureScore.ts'
import {cities,code,courseFor,route} from './route.ts'
import {lineOf,allClear,finishedLine,lines,advice,cleared,earned,grade,open,percent,persist,resume,stars,update,type RecordBook} from './progress.ts'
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
  const line=lineOf(city)
  const end=finishedLine(book,line)&&!finishedLine(before,line)
  const whole=allClear(book)&&!allClear(before)
  const unlocked=route.findIndex((_,j)=>lineOf(Math.floor(j/5))===line&&open(book,j)&&!open(before,j))
  const gain=stars(best)-stars(before[i])
  const next=advice(book,city)
  const target=unlocked>=0?unlocked:complete?resume(book,line):next.index
  const toMap=end||complete&&finishedLine(book,line)
  const destination=toMap?'旅程図':code(target)+' '+route[target].name
  return <div className="results trophy" aria-live="polite">
    {city<3 && i%5===4 && <Railway city={locationOf(book)} move={unlocked>=0}/>}
    <h2>{whole?'全旅程クリア！':finale?'第1章クリア！ 明洞から3つの旅へ':end?lines[line].name+' 攻略！':i===9?'改札を通過！':code(i)+'　'+route[i].name+' クリア！'}</h2>
    {route[i].ending&&<div className="ending"><Story text={route[i].ending}/></div>}
    {finale && <div className="souvenirs">{cities.slice(0,3).map(({name},n)=>
      <span key={name}>✓ {name}　★{earned(book,n)}/15</span>)}</div>}
    <div className="gold">{rating(stars(score))} {score.crown && '👑'} {gain>0 && <b>＋{gain} 星</b>}</div>
    <p className="accuracy"><span>初回打鍵正確率　今回 {percent(score)}</span>
      <span>自己ベスト {percent(best)} {rating(stars(best))}{best.crown && ' 👑'}</span></p>
    {complete && <div className="celebrate">✦ {cities[city].name} コンプリート　★15 / 15 ✦</div>}
    {unlocked>=0&&route[unlocked].intro&&<div className="prologue">次の場面　<Story text={route[unlocked].intro}/></div>}
    {unlocked>=0?<p className="celebrate destination"><span>解放！</span> {cities[Math.floor(unlocked/5)].name}　{code(unlocked)} {route[unlocked].name}</p>:
      !complete && <p>{next.message}</p>}
    {reviewUnsaved&&<p role="status">直前の復習の履歴は未保存です。</p>}
    <div className="actions">
      {(target!==i || toMap) && <button onClick={()=>jump(i)}>もう一度</button>}
      {!!run.missed.size && <button className="mint" onClick={review}>この{run.missed.size}問だけもくもく練習</button>}
      <button className="onward" onClick={()=>toMap?map():jump(target)}>{!toMap&&target===i?'再挑戦':'次へ'}　{destination} →</button>
    </div>
  </div>
}

const difficultyKey='quest.difficulty.v1'
function preferredDifficulty():Difficulty{
  try{
    const value=localStorage.getItem(difficultyKey)
    if(value==='Easy'||value==='Hard')return value
  }catch{ /* Private storage can be unavailable. */ }
  return 'Normal'
}

export function Adventure({book,setBook,home,direct,hint,saved,airport}:{airport:()=>void,book:RecordBook,setBook:(b:RecordBook,ok:boolean)=>void,
  home:()=>void,direct:boolean,hint:number,saved:boolean}){
  const [city,select]=useState(()=>direct?Math.floor(resume(book)/5):locationOf(book))
  const [fork,branch]=useState(()=>cleared(book))
  const [passport,show]=useState<'award'|'read'|null>(null)
  const [waiting,wait]=useState(false)
  const [loading,load]=useState(false)
  const [missing,failed]=useState(false)
  const pending=useRef(false)
  useEffect(()=>{
    if(!waiting)return
    const timer=window.setTimeout(()=>{
      wait(false)
      if(document.querySelector('.trophy')&&!document.querySelector('dialog[open]')){
        audio.play('stamp')
        show('award')
      }
    },1500)
    return ()=>clearTimeout(timer)
  },[waiting])
  function read(){wait(false);show('read')}
  const [review,revisit]=useState<Course|null>(null)
  const [returned,setReturned]=useState(false)
  const [reviewUnsaved,warn]=useState(false)
  const [reviewHint,adjust]=useState(hint)
  const [difficulty,setDifficulty]=useState(preferredDifficulty)
  const level={Easy:1,Normal:7,Hard:6}[difficulty]
  const [game,set]=useState<{course:Course,id:number,before:RecordBook}|null>(null)
  const [retry,setRetry]=useState<number|null>(null)
  function choose(value:Difficulty){
    setDifficulty(value)
    try{localStorage.setItem(difficultyKey,value)}catch{ /* Keep the selection for this visit. */ }
  }
  async function jump(i:number){
    if(!open(book,i)||pending.current)return
    wait(false)
    const place=Math.floor(i/5)
    if(place>=3){
      pending.current=true
      load(true)
      failed(false)
      try{await prepare(place)}catch{failed(true)}
      pending.current=false
      load(false)
    }
    visit(place,book)
    void edit(s=>{s.last=place})
    setRetry(null)
    setReturned(false)
    warn(false)
    select(Math.floor(i/5))
    set({course:courseFor(i,!book[0],game?.course),id:(game?.id??0)+1,before:book})
  }
  function finish(run:Guided){
    const i=run.course.stage!
    const next=update(book,i,grade(run))
    if(next[i]&&!book[i])void edit(s=>{if(i%5===4&&!book.some((b,n)=>b&&n%5===4))s.dates[4]=localDay();if(next.every(Boolean))s.dates[5]=localDay()})
    if(i%5===4&&next[i]&&!book[i]){
      firstClear(city,book)
      wait(true)
    }
    setBook(next,persist(next))
    if(lines[lineOf(city)].stops.some(c=>open(next,c*5)&&!open(book,c*5))||!cleared(book)&&cleared(next))return 'unlock' as const
  }
  function returnToMap(){
    wait(false)
    const line=lineOf(city)
    if(game&&finishedLine(book,line)&&!finishedLine(game.before,line))branch(true)
    else if(game&&Math.floor(resume(book,line)/5)!==Math.floor(resume(game.before,line)/5))select(Math.floor(resume(book,line)/5))
    set(null)
  }
  useEffect(()=>{
    if(game||passport||loading)return
    function escape(e:KeyboardEvent){
      if(e.key!=='Escape'||document.querySelector('dialog[open]'))return
      if(!fork&&cleared(book))branch(true)
      else home()
    }
    window.addEventListener('keydown',escape)
    return ()=>window.removeEventListener('keydown',escape)
  },[game,passport,loading,book,fork,home])
  return <main className={game?"journey voyage playing":"journey voyage"} onClickCapture={e=>{
    if(loading){e.preventDefault();e.stopPropagation();return}
    if(e.detail && !(e.target instanceof Element && e.target.closest('[aria-haspopup],dialog')) && e.target instanceof HTMLElement) e.target.closest('button')?.blur()
  }}>
    {passport&&<Passport book={book} city={city} award={passport==='award'} close={()=>show(null)}/>}
    {loading&&<div className="departing" role="status">星の列車を準備中…</div>}
    {missing&&game&&<footer role="status">一部の画像を読み込めませんでした。</footer>}
    {review && <Play key="review" course={review} level={reviewHint} choose={adjust} city={city}
      start={()=>{}} home={()=>revisit(null)} finish={(_run,ok)=>{warn(!ok);revisit(null)}} returning/>}
    {game?<div hidden={!!review} data-returned={returned}><Play key={game.id} course={game.course} level={level} choose={()=>{}}
      onDifficulty={()=>{setRetry(game.course.stage!);set(null)}} start={()=>jump(game.course.stage!)}
      passport={read} home={returnToMap} finish={finish} report={run=><Outcome reviewUnsaved={reviewUnsaved} run={run} before={game.before} book={book} jump={jump}
        map={()=>{returnToMap();branch(true)}} review={()=>{
          wait(false)
          setReturned(true)
          adjust(hint)
          revisit({items:[...run.missed.keys()],count:run.missed.size,review:true})
        }}/>}/></div>:fork?<Junction book={book} choose={value=>{select(value);setRetry(null);branch(false)}} home={home} passport={read} focus={lineOf(city)}/>:
      <>
        <header><strong>한글 Quest　旅行マップ</strong><button onClick={home}>ホームへ戻る</button>
          {cleared(book)&&<button onClick={()=>branch(true)}>旅程図</button>}
          <RoomButton city={city}/><button onClick={read} aria-haspopup="dialog">旅のパスポート</button></header>
        <MapView book={book} city={city} select={value=>{setRetry(null);select(value)}} jump={jump} airport={airport}
          retry={retry} difficulty={difficulty} choose={choose}/>
      </>}
    {!saved && <footer role="status">このブラウザでは記録を保存できません。ページを閉じるまで遊べます。</footer>}
  </main>
}
