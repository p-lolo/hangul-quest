import './motion.css'
import {Spell} from './Spell.tsx'
import type {Action} from './magic.ts'
import {useSyncExternalStore,type CSSProperties} from 'react'
import {useOptions} from './Options.tsx'

import {cities,code} from './route.ts'
import type {Guided} from './guided.ts'

const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function subscribe(notify:()=>void){
  reduced.addEventListener('change',notify)
  return ()=>reduced.removeEventListener('change',notify)
}

const companion=new URL('./airport/dokkaebi.png',import.meta.url).href
const enemies=[
  new URL('./airport/mimic.png',import.meta.url).href,
  new URL('./airport/gate-golem.png',import.meta.url).href,
  new URL('./airport/cosmetic-slime.png',import.meta.url).href
]
const feetByCity=[
  [[52,81],[48,82],[52,80],[48,76]],
  [[50,89],[45,88],[51,90],[47,90]],
  [[51,87],[43,87],[51,79],[45,81]]
]
const magic=new URL('./airport/magic.png',import.meta.url).href
const hero=new URL('./airport/hero.png',import.meta.url).href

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
  return <Frame name="wizard" src={hero} cols={3} frame={pose}
    feet={[[52,87],[41,87],[46,86],[42,86],[52,85],[47,80]][pose]}/>
}

export type Effect={action:Action,id:number,pressed:string}
export function Airport({run,effect,power=0}:{run:Guided,effect:Effect|null,power?:number}){
  const {prefs}=useOptions()
  const reduce=useSyncExternalStore(subscribe,()=>reduced.matches)
  const still=reduce || !prefs.motion || prefs.effects!==0
  const stage=run.course.stage??0
  const city=Math.floor(stage/5)
  const adventure=run.course.stage!==undefined
  const charge=adventure?Math.min(3,Math.floor(run.combo/10)):0
  const action=still?undefined:effect?.action
  const win=run.hp===0
  const fire=action==='strike'||action==='star'
  const pose=win?5:still||run.paused?0:action==='miss'?4:fire?3:action==='spark'?2:run.index?1:0
  const foe=win?3:fire?2:action==='spark'?1:0
  const pet=run.paused?3:still?Number(win):power===10?2:fire||win?1:0
  return <div className="sky" data-charge={charge} data-action={action??'rest'} data-pose={pose} data-paused={run.paused} data-city={city} data-boss={stage%5===4}>
    <div className="flight">
      <b>한글 Quest　·　{code(stage)} {cities[city].ko}</b>
      {run.combo>0 && <b className="combo">★ {run.combo} 連続 {['','· 援護','· 黄金','· 流星'][charge]}
        {adventure && <span style={{width:Math.min(100,100*run.combo/30)+'%'}}/>}</b>}
      <b>{stage%5===4 && 'BOSS · '}{cities[city].enemy} <meter aria-label="敵の体力" value={run.hp} max={run.total}/> {run.hp} / {run.total}</b>
    </div>
    <div aria-hidden="true" className="arena">
      <div className="breeze"><i/><i/><i/><i/></div>
      {stage===9 && win && <div className="turnstile"><i/><b>↑</b><i/></div>}
      <div className="team">
        <div className={power===10?"partner help":"partner"}><Frame name="friend" src={companion} frame={pet} feet={[[52,77],[48,74],[45,80],[50,78]][pet]}/></div>
        {run.completed>=run.course.count-1 && <Frame name="seal" src={magic} cols={3} frame={3}/>}
        <div className="caster"><Wizard pose={pose}/></div>
        {action && action!=='miss' && <Frame name={'glow '+(fire?'cast':win?'won':'')} src={magic} cols={3} frame={0}/>}
      </div>
      <div className="foe">
        <div key={fire?"hurt-"+effect?.id:"idle"} className={win?"enemy defeated":fire?"enemy hurt":"enemy"}><Frame name="case" src={enemies[city]} frame={foe} feet={feetByCity[city][foe]}/></div>
        {(fire||win) && <Frame key={"burst-"+effect?.id} name="burst" src={magic} cols={3} frame={win?5:4}/>}
      </div>
      {!still && charge>=2 && !win && <i className="ribbon"/>}
      <Spell key={win?'win':'spell-'+power} power={power} win={win} perfect={adventure && win && !run.failedPositions}/>
      {!still && power===10 && <Frame name="ally" src={magic} cols={3} frame={2}/>}
      {effect && <div key={effect.id}>
        {fire && <Frame name={'bolt '+action} src={magic} cols={3} frame={1}/>}
      </div>}
    </div>
  </div>
}
