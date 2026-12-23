import type {Note} from '../instruments.ts'
// 7–15 in facility order, then the dusk campus.
export const bpms=[74,86,144,158,108,66,100,118,82,96]
const roots=[
 [48,45,41,43,40,45,38,43],[50,46,48,45,50,48,43,45],
 [40,40,36,38,40,43,45,47],[45,41,43,40,45,48,38,40],
 [47,43,50,45,47,50,43,45],[48,43,45,40,41,48,38,43],
 [50,47,43,45,50,47,43,45],[48,43,45,41,48,43,41,43],
 [41,48,43,45,41,45,43,48],[43,40,48,50,43,47,48,50]
]
const tune=[[0,4,3,2,1,0,3,1],[3,2,4,5,4,2,0,1],[0,0,3,2,4,2,4,6],[0,3,6,5,4,2,1,0],[2,3,5,6,6,5,3,2],
 [4,5,4,2,3,2,0,2],[0,1,3,2,4,3,5,4],[0,3,3,4,5,4,6,3],[3,4,2,0,1,2,4,2],[0,4,5,3,4,2,1,3]]
const colors=['tine','zither','drive','guitar','prism','pearl','vibes','horn','bamboo','flute'] as const
export function schoolMusic(id:number,tick:number,play:Note,rain:boolean){
 const i=tick%16,b=Math.floor(tick/16),p=roots[id][b%8],s=15/bpms[id]
 const groove=id===2||id===3||id===6||id===7
 const chord=[0,[38,40,45,47].includes(p)?3:4,7,14,12,19,21]
 const note=tune[id][(Math.floor(i/4)+b%2*4)%8]
 if(i===0||i===8)play(p-12,0,s*7,.17,'bass')
 if(!(i%4)){
   if(groove)play(i%8?185:96,0,.11,id===6?.3:.17,i%8?'snare':'sine',43)
   if(id===6)play(84,0,.095,.24,'pearl')
   if(groove||i!==12)play(p+12+chord[note],0,s*(groove?2:4),.16,colors[id],undefined,.22)
 }
 if(!(i%2)){
   const lag=id===0&&i%4?.042:0
   play(p+chord[[0,2,3,1,4,1,3,2][i/2]],lag,s*3.7,.092,id===0?'tine':b%4===3?'silk':'glow',undefined,-.3)
   if(id===0||groove)play(60,lag,.045,.026,'cymbal')
 }
 if(!id){
   if(i===0||i===8)play(72,0,2,.023,'noise',undefined,-.5)
   if(rain&&i%2)play(78,0,.67,.062,'noise',undefined,Math.sin(tick)*.7)
   if(!rain&&b%4===1&&[9,11].includes(i))play(89,0,.11,.038,'sine',95,.65)
 }
}
export function cadence(id:number,win:boolean,play:Note){
 const tones=win?[0,4,7,12,16,19]:[7,12]
 tones.forEach((n,i)=>play(59+id+n,i*.09,win?.56:.24,win?.23:.14,colors[id],undefined,i%2?.28:-.28))
 if(win)for(const n of [0,4,7])play(47+id+n,.36,.93,.11,'glow')
}
export function rain(){
 try{return localStorage.getItem('quest.sky')==='雨'}catch{return false}
}
