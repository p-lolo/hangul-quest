import {useSyncExternalStore} from 'react'
import {jewels,looks,snapshot,subscribe} from './growth.ts'
export const useGrowth=()=>useSyncExternalStore(subscribe,snapshot)
export function Charm({id}:{id?:number}){
  const s=useGrowth()
  const n=id??s.jewel
  return n?<i className="charm" data-gem={n} title={jewels[n]}>{['','♦','✿','☽'][n]}</i>:null
}
export function Avatar({look,jewel}:{look?:number,jewel?:number}){
  const s=useGrowth()
  const n=look??s.look
  return <i className="avatar" data-look={n} aria-hidden="true" title={looks[n]} style={{backgroundPosition:n*100/3+'% 0'}}><Charm id={jewel}/></i>
}
