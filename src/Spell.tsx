const names:Record<number,string>={10:'トッケビの応援',20:'黄金の軌跡',30:'星降る旅路'}
export function Spell({power,perfect,win}:{power:number,perfect:boolean,win:boolean}){
  if(!power && !perfect)return null
  return <div className="spell" data-power={power}>
    <b>{win?'✦ '+(perfect?'全問一発！':'フィニッシュ！'):names[power]}</b>
    {power===30 && <>
      <svg viewBox="-60 -60 120 120">
        <circle r="56"/><circle r="49"/><path d="M0 -48 28 39 -46 -15 46 -15 -28 39Z"/>
        {[[0,-48],[28,39],[-46,-15],[46,-15],[-28,39]].map(([x,y])=>
          <circle key={x} cx={x} cy={y} r="4" fill="#fff4a8"/>)}
      </svg>
      <i className="comet">★</i><i className="comet second">★</i>
    </>}
    {(perfect||power>=20) && Array.from({length:perfect?20:10},(_,i)=>
      <span key={i} style={{left:(perfect?12+i*4:33+i*4)+'%',top:24+(i*43)%64+'%',animationDelay:(i%5)*.045+'s'}}>✦</span>)}
  </div>
}
