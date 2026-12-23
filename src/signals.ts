import type {Note} from './instruments.ts'

import type {Card} from './magic.ts'
export type {Card}
export type Win='finish'|'perfect'|'unlock'
const bells={
  menu:[74,81],miss:[50],medalOne:[78],medalTwo:[81],medalThree:[86,93],
  assist:[78,85,90],gold:[74,78,81,86],meteor:[71,74,78,83,86,90],charge:[69,74,78]
}
export type Cue=keyof typeof bells|Win|'stamp'|'spark'|'soft'|'star'|'strike'
const fall=(note:Note,t:number,rapid=false)=>{
  note(57,t+.009,.245,.355,'sine',29)
  note(94,t,.136,rapid?.135:.19,'noise')
  note(86,t,.21,.125,'pearl')
  note(98.2,t+.005,.14,rapid?.041:.063)
}
function impact(note:Note,t:number){
  // A short crack, then a resonant body and a separate low tail under the chime.
  fall(note,t)
  note(82,t+.014,.27,.24,'noise')
  note(49,t+.035,.4,.197,'bass',38)
  note(38,t+.119,.46,.127,'bass',26)
}
function fanfare(note:Note,win:Win,t:number){
  const melody=win==='unlock'?[69,74,78,81,86]:win==='perfect'?[69,73,74,78,81]:[66,69,74]
  const resolve=(melody.length-1)*.082
  melody.forEach((p,i)=>note(p,t+i*.082,i===melody.length-1?.66:.27,.178,'brass'))
  note(38,t+resolve,.63,.132,'bass')
  for(const [i,n] of [50,57,66,74].entries())
    note(n,t+resolve+.018*i,.94,.098,'lead',undefined,i%2?.32:-.32)
  note(81,t+resolve+.16,.72,.088,'pearl',undefined,.43)
  note(86,t+resolve+.33,.56,.069,'pearl',undefined,-.36)
}

// Soften only the upper partials in dense bursts. Keep the timing and
// fundamentals intact so fast syllables and word boundaries stay legible.
export function signal(note:Note,cue:Cue,rapid=false){
  if(cue==='stamp'){
    // Ink pad, wooden base, spring return and the embossed star.
    note(77,0,.082,.28,'noise')
    note(49,.012,.128,.31,'bass',35)
    note(87,.014,.066,.29,'noise')
    note(69,.088,.063,.127,'zither')
    note(76,.106,.072,.102,'noise')
    for(const [i,p] of [74,81,86].entries())note(p,.135+i*.052,.425,.151,'pearl')
  }else if(cue==='soft')note(61,0,.042,.154)
  else if(cue==='spark'){
    note(81,0,.057,.231,'pearl',78)
    note(97,0,.024,rapid?.036:.068,'noise')
  }else if(cue==='star'){
    note(78,0,.14,.26,'pearl',81)
    note(86,.031,.16,rapid?.104:.134,'pearl')
    note(97,.01,.07,rapid?.051:.089,'noise')
  }else if(cue==='strike'){
    fall(note,0,rapid)
    note(69,.035,.205,.165,'lead')
  }else if(cue==='finish'||cue==='unlock'||cue==='perfect'){
    fall(note,0)
    fanfare(note,cue,.12)
  }else{
    bells[cue].forEach((n,i)=>note(n,i*.056,cue==='miss'?.107:.253,cue==='miss'?.157:.18,'pearl'))
  }
}

export function impactTime(card:Card){
  return card[0]==='1'?.14:card[0]==='2'?.30:card==='30R'?.62:.52
}

export function flourish(note:Note,card:Card,win?:Win){
  const at=impactTime(card)
  switch(card){
    case '10A':
      note(74,0,.135,.19,'pearl',81)
      note(96,at,.107,.29,'noise')
      note(81,at,.224,.21,'lead')
      note(90,at+.031,.222,.145,'pearl')
      break
    case '10B':
      for(const i of [0,1])note(66+7*i,at*i,.143,.218,'reed',78+7*i)
      note(86,at+.06,.212,.117,'pearl')
      break
    case '20A':
      note(55,0,.387,.137,'lead',78)
      for(const [i,p] of [62,66,69,74,78,81].entries())note(p,i*.06,.246,.17,'pearl')
      note(86,at,.37,.143,'reed')
      break
    case '20B':
      note(85,0,.218,.155,'pearl',78)
      note(74,at,.245,.141,'reed',86)
      for(const [i,p] of [74,81,78,86,81,90].entries())note(p,i*.075,.28,.166,'pearl',undefined,i%2?.42:-.42)
      break
    case '30A':
      note(47,0,.365,.165,'lead',74)
      note(91,.17,.36,.166,'noise')
      note(88,.31,.234,.158,'pearl',57)
      break
    case '30B':
      for(const i of [-1,1]){
        note(71+14*i,0,.45,.135,'reed',71, .55*i)
        note(78+i*8,.275,.31,.124,'pearl',78,.29*i)
      }
      break
    case '30R':
      // Ticket punch, two blasts of a three-chime steam whistle, then wheels.
      note(86,0,.061,.366,'noise')
      note(55,.026,.077,.237,'bass')
      for(const [t,len] of [[.18,.136],[.365,.255]]){
        note(94,t-.023,len+.16,.176,'noise')
        note(62,t,len,.154,'whistle')
        note(69.09,t,len,.148,'whistle',undefined,-.28)
        note(76.04,t,len,.105,'whistle',undefined,.28)
      }
      for(let i=0;i<6;i++){
        const t=.28+i*.071-i*i*.003
        note(i%2?83:72,t,.071,.166,'noise',undefined,-.7+i*.28)
        note(i%2?50:42,t,.065,.083,'bass')
      }
      note(90,.588,.58,.156,'noise',undefined,.44)
      for(const [i,p] of [62,66,69,73,78,81,86].entries())
        note(p,at+i*.023,1.08,win?.076:.113,'pearl',undefined,i%2?.41:-.41)
      note(81,at+.28,.65,.068,'pearl',undefined,-.4)
      note(86,at+.37,.64,.056,'pearl',undefined,.4)
      break
  }
  if(card[0]==='3')impact(note,at)
  else if(win)fall(note,at)
  if(win)fanfare(note,win,at+.082)
}
