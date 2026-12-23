import {catalog} from './catalog.ts'
import type {Growth} from './growth.ts'

export const groups={wear:'衣装',head:'髪飾り',pet:'相棒',fx:'魔法',room:'家具'}
export type Slot=keyof typeof groups
export type Gear=Partial<Record<Slot,string>>
export type Collection={owned:string[],equipped:Gear}
export type Pose='stand'|'idle'|'attack'|'jump'
export type Item={
  id:string,name:string,group:Slot|'cut',rarity:'R'|'SR'|'SSR'|'UR',design:string,
  illustration?:string,mounts?:Record<Pose,readonly number[]>,mount?:readonly number[],
  size?:readonly number[],position?:readonly number[]
}
const items:readonly Item[]=catalog
const index=new Map(items.map(i=>[i.id,i]))
export const item=(id?:string)=>id?index.get(id):undefined
export const prizes=items.filter(i=>i.group!=='cut')
export function validCollection(c:Collection){
  return c?.constructor===Object&&Array.isArray(c.owned)&&new Set(c.owned).size===c.owned.length&&
    c.owned.every(id=>item(id)&&item(id)?.group!=='cut')&&c.equipped?.constructor===Object&&
    Object.entries(c.equipped).every(([k,v])=>Object.hasOwn(groups,k)&&c.owned.includes(v)&&item(v)?.group===k)
}

const weights={R:55,SR:27,SSR:13,UR:5}
export function chances(ranks:readonly Item['rarity'][],taken:(n:number)=>boolean){
  const remaining={R:0,SR:0,SSR:0,UR:0}
  ranks.forEach((r,i)=>{if(!taken(i))remaining[r]++})
  const total=Object.keys(weights).reduce((sum,k)=>{
    const rank=k as Item['rarity']
    return sum+(remaining[rank]?weights[rank]:0)
  },0)
  return ranks.map((r,i)=>taken(i)?0:weights[r]/remaining[r]/total)
}
export function starOdds(s:Growth){
  const owned=new Set(s.collection?.owned)
  return chances(prizes.map(i=>i.rarity),n=>owned.has(prizes[n].id))
}
export function drawStar(s:Growth,roll:number){
  if(!s.tickets||!(roll>=0&&roll<1))return
  let sum=0,last=-1
  for(const [i,p] of starOdds(s).entries()){
    if(!p)continue
    last=i
    if((sum+=p)>roll)break
  }
  if(last<0)return
  const prize=prizes[last]
  s.collection??={owned:[],equipped:{}}
  s.collection.owned.push(prize.id)
  s.tickets--
  return prize
}
export function equip(s:Growth,id:string){
  const prize=item(id)
  if(!prize||prize.group==='cut'||!s.collection?.owned.includes(id))return false
  s.collection.equipped[prize.group]=id
  return true
}
