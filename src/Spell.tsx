import {memo,type CSSProperties} from 'react'

const glint='M0 -6 Q.65 -.9 4 0 Q.65 .9 0 6 Q-.65 .9 -4 0 Q-.65 -.9 0 -6Z'

// Orbiting markers and an eight-point compass. Its centre stays on the wand axis.
export const Compass=memo(function Compass(){
  return <svg className="circlework" viewBox="-68 -68 136 136" fill="none" stroke="currentColor">
    <circle r="56" fill="#30255d45" strokeWidth="2"/>
    <circle r="53" strokeDasharray="1 3"/>
    <circle r="48"/><circle r="35" strokeWidth=".6"/>
    <g className="clockwork">
      {Array.from({length:8},(_,i)=><g key={i} transform={'rotate('+i*45+')'}>
        <path d="M0 -65 4 -55 0 -51 -4 -55Z M0 -46 8 -18 0 -22 -8 -18Z" fill="#fff7c5"/>
        <path d="M0 -43 0 -22 -6 -19Z" fill="currentColor"/>
        <circle r="2" cy="-51" fill="white"/>
        <path d="M-44 -18 44 -18" strokeWidth=".65"/>
      </g>)}
    </g>
    <circle r="17" strokeWidth="2"/>
    <circle r="13" strokeDasharray="2 2"/>
    <path d={glint} transform="scale(2.3)" stroke="none" fill="white"/>
  </svg>
})

// Patterns are deterministic so decorative animation never affects the exercise RNG.
export const Stars=memo(function Stars({count}:{count:number}){
  const points=[[4,22],[12,38],[18,33],[24,48],[31,30],[42,36],[49,20],[58,27],[63,13],[72,34],[81,30],[89,47],[97,31]]
  return <svg className="celestial" viewBox="0 0 100 72" preserveAspectRatio="none">
    <polyline points={points.slice(0,count).join(' ')} fill="none" stroke="#ffe597" strokeWidth=".35"/>
    {points.slice(0,count).map(([x,y],i)=><path key={i} d={glint} fill="#fffede"
      transform={'translate('+x+' '+y+') scale(.27 .8)'}/>)}
  </svg>
})

const titles:Record<number,string>={10:'トッケビの応援',20:'黄金の軌跡',30:'星降る旅路'}
export function Spell({power,perfect,win}:{power:number,perfect:boolean,win:boolean}){
  if(!power && !win)return null
  return <div className="spell" data-power={power}>
    <strong>{win?perfect?'全問一発！':'フィニッシュ！':titles[power]}</strong>
    {(win||power===30) && <div className="orrery"><Compass/><i/><i/></div>}
    {Array.from({length:win||power===30?35:12},(_,i)=>
      <span key={i} style={{left:8+i*47%85+'%',top:31+i*43%64+'%',animationDelay:i%7*.045+'s'}}>✦</span>)}
  </div>
}

export type Shot={id:number,kind:'star'|'strike'|'meteor'|'finish'}
export const Blast=memo(function Blast({kind}:{kind:Shot['kind']}){
  return <div className={'starshot '+kind}>
    {(kind==='meteor'||kind==='finish') && <>
      <i className="skyline"/>
      <svg className="starTrail" viewBox="0 -60 480 120" preserveAspectRatio="none">
        <g fill="none" strokeWidth="1.5">
          <path stroke="#fff6b0" d="M0 0Q75 -72 230 0T480 0"/>
          <path stroke="#ffa968" d="M0 0Q90 54 215 0T480 0"/>
          <path stroke="#ffedac" strokeDasharray="2 5" d="M0 0Q178 -95 480 0Q204 83 0 0"/>
        </g>
        {Array.from({length:22},(_,i)=><path key={i} fill="#fffbd7" d={glint}
          transform={`translate(${(i*41)%450+15} ${(i*17)%92-46}) scale(${.6+(i%3)*.36})`}/>)}
      </svg>
    </>}
    <div className="comet"><svg className="bolt" viewBox="-90 -24 118 48" fill="#fffdf0">
      <path d="M-90 -1 Q-40 -1 -4 -6 L8 0 -4 6 Q-40 1 -90 1Z" fill="currentColor"/>
      <path d="M-78 0 -1 -2 0 2Z"/>
      <path d="M0 -22 6 -7 22 -5 10 6 13 22 0 14 -13 22 -10 6 -22 -5 -6 -7Z" stroke="currentColor" strokeWidth="2"/>
      <path d={glint} transform="scale(2)" fill="currentColor"/>
    </svg></div>
    <div className="impact">
      {Array.from({length:12},(_,i)=><i key={i} style={{'--angle':i*30+'deg'} as CSSProperties}/>)}
    </div>
  </div>
})
