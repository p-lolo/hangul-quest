import {useState} from 'react'
import {Railway,locationOf} from './Terminal.tsx'
import {Play} from './GuideGame.tsx'
import {levels} from './Hints.tsx'
import {cities,code,courseFor,route} from './route.ts'
import {advice,cleared,earned,grade,open,percent,persist,resume,stars,update,type RecordBook} from './progress.ts'
import type {Course,Guided} from './guided.ts'
import './journey.css'

function rating(n:number){return '★'.repeat(n)+'☆'.repeat(3-n)}

type Jump=(i:number)=>void
function MapView({book,city,select,jump,airport}:{airport:()=>void,book:RecordBook,city:number,select:Jump,jump:Jump}){
  const current=resume(book)
  const total=earned(book,city)
  const next=advice(book,city)
  const unlocked=open(book,city*5)
  const bossOpen=open(book,city*5+4)
  return <div className="atlas">
    <div>
      <div className="mapArt">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d="M22 69 Q39 89 50 53 Q63 84 85 72"/>
          <path d="M22 69 Q39 89 50 53 Q63 84 85 72"/>
        </svg>
        {cities.map(({name,x,y},i)=>{
          const here=i===Math.floor(current/5)
          const status=!open(book,i*5)?'🔒 ロック':earned(book,i)===15?'完全攻略':book[i*5+4] && earned(book,i)>=10?'✓ クリア':'挑戦中'
          return <button key={i} style={{left:x+'%',top:y+'%'}} aria-pressed={i===city} onClick={()=>select(i)}>
            {here && <span className="traveler"/>}
            <b>{name}　★{earned(book,i)}/15</b>
            <span>{here && '現在地 · '}{status}</span>
          </button>
        })}
      </div>
      {city===0 && <button className="classic" onClick={airport}>空港バトル</button>}
      <div className="legend">完走 ★　 90%以上 ★★　 97%以上 ★★★<br/>
        👑 最初から「自力で」を選び、一時ヒントも使わず全打鍵を一発正解</div>
    </div>
    <section className="dest">
      <small>第 {city+1} の街　·　{cities[city].ko}</small>
      <h2>{cities[city].name}<span>★ {total}/15　{Math.round(total*100/15)}%</span></h2>
      <progress max={15} value={total} aria-label="街の達成度"/>
      {route.slice(city*5,city*5+5).map((stage,j)=>{
        const i=city*5+j
        const best=book[i]
        return <button className="stop" key={i} disabled={!open(book,i)} onClick={()=>jump(i)}>
          <span>{code(i)}　{stage.name} {best?.crown?'👑':''}
          <small>{stage.count}問 · 難度 {stage.difficulty}　{best?'最高 '+percent(best):open(book,i)?'挑戦する →':'🔒 ロック'}</small></span>
          <span className="gold">{rating(stars(best))}</span>
        </button>
      })}
      <div className="condition">{!unlocked?'解放条件 · 前の街のボス撃破 ＋ ★10':
        !bossOpen?'ボス解放 · 4面完走 ＋ ★8':total===15?'全5面で星3つ！':
        total>=10 && book[city*5+4]?'✓ 街をクリア！':(city===2?'旅のクリア':'次の街')+' · ボス撃破 ＋ ★10'}
        {unlocked && <div>{next.message}</div>}</div>
    </section>
  </div>
}

function Outcome({run,before,book,jump,review,map}:{review:()=>void,map:()=>void,run:Guided,before:RecordBook,book:RecordBook,jump:Jump}){
  const i=run.course.stage!
  const city=Math.floor(i/5)
  const score=grade(run)
  if(!score) return <div className="results"><h2>ここでひと休み</h2>
    <p>途中終了のため記録は変わりません。</p><button onClick={()=>jump(i)}>再挑戦</button></div>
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
    <div className="gold">{rating(stars(score))} {score.crown && '👑'} <b>＋{gain} 星</b></div>
    <p>初回打鍵正確率　今回 {percent(score)}　自己ベスト {percent(best)} {rating(stars(best))}{best.crown && ' 👑'}</p>
    {complete && <div className="celebrate">✦ {cities[city].name} コンプリート　★15 / 15 ✦</div>}
    {unlocked>=0?<p className="celebrate">解放！ {cities[Math.floor(unlocked/5)].name}　{code(unlocked)} {route[unlocked].name}</p>:
      !complete && <p>{next.message}</p>}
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
  const [reviewHint,adjust]=useState(hint)
  const [level,choose]=useState(hint)
  const [game,set]=useState<{course:Course,id:number,before:RecordBook}|null>(()=>direct?
    {course:courseFor(resume(book),!book[0]),id:1,before:book}:null)
  function jump(i:number){
    if(!open(book,i)) return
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
      start={()=>{}} home={()=>revisit(null)} finish={()=>revisit(null)} returning/>}
    {game?<div hidden={!!review}><Play key={game.id} course={game.course} level={level} choose={choose} start={()=>jump(game.course.stage!)}
      home={()=>set(null)} finish={finish} report={run=><Outcome run={run} before={game.before} book={book} jump={jump}
        map={()=>set(null)} review={()=>{
          adjust(level)
          revisit({items:[...run.missed.keys()],count:run.missed.size,review:true})
        }}/>}/></div>:
      <>
        <header><strong>한글 Quest　旅行マップ</strong><button onClick={home}>ホームへ戻る</button></header>
        <MapView book={book} city={city} select={select} jump={jump} airport={airport}/>
        <div className="tripOptions">
          <label>開始時のヒント　<select value={level} onChange={e=>choose(Number(e.target.value))}>
            {levels.map((name,i)=><option key={name} value={i+1}>{i+1} {name}</option>)}</select></label>
          <button onClick={()=>jump(resume(book))}>冒険を続ける　{code(resume(book))} →</button>
        </div>
      </>}
    {!saved && <footer role="status">このブラウザでは記録を保存できません。ページを閉じるまで遊べます。</footer>}
  </main>
}
