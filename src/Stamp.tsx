import {useId} from 'react'
import {cities} from './route.ts'

// Miniature local emblems drawn on a shared 64-unit engraving plate.
const marks=[
  <g><path d="M7 53h50M11 47h43M12 44V31h8v13m21-4v4m7-7v7"/>
    <path fill="var(--ink2)" d="M10 24h12l7 4 16-10q10-5 11-1t-10 10L19 39l-11-3 7-3Z"/>
    <path fill="var(--ink1)" d="m30 24-11-9 5-2 15 7m-6 11-4 12 5-1 8-15"/></g>,
  <g><path d="m19 45-7 11m33-11 7 11M18 50h28M14 55h36"/>
    <path fill="var(--ink1)" d="M27 15 21 9h22l-6 6M15 45V21q0-6 6-6h22q6 0 6 6v24l-6 3H21Z"/>
    <rect x="19" y="21" width="26" height="12" rx="3" fill="var(--ink2)"/><path d="M32 22v10M29 42h6"/>
    {[22,42].map(x=><circle key={x} cx={x} cy="40" r="3" fill="var(--shine)"/>)}</g>,
  <g><path fill="var(--ink2)" d="M10 51V27h24v24Zm6-24v-5q5-12 12 0v5M9 51h48M19 39l4-4 4 4-4 4Z"/>
    <path fill="var(--ink1)" d="M38 26v-9l11-6v15m-14 2h17l3 23H32Z"/><path d="M36 34h16M36 38h16M14 15h6m-3-3v6"/></g>,
  <g><path fill="var(--ink2)" d="M13 24h38v25H13Z"/><path d="M10 51h44M15 36h34M24 11l-3 14m19-14 3 14"/>
    <path fill="var(--ink1)" d="M7 26l8-12h34l8 12q-4 10-10 0-5 10-10 0-5 10-10 0-5 10-10 0-6 10-10 0Z"/>
    <path d="m17 26 5-12m5 12 2-12m8 12-2-12m12 12-5-12M17 44h10m11-3v7m5-7v7"/></g>,
  <g><path d="M11 49q21 8 42 0M20 21c4-4-5-5 0-10m11 9c5-5-6-5 0-12m10 13c6-4-4-5 0-10"/>
    <path fill="var(--ink1)" d="M42 29h9q12 9-7 15H31Zm-30-3h35q-1 21-12 21H24Q12 45 12 26Z"/>
    <path fill="var(--ink2)" d="M30 42q-12-8-6-11 3-2 6 2 3-4 6-2 6 3-6 11Z"/></g>,
  <g><path fill="var(--ink1)" d="M14 49V27h36v22ZM21 37V22h22v15Z"/><path fill="var(--ink2)" d="M7 31q9 2 17-8h16q8 10 17 8l-5 6H12ZM12 18q9 3 16-6h8q7 9 16 6l-5 5H17Z"/>
    <path d="M32 8v4M25 25v5m14-5v5M20 38v10m24-10v10M9 51h46M15 55h34"/><path fill="var(--shine)" d="M27 49v-5a5 5 0 0 1 10 0v5Z"/></g>,
  <g><path fill="var(--ink1)" d="M25 42V18l24-6v25q2 6-7 9c-13 2-8-11 2-11V23l-14 4v15q1 6-8 9c-13 2-8-11 3-9Z"/>
    <path fill="var(--ink2)" d="m11 19 3 7 6 2-6 2-3 6-2-6-5-2 5-2ZM47 48l3 3 5 1-5 2-3 5-1-5-4-2 4-1Z"/></g>,
  <g><path fill="var(--ink1)" d="M9 51l6-26h28l6 26Z"/><path d="M22 30V18a7 7 0 0 1 14 0v12M15 44h27"/>
    <path fill="var(--ink2)" d="M25 38l21-19 11 12-21 17-10-1Z"/><path d="m38 28 7 7m-9-3 4 4"/><circle cx="31" cy="42" r="1.5"/></g>,
  <g><circle cx="34" cy="19" r="9" fill="var(--ink1)"/>
    <path d="M8 35h48M18 43V22m28 21V22M7 30q8 1 11-7 14 18 28 0 3 8 11 7M25 30v5m14-5v5"/>
    <path stroke="var(--ink2)" d="M11 46q5-5 11 0t11 0 11 0 10 0M17 51q5-5 11 0t11 0 10 0"/></g>,
  <g><path d="m30 22 20-11M34 24l19-8M16 23q6-3 0-6t0-6m8 12q6-3 0-6t0-6"/>
    <path fill="var(--ink1)" d="M11 28h42l-8 24H19Z"/><path fill="var(--ink2)" d="M9 25h46v6H9Zm7 10h32l-3 11H19Z"/>
    <path d="M23 40h5m4 0h9"/></g>,
  <g><path fill="var(--ink1)" d="M8 49V29h6v6h6V24h24v11h6v-6h6v20Z"/>
    <path fill="var(--ink2)" d="M13 22q9 0 14-9h10q5 9 14 9l-5 4H18Z"/>
    <path fill="var(--shine)" d="M25 49v-6a7 7 0 0 1 14 0v6Z"/><path d="M9 52h46M26 31h12M14 40h5m26 0h5M32 13V8h7l-4 3"/></g>,
  <g><path d="M26 37 16 47q-9-3-7 4 0 5 6 3 4 7 8 1l-1-5 9-9"/>
    <path fill="var(--ink1)" d="M22 36Q21 21 39 14C57 9 63 38 42 42L29 44Z"/><path d="M32 28q2-5 9-6m3 11 3-1M11 21l6 4m3-13 4 6"/></g>,
  <g><path fill="var(--ink1)" d="M8 49h48M12 43a20 20 0 0 1 40 0Zm20-20v-6m-4 0h8"/><path d="M20 36q1-5 7-7"/>
    <path fill="var(--ink2)" d="m46 10 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/></g>,
  <g><path fill="var(--ink2)" d="m12 48 16-23 11 11-23 16Z"/><circle cx="39" cy="24" r="13" fill="var(--ink1)"/>
    <path d="m31 15 17 17M16 53q3 7 13 0l8-6m-26-28 6 3m1-12 3 5m22 28 6-5v11q-8 5-6-1h5"/></g>,
  <g><path fill="var(--ink1)" d="M10 50V31a22 22 0 0 1 44 0v19Z"/><path fill="var(--ink2)" d="M18 42V26q0-6 6-6h16q6 0 6 6v16Z"/>
    <path d="M20 33h24M32 21v12M25 43l-7 12m21-12 7 12M23 49h18M24 38h2m12 0h2"/></g>,
  <g><path fill="var(--ink1)" d="M7 46Q6 24 20 23q6-13 16-6 8-6 13 6 11 3 8 23l-9-6-10-2-11 1-11 4Z"/>
    <path d="m19 24 6 14m11-21 1 21m11-15-4 15M11 51h42"/><path fill="var(--ink2)" d="M8 42q7-3 11-17l-3 18-9 3Z"/></g>,
  <g><path fill="var(--ink1)" d="M8 30q24-26 48 0l-8 16H16Z"/><circle cx="32" cy="24" r="8" fill="var(--ink2)"/>
    <path fill="var(--ink2)" d="M7 30h50Q50 56 32 51 14 55 7 30Z"/><path d="M19 51h26M14 36h36M34 17l12-9m-4 11 9-7"/></g>,
  <g><path fill="var(--ink1)" d="M12 46 7 17l12 9 3-13 10 13 10-13 3 13 12-9-5 29Z"/>
    <path d="M14 51h36M13 39h38M32 25V7m-7 6 7 5 7-5"/><path fill="var(--ink2)" d="m32 26 6 6-6 6-6-6Z"/></g>,
  <g><path d="M7 39h50M16 43V19m32 24V19M8 33l8-10q16 23 32 0l8 10M24 32v7m16-7v7M9 50q5-6 11 0t11 0 11 0 11 0"/>
    <path stroke="var(--ink1)" d="M32 8v5m0 8v5m-9-9h5m8 0h5m-16-7 3 3m8 8 3 3m-14 0 3-3m8-8 3-3"/></g>,
  <g><path fill="var(--ink1)" d="M33 22C5 10 2 54 32 53 62 54 58 10 33 22Z"/>
    <path fill="var(--ink2)" d="M33 21Q31 7 51 9q-3 13-18 12Z"/><path d="M26 25h12m-6 0-5-13M18 35l2-3m19 13 3-2m1-4h1"/></g>
]
const ink=[
  ['#ec744d','#5ac7dc'],['#4aa597','#fcd271'],['#d86e94','#ffe17a'],['#ed7255','#f7bd4c'],
  ['#d78148','#f6d58d'],['#39aa93','#ef784d'],['#9b6fd4','#f7b444'],['#dd6dac','#5ce3d7'],
  ['#ff9461','#3394b4'],['#ec6946','#ffd760'],['#b59bd4','#e8715a'],
  ['#ef833c','#fbcc37'],['#9e76e4','#efa652'],['#ee72be','#59c7ef'],['#46abcf','#f4d774'],
  ['#df8e42','#f6bd6d'],['#e25d42','#94cc75'],['#efb137','#44bdaf'],['#e877b3','#6d83e2'],['#fa912b','#63b16d']
]

