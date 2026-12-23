import {material} from './academy/mastery.ts'
import {useTracker} from './academy/useTracker.ts'
import {HistoryRun} from './history.ts'
import {useHistory} from './useHistory.ts'
import {HistoryButton} from './Journal.tsx'
import {useTutor} from './useTutor.ts'
import {useLayoutEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {accept, advance, fingers, jamo, play, stages, start, type State} from './lesson.ts'
import {decompose} from './hangul.ts'
import {WordPractice} from './WordPractice.tsx'
import {HintBar,Keyboard,hints,type Hints} from './Hints.tsx'
import './style.css'
import './practice.css'
import {Terminal,Lounge,Menu,locationOf} from './Terminal.tsx'
import {readStudy,storeStudy,summary,type Study} from './study.ts'
import {Adventure} from './Adventure.tsx'
import {loadBook,mergeBook,storage} from './progress.ts'
import {GuideGame} from './GuideGame.tsx'
import {Courses,Setup} from './Setup.tsx'
import {Practice} from './Practice.tsx'
import {candidates,courses,coursePool,defaults,presets,restore,save,type Settings} from './questions.ts'
import type {Plan} from './run.ts'
import './tickets.css'
import {audio} from './sound.ts'
import {Controls,OptionsProvider,useOptions} from './Options.tsx'
import './options.css'
import './book.css'
import './outcome.css'
import {Residence} from './Chronicle.tsx'
import './chronicle.css'
import './academy/academy.css'
import './collection.css'


function Assembly({text,code,offset,letters}:{letters:boolean,text:string,code:string,offset:number}) {
  const {initial,open} = decompose(text)
  const shapes = [initial,open,text]
  return <div className="steps">
    {[...code].map((key,i)=>
      <div key={i} aria-current={i===offset?'step':undefined} className={i<offset?'done':''}>
        <small>{['初声','中声','終声・パッチム'][i]}</small>
        <span lang="ko">{shapes[i]}</span>
        {i<offset?'✓ ':i===offset?'次 ':''}{jamo[key]}{letters && ' · '+key}
      </div>)}
  </div>
}

function Prompt({s,guide}:{s:State,guide:Hints}) {
  const {prefs}=useOptions()
  const stage = stages[s.stage]
  const code = s.queue[0]
  const key = code[s.offset]
  const text = stage.targets.find(t=>t.code===code)!.text
  const compare = s.contrast && (key==='H' || key==='J')
  return <article aria-live="polite">
    <small>{s.retry?'もう一度チャレンジ':guide.breakdown?stage.hint:'ヒントなしで挑戦'}</small>
    <div className="prompt">
      <h1 lang="ko" key={text}>{text}</h1>
      {code.length>1 && guide.breakdown && <Assembly letters={guide.letters} text={text} code={code} offset={s.offset}/>}
    </div>
    <p>{s.wrong?'おしい！ ':''}
      {prefs.finger!==2 && guide.fingers && fingers[key]+'で '}
      {guide.breakdown
        ? <><b lang={guide.letters?'en':'ko'}>{guide.letters?key:jamo[key]}</b> を押そう</>
        : code.length>1 ? `組み立てよう（${s.offset+1}打目 / 全${code.length}打）` : '位置を思い出して押そう'}
    </p>
    {compare && guide.breakdown && <aside>
      ㅓ{guide.letters && ' = J'}（左に短い線）　ㅗ{guide.letters && ' = H'}（上に短い線）
    </aside>}
  </article>
}

function App(){
  const [book,record]=useState(loadBook)
  useLayoutEffect(()=>{
    function sync(e:StorageEvent){if(e.key===storage)record(current=>mergeBook(current,loadBook()))}
    window.addEventListener('storage',sync)
    return ()=>window.removeEventListener('storage',sync)
  },[])
  const [saved,saveStatus]=useState(true)
  const [screen,show]=useState('ホーム')
  const [last,remember]=useState(restore)
  const [study,setStudy]=useState(()=>readStudy(last))
  const [game,setGame]=useState<{plan:Plan,id:number}|null>(null)
  const [hint,choose]=useState(last?.hint??1)
  const city=locationOf(book)
  function track(s:Study){
    setStudy(s)
    storeStudy(s)
  }
  function play(plan:Plan){
    setGame(g=>({plan,id:(g?.id??0)+1}))
  }
  function visit(name:string){
    if(name==='∞ エンドレス'){startFree({...presets['エンドレス'],hint});return}
    setGame(null)
    show(name)
  }
  function course(index:number,review=false,level=hint){
    const pool=coursePool(index,review)
    track({kind:'course',index,review,hint:level})
    play({pool,course:index,name:courses[index][0]+(review?'まで復習':''),
      settings:{...defaults,hint:level,count:pool.length}})
  }
  function startFree(settings:Settings){
    if(settings.hint===7 && !['音節','パッチム'].includes(settings.target))
      settings={...settings,hint:1}
    const pool=candidates(settings)
    if(!pool.length){visit('フリープレイ');return}
    save(settings)
    remember(settings)
    track({kind:'free'})
    choose(settings.hint)
    play({settings,pool,name:(!settings.count&&!settings.minutes?'エンドレス':'フリープレイ')+' · '+settings.target})
  }
  function quick(){
    if(study.kind==='free' && last) startFree(last)
    else if(study.kind==='course') course(study.index,study.review,study.hint)
    else visit('続き')
  }
  if(!game){
    if(screen==='ホーム') return <Terminal book={book} visit={visit} study={quick} label={summary(study,last)}/>
    if(screen==='練習') return <Menu city={city} visit={visit}/>
    if(screen==='冒険'||screen==='マップ') return <Adventure book={book} setBook={(b,ok)=>{record(b);saveStatus(ok)}}
      saved={saved} direct={screen==='冒険'} hint={hint} home={()=>visit('ホーム')} airport={()=>visit('空港バトル')}/>
    if(screen==='ガイド練習'||screen==='空港バトル'||(screen==='続き' && study.kind==='guide'))
      return <GuideGame battle={screen==='空港バトル'} city={city} track={track}
        quick={screen==='続き' && study.kind==='guide'?study:undefined} home={()=>visit('ホーム')} hint={hint}/>
  }
  return <main className="school">
    <Lounge city={city}/>
    {!game && <header>
      <button onClick={()=>visit('ホーム')}>ホームへ戻る</button>
      <button onClick={()=>visit('練習')}>練習を選ぶ</button><Controls/>
    </header>}
    {game?<Practice key={game.id} plan={game.plan} remember={n=>{
      choose(n)
      const settings={...game.plan.settings,hint:n}
      setGame({...game,plan:{...game.plan,settings}})
      if(!game.plan.review && game.plan.course===undefined){
        save(settings)
        remember(settings)
      }else if(game.plan.course!==undefined && study.kind==='course') track({...study,hint:n})
    }} controls={{play,next:course,home:()=>visit('ホーム'),setup:()=>visit('フリープレイ')}}/>:
      screen==='全キーレッスン'?<Courses play={course}/>:
      screen==='フリープレイ'?<Setup last={last} start={startFree}/>:
      <Academy initial={screen==='続き'?study:undefined} ime={screen==='単語の冒険'} track={track}/>}
  </main>
}

function Academy({initial,ime,track}:{initial?:Study,ime:boolean,track:(s:Study)=>void}){
  useLayoutEffect(()=>{
    audio.change(4)
    return ()=>audio.change(1)
  },[])
  const [s,set] = useState(()=>start(initial?.kind==='academy'?initial.index:0))
  const [round,newRound]=useState(0)
  const [words,openWords]=useState(ime || initial?.kind==='ime')
  const [level,changeLevel]=useState(initial?.kind==='academy'?initial.hint:1)
  useLayoutEffect(()=>{
    if(!words) track({kind:'academy',index:s.stage,hint:level})
  },[words,s.stage,level])

  return <>
    <nav aria-label="ステージ選択">
      {stages.map((item,i)=><button key={item.name} aria-current={!words && i===s.stage?'step':undefined}
        onClick={()=>{if(words || i!==s.stage)set(start(i));openWords(false)}}>
        <b>0{i+1}</b>{item.name}
      </button>)}
      <button aria-current={words?'step':undefined} onClick={()=>openWords(true)}>
        <b>05</b>単語の冒険
      </button>
    </nav>
    {words?<WordPractice initial={initial?.kind==='ime'?initial.index:null} onCourse={index=>track({kind:'ime',index})}/>:
      <Physical key={[round,s.stage,s.retry].join('-')} replay={()=>{newRound(round+1);set(start(s.stage))}} level={level} changeLevel={changeLevel} s={s} set={set} finish={()=>openWords(true)}/>}
  </>
}

function toggleHint(s:State):State {
  return {...s,temporary:!s.temporary}
}

function Physical({s,set,finish,level,changeLevel,replay}:{replay:()=>void,level:number,changeLevel:(n:number)=>void,s:State,set:React.Dispatch<React.SetStateAction<State>>,finish:()=>void}){

  const {visible}=useOptions()
  const tracker=useTracker('入門',visible,!s.queue.length)
  const stage=stages[s.stage]
  const text=(code:string)=>stage.targets.find(t=>t.code===code)?.text??''
  const [record]=useHistory(()=>new HistoryRun({
    kind:'基礎レッスン',stage:s.stage,pool:s.queue,goal:s.queue.length,guide:level,review:s.retry
  }),level,!s.queue.length)
  // Reuse the syllable counter without touching the separate mastery profile.
  const {tutor,change}=useTutor(text(s.queue[0]),level,s.temporary,!s.queue.length,true)
  function toggle(){
    tutor.setManual(!s.temporary)
    set(toggleHint)
  }
  const guide=hints(level,s.temporary)
  useLayoutEffect(()=>{
    let current=s
    function input(e:KeyboardEvent){
      if(current.retry!==s.retry||!current.queue.length||document.hidden||document.querySelector('dialog[open]')||!accept(e))return
      if(e.code==='Slash' && level!==1 && s.queue.length){
        e.preventDefault()
        toggle()
      } else if(/^Key[A-Z]$/.test(e.code)){
        const now=performance.now()
        const key=current.queue[0][current.offset].toLowerCase(),char=text(current.queue[0])
        const updated=play(current,e.code)
        const complete=updated.hits!==current.hits
        current=updated
        record.key(e.code.slice(3),!updated.wrong,complete)
        tracker.press(key,e.code.slice(3).toLowerCase(),char,level,level<6||s.temporary||tutor.assistedHere,!updated.wrong,now,material(char),complete)
        tutor.attempt(!updated.wrong,now)
        if(!updated.queue.length||s.retry!==updated.retry)record.finish(tutor,now)
        else if(complete)tutor.begin(text(updated.queue[0]),level,now)
        audio.play('spark')
        set(updated)
      }
    }
    window.addEventListener('keydown',input)
    return ()=>window.removeEventListener('keydown',input)
  })
  const key=s.queue[0]?.[s.offset]
  const total=stage.targets.length+(s.retry?s.missed.length:0)
  const next=stages[s.stage+1]
  return <>
    <section>
      <div className="flex justify-between">
        <b>{stage.name}{s.retry && '　·　復習'}</b><b>{s.hits} / {total}</b>
      </div>
      <progress aria-label="クリアした問題" value={s.hits} max={total}/>
      {key ? <>
        <HintBar level={level} temporary={s.temporary} toggle={toggle}
          choose={n=>{change(n);changeLevel(n);set(prev=>({...prev,temporary:false}))}}/>
        <Prompt s={s} guide={guide}/>
        {guide.keyboard && <Keyboard target={key} guide={guide}/>}
      </> : <article className="clear" aria-live="polite">
        <small>STAGE CLEAR</small>
        <h2>{stage.name}をクリア！</h2>
        <div className="badges">{stage.targets.map(t=><span key={t.code}>{t.text}</span>)}</div>
        <p>{s.missed.length ? '復習できた文字　'+s.missed.map(code=>stage.targets.find(t=>t.code===code)!.text).join('　'):'全問一発クリア！'}</p>
        <HistoryButton record={record}/>
        <div className="actions">
          <button onClick={replay}>もう一度遊ぶ</button>
          <button onClick={()=>next?set(advance(s)):finish()}>{next?next.name+'へ →':'単語の冒険へ →'}</button>
        </div>
      </article>}
    </section>
    <footer>{key && guide.keyboard && !guide.letters
      ? '半角英数で練習。左右の人差し指を、横線のある ㄹ と ㅓ の位置に置こう。'
      : 'PCのキーボードを半角英数に切り替えてください。時間制限・減点はありません。'}</footer>
  </>
}
createRoot(document.getElementById('root')!).render(<OptionsProvider><App/><Residence/></OptionsProvider>)
