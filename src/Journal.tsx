import {AcademyLink} from './academy/AcademyLink.tsx'
import {Pronounce} from './resonance/Voice.tsx'
import {Earnings} from './RoomLinks.tsx'
import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {clearHistory,exportHistory,importHistory,previewHistory,readHistory,type Entry,type Receipt} from './history.ts'
import {average,category,comparison,duration,localDay,percent,selfRecall,shiftDay,streak,summary} from './trends.ts'
import {rate} from './adventureScore.ts'
import {groups} from './learning.ts'
import {rows,jamo} from './hangul.ts'
import {code,route} from './route.ts'
import './journal.css'

function title(e:Entry){
  const stage=e.stage===null?'':e.kind==='冒険'?code(e.stage)+' '+route[e.stage].name:'コース '+(e.stage+1)
  return (e.review?'復習 · ':'')+e.kind+' '+stage
}
function method(e:Entry){
  if(e.score)return e.score.difficulty+' · '+e.score.rank+'　'+rate(e.score.points,e.score.max)
  return (e.ime?'IME':'物理')+' · '+(e.guide===7?'思い出す':e.guide===0?'切替あり':e.ime?e.guide===6?'ガイドなし':'ガイドあり':'固定 '+e.guide)
}

function Metrics({entries}:{entries:Entry[]}){
  const s=summary(entries)
  const values=[
    ['練習完了',entries.length+'回'],['実働時間',duration(s.active)],['打鍵数',s.physical?s.presses.toLocaleString():'未計測'],
    ['完成音節',s.n?s.n.toLocaleString()+'文字':'未計測'],['自力正答率',percent(s.solo,s.n)],['初回正答率',percent(s.ok,s.n)],
    ['支援率',percent(s.help,s.n)],['平均初動',average(s.time,s.n)],['完成まで',average(s.duration,s.n)]
  ]
  return <dl className="logMetrics">{values.map(([name,v])=><div key={name}><dt>{name}</dt><dd>{v}</dd></div>)}</dl>
}

function Chart({entries,today,period}:{entries:Entry[],today:string,period:number}){
  const plot=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{if(plot.current)plot.current.scrollLeft=plot.current.scrollWidth},[period,entries.length])
  const points=new Map<string,Entry[]>()
  const first=period?shiftDay(today,1-period):entries.reduce((start,e)=>e.day<start?e.day:start,today)
  const monthly=!period&&first<shiftDay(today,-30)
  const key=(day:string)=>monthly?day.slice(0,7):day
  if(!monthly)for(let d=first;d<=today;d=shiftDay(d,1))points.set(d,[])
  for(const e of entries){
    const d=key(e.day)
    if(!points.has(d))points.set(d,[])
    points.get(d)!.push(e)
  }
  const values=[...points].sort(([a],[b])=>a.localeCompare(b)).map(([date,list])=>({date,count:list.length,...summary(list)}))
  if(entries.length&&!values.some(v=>v.n))return <div className="logPanel graphPanel">
    <h3>練習の記録</h3>
    <p>この範囲では音節ごとの成績は未計測です。完了した問題の初回正解数を表示します。</p>
    {values.filter(v=>v.count).map(v=><p key={v.date}>{v.date}　{v.count}回　初回正解 {v.correct}/{v.completed}問</p>)}
  </div>
  const max=Math.max(1,...values.map(v=>v.n))
  return <div className="logPanel graphPanel">
    <h3>完成した文字の推移 <small>{monthly?'月別':'日別'}</small></h3>
    <div className="graphLegend"><span>自力で完成</span><span>ヒント・打ち直しあり</span></div>
    <div ref={plot} className="logPlot" role="region" tabIndex={0} aria-label="完成音節と自力正答数のグラフ">
      {values.map((v,i)=><div className="logColumn" key={v.date} title={v.date+'　'+(v.n?'自力 '+v.solo+' / '+v.n+'文字':'音節未計測')+'　'+v.count+'回'}>
        <div>{v.n>0&&<i style={{height:100*v.n/max+'%'}}><span style={{height:100*v.solo/v.n+'%'}}/>
          <b>{v.n}</b></i>}</div>
        <small>{monthly?v.date.slice(2).replace('-','/'):values.length<=7?v.date.slice(5).replace('-','/'):i%3===0||i===values.length-1?v.date.slice(-2):''}</small>
      </div>)}
    </div>
    <details><summary>数値で見る</summary>
      {values.filter(v=>v.count).map(v=><p key={v.date}>{v.date}　{v.count}回　自力 {v.n?v.solo+'/'+v.n+'文字':'未計測'}　{percent(v.solo,v.n)}</p>)}
    </details>
  </div>
}

