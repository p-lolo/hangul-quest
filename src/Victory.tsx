import {audio} from './sound.ts'

const outline='M0 -45 14 -16 45 -12 22 10 28 42 0 27 -28 42 -22 10 -45 -12 -14 -16Z'
const chimes=['medalOne','medalTwo','medalThree'] as const

// Only awarded stars mount a gold face. Audio follows the animation, with no
// pending timers if the player leaves before the last star.
export function Victory({count}:{count:number}){
  return <svg className="victory" viewBox="-210 -76 420 152" fill="none" strokeLinejoin="round">
    {[-1,1].map(side=><g key={side} transform={`scale(${side} 1)`} fill="#ffe39a">
      <path d="M8 57Q150 86 182 -25Q147 91 8 57" stroke="#ffdb74"/>
      {Array.from({length:7},(_,i)=><g key={i} transform={`translate(63 -55) rotate(${-i*9}) translate(0 120)`}>
        <path d="M0 0Q5 -16 20 -17Q17 -5 0 0M0 2Q10 15 27 9Q16 0 0 2"/>
      </g>)}
      <path d="M143 -25l3 -11 10 -3 -10 -3 -3 -11 -3 11 -10 3 10 3Z M191 9l3 8 7 2 -7 2 -3 8 -3 -8 -7 -2 7 -2Z"/>
    </g>)}
    <path fill="#fff2af" d="M0 49l9 9 -9 9 -9 -9Z"/>
    {chimes.map((cue,i)=><g key={cue} transform={`translate(${(i-1)*95} ${i===1?-13:4}) rotate(${(i-1)*12}) scale(${i===1?1.17:.9})`}>
      <path d={outline} fill="#34224d" stroke="#ffdc90" strokeWidth="5"/>
      {i<count && <g className="medal" style={{animationDelay:(.72+.25*i)+'s'}}
        onAnimationStart={event=>{if(event.animationName==='awardStar')audio.play(cue)}}>
        <g className="rays" fill="#fff8bf">
          {Array.from({length:10},(_,n)=><path key={n} transform={`rotate(${18+n*36})`}
            d="M0 -81 2 -68 6 -66 2 -64 0 -56 -2 -64 -6 -66 -2 -68Z"/>)}
        </g>
        <path d={outline} fill="#ffc82c" stroke="#fff4b8" strokeWidth="5"/>
        <path fill="#fff8b5" d="M0 0V-45L-14 -16 -45 -12Z M0 0L14 -16 45 -12Z M0 0L-22 10 -28 42Z"/>
        <path fill="#ed7b13" d="M0 0L22 10 28 42Z M0 0L-28 42 0 27Z M0 0L-45 -12 -22 10Z"/>
        <path fill="#ffed60" d="M0 0L45 -12 22 10Z M0 0L-14 -16 -45 -12Z"/>
        <path d={outline} stroke="#fff1a9" strokeWidth="2"/>
        <path fill="white" d="M-13 -33l3 13 12 3 -12 3 -3 13 -3 -13 -12 -3 12 -3Z"/>
      </g>}
    </g>)}
  </svg>
}
