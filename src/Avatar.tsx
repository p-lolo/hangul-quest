import {useSyncExternalStore} from 'react'
import {jewels,looks,snapshot,subscribe} from './growth.ts'
import {item,type Gear,type Pose} from './collection.ts'
import {art,hair,paint,placement} from './collectionArt.ts'
export const useGrowth=()=>useSyncExternalStore(subscribe,snapshot)
export function Charm({id}:{id?:number}){
  const s=useGrowth()
  const n=id??s.jewel
  return n?<i className="charm" data-gem={n} title={jewels[n]}>{['','♦','✿','☽'][n]}</i>:null
}
export function Hat({gear,pose,look}:{gear:Gear,pose:Pose,look:number}){
  return gear.head?<img className="headpiece" src={art(gear.head,'part')} alt="" style={hair(gear,pose,look)}/>:null
}
export function Avatar({look,jewel,gear}:{look?:number,jewel?:number,gear?:Gear}){
  const s=useGrowth()
  const n=look??s.look
  const outfit=gear??(look===undefined?s.collection?.equipped:undefined)??{}
  const wear=outfit.wear
  return <i className="avatar" data-look={n} data-wear={wear} aria-hidden="true" title={item(wear)?.name??looks[n]}
    style={wear?{background:paint(wear,'stand')+' center/contain no-repeat'}:{backgroundPosition:n*100/3+'% 0'}}>
    <Hat gear={outfit} pose="stand" look={n}/><Charm id={jewel}/>
  </i>
}
export function Companion({className}:{className:string}){
  const id=useGrowth().collection?.equipped.pet
  return <i className={className} data-pet={id} style={id?{background:paint(id,'friend')+' center/contain no-repeat'}:undefined}/>
}
export function Furniture({id}:{id?:string}){
  const i=item(id)
  return i?<img alt={i.name} className="furniture" data-room={id} style={placement(i)} src={art(i.id,'item')}/>:null
}
