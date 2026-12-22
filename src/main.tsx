import {useLayoutEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {accept, advance, fingers, jamo, play, stages, start, type State} from './lesson.ts'
import {decompose} from './hangul.ts'
import {WordPractice} from './WordPractice.tsx'
import {HintBar,Keyboard,hints,type Hints} from './Hints.tsx'
import './style.css'
import './practice.css'
import {Ticket,Adventure} from './Adventure.tsx'
import {loadBook} from './progress.ts'
import {GuideGame} from './GuideGame.tsx'
import {Courses,Setup} from './Setup.tsx'
import {Practice} from './Practice.tsx'
import {candidates,courses,coursePool,defaults,presets,restore,save,type Settings} from './questions.ts'
import type {Plan} from './run.ts'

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
      {guide.fingers && fingers[key]+'で '}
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
  const [saved,saveStatus]=useState(true)
  const [screen,show]=useState('ホーム')
  const [last,remember]=useState(restore)
  const [game,setGame]=useState<{plan:Plan,id:number}|null>(null)
  const [hint,choose]=useState(last?.hint??1)
  function play(plan:Plan){
    setGame(g=>({plan,id:(g?.id??0)+1}))
  }
  function visit(name:string){
    setGame(null)
    show(name)
  }
  function course(index:number,review=false){
    const pool=coursePool(index,review)
    play({pool,course:index,name:courses[index][0]+(review?'まで復習':''),
      settings:{...defaults,hint,count:pool.length}})
  }
  function startFree(settings:Settings){
    const pool=candidates(settings)
    if(!pool.length){visit('フリープレイ');return}
    save(settings)
    remember(settings)
    choose(settings.hint)
    play({settings,pool,name:(!settings.count&&!settings.minutes?'エンドレス':'フリープレイ')+' · '+settings.target})
  }
  if(screen==='冒険'||screen==='マップ') return <Adventure book={book} setBook={(b,ok)=>{record(b);saveStatus(ok)}}
    saved={saved} direct={screen==='冒険'} hint={hint} home={()=>visit('ホーム')}/>
  if(screen==='ガイド練習'||screen==='空港バトル')
    return <GuideGame battle={screen==='空港バトル'} home={()=>visit('ホーム')} hint={hint}/>
  return <main>
    <header><strong>한글 Quest</strong>
      {game?<span>KEYBOARD ACADEMY</span>:<div className="modes">
        {['ホーム','全キーレッスン','フリープレイ','ガイド練習','空港バトル'].map(name=>
          <button key={name} aria-current={screen===name?'page':undefined} onClick={()=>visit(name)}>{name}</button>)}
        <button onClick={()=>startFree({...presets['エンドレス'],hint})}>∞ エンドレス</button>
      </div>}
    </header>
    {!game && screen==='ホーム' && <Ticket book={book} visit={visit}/>}
    {game?<Practice key={game.id} plan={game.plan} remember={n=>{
      choose(n)
      const settings={...game.plan.settings,hint:n}
      setGame({...game,plan:{...game.plan,settings}})
      if(!game.plan.review && game.plan.course===undefined){
        save(settings)
        remember(settings)
      }
    }} controls={{play,next:course,home:()=>visit('ホーム'),setup:()=>visit('フリープレイ')}}/>:
      screen==='全キーレッスン'?<Courses play={course}/>:
      screen==='フリープレイ'?<Setup last={last} start={startFree}/>:<Academy/>}
  </main>
}

function Academy(){
  const [s,set] = useState(()=>start())
  const [words,openWords]=useState(false)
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
    {words?<WordPractice/>:<Physical s={s} set={set} finish={()=>openWords(true)}/>}
  </>
}

function toggleHint(s:State):State {
  return {...s,temporary:!s.temporary}
}

function Physical({s,set,finish}:{s:State,set:React.Dispatch<React.SetStateAction<State>>,finish:()=>void}){

  const [level,changeLevel]=useState(1)
  const guide=hints(level,s.temporary)
  useLayoutEffect(()=>{
    function input(e:KeyboardEvent){
      if(!accept(e)) return
      if(e.code==='Slash' && level!==1 && s.queue.length){
        e.preventDefault()
        set(toggleHint)
      } else set(prev=>play(prev,e.code))
    }
    window.addEventListener('keydown',input)
    return ()=>window.removeEventListener('keydown',input)
  },[set,level,s.queue.length])
  const stage=stages[s.stage]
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
        <HintBar level={level} temporary={s.temporary} toggle={()=>set(toggleHint)}
          choose={n=>{changeLevel(n);set(prev=>({...prev,temporary:false}))}}/>
        <Prompt s={s} guide={guide}/>
        {guide.keyboard && <Keyboard target={key} guide={guide}/>}
      </> : <article className="clear" aria-live="polite">
        <small>STAGE CLEAR</small>
        <h2>{stage.name}をクリア！</h2>
        <div className="badges">{stage.targets.map(t=><span key={t.code}>{t.text}</span>)}</div>
        <p>{s.missed.length ? '復習できた文字　'+s.missed.map(code=>stage.targets.find(t=>t.code===code)!.text).join('　'):'全問一発クリア！'}</p>
        <div className="actions">
          <button onClick={()=>set(start(s.stage))}>もう一度遊ぶ</button>
          <button onClick={()=>next?set(advance(s)):finish()}>{next?next.name+'へ →':'単語の冒険へ →'}</button>
        </div>
      </article>}
    </section>
    <footer>{key && guide.keyboard && !guide.letters
      ? '半角英数で練習。左右の人差し指を、横線のある ㄹ と ㅓ の位置に置こう。'
      : 'PCのキーボードを半角英数に切り替えてください。時間制限・減点はありません。'}</footer>
  </>
}
createRoot(document.getElementById('root')!).render(<App/>)
