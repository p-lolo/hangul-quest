import {shifted,jamo,rows} from './hangul.ts'

export const levels = ['全部','英字と位置','位置だけ','字母配列','配列なし','自力で']

export function hints(level:number, temporary:boolean) {
  return {
    letters:level<=2,
    fingers:level===1 || temporary,
    highlight:level<=3 || temporary,
    keyboard:level<=4 || temporary,
    breakdown:level<=5 || temporary
  }
}
export type Hints = ReturnType<typeof hints>

export function HintBar({level,choose,temporary,toggle,recall=false}:{
  level:number, choose:(level:number)=>void, temporary:boolean, toggle:()=>void,recall?:boolean
}) {
  return <div className="hint-bar">
    {recall?<button className="recall" aria-pressed={level===7} title="自分で考えてから、2秒で字母、4秒で位置、6秒で英字を表示" onClick={()=>choose(7)}>✦ 思い出す<small>待つとヒント</small></button>:<span className="hint-label">ヒント</span>}
    <div className="levels" role="group" aria-label="ヒントの段階">
      {levels.map((name,i)=>
        <button key={name} aria-pressed={level===i+1} onClick={()=>choose(i+1)}>
          <b>{i+1}</b>{name}
        </button>)}
    </div>
    <button className="peek" disabled={level===1} aria-pressed={temporary}
      aria-keyshortcuts="/" onClick={toggle}>
      {level===1?'ヒント全表示':temporary?'ヒントを戻す':level===7?'今すぐヒント':'この問だけヒント'}
      {level!==1 && <span>/</span>}
    </button>
  </div>
}

export function Keyboard({target,guide,shift=false,pressed}:{pressed?:string,target:string,guide:Hints,shift?:boolean}) {
  return <div aria-hidden="true" className={guide.letters?'':'hangul-only'}>
    {rows.map(row=>
      <div className="keys" key={row}>{[...row].map(k=>
        <kbd key={k} data-pressed={pressed===k || undefined} data-home={k==='F' || k==='J' || undefined} className={guide.highlight && target===k?'on':''}>
          {guide.letters && k}<em lang="ko">{shift && shifted[k] || jamo[k]}</em>
        </kbd>)}</div>)}
  </div>
}
