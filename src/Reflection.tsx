import {ScoreDetails} from './ScorePanel.tsx'
import {HistoryButton,ProgressNote} from './Journal.tsx'
import type {Receipt} from './history.ts'
import {useLayoutEffect,useRef,useState} from 'react'
import type {Prompt} from './guided.ts'
import {groups,roles,rank,slower,type Stats,type Stat,type Tutor} from './learning.ts'
import {recommend} from './recommend.ts'
import './reflection.css'

type Mode='recall'|'fixed'
const label={recall:'思い出す',fixed:'固定ヒント'}
const percentage=(n:number,total:number)=>total?Math.round(n/total*100)+'%':'—'
const seconds=(ms:number,n:number)=>n?(ms/n/1000).toFixed(2)+'秒':'—'
const categories=[...groups,'Shift']
function roleFor(id:string){
  if(id==='Shift')return ''
  if(id.includes(' '))return id.split(' ')[0]
  return roles[groups.indexOf(id)<3?0:groups.indexOf(id)<6?1:2]
}
function verdict(a:Stat){
  const r=rank(a)
  return r.n<5?'あと'+(5-r.n)+'回で仮判定':r.state
}

function Session({tutor,mode,hard}:{tutor:Tutor,mode:Mode,hard?:boolean}){
  const {all,duration,intervals,gaps,stats}=tutor.session[mode]
  if(!all.n)return null
  return <div className="reflectionSession">
    <h3>{hard?'Hard・自力':label[mode]}　{all.n}文字</h3>
    <div className="reflectionScores">
      {([['初回正答率',all.ok],['ヒント使用率',all.help],['自力正答率',all.solo]] as const).map(([name,n])=>
        <div key={name}>{name}<b>{percentage(n,all.n)}</b> {n}/{all.n}</div>)}
    </div>
    {mode==='fixed'&&all.help===all.n&&<div>今回は全てガイド付きの練習です。自力正答には含めず、初回正答率を目安にしましょう。</div>}
    <div>平均初動 {seconds(all.time,all.n)}　完成まで {seconds(duration,all.n)}　打鍵間隔 {seconds(gaps,intervals)}</div>
    <div className="reflectionTags">{categories.map(g=><span key={g}>{g} {stats[g]?.n??0}回</span>)}</div>
  </div>
}

function compare(stats:Stats,id:string,help:boolean){
  const delta=slower(stats,id,help)
  return delta===null?'—':(delta>0?'+':'')+Math.round(delta)+'ms'
}

function Table({stats,mode,ids}:{stats:Stats,mode:Mode,ids:string[]}){
  const letters=ids.some(id=>id.includes(' '))
  return <div className="reflectionTable" tabIndex={0} role="region" aria-label={letters?'字母別の記録':'分類別の記録'}>
    <table>
      <thead><tr><th>{letters?'字母':'分類'}</th><th>累計</th><th>出現率</th><th>初回正答</th><th>自力正答</th><th>ヒント</th>
        <th>平均初動</th><th>最終練習</th>{mode==='recall'&&<th>直近の判定</th>}</tr></thead>
      <tbody>{ids.map(id=>{
        const a=stats[id]
        const role=roleFor(id)
        const trials=stats[role]?.n
        const r=rank(a)
        const verdictRow=mode==='recall'
        const compound=letters&&stats[id+' 2打目']
        return <tr key={id}>
          <th scope="row">{id}{compound&&<div className="reflectionFoot">
            {[1,2].map(i=>{
              const key=stats[id+' '+i+'打目']
              return key?<div key={i}>{i}打目 {key.ok}/{key.n}</div>:null
            })}</div>}</th>
          {a?<><td>{a.n}</td><td>{percentage(a.n,trials)}</td>
            <td>{percentage(a.ok,a.n)}</td><td>{percentage(a.solo,a.n)}</td>
            <td>{percentage(a.help,a.n)}</td>
            <td>{seconds(a.time,a.n)}{letters&&<div className="reflectionFoot">自 {compare(stats,id,false)}<br/>助 {compare(stats,id,true)}</div>}</td>
            <td>{a.day}</td>
            {verdictRow&&<td><b>{verdict(a)}</b><div className="reflectionFoot">初回 {r.ok}/{r.n}</div></td>}</>:
            <td colSpan={verdictRow?8:7}>未計測</td>}
        </tr>
      })}</tbody>
    </table>
  </div>
}

