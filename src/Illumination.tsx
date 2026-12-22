// The illustrations stay outside the text and input layers.
export function Engravings(){
  return <div className="engraving" aria-hidden="true">
    <svg viewBox="0 0 160 96">
      <path d="M2 69Q25 39 46 55T104 55L153 79M0 72L37 44 48 47 67 28 78 33 87 31 122 69M9 81H154M27 86H125M38 90H79"/>
      <path fill="currentColor" d="M6 72H139V77H6ZM10 59H70V71H10ZM69 51H81V71H69ZM80 56H106V71H80ZM98 49H106V58H99ZM107 67L116 71H107Z"/>
      {Array.from({length:9},(_,i)=><path key={i} strokeWidth="4" stroke="#ffebbd" d={`M${15+i*7} 62v5`}/>)}
      {[20,41,62,80,94].map(x=><circle key={x} cx={x} cy={72} r={4} fill="currentColor" stroke="#ffe6b8"/>)}
      <path d="M101 45Q96 40 106 40Q115 29 122 38Q135 37 139 32M95 23H146M120 19H156M12 33H46M21 29H39"/>
    </svg>
    <svg viewBox="0 0 160 96">
      <circle cx="95" cy="38" r="28"/>
      <path d="M1 81L19 78 35 65 41 67 65 52 75 58 89 48 99 56 104 53 120 67 130 61 156 79M20 85H150M57 90H130M16 34H62M27 28H52M116 42H153M131 36H149"/>
      <path fill="currentColor" d="M89 4V20L92 26H100L98 33H93L96 56H83L86 33H80L78 26H86ZM18 68Q39 66 49 55Q62 65 82 68L74 71H26ZM29 73H72V81H29ZM29 56Q39 55 49 45Q62 55 70 56L60 58H40Z"/>
      <path stroke="#ffeaba" strokeWidth="3" d="M38 75V81M46 75V81M54 75V81M62 75V81"/>
    </svg>
  </div>
}

export function Corners(){
  return <div aria-hidden="true" className="corners">
    {[0,1].map(i=><svg key={i} viewBox="0 0 150 224" preserveAspectRatio="none">
      <g fill="none" stroke="#eda252" strokeWidth="2">
        <path d="M2 224V0H149M7 203V35Q20 34 23 24Q26 7 46 7H100M7 73V211H116"/>
        <path d="M9 30Q10 12 30 8Q10 2 8 19Q9 26 15 19L14 15M36 13Q45 23 54 9M31 17Q33 27 22 30M8 62V40L14 37V54Z" fill="#ffd97e"/>
        <path stroke="#ffd781" d="M18 207Q25 177 74 167Q93 165 95 148M23 197Q39 176 25 140M40 186Q45 163 60 154M65 170Q101 171 117 188M16 209Q30 193 97 201"/>
      </g>
      {[[32,181,-40],[30,165,24],[25,147,-38],[57,174,41],[48,167,-24],[77,167,32],[97,175,88],[59,198,71],[113,184,40],[49,198,-40]].map(([x,y,a])=>
        <path key={x} transform={`translate(${x} ${y}) rotate(${a})`} fill="#28898b" stroke="#edc379" d="M0 0Q-10 -9 0 -22Q8 -12 0 0L0 -13"/>)}
      {[[22,194,1],[43,180,.75],[71,169,.84],[87,156,.53],[21,149,.56],[60,200,.75],[106,178,.5],[125,189,.42]].map(([x,y,s])=>
        <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
          {[0,72,144,216,288].map(a=><path key={a} transform={`rotate(${a})`} fill="#ffb5bb" stroke="#fff2ce" d="M0 0Q-9 -6 -4 -12L0 -10L3 -13Q10 -7 0 0"/>)}
          <circle r="3.5" fill="#ffc64c" stroke="#bc5d24"/>
        </g>)}
      {[[42,138],[110,155],[67,191],[31,33],[82,15],[9,118],[132,204]].map(([x,y])=><path key={x} fill="#ffdf93" d={`M${x} ${y-6}l2 5 4 1 -4 1 -2 5 -2 -5 -4 -1 4 -1Z`}/>)}
    </svg>)}
  </div>
}
