import {useLayoutEffect,useState} from 'react'
import {bestDifference,nextRank,rate,ScoreRun,type AdventureScore,type Verdict} from './adventureScore.ts'
import type {Receipt} from './history.ts'
import {useOptions} from './Options.tsx'
import './scorePanel.css'

export function useScore(adventure:boolean,level:number,first:number,inactive:boolean){
  const {visible}=useOptions()
  const [score]=useState(()=>{
    if(!adventure)return
    const s=new ScoreRun(level===1?'Easy':level===7?'Normal':'Hard')
    s.begin(first,performance.now())
    return s
  })
  useLayoutEffect(()=>{
    if(!score)return
    const sync=()=>score.running(!inactive&&!visible&&!document.hidden,performance.now())
    sync()
    document.addEventListener('visibilitychange',sync)
    return ()=>document.removeEventListener('visibilitychange',sync)
  },[score,inactive,visible])
  return score
}

// Only the display ticks. Input is evaluated against the event's monotonic time.
export function ScoreBar({score,space,manual,toggle}:{score:ScoreRun,space:boolean,manual:boolean,toggle:()=>void}){
  const {visible}=useOptions()
  const [,tick]=useState(0)
  const {phase,points,misses}=score.gauge(performance.now())
  useLayoutEffect(()=>{
    if(space||visible||phase==='zero')return
    const timer=window.setInterval(()=>{if(!document.hidden)tick(x=>x+1)},80)
    return ()=>clearInterval(timer)
  },[score,space,visible,phase])
  const {difficulty,points:total}=score.result()
  const state=space?'採点外':phase==='zero'?'続けてOK':phase==='falling'?'時間で減点':misses?'ミス '+misses:'満点'
  return <div className="hint-bar scoreBar" data-phase={space?'space':phase}>
    <div className="scoreTotal"><strong>{difficulty}</strong>　合計 {total.toLocaleString('ja-JP')} pt</div>
    <div className="scoreGauge" role={space?'group':'meter'} aria-label={space?'採点外':'この文字の残り点'}
      aria-valuemin={space?undefined:0} aria-valuemax={space?undefined:100} aria-valuenow={space?undefined:points}
      aria-valuetext={space?undefined:state+' '+points+'点'}>
      <span>{state}</span><div><i style={{width:points+'%'}}/></div><b>{space?'—':points} pt</b>
    </div>
    {difficulty==='Normal'?<button className="peek" aria-pressed={manual} aria-keyshortcuts="/" onClick={toggle}>
      {manual?'ヒントを戻す':'今すぐヒント'} <span>/</span></button>:
      <span className="guideMode">{difficulty==='Easy'?'ガイドあり':'ヒントなし'}</span>}
  </div>
}

export function Judgment({hit}:{hit:Verdict}){
  return <div className="judgment" data-label={hit.label}>
    <b>{hit.label}</b>{hit.points>0&&<span> +{hit.points}</span>}
  </div>
}

export function ResultScore({record}:{record:Receipt}){
  const s=record.entry?.score
  if(!s?.max)return null
  const next=nextRank(s.points,s.max)
  const best=record.previousBest
  const better=best&&s.points*best.max>best.points*s.max
  return <div className="resultScore" data-new={record.saved&&better}>
    <div className="rankMedal"><span>{s.rank}</span></div>
    <div className="totalPoints"><small>{s.difficulty} ・ {rate(s.points,s.max)}</small>
      <div><b>{s.points.toLocaleString('ja-JP')}</b> / {s.max.toLocaleString('ja-JP')} pt</div>
    </div>
    <div className="bestDelta">
      <strong>{!record.saved?'今回のスコアは未保存です':best?bestDifference(s,best):'初めての完走'}</strong>
      <small>{best?'前のベスト　'+best.rank+'　'+rate(best.points,best.max)+'　':''}
        {next?'あと '+next.gap+' pt で '+next.label+'（'+next.threshold+'%）':'最高ランク達成！'}</small>
    </div>
  </div>
}

export function ScoreDetails({score:s}:{score?:AdventureScore}){
  if(!s?.max)return null
  return <section className="scoreDetails">
    <h3>{s.difficulty}　ランク {s.rank}　{rate(s.points,s.max)}</h3>
    <p>満点 {s.max} − 時間 {s.timeLoss} − ミス {s.mistakeLoss} ＝ {s.points} pt</p>
    <p>誤打 {s.misses}回。1回につきその文字の時間点の20%を引きます。学習の自力正答率には時間を使いません。</p>
    {s.points<s.max&&<b>{s.mistakeLoss>=s.timeLoss?'まずは打ち直しを減らそう。速さはそのあとで大丈夫。':
      '時間による失点が多めです。慣れた言葉から、一文字ずつ続けて打ってみよう。'}</b>}
  </section>
}