function Calendar({entries,today,choose}:{entries:Entry[],today:string,choose:(d:string)=>void}){
  const [month,setMonth]=useState(today.slice(0,7))
  const first=month+'-01'
  function move(by:number){
    const d=new Date(first)
    d.setUTCMonth(d.getUTCMonth()+by)
    return d.toISOString().slice(0,7)
  }
  const counts=new Map<string,number>()
  for(const e of entries)counts.set(e.day,(counts.get(e.day)??0)+1)
  return <div className="logPanel">
    <div className="monthChoice"><button aria-label="前の月" onClick={()=>setMonth(move(-1))}>‹</button>
      <h3>{month.replace('-','年 ')}月</h3>
      <button aria-label="次の月" disabled={month>=today.slice(0,7)} onClick={()=>setMonth(move(1))}>›</button></div>
    <div className="logCalendar">{[...'日月火水木金土'].map(k=><b key={k}>{k}</b>)}
      {Array.from({length:new Date(shiftDay(move(1)+'-01',-1)).getUTCDate()},(_,i)=>{
        const date=shiftDay(first,i),n=counts.get(date)??0
        return <button key={date} style={{gridColumn:i===0?new Date(first).getUTCDay()+1:undefined}}
          aria-current={today===date?'date':undefined} aria-label={date+' 練習'+n+'回'} data-level={Math.min(n,3)}
          disabled={!n} onClick={()=>choose(date)}>{i+1}</button>
      })}
    </div>
    <p>色のついた日を選ぶと詳細を表示</p>
  </div>
}

function Analysis({entries}:{entries:Entry[]}){
  const [preferred,set]=useState<'fixed'|'recall'>('recall')
  const mode=entries.some(e=>e[preferred])?preferred:preferred==='fixed'?'recall':'fixed'
  const onlyHard=entries.every(e=>e.score?.difficulty==='Hard')
  const fixedName=entries.some(e=>e.score?.difficulty==='Hard')?'固定・自力':'固定ヒント'
  const segments=entries.flatMap(e=>e[mode]?[e[mode]!]:[])
  const data=groups.map(name=>({name,...category(segments,name)}))
  const tip=data.filter(a=>a.n).sort((a,b)=>Number(b.n>=5)-Number(a.n>=5)||a.solo/a.n-b.solo/b.n||b.n-a.n)[0]
  const {keys,physical,correct,completed}=summary(entries)
  const max=Math.max(1,...Object.values(keys))
  if(!physical)return <div className="logPanel"><h3>IME の練習</h3>
    <p>変換中の入力や打鍵は記録しません。回答を確定した問題だけを集計しています。</p>
    <b>初回正解 {correct}/{completed}問</b>
    <Metrics entries={entries}/>
  </div>
  return <>
    <div className="logPanel">
      <div className="logTools"><h3>文字の組み立て</h3>
        {entries.some(e=>e.recall)&&<button aria-pressed={mode==='recall'} onClick={()=>set('recall')}>思い出す</button>}
        {entries.some(e=>e.fixed)&&<button aria-pressed={mode==='fixed'} onClick={()=>set('fixed')}>{onlyHard?'Hard · 自力':fixedName}</button>}
      </div>
      {tip&&<p className="logTip">✦ {tip.name}は直近{tip.last.length}回のうち{[...tip.last].filter(x=>x==='1'||(mode==='fixed'&&!onlyHard&&x==='3')).length}回を{mode==='fixed'&&!onlyHard?'一度で':'自力で'}完成</p>}
      <div className="logScroll" tabIndex={0} role="region" aria-label="分類ごとの内訳">
        <table><thead><tr>{['分類','回数','自力','初回正答','支援','初動','状態'].map(k=><th key={k}>{k}</th>)}</tr></thead>
          <tbody>{data.map(a=><tr key={a.name}><th scope="row">{a.name}</th><td>{a.n}</td>
            {a.n?<><td>{percent(a.solo,a.n)}</td><td>{percent(a.ok,a.n)}</td><td>{percent(a.help,a.n)}</td>
              <td>{average(a.time,a.n)}</td><td>{mode==='recall'?a.state:onlyHard?'自力':'固定'}</td></>:<td colSpan={5}>未計測</td>}</tr>)}</tbody>
        </table>
      </div>
      <p>状態は表示範囲の「思い出す」直近20回までの目安です。復習はおすすめ用の習熟に加算されません。「自力」は全試行のうち、ヒントなしで初回正答した割合です。</p>
    </div>
    <div className="logPanel"><h3>キー別の打鍵数</h3>
      {rows.map(row=><div key={row} className="logKeys">{[...row].map(k=>{
        const n=keys[k]??0
        return <div key={k} data-active={n>0} style={{backgroundColor:n?'hsl(171 55% '+(42-21*Math.sqrt(n/max))+'%)':undefined}}>
          <span lang="ko">{jamo[k]}</span> {k}<b>{n}</b></div>
      })}</div>)}<p>Space　{keys.Space??0}回　／　濃い色ほど打鍵が多いキーです。IME は対象外です。</p>
    </div>
  </>
}

