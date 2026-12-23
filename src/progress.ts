import type {Guided} from './guided.ts'
import {code,route} from './route.ts'

type Best={right:number,total:number,crown:boolean}
export type RecordBook=(Best|null)[]
export const storage='quest.journey.v1'
export const blank=():RecordBook=>route.map(()=>null)

export function stars(b:Best|null){
  if(!b) return 0
  return b.right*100>=97*b.total?3:b.right*100>=90*b.total?2:1
}
export function percent(b:Best){
  return (Math.floor(10000*b.right/b.total)/100).toFixed(2)+'%'
}
export function grade(run:Guided):Best|null{
  if(!run.done || !run.total || run.hp!==0) return null
  return {right:run.total-run.failedPositions,total:run.total,crown:!run.usedHint && !run.failedPositions}
}
export function earned(book:RecordBook,city:number){
  return book.slice(city*5,city*5+5).reduce((s,b)=>s+stars(b),0)
}
// Stable numeric city IDs in the save. Only the declared edges unlock a city.
export const lines=[
  {name:'旅の始まり',stops:[0,1,2]},
  {name:'ソウル観光',stops:[3,4,5,6,7,8]},
  {name:'韓国生活',stops:[9,11,12,13,14]},
  {name:'地方遠征',stops:[10,15,16,17,18,19]}
]
export const itinerary=lines.flatMap(line=>line.stops)
export const lineOf=(city:number)=>lines.findIndex(line=>line.stops.includes(city))
export function previous(city:number){
  const stops=lines[lineOf(city)]?.stops
  return stops?.[stops.indexOf(city)-1]??2
}
export function open(book:RecordBook,i:number):boolean{
  if(!Number.isInteger(i)||i<0||i>=book.length)return false
  if(i===0)return true
  const city=Math.floor(i/5)
  if(i%5===0)return arrived(book,previous(city))
  if(!book[i-1]||!open(book,i-1))return false
  return i%5!==4||earned(book,city)-stars(book[i])>=8
}
export function arrived(book:RecordBook,city:number):boolean{
  const boss=city*5+4
  return !!book[boss]&&open(book,boss)&&earned(book,city)>=10
}
export const finishedLine=(book:RecordBook,line:number)=>arrived(book,lines[line].stops.at(-1)!)
export const allClear=(book:RecordBook)=>lines.every((_,n)=>finishedLine(book,n))
export function cleared(book:RecordBook){
  return finishedLine(book,0)
}
export function advice(book:RecordBook,city:number){
  const first=city*5
  const boss=first+4
  if(!open(book,first)) return {index:previous(city)*5+4,message:'前の街でボスを倒して★10を集めよう'}
  for(let i=first;i<=boss;i++){
    if(!book[i] && open(book,i)) return {index:i,message:code(i)+'「'+route[i].name+'」をクリアしよう'}
  }
  const goal=!book[boss]?8:earned(book,city)<10?10:15
  const missing=goal-earned(book,city)
  const index=book.slice(first,boss+(goal===8?0:1)).reduce((best,b,j)=>
    stars(b)<stars(book[best])?first+j:best,first)
  return {index,message:missing?'あと★'+missing+'。'+code(index)+'で'+(stars(book[index])===1?90:97)+'%を目指そう':'★15 達成！'}
}
export function resume(book:RecordBook,line=0){
  const stops=lines[line].stops
  for(const city of stops)if(!arrived(book,city))return advice(book,city).index
  const city=stops.find(c=>earned(book,c)<15)
  if(city!==undefined)return advice(book,city).index
  return stops.flatMap(c=>[0,1,2,3,4].map(j=>c*5+j)).find(i=>!book[i]?.crown)??stops.at(-1)!*5+4
}
export function update(book:RecordBook,i:number,score:Best|null){
  if(!score || !open(book,i)) return book
  const old=book[i]
  const next=book.slice()
  next[i]=old && old.right*score.total>=score.right*old.total
    ? {...old,crown:old.crown||score.crown}:score
  return next
}

export function loadBook(){
  const book=blank()
  try{
    const data=JSON.parse(localStorage.getItem(storage)??'null')
    if(data?.version!==1 || !Array.isArray(data.best)) return book
    for(const [i,b] of data.best.slice(0,route.length).entries()){
      if(!b || !open(book,i)) continue
      const {right,total,crown}=b
      if(Number.isInteger(right) && Number.isInteger(total) && right>=0 && total>0 && total<=10000 && right<=total)
        book[i]={right,total,crown:crown===true && right===total}
    }
  } catch { /* 初回と同じ状態から継続 */ }
  return book
}
export function persist(book:RecordBook){
  try{
    const raw=localStorage.getItem(storage)
    const existing=loadBook()
    if(raw){
      const old=JSON.parse(raw)
      if(old?.version!==1||!Array.isArray(old.best)||old.best.length>route.length)return false
      if(old.best.some((b:unknown,i:number)=>b!==null&&!existing[i]))return false
    }
    const best=mergeBook(book,existing)
    localStorage.setItem(storage,JSON.stringify({version:1,best,resume:resume(best)}))
    return true
  } catch {return false}
}

// A stale tab can finish a different branch. Preserve the union of both bests.
export function mergeBook(book:RecordBook,other:RecordBook){
  return other.reduce((current,score,i)=>score?update(current,i,score):current,book)
}
