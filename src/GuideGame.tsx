import {material} from './academy/mastery.ts'
import {useTracker} from './academy/useTracker.ts'
import {StudyBackdrop} from './academy/Weather.tsx'
import {Pronounce,Caption} from './resonance/Voice.tsx'
import {useContext} from 'react'
import {AtDesk,Earnings} from './RoomLinks.tsx'
import {useScore,ScoreBar,ResultScore} from './ScorePanel.tsx'
import type {Verdict} from './adventureScore.ts'
import {HistoryRun} from './history.ts'
import {useHistory} from './useHistory.ts'
import {useLayoutEffect,useReducer,useRef,useState} from 'react'
import {Airport,type Effect} from './Airport.tsx'
import {HintBar,Keyboard,type Hints} from './Hints.tsx'
import {Guided,physical,split,partial,type Prompt,type Course} from './guided.ts'
import {Lounge} from './Terminal.tsx'
import type {GuideChoice} from './study.ts'
import {vocabulary} from './vocabulary.ts'
import {route} from './route.ts'
import {airport,phrases} from './travel.ts'
import {glyph} from './questions.ts'
import {accept,fingers} from './lesson.ts'
import {Encores,type Cut} from './magic.ts'
import {audio} from './sound.ts'
import {Controls,useOptions} from './Options.tsx'
import './airport.css'
import {Reflection} from './Reflection.tsx'
import {useTutor} from './useTutor.ts'
import {Engravings,Corners} from './Illumination.tsx'
import {Book,Constellations} from './Book.tsx'


const label=(key:string)=>key===' '?'空白':glyph(key)
function Line({run,guide,pressed,recall,stage}:{run:Guided,guide:Hints,pressed?:string,recall:boolean,stage:number}){
  const {prefs}=useOptions()
  const fingersOn=prefs.finger===1 && guide.fingers
  const phrase=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    const el=phrase.current!
    function fit(){
      el.style.removeProperty('--fit')
      el.removeAttribute('data-wrap')
      const narrow=run.course.battle && el.clientWidth<530
      if(narrow)el.dataset.wrap='true'
      for(const scale of [1,.94,.88,.82,.76,.7,.64,.58,.52,.46,.4]){
        el.style.setProperty('--fit',String(scale))
        const rows=new Set(Array.from(el.children,word=>word.getBoundingClientRect().top))
        if(rows.size<=(run.course.battle&&!narrow?1:2) && el.scrollWidth<=el.clientWidth+1 && (!narrow||el.scrollHeight<=112))return
      }
      el.dataset.wrap='true'
    }
    const observer=new ResizeObserver(fit)
    observer.observe(el.parentElement!)
    window.addEventListener('resize',fit)
    document.fonts.addEventListener('loadingdone',fit)
    fit()
    return ()=>{
      observer.disconnect()
      window.removeEventListener('resize',fit)
      document.fonts.removeEventListener('loadingdone',fit)
    }
  },[run.line,prefs.size,guide.breakdown,recall])
  const active=run.part!
  const built=partial(active.char,run.index-active.start)
  const key=run.expected
  const cap=key.toUpperCase()
  const shift=key!==' ' && cap===key
  return <>
    {run.course.battle && <><Corners/>{run.current.ko.length<=5 && <Engravings/>}</>}
    <div className="reading" data-short={run.current.ko.length<=5}><div className="phrase" ref={phrase} lang="ko" aria-label={run.current.ko}>
      {run.line.words.map((word,i)=><div key={i}>
        {word.map(({char,keys,start,end},j)=>{
          const current=start<=run.index && run.index<end
          return <div key={j} className={end<=run.index && keys?'typed':''} aria-current={current?'step':undefined}>
            <span>{char===' '?'␣':char}</span>
            {(guide.breakdown || recall) && <div className={recall?'reserved':''}>{guide.breakdown && (!recall||current) && [...keys].map((k,n)=>
              <b key={n} aria-current={start+n===run.index?'step':undefined}>{label(k)}</b>)}</div>}
          </div>
        })}
      </div>)}
    </div></div>
    <div className="meaning" data-error={run.wrong}>{prefs.translation && run.current.ja}</div>
    <Book run={run} recall={recall} stage={stage} built={built}
      note={guide.highlight && shift?'シフトを押しながら':fingersOn && key!==' '?fingers[cap]:''}/>
    {!run.course.battle && <div className="cue">
      {recall && stage===0 && key!==' '?'2秒で字母 → 4秒で位置 → 6秒で英字':
      key===' ' && guide.breakdown?'スペースを押そう':guide.breakdown?<>
        {shift && (fingersOn?('OP'.includes(cap)?'左':'右')+'手の小指で':'')}{shift && 'シフト ＋ '}
        {fingersOn && fingers[cap]+'で '}<b>{label(key)}{guide.letters?' · '+cap:''}</b> を押そう
      </>:'位置を思い出そう'}　{run.index+1} / {run.line.code.length}打</div>}
    {run.course.battle && <Constellations combo={run.combo}/>}
    {guide.keyboard && <div className="board" data-veiled={recall && stage<2}>
      <Keyboard pressed={pressed} target={cap} shift={shift && guide.highlight} guide={guide}/>
      <div className={'space '+(key===' ' && guide.highlight?'on':'')}>␣ スペース</div>
    </div>}
  </>
}

