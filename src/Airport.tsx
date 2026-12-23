import {paint} from './collectionArt.ts'
import {Avatar,useGrowth,Charm,Hat} from './Avatar.tsx'
import {tempo} from './score.ts'
import {bosses,panoramas} from './scenery.ts'
import {grade,stars} from './progress.ts'
import {Victory} from './Victory.tsx'
import './motion.css'
import './casting.css'
import {Blast,Compass,Spell,Stars,type Shot} from './Spell.tsx'
import type {Action,Cut} from './magic.ts'
import {Cutin,useCardArt} from './Cutin.tsx'
import {useLayoutEffect,useRef,useState,useSyncExternalStore,type CSSProperties} from 'react'
import {useOptions} from './Options.tsx'

import {cities,code} from './route.ts'
import {Judgment} from './ScorePanel.tsx'
import type {Verdict} from './adventureScore.ts'
import type {Guided} from './guided.ts'

const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function subscribe(notify:()=>void){
  reduced.addEventListener('change',notify)
  return ()=>reduced.removeEventListener('change',notify)
}

const companion=new URL('./airport/dokkaebi.webp',import.meta.url).href
const enemies=[
  new URL('./airport/mimic.webp',import.meta.url).href,
  new URL('./airport/gate-golem.webp',import.meta.url).href,
  new URL('./airport/cosmetic-slime.webp',import.meta.url).href,
  ...bosses.slice(3)
]
const feetByCity=[
  [[52,81],[48,82],[52,80],[48,76]],
  [[50,89],[45,88],[51,90],[47,90]],
  [[51,87],[43,87],[51,79],[45,81]]
]
const magic=new URL('./airport/magic.webp',import.meta.url).href
const hero=new URL('./airport/hero.webp',import.meta.url).href

// 元画像のセル境界は比率で指定し、端数を保持する。
function Frame({src,frame,cols=2,name,feet=[50,50],children}:{
  src:string,frame:number,cols?:number,name:string,feet?:number[],children?:React.ReactNode
}){
  const style:CSSProperties={backgroundImage:'url("'+src+'")',backgroundSize:cols*100+'% 200%',
    backgroundPosition:(frame%cols)*100/(cols-1)+'% '+Math.floor(frame/cols)*100+'%',
    transform:'translate(-'+feet[0]+'%,-'+feet[1]+'%)'}
  return <div className={'frame '+name} style={style}>{children}</div>
}

function Wizard({pose}:{pose:number}){
  const s=useGrowth()
  const gear=s.collection?.equipped??{}
  const part=(['idle','attack','jump','attack','idle','jump'] as const)[pose]
  const ornament=<Hat gear={gear} pose={part} look={s.look}/>
  if(gear.wear||s.look)return <div className="frame wizard dressed" data-wear={gear.wear} style={{
    backgroundPosition:[0,50,100,50,0,100][pose]+'% '+(s.look-1)*50+'%',
    ...(gear.wear?{background:paint(gear.wear,part)+' center/contain no-repeat'}:{}),
    transform:'translate(-'+[55,43,45,43,55,45][pose]+'%,-'+(!gear.wear&&s.look===1?87:84)+'%)'
  }}>{ornament}</div>
  return <Frame children={ornament} name="wizard" src={hero} cols={3} frame={pose}
    feet={[[52,87],[41,87],[46,86],[42,86],[52,85],[47,80]][pose]}/>
}

export type Effect={action:Action,id:number,pressed:string,space?:boolean}

// The following keystroke may arrive before the impact. Keep the projectile
// independent of the hero pose, bounded even at software key-repeat speed.
function useShots(effect:Effect|null,disabled:boolean){
  const [shots,setShots]=useState<Shot[]>([])
  const processed=useRef<Effect|null>(null)
  useLayoutEffect(()=>{
    if(disabled){processed.current=effect;setShots(old=>old.length?[]:old);return}
    if(!effect||effect.space||effect===processed.current)return
    processed.current=effect
    const {action,id}=effect
    if(action!=='finish' && action!=='star' && action!=='strike')return
    const kind=action
    const shot={id,kind} satisfies Shot
    setShots(old=>kind==='finish'?[shot]:[...old.slice(-1),shot])
  },[effect,disabled])
  useLayoutEffect(()=>{
    if(!shots.length)return
    const strong=shots.some(s=>s.kind==='meteor'||s.kind==='finish')
    const timer=window.setTimeout(()=>setShots([]),strong?720:440)
    return ()=>window.clearTimeout(timer)
  },[shots])
  return shots
}

