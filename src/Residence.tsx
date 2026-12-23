import {lazy,Suspense,useLayoutEffect,useState} from 'react'
import {useGrowth} from './Avatar.tsx'
import {level} from './growth.ts'
import type {Door} from './RoomLinks.tsx'

const Room=lazy(()=>import('./Chronicle.tsx'))

export function Residence(){
  const [door,set]=useState<Door>()
  const s=useGrowth()
  useLayoutEffect(()=>{
    function visit(e:Event){set(current=>current??(e as CustomEvent<Door>).detail)}
    window.addEventListener('quest-room',visit)
    return ()=>window.removeEventListener('quest-room',visit)
  },[])
  useLayoutEffect(()=>{document.documentElement.dataset.magic=String(Math.min(3,level(s.xp)))},[s])
  if(!door)return null
  return <Suspense fallback={<div role="status">マイルームへ…</div>}><Room door={door} close={()=>{
    set(undefined)
    requestAnimationFrame(()=>door.source.isConnected&&door.source.focus({preventScroll:true}))
  }}/></Suspense>
}