function Report({run,start}:{run:Guided,start:(course:Course)=>void}){
  const {completed,perfect,missed,course}=run
  return <div className="results">
    <h2>{course.battle && !run.hp?'★ 仁川空港クリア！':'おつかれさま！'}</h2>
    <p>初回正答率 {completed?Math.round(100*perfect/completed)+'%':'—'}（{perfect} / {completed}問）　最大 {run.best} 連続</p>
    <div className="actions">
      <button onClick={()=>start(course)}>{course.battle?'再戦':'もう一度'}</button>
      {!!missed.size && <button onClick={()=>start({items:[...missed.keys()],count:missed.size,review:true})}>誤答だけ復習</button>}
    </div>
    {!!missed.size && <h3>間違えた箇所</h3>}
    {[...missed].map(([item,set])=><p key={item.id}>{item.ko}　{[...set].map(i=>
      <span key={i}>{i+1}打目「{label(split(item.ko).code[i])}」 </span>)}</p>)}
  </div>
}

export function Recommended({course,home}:{course:Course,home:()=>void}){
  const [level,choose]=useState(7)
  const [game,play]=useState({course,id:0})
  return <Play key={game.id} course={game.course} start={next=>play({course:next,id:game.id+1})}
    level={level} choose={choose} home={home}/>
}

function poolFor(course:Course):Prompt[]{
  if(course.pool)return course.pool
  if(course.stage===undefined)return course.items
  const {words,lines}=route[course.stage]
  return [...words,...lines]
}