export function Stamp({city,level}:{city:number,level:number}){
  const uid=useId()
  return <svg viewBox="0 0 112 112" data-level={level} className="journeyStamp" aria-hidden="true"
    style={{'--local1':ink[city][0],'--local2':ink[city][1]} as React.CSSProperties}>
    <defs>
      <path id={uid} d="M14 56a42 42 0 0 1 84 0"/>
      <linearGradient id={uid+'foil'} x2="1" y2="1">
        {(level===4?['#72f7ff','#b5bdff','#ffbbdf','#fff1ad','#68e4d1','#babaed']:['#c98132','#fff3a6','#f8bb4e','#ffe78e','#ae6023','#fce080'])
          .map((c,i)=><stop key={i} offset={i/5} stopColor={c}/>)}
      </linearGradient>
    </defs>
    <g stroke="currentColor" fill={level>=3?'url(#'+uid+'foil)':'var(--paper)'}>
      <circle cx="56" cy="56" r="53" strokeWidth="2.5"/>
      <circle cx="56" cy="56" r="49" strokeWidth="1.4" strokeDasharray="1.4 2.2" fill="none"/>
      <circle cx="56" cy="56" r="37" strokeWidth="1.3" fill="var(--paper)"/>
    </g>
    <text fontSize="9" fontWeight="900" letterSpacing="1.2" fill="currentColor">
      <textPath href={'#'+uid} startOffset="50%" textAnchor="middle">✦　HANGUL　{String(city+1).padStart(2,'0')}　✦</textPath>
    </text>
    <path d="M7 56l5-6 5 6-5 6Zm88 0 5-6 5 6-5 6ZM28 92l-3-3m62 0-3 3" fill="currentColor"/>
    <g transform="translate(24 19)" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">{marks[city]}</g>
    <path d="M16 77Q56 85 96 77L91 86l5 7Q56 99 16 93l6-7Z" stroke="currentColor" strokeWidth="1.4" fill="var(--paper)"/>
    <text fontSize="12" letterSpacing="1" x="56" y="92" lang="ko" fontWeight="900" textAnchor="middle" fill="currentColor">{cities[city].ko}</text>
  </svg>
}