function Backup({refresh,count,damaged}:{refresh:()=>void,count:number,damaged:number}){
  const [pending,set]=useState<{text:string,add:number,duplicates:number}|null>(null)
  const [reset,ask]=useState(false)
  const [notice,tell]=useState('')
  function cancel(){set(null);ask(false);tell('')}
  function download(){
    try{
      const link=document.createElement('a')
      link.href=URL.createObjectURL(new Blob([exportHistory()],{type:'application/json'}))
      link.download='hangul-quest-'+localDay()+'.json'
      link.click()
      setTimeout(()=>URL.revokeObjectURL(link.href),1500)
    }catch{tell('記録を書き出せませんでした。')}
  }
  async function preview(file?:File){
    cancel()
    if(!file)return
    try{
      if(file.size>16*1024*1024)throw Error()
      const text=await file.text()
      set({text,...previewHistory(text)})
    }catch{tell('このファイルを読み込めません。版・内容・重複・容量をご確認ください。')}
  }
  function apply(){
    try{
      if(pending){
        const diff=previewHistory(pending.text)
        if(diff.add!==pending.add||diff.duplicates!==pending.duplicates){set({...pending,...diff});tell('記録が変わりました。差分を再確認してください。');return}
        tell(importHistory(pending.text)+'件を追加しました。')
      }else if(reset){clearHistory();tell('練習履歴を初期化しました。')}
    }catch{tell('反映できませんでした。保存容量や設定をご確認ください。')}
    refresh();ask(false);set(null)
  }
  return <div className="logPanel"><h3>このブラウザの練習履歴　{count}件</h3>
    <p>端末を移る前に履歴を保存できます。練習履歴と冒険スコアを保存し、自己ベストも復元できます。星・王冠・進行・設定・習熟記録は含みません。</p>
    <div className="logTools"><button onClick={download}>JSONを書き出す</button>
      <label>復元するJSONを選択 <input type="file" accept=".json,application/json" onChange={e=>{void preview(e.target.files?.[0]);e.target.value=''}}/></label></div>
    {pending&&<p>新規 {pending.add}件　重複 {pending.duplicates}件（既存の履歴は保持）</p>}
    {!pending&&!reset&&<button className="logDanger" disabled={!count&&!damaged} onClick={()=>{cancel();ask(true)}}>練習履歴の初期化</button>}
    {reset&&<p>この端末の練習履歴{count}件{damaged>0&&'と読み込めなかったデータ'}をすべて削除しますか？　冒険スコアと難易度別の自己ベストも消えます。星・王冠・進行・設定・習熟記録は残ります。元には戻せません。</p>}
    {(pending||reset)&&<div className="logTools"><button onClick={cancel}>キャンセル</button>
      <button disabled={pending?.add===0} onClick={apply}>{reset?'練習履歴だけ削除する':'新規分を追加する'}</button></div>}
    <p role="status">{notice}</p>
  </div>
}

function read(){
  let damaged=0
  try{
    const entries=readHistory(n=>{damaged=n})
    return {entries,damaged,error:false}
  }catch{return {entries:[],damaged:0,error:true}}
}

