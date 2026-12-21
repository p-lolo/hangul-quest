import {useLayoutEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {accept, advance, fingers, jamo, play, rows, stages, start, type State} from './lesson.ts'
import {decompose} from './hangul.ts'
import {WordPractice} from './WordPractice.tsx'
import './style.css'

function Assembly({text,code,offset}:{text:string,code:string,offset:number}) {
  const {initial,open} = decompose(text)
  const shapes = [initial,open,text]
  return <div className="steps">
    {[...code].map((key,i)=>
      <div key={i} aria-current={i===offset?'step':undefined} className={i<offset?'done':''}>
        <small>{['初声','中声','終声・パッチム'][i]}</small>
        <span lang="ko">{shapes[i]}</span>
        {i<offset?'✓ ':i===offset?'次 ':''}{jamo[key]} · {key}
      </div>)}
  </div>
}

function Prompt({s}:{s:State}) {
  const stage = stages[s.stage]
  const code = s.queue[0]
  const key = code[s.offset]
  const text = stage.targets.find(t=>t.code===code)!.text
  const compare = s.contrast && (key==='H' || key==='J')
  return <article aria-live="polite">
    <small>{s.retry?'もう一度チャレンジ':stage.hint}</small>
    <div className="prompt">
      <h1 lang="ko" key={text}>{text}</h1>
      {code.length>1 && <Assembly text={text} code={code} offset={s.offset}/>}
    </div>
    <p>{s.wrong?'おしい！ ':''}{fingers[key]}で <b>{key}</b> を押そう</p>
    {compare && <aside>ㅓ = J（左に短い線）　ㅗ = H（上に短い線）</aside>}
  </article>
}

function App(){
  const [s,set] = useState(()=>start())
  const [words,openWords]=useState(false)
  return <main>
    <header><strong>한글 Quest</strong><span>KEYBOARD ACADEMY</span></header>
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
  </main>
}

function Physical({s,set,finish}:{s:State,set:React.Dispatch<React.SetStateAction<State>>,finish:()=>void}){

  useLayoutEffect(()=>{
    function input(e:KeyboardEvent){
      if(accept(e)) set(prev=>play(prev,e.code))
    }
    window.addEventListener('keydown',input)
    return ()=>window.removeEventListener('keydown',input)
  },[set])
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
        <Prompt s={s}/>
        <div aria-hidden="true">{rows.map(row=>
          <div className="keys" key={row}>{[...row].map(k=>
            <kbd key={k} className={key===k?'on':''}>{k}<em lang="ko">{jamo[k]}</em></kbd>)}</div>)}</div>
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
    <footer>PCのキーボードを半角英数に切り替えてください。時間制限・減点はありません。</footer>
  </>
}
createRoot(document.getElementById('root')!).render(<App/>)