export function Airport({run,effect,power=0,cut,hit}:{hit?:(Verdict&{id:number})|null,run:Guided,effect:Effect|null,power?:number,cut?:Cut|null}){
  const {prefs}=useOptions()
  const gear=useGrowth().collection?.equipped
  const reduce=useSyncExternalStore(subscribe,()=>reduced.matches)
  const still=reduce || !prefs.motion || prefs.effects!==0
  const stage=run.course.stage??0
  const city=Math.floor(stage/5)
  const adventure=run.course.stage!==undefined
  const charge=adventure?Math.min(3,Math.floor(run.combo/10)):0
  const action=still||effect?.space?undefined:effect?.action
  const win=run.hp===0
  useCardArt(adventure && !still)
  // Retire a cut when the CSS animation actually finishes. An adverse frame
  // rate or paused settings dialog must not consume a separate JS timeout.
  const [settled,settle]=useState<Cut|null>(null)
  const presenting=cut && cut!==settled
  useLayoutEffect(()=>{
    if(!cut)return
    if(still){settle(cut);return}
    if(cut.charging)return
    const cancel=()=>{if(document.hidden)settle(cut)}
    document.addEventListener('visibilitychange',cancel)
    return ()=>document.removeEventListener('visibilitychange',cancel)
  },[still,cut])
  const shots=useShots(effect,still||run.paused||run.done&&!win||!!presenting)
  // Keep the caster in sync with the bolt after the brief key flash ends.
  const fire=!win && !run.wrong && (action==='strike'||action==='star'||shots.at(-1)?.id===run.hits)
  const active=run.part
  const step=active?run.index-active.start:0
  const pose=win?5:still||run.paused?0:action==='miss'?4:fire?3:step?1:0
  const foe=win?3:fire?2:action==='miss'&&city>=3?1:0
  const pet=run.paused?3:still?Number(win):power===10?2:fire||win?1:0
  return <div className="sky" data-local={city>=3} data-voyage-ii={city>=11} style={city>=3?{backgroundImage:'url("'+panoramas[city]+'")'}:undefined} data-quality={hit&&(hit.points===100?'perfect':hit.points<50?'soft':'normal')} data-charge={charge} data-action={action??'rest'} data-pose={pose} data-paused={run.paused} data-city={city} data-boss={stage%5===4}>
    {hit&&<Judgment key={hit.id} hit={hit}/>}
    <div className="flight">
      <div className="passCard">
        <i className="medallion"><Avatar/></i>
        <span><b>한글 Quest</b><small>{code(stage)}　{cities[city].name} · {cities[city].ko}</small></span>
      </div>
      {run.combo>0 && <div className="combo">
        <span>Combo </span><strong>{String(run.combo).padStart(2,'0')}</strong>
        {charge>0 && <em>{['','援護','黄金','流星'][charge]}</em>}
      </div>}
      <div className="foeCard">
        <span><b>{stage%5===4 && 'BOSS · '}{cities[city].enemy}</b>　{run.hp} / {run.total}
          <meter aria-label="敵の体力" value={run.hp} max={run.total}/>
        </span>
        <i className="medallion" style={{backgroundImage:'url("'+enemies[city]+'")'}}/>
      </div>
    </div>
    <div aria-hidden="true" className="arena">
      {city>=3&&!still&&<div className="weather" style={{"--beat":60/tempo(stage%5===4?3:2,city)+"s"} as CSSProperties}>{Array.from({length:city===8||city===18?3:16},(_,n)=>
        <i key={n} style={{left:(n*43+12)%98+'%',animationDelay:-n*.43+'s'}}/>)}</div>}
      <div className="breeze"><i/><i/><i/><i/></div>
      {still && !adventure && !effect?.space && (effect?.action==='star'||effect?.action==='strike') &&
        <div className="stillCast">{effect.action==='star'?'一文字完成':'一問完成'}</div>}
      {!still && !(adventure && win) && run.combo>0 && <Stars count={Math.min(13,Math.ceil(run.combo/2))}/>}
      {adventure && win && <Victory count={stars(grade(run))}/>}
      {stage===9 && win && <div className="turnstile"><i/><b>↑</b><i/></div>}
      <div className="team">
        <div className={power===10?"partner help":"partner"}>{
          gear?.pet?<div className="frame friend moonFriend" data-pet={gear.pet} style={{background:paint(gear.pet,'friend')+' center/contain no-repeat'}}/>:
          <Frame name="friend"  src={companion} frame={pet} feet={[[52,77],[48,74],[45,80],[50,78]][pet]}/>}</div>
        {gear?.fx&&!still&&!run.paused&&!presenting&&effect&&!effect.space&&['star','strike','finish'].includes(effect.action)&&
          <div key={effect.id} className="moonSpell" data-fx={gear.fx} style={{backgroundImage:paint(gear.fx,'motion')}}/>}
        <div className="caster"><Wizard pose={pose}/><Charm/></div>
        {!still && (step>0||fire) && !run.paused && <div className="ritual" data-step={step}>
          <Compass/><i key={effect?.id}/>
        </div>}
      </div>
      <div className="foe">
        <div key={fire?"hurt-"+run.hits:"idle"} className={win?"enemy defeated":fire?"enemy hurt":"enemy"}><Frame name="case" src={enemies[city]} frame={foe} feet={feetByCity[city]?.[foe]??[50,92]}/></div>
        {win && <Frame name="burst" src={magic} cols={3} frame={5}/>}
      </div>
      {!still && !run.paused && <>
        {cut?presenting && <Cutin key={run.hits-run.combo+cut.card} cut={cut} win={win} settle={settle}/>:
          <Spell key={win?'win':'spell-'+power} power={power} win={win} perfect={adventure && win && !run.failedPositions}/>}
        {power===10 && !win && <Frame name="ally" src={magic} cols={3} frame={2}/>}
        {shots.map(s=><Blast key={s.id} kind={s.kind}/>)}
      </>}
    </div>
  </div>
}
