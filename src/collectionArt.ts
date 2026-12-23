import type {CSSProperties} from 'react'
import {item,type Pose,type Gear,type Item} from './collection.ts'

const images=import.meta.glob<string>('./collection/csb-*.webp',{eager:true,query:'?url',import:'default'})
export const art=(id:string,part:string)=>images['./collection/'+id+'-'+part+'.webp']
export const paint=(id:string,part:string)=>'url("'+art(id,part)+'")'
export function sceneFor(wear?:string){
  const id=item(wear)?.illustration
  return item(id==='portrait'?wear:id)
}
export function colorFor(id:string){
  return ({'csb-cut-01':'#ffadc5','csb-cut-03':'#82ffff','csb-cut-04':'#ffda74','csb-cut-06':'#a7dbff'} as Record<string,string>)[id]??'#fbe2a1'
}
export function placement(i:Item):CSSProperties{
  const [x,y,h]=i.position!
  return {left:x*100+'%',top:y*100+'%',height:h*100+'%'}
}
// The original hats are part of the sprite. Anchor ornaments at the brim;
// use the studio's individual hair measurements for the new sprites.
export function hair(gear:Gear,pose:Pose,look:number):CSSProperties|undefined{
  const accessory=item(gear.head)
  if(!accessory)return
  const standing=pose==='stand',w=standing?384:418,h=standing?512:418
  const [x,y,d]=item(gear.wear)?.mounts?.[pose]??(standing?[192,look===3?115:98,198]:
    [pose==='idle'?210:pose==='attack'?179:194,look===3?93:80,160])
  const [dx,dy,mw,mh]=accessory.mount!,[a,b]=accessory.size!
  const ratio=Math.min(d*mw/a,d*mh/b,(y+dy*d-4)/b)
  return {left:(x+dx*d-a*ratio/2)/w*100+'%',top:(y+dy*d-b*ratio)/h*100+'%',width:a*ratio/w*100+'%'}
}
