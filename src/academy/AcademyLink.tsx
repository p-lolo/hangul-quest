import {useState,type ReactNode} from 'react'
import {createPortal} from 'react-dom'
import type {Entry,Academy} from './Academy.tsx'

// Load exercises only on demand. The trigger remains usable after a network failure.
export function AcademyLink({entry='map',children,className}:{entry?:Entry,children:ReactNode,className?:string}){
 const [hall,set]=useState<typeof Academy>()
 const [status,show]=useState<'idle'|'loading'|'retry'>('idle')
 async function enter(){
   if(status==='loading')return
   show('loading')
   try{
     const {Academy}=await import('./Academy.tsx')
     set(()=>Academy)
     show('idle')
   }catch{show('retry')}
 }
 const Hall=hall
 return <><button className={className} onClick={enter} aria-haspopup="dialog" aria-busy={status==='loading'}>
   {children}{status==='loading'?' …':status==='retry'?' 再試行':''}
 </button>
 {Hall&&createPortal(<Hall entry={entry} exit={()=>set(undefined)}/>,document.body)}</>
}