function RecordBook({tutor,close,reset,record}:{record:Receipt,tutor:Tutor,close:()=>void,reset:()=>void}){
  const ref=useRef<HTMLDialogElement>(null)
  const [mode,select]=useState<Mode>(tutor.session.recall.all.n?'recall':'fixed')
  const [confirm,ask]=useState(false)
  const [notice,tell]=useState('')
  useLayoutEffect(()=>{ref.current?.showModal()},[])
  const stats=tutor.profile[mode]
  const letters=Object.keys(stats).filter(id=>/^[初中終]声 [ㄱ-ㅣ]$/.test(id))
    .sort((a,b)=>roles.indexOf(roleFor(a))-roles.indexOf(roleFor(b))||a.localeCompare(b,'ko'))
  return <dialog className="reflectionBook" ref={ref} aria-label="練習の振り返り" onClose={close}>
    <div className="reflectionHead"><h2>✦ 練習の振り返り</h2><button onClick={()=>ref.current?.close()}>閉じる</button></div>
    <div className="reflectionPage">
      <ScoreDetails score={record.entry?.score}/>
      <h3>今回の記録</h3>
      <Session tutor={tutor} mode="recall"/><Session tutor={tutor} mode="fixed" hard={record.entry?.score?.difficulty==='Hard'}/>
      {!tutor.session.recall.all.n&&!tutor.session.fixed.all.n&&<div>未計測　完成したハングルが記録されます。</div>}
      <div>初回正答は打ち直しなし、自力正答はさらにヒントなしで完成した文字です。ヒントは自動・手動の両方を含みます。</div>
      <h3>これまでの練習</h3>
      <div className="reflectionTabs">{(['recall','fixed'] as const).map(m=>
        <button key={m} aria-pressed={m===mode} onClick={()=>select(m)}>{m==='fixed'?'固定（自力を含む）':label[m]}</button>)}</div>
      {mode==='recall'?<div>おすすめ練習には「思い出す」の記録だけを使います。直近20回を上限に、5回から仮判定、15回から詳しく判定します。</div>:
        <div>固定6段階とHardの自力入力を集計します。おすすめの判定には使いません。</div>}
      <Table stats={stats} mode={mode} ids={categories}/>
      <div className="reflectionFoot">出現率は初声・中声・終声の各役割内での割合。パッチムなしは除き、Shift は別に数えます。</div>
      {letters.length>0&&<details><summary>字母別に見る　{letters.length}種類</summary>
        <div className="reflectionFoot">初動欄の「自・助」はヒントなし・ありの別に、同じ役割での自分の中央値との差を表示。全体15回、各字母5回から比較します。2打の字母は各打の初回正解数も示します。</div>
        <Table stats={stats} mode={mode} ids={letters}/></details>}
      <details><summary>判定とおすすめの仕組み</summary>
        <div>4回までは未評価、5〜14回は不慣れ。15回から初回正答率80%未満なら苦手、次にヒント使用率30%以上ならヒント頼り、自力正答率90%以上なら安定、残りは練習中です。速さで減点しません。</div>
        <div>選んだ範囲から弱点4問、経験不足3問、定着確認2問、自由抽選1問が目安です。足りない枠はほかの候補で補います。</div>
      </details>
      <div className="reflectionReset">
        <div>文字の集計をこのブラウザに保存します。初期化しても今回の結果・冒険・設定は残ります。</div>
        {confirm?<><button onClick={()=>ask(false)}>やめる</button>
          <button onClick={()=>{reset();ask(false);tell(tutor.saved?'文字の記録を初期化しました。':'この端末では初期化できませんでした。')}}>文字の記録だけ消す</button></>:
          <button onClick={()=>ask(true)}>記録を初期化</button>}
        <div role="status">{notice}</div>
      </div>
    </div>
  </dialog>
}

export function Reflection({tutor,pool,start,record}:{record:Receipt,tutor:Tutor,pool:Prompt[],start:(items:Prompt[],reasons:string[])=>void}){
  const [open,show]=useState(false)
  const [empty,warn]=useState(false)
  const mode=tutor.session.recall.all.n?'recall':'fixed'
  const {all}=tutor.session[mode]
  const independent=mode==='recall'||record.entry?.score?.difficulty==='Hard'
  function practice(){
    const picks=recommend(pool,tutor.profile.recall)
    if(!picks.length){warn(true);return}
    start(picks.map(p=>p.item),picks.map(p=>p.reason))
  }
  return <div className="reflection">
    <div className="reflectionBand">
      <div>{all.n?<>{mode==='recall'&&tutor.session.fixed.all.n>0&&'「思い出す」で'}
        {independent?'自力で完成':'一度で完成'} <strong>{independent?all.solo:all.ok}/{all.n}</strong> 文字</>:'文字の記録　未計測'}<ProgressNote record={record}/></div>
      <button aria-haspopup="dialog" onClick={()=>show(true)}>詳しく</button>
      <HistoryButton record={record} practice={!tutor.review&&pool.length?practice:undefined}/>
      {!tutor.review&&!!pool.length&&<button className="reflectionGo" onClick={practice}>おすすめ練習　10問 →</button>}
    </div>
    {!tutor.review&&(empty||!pool.length)&&<div role="status">おすすめの候補がありません。通常の練習から選んでください。</div>}
    {!tutor.saved&&<div role="status">この端末では文字の記録を保存できません。</div>}
    {open&&<RecordBook record={record} tutor={tutor} close={()=>show(false)} reset={()=>tutor.reset()}/>}
  </div>
}
