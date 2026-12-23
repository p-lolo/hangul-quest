import {art,colorFor,sceneFor} from './collectionArt.ts'
import {Avatar,useGrowth} from './Avatar.tsx'
import {memo,useEffect,type CSSProperties} from 'react'
import type {Card,Cut} from './magic.ts'
import './cutin.css'

const cards={
  '10A':new URL('./encore/10A.webp',import.meta.url).href,
  '10B':new URL('./encore/10B.webp',import.meta.url).href,
  '20A':new URL('./encore/20A.webp',import.meta.url).href,
  '20B':new URL('./encore/20B.webp',import.meta.url).href,
  '30A':new URL('./encore/30A.webp',import.meta.url).href,
  '30B':new URL('./encore/30B.webp',import.meta.url).href,
  '30R':new URL('./encore/30R.webp',import.meta.url).href
}
const names:Record<Card,string>={
  '10A':'星のハイタッチ','10B':'ふたりのピース','20A':'星光の目覚め','20B':'星猫の魔導書',
  '30A':'流星の一撃','30B':'双星の軌跡','30R':'虹の魔法特急'
}

export function useCardArt(active:boolean){
  const gear=useGrowth().collection?.equipped
  const special=sceneFor(gear?.wear)
  useEffect(()=>{
    if(!active)return
    const sources=Object.values(cards)
    if(gear?.fx)sources.push(art(gear.fx,'motion'))
    if(special){
      sources.push(art(special.id,'portrait'))
      if(special.group==='cut')sources.push(art(special.id,'trail'))
    }
    const preload=sources.map(src=>{
      const image=new Image()
      image.src=src
      void image.decode().catch(()=>{})
      return image
    })
    return ()=>{preload.length=0}
  },[active,gear?.fx,special])
}

function Sparks({heart}:{heart:boolean}){
  return <div className="stardust">
    {Array.from({length:14},(_,i)=><i key={i} style={{
      '--a':(i*137.5)+'deg','--d':(13+6*(i%4))+'cqh',animationDelay:40+(i%5)*31+'ms'
    } as CSSProperties}>{heart&&i%2?'♥':'✦'}</i>)}
  </div>
}

function Constellation(){
  return <svg className="starCat" viewBox="0 0 100 88" fill="none" stroke="currentColor">
    <path pathLength="1" strokeWidth="2" d="M5 50 13 11 37 24 59 20 79 4 94 40 72 66 44 77 19 68Z"/>
    {[[5,50],[13,11],[37,24],[59,20],[79,4],[94,40],[72,66],[44,77],[19,68]].map(([x,y])=>
      <path key={x} fill="#fff" d={`M${x} ${y-6}l1 5 4 1-4 1-1 5-1-5-4-1 4-1Z`}/>)}
  </svg>
}

export const Cutin=memo(function Cutin({cut,win,settle}:{cut:Cut,win:boolean,settle:(cut:Cut)=>void}){
  const {card,tier,charging}=cut
  const gear=useGrowth().collection?.equipped
  const special=tier===10?sceneFor(gear?.wear):undefined
  if(charging)return <div className="forecast" data-card={card}>✦ 星を詠唱中 ✦</div>
  return <div className="spell cutin" data-card={card} data-power={tier} data-win={win}
    onAnimationEnd={e=>{if(e.target===e.currentTarget)settle(cut)}}>
    <div className="railLight"/>
    {special?<div className="moonCut" data-tech={special.id} style={{color:colorFor(special.id)}}>
      {special.group==='cut'&&<img className="techBeam" src={art(special.id,'trail')} alt=""/>}
      <img src={art(special.id,'portrait')} alt=""/><b>{special.name}</b>
      <Sparks heart={false}/>
    </div>:<div className={'cutArt'+(tier===10?' ally':'')}>
      <img src={cards[card]} alt=""/>
      <div className="focal">
        {card==='20B'&&<Constellation/>}
        {card==='30R'&&<div className="stamp">✦</div>}
        <Sparks heart={card==='10B'}/>
      </div>
    </div>}
    {tier===30 && <div className="release">
      {card==='30B'?<svg viewBox="0 0 300 110" preserveAspectRatio="none" fill="none" strokeWidth="6">
        <path stroke="#76ffec" d="M0 1C85 113 164 42 300 80"/>
        <path stroke="#ff7ace" d="M0 1C24 163 202 89 300 80"/>
      </svg>:<><i/><i/></>}
      <b>✦</b>
    </div>}
    {!special&&<div className="call"><Avatar/><small>{win?'FINISH':card==='30R'?'RAINBOW':tier===30?'SPECIAL':tier===20?'MAGIC':'ASSIST'}</small>{names[card]}</div>}
  </div>
})