export function Play({course,start,level,choose,home,finish,report,city=0,returning=false,passport,onDifficulty}:{
  passport?:()=>void,
  onDifficulty?:()=>void,
  city?:number,returning?:boolean,finish?:(run:Guided,historySaved:boolean)=>void|'unlock',report?:(run:Guided)=>React.ReactNode,course:Course,start:(c:Course)=>void,level:number,choose:(n:number)=>void,home:()=>void}){
  const desk=useContext(AtDesk)
  const [run]=useState(()=>{
    const session=new Guided(course)
    session.usedHint=level!==6
    return session
  })
  const [,refresh]=useReducer(n=>n+1,0)
  const [temporary,peek]=useState(false)
  const [effect,show]=useState<Effect|null>(null)

  const [extra,practice]=useState<Course|null>(null)
  const [encores]=useState(()=>new Encores())
  const [cut,setCut]=useState<Cut|null>(null)
  const [power,cast]=useState(0)
  const finale=useRef<Cut|null>(null)
  const unlocked=useRef(false)
  // A fixed breakdown exposes the entire prompt, even after switching to recall.
  const exposed=useRef(level<=5)
  const {paused,done}=run
  const adventure=course.stage!==undefined
  const score=useScore(adventure,level,run.part?.keys.trim().length??0,paused||done)
  const [hit,judge]=useState<(Verdict&{id:number})|null>(null)
  const {visible}=useOptions()
  const tracker=useTracker(adventure?'冒険':'自習',paused||visible,done)
  useLayoutEffect(()=>{
    if(!hit)return
    const id=window.setTimeout(()=>judge(null),700)
    return ()=>clearTimeout(id)
  },[hit])
  const {tutor,stage,recall,guide,help,change}=useTutor(run.part?.char??'',level,temporary,paused||done,course.review,adventure)
  const [record]=useHistory(()=>new HistoryRun({
    kind:course.stage!==undefined?'冒険':course.battle?'空港バトル':course.reasons?'おすすめ練習':'ガイド練習',
    stage:course.stage,review:course.review,pool:poolFor(course).map(p=>p.ko),guide:level,goal:course.count
  }),level,paused||done)
  function toggle(){
    if(!recall)exposed.current=true
    run.usedHint=true
    if(recall)help()
    else {tutor.setManual(!temporary);peek(!temporary)}
  }
  useLayoutEffect(()=>{
    if(!power || done)return
    const id=window.setTimeout(()=>cast(0),power===30?940:620)
    return ()=>window.clearTimeout(id)
  },[power,done])
  useLayoutEffect(()=>{
    if(!effect || done)return
    const id=window.setTimeout(()=>show(null),effect.action==='strike'?600:240)
    return ()=>window.clearTimeout(id)
  },[effect,done])
  useLayoutEffect(()=>{
    if(course.stage!==undefined)audio.city(Math.floor(course.stage/5))
  },[course.stage])
  const scene=course.battle?((course.stage??0)%5===4?3:2):7
  useLayoutEffect(()=>{
    audio.change(paused||done?0:scene)
    if(done && run.hp===0 && course.battle){
      const victory=unlocked.current?'unlock':run.failedPositions?'finish':'perfect'
      if(finale.current)audio.combo(finale.current.card,victory)
      else audio.play(victory)
    }
  },[paused,done,scene,run,course])
  useLayoutEffect(()=>()=>audio.change(1),[])

  useLayoutEffect(()=>{
    if(paused||done||visible) return
    function input(e:KeyboardEvent){
      if(document.hidden || document.querySelector('dialog[open]:not(.attic:has(.deskPractice))'))return
      if(e.target instanceof HTMLElement && e.target.closest('input,textarea,select,[contenteditable]')) return
      if(e.code==='Space' && e.target instanceof HTMLButtonElement) return
      if(e.code==='Slash' && level>1 && (!score||recall) && accept(e)){
        e.preventDefault()
        toggle()
        return
      }
      const key=physical(e)
      if(!key) return
      if(e.target instanceof HTMLButtonElement) e.target.blur()
      e.preventDefault()
      const space=run.expected===' '
      const now=performance.now()
      const expected=run.expected,part=run.part!,item=run.current
      const action=run.press(key)
      if(!action) return
      record.key(key,action!=='miss',action==='strike'||action==='finish')
      const completed=action==='star'||action==='strike'||action==='finish'
      if(action==='miss')score?.miss()
      const verdict=score&&completed&&!space?score.complete(now):null
      if(verdict)judge({...verdict,id:run.hits})
      if(score&&!run.done&&(completed||(space&&action==='spark')))score.begin(run.part?.keys.trim().length??0,now)
      if(!adventure&&recall)tutor.tick(now)
      tracker.press(expected,key,part.char,level,tutor.assistedHere,action!=='miss',now,material(item.ko),action==='strike'||action==='finish')
      tutor.attempt(action!=='miss',now,!adventure)
      if(action==='finish')record.finish(tutor,now,undefined,score?.result())
      if(!run.done && (action==='star'||action==='strike'||(space && action==='spark'))){
        if(action==='strike')exposed.current=level<=5
        tutor.begin(run.part?.char??'',exposed.current && level>=6?5:level,now)
        if(temporary&&action!=='strike')tutor.setManual(true)
      }
      if(action==='finish')unlocked.current=finish?.(run,record.saved)==='unlock'
      if(action==='strike'||run.done) peek(false)
      refresh()
      if(course.stage!==undefined){
        const event=encores.trigger(action,run.combo)
        if(event || action==='miss' || action==='finish')setCut(event)
        if(action==='miss')audio.comboReset()
        if(action==='finish')finale.current=event
        else if(event?.charging)audio.play('charge')
        else if(event)audio.combo(event.card)
        else if(!space)audio.play(action,verdict?.points)
      }else{
        const assist=course.battle && run.combo===10 && action!=='finish'
        if(!space && (action!=='finish'||!course.battle))audio.play(assist?'assist':action==='finish'?'strike':action)
        if(course.battle && (assist||action==='miss'||action==='finish'))cast(assist?10:0)
      }
      show({action,id:run.hits,space,pressed:action==='miss'?'':key.toUpperCase()})
    }
    window.addEventListener('keydown',input)
    return ()=>window.removeEventListener('keydown',input)
  },[run,paused,done,course,level,finish,temporary,tutor,record,score,visible,adventure,recall])
  if(extra)return <Recommended course={extra} home={home}/>
  return <>
    {course.battle&&(!done||!run.hp)&&<Caption role={done?'victory':cut?.tier===30&&!cut.charging?'spell':'opening'} paused={paused||visible}/>}
    {!done&&!course.battle&&<StudyBackdrop n={tutor.session.fixed.all.n+tutor.session.recall.all.n}/>}
    {course.battle?<Airport run={run} effect={effect} power={power} cut={cut} hit={hit}/>:<Lounge city={city}/>}
    <section className={course.battle?"console battle":"console quiet"} data-done={done} data-paused={paused} data-difficulty={score?.result().difficulty}>
      <div className="toolbar">
        <b><span>{course.stage!==undefined?route[course.stage].name:course.battle?'空港バトル':course.review?'誤答復習':course.reasons?'おすすめ練習':'ガイド練習'}</span>　<span>{run.completed}{course.count?' / '+course.count:''} 問完了</span></b>
        {done&&course.stage!==undefined&&<Earnings record={record}/>}
        {done&&passport&&<button aria-haspopup="dialog" onClick={passport}>旅のパスポート</button>}
        {!done&&!paused&&level!==7&&<Pronounce ko={run.current.ko} battle={course.battle} next={course.battle?course.items.slice(run.completed+1,run.completed+3).map(q=>q.ko).join('|'):''}/>}
        {!done && <Controls/>}
        {done?<button onClick={home}>{report?'マップへ':desk?'勉強机に戻る':'ホームへ戻る'}</button>:<>
          <button onClick={()=>{judge(null);show(null);cast(0);setCut(value=>value?.charging?value:null);run.paused=!paused;refresh()}}>{paused?'再開':'一時停止'}</button>
          <button className={desk?"endDesk":undefined} onClick={()=>{record.reward(tutor);if(returning){home();return}if(!course.count)record.finish(tutor);judge(null);show(null);cast(0);setCut(null);run.done=true;refresh()}}>{returning?'結果へ戻る':'終了'}</button>
        </>}
      </div>
      {done?<>{score&&<ResultScore record={record}/>}{report?report(run):<Report run={run} start={start}/>}
        {!returning && <Reflection record={record} tutor={tutor} pool={poolFor(course)} start={(items,reasons)=>{
          const next={items,reasons,count:items.length,pool:poolFor(course)}
          if(course.reasons){choose(7);start(next)}
          else practice(next)
        }}/>}
        {course.reasons && <details className="reasons"><summary>この10問を選んだ理由</summary>
          {course.items.map((p,i)=><p key={i}>{p.ko}　{course.reasons![i]}</p>)}</details>}
        </>:paused?<article><h2>ひと休み</h2>「再開」で続きから打てます。
          {onDifficulty&&<div className="actions"><button onClick={onDifficulty}>難易度を変えて再挑戦</button><p>この回のスコアは記録されません。</p></div>}
        </article>:<>
        {effect?.action==='strike' && <span className="lastWord" lang="ko">✓ {run.lastWord}</span>}
        <Line pressed={effect?.pressed} run={run} guide={guide} recall={recall} stage={stage}/>
        {score?<ScoreBar score={score} space={run.expected===' '} manual={tutor.manual} toggle={toggle}/>:
        <HintBar recall level={level} choose={n=>{
          if(n!==6)run.usedHint=true
          if(n<=5)exposed.current=true
          change(n);show(null);choose(n);peek(false)
        }} temporary={recall?tutor.manual:temporary} toggle={toggle}/>}
      </>}
    </section>
  </>
}

