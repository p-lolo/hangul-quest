import type {Guided} from './guided.ts'
import {partial} from './guided.ts'

export function Book({run,recall,stage,built,note}:{
  run:Guided,recall:boolean,stage:number,built:string,note:string
}){
  const line=run.line.words.flat().filter(p=>p.keys.trim())
  const index=line.findIndex(p=>p.end>run.index)
  const head=Math.max(0,Math.min(index-2,line.length-7))
  return <>
    <div className="building" aria-label="入力中" lang="ko">
      {head>0 && <i>…</i>}
      {line.slice(head,head+7).map(p=>{
        const complete=run.index>=p.end
        const now=p===run.part
        return <span key={p.start} data-finished={complete} data-active={now}>
          {complete?p.char:now?built:''}
        </span>
      })}
      {head+7<line.length && <i>…</i>}
    </div>
    <div className="keyNote" data-error={run.wrong}>
      {run.part?.char===' '?'␣ スペース':note || (run.wrong && !stage?'ゆっくり、もう一度':
        recall ? ['半角英数で思い出そう','字母を順番に','光る位置を確認','英字を確認'][stage]:
        (run.course.battle?'半角英数で入力しよう':''))}
    </div>
  </>
}
export function Syllable({value,offset}:{value:string,offset:number}){
  return <span className="forming" lang="ko" aria-label="入力中">{partial(value,offset)}</span>
}
export function Constellations({combo}:{combo:number}){
  const stars=[[4,40],[24,24],[46,60],[60,33],[92,48],[109,10],[140,35]]
  const points=stars.map(p=>p.join(','))
  const active=1+Math.floor(Math.min(combo,30)/5)
  return <div className="gems" aria-hidden="true">
    {[0,1].map(i=><svg key={i} viewBox="0 0 150 80">
      <polyline points={points.join(' ')}/>
      <polyline className="lit" points={points.slice(0,active).join(' ')}/>
      {stars.map(([x,y],j)=><path key={j} className={j<active?'lit':''} transform={'translate('+x+' '+y+')'}
        d="M0 -5 L1 -1 L5 0 L1 1 L0 5 L-1 1 L-5 0 L-1 -1Z"/>)}
    </svg>)}
    <span>✦ コンボ</span><div><i style={{width:Math.min(100,combo/30*100)+'%'}}/></div>
    <span>{combo}{combo>=30?'連続 ✦ 満タン':' / 30'}</span>
  </div>
}
