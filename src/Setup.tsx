import {levels} from './Hints.tsx'
import {useMemo,useState} from 'react'
import {jamo,rows,shifted} from './hangul.ts'
import {categories} from './vocabulary.ts'
import {candidates,counts,courses,defaults,presets,ranges,targets,times,type Settings} from './questions.ts'

export function Courses({play}:{play:(index:number,review:boolean)=>void}){
  return <section className="setup">
    <small>KEYBOARD ACADEMY　/　13 LESSONS</small>
    <h2>全キーレッスン</h2>
    <p>好きな場所から始めよう。「ここまで」は前のレッスンも含めたランダム復習です。</p>
    <div className="courses">{courses.map(([name,text],i)=>
      <div key={name}>
        <button onClick={()=>play(i,false)}><small>{String(i+1).padStart(2,'0')}</small> {name}
          <span lang="ko">{text}</span></button>
        <button aria-label={name+'まで復習'} onClick={()=>play(i,true)}>↻ ここまで</button>
      </div>)}</div>
  </section>
}

export function Setup({last,start}:{last:Settings|null,start:(settings:Settings)=>void}){
  const [s,set]=useState(last??defaults)
  const pool=useMemo(()=>candidates(s),[s])
  const words=s.target==='単語'
  const syllable=s.target==='音節'||s.target==='パッチム'
  function options<T extends keyof Settings>(label:string,key:T,values:readonly Settings[T][],names?:string[]){
    return <div className="choices" role="group" aria-label={label}><b>{label}</b>
      {values.map((v,i)=><button key={v} aria-pressed={s[key]===v}
        onClick={()=>set({...s,...(key==='target' && s.hint===7 && v!=='音節' && v!=='パッチム'?{hint:1}:{}),[key]:v})}>{names?.[i]??v}</button>)}</div>
  }
  function row(chars:string[]){
    return <div key={chars.join('')}>{chars.map(char=>{
      const on=s.selected.includes(char)
      return <button key={char} aria-pressed={on} onClick={()=>set({...s,
        selected:on?s.selected.replace(char,''):s.selected+char})}>{char}</button>
    })}</div>
  }
  return <section className="setup">
    <small>FREE PLAY　/　クイックスタート</small>
    <div className="quick">
      {Object.entries(presets).map(([name,value])=>
        <button key={name} onClick={()=>start({...value,hint:s.hint})}>{name}</button>)}
      {last && <button onClick={()=>start(last)}>↻ 前回と同じ設定</button>}
    </div>
    <h2>練習を組み立てる</h2>
    {options('練習対象','target',targets)}
    {words?<label className="choices"><b>カテゴリ</b><select value={s.category}
      onChange={e=>set({...s,category:e.target.value})}>
      {['全カテゴリ',...categories].map(c=><option key={c}>{c}</option>)}</select> 韓国語入力・回答ボタンで採点</label>
      :options('出題範囲','range',ranges)}
    {!words && s.range==='カスタム' && <div className="pick">
      <div><b>使う字母</b><button onClick={()=>set({...s,selected:''})}>解除</button>
        <button onClick={()=>set({...s,selected:'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ'})}>左手の子音</button>
        <button onClick={()=>set({...s,selected:Object.values(shifted).join('')})}>シフトのみ</button></div>
      {rows.map(r=>row([...r].map(k=>jamo[k])))}
      {row(Object.values(shifted))}
    </div>}
    {options('難易度','difficulty',[1,2,3],words?['初級','中級まで','上級まで']:
      syllable?['初級・基本','中級・シフト含む','上級・複合含む']:['初級・単体','中級・2連','上級・3連'])}
    {options('問題数','count',counts,['10問','30問','50問','100問','無制限'])}
    {options('制限時間','minutes',times,['なし','1分','3分','5分'])}
    {!words && options('ヒント','hint',syllable?[1,2,3,4,5,6,7]:[1,2,3,4,5,6],[...levels,'思い出す'])}
    <div className="launch">
      <div role="status">{pool.length?<><b>ランダム · {pool.length.toLocaleString()}候補</b><br/>
        {s.minutes && s.count?'問題数か制限時間に達したら終了':s.minutes?'時間切れで終了':s.count?'指定の問題数で終了':'自分で終了するまで続きます'}</>:
        '候補がありません。範囲・難易度を広げるか、対象に合う字母を選んでください。'}</div>
      <button disabled={!pool.length} onClick={()=>start(s)}>練習スタート →</button>
    </div>
  </section>
}