function Session({entry:e,all}:{entry:Entry,all:Entry[]}){
  const [expanded,set]=useState(false)
  const s=summary([e])
  const {score}=e
  return <details onToggle={event=>set(event.currentTarget.open)}><summary>
    <span>{e.day}　{new Date(e.at).toLocaleTimeString('ja-JP',{hour:'2-digit',minute:'2-digit'})}</span>
    <b>{title(e)}</b><span>{method(e)}</span>
    <span>{s.n?selfRecall(e)?'自力 '+s.solo+'/'+s.n+'文字':'一度で '+s.ok+'/'+s.n+'文字':'初回 '+s.correct+'/'+s.completed+'問'}</span>
  </summary>
  {expanded&&<>
    <p>{e.guide&&!e.review&&s.n?(selfRecall(e)?'自力で完成　':'一度で完成　')+comparison(e,all):''}　初回正解 {s.correct}/{s.completed}問</p>
    {e.kind==='冒険'&&e.stage!==null&&route[e.stage]&&<details><summary>この面の教材を聞く</summary>
      {route[e.stage].words.concat(route[e.stage].lines).map((q,i)=><p key={i}>{q.ko}　{q.ja} <Pronounce manual ko={q.ko}/></p>)}</details>}
    {score&&<div className="logScore">
      <b>{score.difficulty}　{score.rank}　{score.points} / {score.max} pt</b>
      <span>時間 −{score.timeLoss} pt</span>
      <span>誤打 {score.misses}回　−{score.mistakeLoss} pt</span>
      <small>採点 v{score.version}</small>
    </div>}
    <Metrics entries={[e]}/>
    {e.keys&&<Analysis entries={[e]}/>}
  </>}
  </details>
}

function Sessions({entries,all}:{entries:Entry[],all:Entry[]}){
  const [limit,show]=useState(20)
  return <div className="logSessions">
    {entries.slice(0,limit).map(e=><Session key={e.id} entry={e} all={all}/>)}
    {entries.length>limit&&<button onClick={()=>show(limit+20)}>さらに表示</button>}
  </div>
}