export function GuideGame({battle,home,hint,quick,track,city}:{battle:boolean,home:()=>void,hint:number,
  quick?:GuideChoice,track:(s:GuideChoice)=>void,city:number}){
  const [level,choose]=useState(quick?.hint??hint)
  const [sentences,change]=useState(quick?.sentences??false)
  const [category,filter]=useState(quick?.category??'')
  const [count,limit]=useState(quick?.count??5)
  const source=sentences?phrases:vocabulary
  const items=source.filter(p=>!category || p.category===category)
  const [game,set]=useState<{course:Course,id:number}|null>(()=>quick?{course:{items,count},id:1}:null)
  function remember(n:number){track({kind:'guide',sentences,category,count,hint:n})}
  function start(course:Course){
    if(!course.battle && !course.review) remember(level)
    set(prev=>({course,id:(prev?.id??0)+1}))
  }
  return <main className={game?"journey playing":"journey"} onClickCapture={e=>{
    if(e.detail && !(e.target instanceof Element && e.target.closest('[aria-haspopup]')) && e.target instanceof HTMLElement) e.target.closest('button')?.blur()
  }}>
    {game?<Play key={game.id} course={game.course} start={start} level={level} city={city} choose={n=>{
      choose(n)
      if(!battle && !game.course.review) remember(n)
    }} home={home}/>:
    <section className="welcome">
      {battle?<Airport run={new Guided(airport)} effect={null}/>:<small>한글 Quest　/　旅のことば</small>}
      <h2>{battle?'仁川空港のスーツケースミミック':'ガイド練習'}</h2>
      <p>入力モードを「あ」や「가」から半角英数に切り替えよう。</p>
      <p>字母を順に入力。␣ はスペース、句読点は自動で進みます。</p>
      {battle?<p>全5問。10連続でトッケビが加勢！</p>:<>
        <div className="choices">
          <button className="chooseRecall" aria-pressed={level===7} onClick={()=>choose(level===7?1:7)}>✦ 思い出す</button>
          <span>{level===7?'2秒で字母、4秒で位置、6秒で英字。/ ですぐヒント。':'固定ヒントで練習。自分で考えたいときは「思い出す」へ。'}</span>
        </div>
        <div className="choices">
          <button aria-pressed={!sentences} onClick={()=>{change(false);filter('')}}>単語 250語</button>
          <button aria-pressed={sentences} onClick={()=>{change(true);filter('')}}>旅行短文 100文</button>
          <select aria-label="カテゴリ" value={category} onChange={e=>filter(e.target.value)}>
            <option value="">全カテゴリ</option>
            {[...new Set(source.map(p=>p.category))].map(c=><option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="choices">{[5,10,0].map(n=><button key={n} aria-pressed={count===n} onClick={()=>limit(n)}>{n?n+'問':'連続'}</button>)}
          <span>ランダム · {items.length}候補</span></div>
      </>}
      <div className="actions"><button onClick={home}>ホームへ戻る</button>
        <button onClick={()=>start(battle?airport:{items,count})}>{battle?'バトル開始':'練習開始'} →</button></div>
    </section>}
  </main>
}
