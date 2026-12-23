import {Pronounce} from './resonance/Voice.tsx'
import {HistoryRun} from './history.ts'
import {useHistory} from './useHistory.ts'
import {HistoryButton} from './Journal.tsx'
import {useLayoutEffect,useRef,useState} from 'react'
import {toKeys} from './hangul.ts'
import {answer,begin,proceed} from './session.ts'
import {sets} from './words.ts'

function Guide({choose}:{choose:(index:number)=>void}) {
  return <div className="guide">
    <small>STAGE 05　•　単語の冒険</small>
    <h2>韓国語で打ってみよう</h2>
    <ol>
      <li>キーボードを韓国語 IME（두벌식・2ボル式）に切り替えます。</li>
      <li>見本をまねて入力。ガイドの英字は押すキーの位置です。英字のままなら韓国語のハングル入力モードを確認し、打ち直してください。</li>
      <li>変換を確定して「回答する」を押します。入力欄の Enter では採点しません。修正は何度でもできます。</li>
    </ol>
    <div className="actions">{sets.map((words,i)=>
      <button key={i} onClick={()=>choose(i)}>コース {i+1}　{words[0].ko} から {words.length}問 →</button>
    )}</div>
  </div>
}

function Round({index,choose}:{index:number,choose:(i:number|null)=>void}) {
  const words=sets[index]
  const [s,set]=useState(()=>begin(words))
  const [hint,show]=useState(true)
  const [composing,compose]=useState(false)
  const [value,read]=useState('')
  const input=useRef<HTMLInputElement>(null)
  const next=useRef<HTMLButtonElement>(null)
  const word=s.queue[0]
  const graded=s.correct!==null
  const level=hint?1:6
  function beginRecord(review=false){
    const pool=(review?s.missed:words).map(w=>w.ko)
    return new HistoryRun({kind:'単語の冒険',stage:index,pool,goal:pool.length,guide:level,review,ime:true})
  }
  const [record,setRecord]=useHistory(()=>beginRecord(),level,graded||!word)
  const total=s.review?s.missed.length:words.length
  const count=total-s.queue.length+Number(graded)
  const last=s.queue.length===1

  useLayoutEffect(()=>{
    if(graded || !word) next.current?.focus()
    else input.current?.focus()
  },[graded,word])

  if(!word) return <div className="guide" aria-live="polite">
    <small>QUEST CLEAR</small>
    <h2>単語の冒険をクリア！</h2>
    <p>初回正解 {words.length-s.missed.length} / {words.length}　復習で正解 {s.missed.length-s.remaining.length} 語</p>
    <div className="badges">{words.map(w=><span key={w.ko} lang="ko">{w.ko}</span>)}</div>
    <p>{s.remaining.length?'次に練習したい単語　'+s.remaining.map(w=>w.ko).join('・'):'全ての単語を打てました！'}</p>
    <HistoryButton record={record}/>
    <div className="actions">
      <button ref={next} onClick={()=>{read('');setRecord(beginRecord());set(begin(words))}}>もう一度遊ぶ</button>
      <button onClick={()=>choose(null)}>コースを選ぶ</button>
    </div>
  </div>

  return <>
    <div className="flex justify-between">
      <b>単語の冒険　·　{s.review?'復習':'コース '+(index+1)}</b>
      <b>{Math.min(count+Number(!graded),total)} 問目 / {total}</b>
    </div>
    <progress aria-label="回答済み" value={count} max={total}/>
    <div className="practice">
      <h1 lang="ko">{word.ko}</h1><Pronounce ko={word.ko} correct={graded&&!!s.correct}/>
      <p>{word.ja}</p>
      <div className="keyline">
        {hint && [...word.ko].map((char,i)=><span key={i}>{char}　<b>{toKeys(char).toUpperCase().split('').join(' ')}</b></span>)}
        <button aria-pressed={hint} onClick={()=>{show(!hint);input.current?.focus()}}>
          ガイドを{hint?'隠す':'見る'}
        </button>
      </div>
      <input key={`${s.review}-${s.queue.length}`} ref={input}
        aria-label="韓国語の回答" lang="ko" placeholder="ここに入力" readOnly={graded}
        autoComplete="off" spellCheck={false}
        onCompositionStart={()=>compose(true)}
        onCompositionEnd={e=>{compose(false);read(e.currentTarget.value)}}
        onInput={e=>read(e.currentTarget.value)}
        onKeyDown={e=>{
          if(e.nativeEvent.isComposing || e.nativeEvent.keyCode===229) return
          if(e.key==='Enter') e.preventDefault()
        }}/>
      <div role="status">{graded
        ? s.correct?'✓ 正解！':s.review?'おしい！ 見本と比べてみよう':'おしい！ 最後にもう一度練習しよう'
        : composing?'変換中です。入力を確定してください':/[a-z]/i.test(value)
          ?'英字が入っています。ハングル入力に切り替えてみよう':'入力を確定したら、ボタンで回答しよう'}</div>
      {graded
        ? <button ref={next} onClick={e=>{
            if(e.detail>1) return
            read('')
            const updated=proceed(s)
            if(!s.review&&updated.review)setRecord(beginRecord(true))
            set(updated)
          }}>{!last?'次の単語へ':!s.review && s.missed.length?'復習へ':'結果を見る'} →</button>
        : <button disabled={composing || !value.trim()} onClick={()=>{
            const text=input.current?.value ?? ''
            if(document.hidden)return
            const result=answer(s,text,composing)
            if(result===s||result.correct===null)return
            record.answer(result.correct,word.ko)
            if(last)record.finish()
            set(result)
          }}>回答する</button>}
    </div>
  </>
}

export function WordPractice({initial,onCourse}:{initial:number|null,onCourse:(i:number)=>void}){
  const [index,setIndex]=useState<number|null>(initial)
  function choose(i:number|null){
    setIndex(i)
    if(i!==null) onCourse(i)
  }
  return <>
    <section className="words">
      {index===null?<Guide choose={choose}/>:<Round index={index} choose={choose}/>}
    </section>
    <footer>01〜04 に戻るときは半角英数に切り替えてください。時間制限・減点はありません。</footer>
  </>
}
