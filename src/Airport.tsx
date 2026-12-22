import type {CSSProperties} from 'react'
import type {Guided} from './guided.ts'

const companion=new URL('./airport/dokkaebi.png',import.meta.url).href
const enemy=new URL('./airport/mimic.png',import.meta.url).href
const magic=new URL('./airport/magic.png',import.meta.url).href
// 任意の差し替え用シートはローカル版のHTMLだけが提供する。
const hero=(document.getElementById('local-wizard') as HTMLImageElement|null)?.src

// 元画像のセル境界は比率で指定し、端数を保持する。
function Frame({src,frame,cols=2,name,feet=[50,50]}:{
  src:string,frame:number,cols?:number,name:string,feet?:number[]
}){
  const style:CSSProperties={backgroundImage:'url("'+src+'")',backgroundSize:cols*100+'% 200%',
    backgroundPosition:(frame%cols)*100/(cols-1)+'% '+Math.floor(frame/cols)*100+'%',
    transform:'translate(-'+feet[0]+'%,-'+feet[1]+'%)'}
  return <div className={'frame '+name} style={style}/>
}

function Wizard({pose}:{pose:number}){
  if(hero) return <Frame name="wizard" src={hero} cols={3} frame={pose}
    feet={[[52,87],[41,87],[46,86],[42,86],[52,85],[47,80]][pose]}/>
  return <svg className="apprentice" viewBox="0 0 120 130" fill="#654aa4" stroke="#28214a" strokeWidth="3.5" strokeLinejoin="round">
    <path d="M30 122v-14h44v14H56l-5-9-4 9Z" fill="#643451"/>
    <path d="M42 68 14 109Q43 121 83 108L65 69Z"/>
    <path d="M46 79 58 91 68 78" fill="#ffdc58"/>
    <circle cx="51" cy="53" r="29" fill="#ffe1be"/>
    <path d="M23 64Q6 52 25 34L74 38Q51 39 39 48L34 44Z" fill="#ff829c"/>
    <path d="M5 41 26 31 47 3 73 32 91 41Q48 52 5 41Z"/>
    <path d="M26 31Q44 38 73 32" fill="none" stroke="#ffe273" strokeWidth="6"/>
    <g stroke="#c23342" fill="#fff4e4"><circle cx="45" cy="58" r="11"/><circle cx="70" cy="58" r="11"/></g>
    <path d="M48 55v6m25-6v6M54 71q5 4 10-1" fill="none"/>
    <g transform={'rotate('+[16,8,-15,41,22,-24][pose]+' 78 88)'}>
      <path d="M72 102 99 39" strokeWidth="6"/>
      <path d="M101 24 106 35 118 37 109 46 111 58 100 52 88 57 91 44 83 35 96 35Z" fill="#ffdf55"/>
      <circle cx="78" cy="88" r="8" fill="#ffe1be"/>
    </g>
  </svg>
}

export type Action=NonNullable<ReturnType<Guided['press']>>
export type Effect={action:Action,assist:boolean,id:number}
export function Airport({run,effect}:{run:Guided,effect:Effect|null}){
  const action=effect?.action
  const win=run.hp===0
  const fire=action==='strike'||action==='star'
  const pose=win?5:action==='miss'?4:fire?3:action==='spark'?2:run.index?1:0
  const foe=win?3:fire?2:action==='spark'?1:0
  const pet=run.paused?3:effect?.assist?2:fire||win?1:0
  return <div className="sky">
    <div className="flight">
      <b>한글 Quest　·　1-1 인천공항</b>
      {run.combo>0 && <b>★ {run.combo} 連続</b>}
      <b>ミミック <meter aria-label="敵の体力" value={run.hp} max={run.total}/> {run.hp} / {run.total}</b>
    </div>
    <div aria-hidden="true" className="arena">
      <div className="team">
        <Frame name="friend" src={companion} frame={pet} feet={[[52,77],[48,74],[45,80],[50,78]][pet]}/>
        {run.completed>=4 && <Frame name="seal" src={magic} cols={3} frame={3}/>}
        <Wizard pose={pose}/>
        {action && action!=='miss' && <Frame name={'glow '+(fire?'cast':win?'won':'')} src={magic} cols={3} frame={0}/>}
      </div>
      <div className="foe">
        <Frame name="case" src={enemy} frame={foe} feet={[[52,81],[48,82],[52,80],[48,76]][foe]}/>
        {(fire||win) && <Frame key={effect?.id} name="burst" src={magic} cols={3} frame={win?5:4}/>}
      </div>
      {effect && <div key={effect.id}>
        {fire && <Frame name={'bolt '+action} src={magic} cols={3} frame={1}/>}
        {effect.assist && <Frame name="ally" src={magic} cols={3} frame={2}/>}
      </div>}
    </div>
  </div>
}