type Practice={practice?:()=>void,range?:string}
export function Journal({close,practice,range}:Practice&{close:()=>void}){
  const ref=useRef<HTMLDialogElement>(null)
  const page=useRef<HTMLDivElement>(null)
  const [{entries,error,damaged},update]=useState(read)
  const [revision,bump]=useState(0)
  const refresh=()=>update(read())
  const [tab,choose]=useState('成長')
  const [period,change]=useState(7)
  const [day,pick]=useState('')
  const [filter,setFilter]=useState('通常練習')
  const [difficulty,setDifficulty]=useState('')
  function select(value:string){
    setDifficulty('')
    setFilter(value)
  }
  const today=localDay()
  useLayoutEffect(()=>{ref.current?.showModal()},[])
  useEffect(()=>{
    const listener=(e:StorageEvent)=>{if(!e.key||e.key.startsWith('quest.history.')){refresh();bump(v=>v+1)}}
    window.addEventListener('storage',listener)
    return ()=>window.removeEventListener('storage',listener)
  },[])
  const filtered=entries.filter(e=>difficulty?e.score?.difficulty===difficulty:filter==='すべて'||(filter==='復習'?e.review:!e.review&&(
    filter==='通常練習'?true:filter==='冒険'?e.kind==='冒険':filter==='もくもく'?e.kind!=='冒険'&&e.kind!=='空港バトル':filter==='IME'?e.ime:
      filter==='思い出す'?e.guide===7:!e.ime&&e.guide>0&&e.guide<7&&e.score?.difficulty!=='Hard')))
  const current=filtered.filter(e=>day?e.day===day:!period||e.day>=shiftDay(today,1-period)&&e.day<=today)
  const daily=filtered.filter(e=>e.day===today)
  const s=summary(daily)
  const guided=s.n>0&&s.help===s.n&&!daily.some(e=>e.recall)
  const latest=daily.find(e=>!e.review&&e.guide&&(e.fixed||e.recall))
  const previous=latest?comparison(latest,entries):''
  function go(name:string,date=''){
    pick(date);choose(name)
    page.current?.scrollTo(0,0)
  }
  return createPortal(<dialog ref={ref} className="journal" aria-label="学習記録" onClose={close}>
    <div className="logHead">
      <AcademyLink entry="stats">習熟度</AcademyLink>
      <h2>学習記録</h2>
      <div>{['成長','分析','履歴','保存と復元'].map(t=>
        <button key={t} aria-pressed={tab===t} onClick={()=>go(t)}>{t}</button>)}</div>
      <button aria-label="閉じる" onClick={()=>ref.current?.close()}>閉じる ×</button>
    </div>
    <div className="logBody" ref={page}>
      {error&&<p role="alert">このブラウザの記録を読み込めません。保存設定を確認してください。</p>}
      {damaged>0&&<p role="alert">読み込めない保存データが{damaged}件あります。データは残し、正常な記録だけを集計・書き出します。</p>}
      {tab==='保存と復元'?<Backup damaged={damaged} key={revision} count={entries.length} refresh={refresh}/>:<>
        {tab==='成長'&&<div className="logHero">
          <div><b>今日の成果　{today.replaceAll('-',' / ')}</b>
            <h3>{daily.length?s.n?<>{guided?'一度で完成':'自力で完成'}　<strong>{guided?s.ok:s.solo}</strong> / {s.n} 文字</>:<>練習完了　<strong>{daily.length}</strong> 回</>:'今日の一歩を記録しよう'}</h3>
            <div>{daily.length?daily.length+'回　'+duration(s.active)+'　'+(s.physical?s.presses+'打鍵':'IME'):'練習を完了すると、ここに成果が残ります。'}</div>
            {previous&&latest&&<div className="logPrevious">{title(latest)} {latest.score?.difficulty} · {selfRecall(latest)?'自力':'初回正答'}　{previous}</div>}
          </div>
          <div className="logSeal">連続練習<div><strong>{streak(filtered,today)}</strong> 日</div></div>
        </div>}
        <div className="logTools">
          {day?<button onClick={()=>go('履歴')}>{day}　×</button>:([7,30,0] as const).map(n=>
            <button key={n} aria-pressed={n===period} onClick={()=>change(n)}>{n?'直近'+n+'日':'全期間'}</button>)}
          <select aria-label="練習の種類" value={filter} onChange={e=>select(e.target.value)}>
            {['通常練習','冒険','もくもく','思い出す','固定ヒント','IME','復習','すべて'].map(v=><option key={v}>{v}</option>)}
          </select>
          <select aria-label="冒険の難易度" value={difficulty} onChange={e=>{
            setDifficulty(e.target.value)
            if(e.target.value)setFilter('冒険')
          }}>
            <option value="">冒険の難易度</option>
            {['Easy','Normal','Hard'].map(d=><option key={d}>{d}</option>)}
          </select>
          <span>{current.length}回</span>
          {filter==='通常練習'&&entries.some(e=>e.review)&&<button onClick={()=>select('復習')}>復習を見る</button>}
        </div>
        {practice&&tab!=='履歴'&&<div className="logNext"><span>{range??'今回の範囲'} · 「思い出す」の記録から選びます</span>
          <button onClick={()=>{close();practice()}}>おすすめ練習　10問 →</button></div>}
        {tab==='成長'?<>
          <div className="logColumns">
            <Chart entries={current} period={period} today={today}/>
            <Calendar entries={filtered} today={today} choose={d=>go('履歴',d)}/>
          </div>
          <h3>{period?'直近'+period+'日':'全期間の累計'}　·　{filter} {difficulty}</h3>
          <Metrics entries={current}/>
          <p>累計　{filtered.length}回　{duration(summary(filtered).active)}　／　文字の率と時間は、音節ごとの計測がある練習のみ集計します。</p>
        </>:!current.length?<p>この範囲の記録はまだありません。</p>:tab==='分析'?<Analysis key={filter+difficulty+period} entries={current}/>:
          <Sessions key={day+period+filter+difficulty} entries={current} all={entries}/>}
      </>}
    </div>
  </dialog>,document.body)
}

export function HistoryButton({record,practice,range}:Practice&{record?:Receipt}){
  const [open,show]=useState(false)
  return <>
    {record&&record.adventureStage===undefined&&<Earnings record={record}/>}
    <button className="logOpen" aria-haspopup="dialog" onClick={()=>show(true)}>学習記録</button>
    {record&&!record.saved&&<span role="status">今回の履歴は未保存です</span>}
    {open&&<Journal close={()=>show(false)} practice={practice} range={range}/>}
  </>
}
export function ProgressNote({record}:{record:Receipt}){
  const entry=record.entry
  const note=useMemo(()=>entry&&record.saved?comparison(entry,read().entries):'',[entry,record.saved])
  return <span className="logDiff">{note}
    {entry&&((entry.fixed?.help??0)+(entry.recall?.help??0)>0)&&<span>ヒントを活かして{(entry.fixed?.help??0)+(entry.recall?.help??0)}文字完成</span>}
  </span>
}
