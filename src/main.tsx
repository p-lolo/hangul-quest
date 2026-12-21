import {useEffect,useReducer} from 'react'
import {createRoot} from 'react-dom/client'
import {accept, fingers, jamo, play, rows, start, type State} from './lesson.ts'
import './style.css'

function App(){
  const [s,send]=useReducer((s:State,code:string)=>code==='restart'?start():play(s,code),start())
  useEffect(()=>{
    function input(e:KeyboardEvent){
      if(accept(e)) send(e.code)
    }
    window.addEventListener('keydown',input)
    return ()=>window.removeEventListener('keydown',input)
  },[])
  const k=s.queue[0]
  const total=6+(s.retry?s.missed.length:0)
  return <main className="mx-auto">
    <header><strong>한글 Quest</strong><span>KEYBOARD ACADEMY</span></header>
    <section>
      <div className="flex justify-between"><b>01　母音の森</b><b>{s.hits} / {total}</b></div>
      <progress value={s.hits} max={total}/>
      <article aria-live="polite">
        {k ? <>
          <small>{s.retry?'もう一度チャレンジ':'基本母音'}</small>
          <h1 lang="ko">{jamo[k]}</h1>
          <p>{s.wrong?'おしい！ ':''}{fingers[k]}で <b>{k}</b> を押そう</p>
        </> : <>
          <small>QUEST CLEAR</small><h2>母音の森をクリア！</h2>
          <p>{s.missed.length ? '復習できた母音　'+s.missed.map(key=>jamo[key]).join('　'):'6つの母音を一発でクリア'}</p>
          <button onClick={()=>send('restart')}>もう一度遊ぶ</button>
        </>}
      </article>
      <div aria-hidden="true">{rows.map(row=>
        <div className="keys" key={row}>{[...row].map(key=>
          <kbd key={key} className={key===k?'on':''}>{key}<em lang="ko">{jamo[key]}</em></kbd>)}</div>)}</div>
    </section>
    <footer>PCのキーボードを半角英数に切り替えてください。時間制限・減点はありません。</footer>
  </main>
}
createRoot(document.getElementById('root')!).render(<App/>)
