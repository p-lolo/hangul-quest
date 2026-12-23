import {route} from '../route.ts'
import {vocabulary} from '../vocabulary.ts'
import {airport,phrases} from '../travel.ts'
import {courses} from '../questions.ts'
import {stages} from '../lesson.ts'
import {sets} from '../words.ts'
import {lines,normalize} from './lines.ts'

type Material={ko:string,ja:string,id?:string}
export function inventory(school:Record<string,Material[]>={}){
 const entries:{key:string,source:string,original:string,ko:string,ja:string,spoken:string,exclude:string}[]=[]
 function add(source:string,items:Material[]){
   items.forEach(({ko,ja,id},i)=>{
     const spoken=normalize(ko)
     entries.push({key:source+'/'+(i+1),source,original:id??'',ko,ja,spoken,
       exclude:/^[가-힣 .,?!]+$/.test(spoken)&&/[가-힣]/.test(spoken)?'':'isolated-jamo-or-needs-reading'})
   })
 }
 add('vocabulary',vocabulary)
 add('travel',phrases)
 add('intro',airport.items)
 add('words',sets.flat())
 stages.forEach((s,i)=>add('basic/'+i,s.targets.map(t=>({ko:t.text,ja:''}))))
 courses.forEach(([,s],i)=>add('keys/'+i,[...s].map(ko=>({ko,ja:''}))))
 route.forEach((stage,i)=>{
   add('adventure/'+(i+1)+'/words',stage.words)
   add('adventure/'+(i+1)+'/lines',stage.lines)
 })
 for(const [k,items] of Object.entries(school))add('school/'+k,items)
 add('review',[lines.lesson,['국물','スープ'],['같이','一緒に'],['읽어요','読みます']].map(([ko,ja])=>({ko,ja})))
 return entries
}
