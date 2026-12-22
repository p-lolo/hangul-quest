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
export function open(book:RecordBook,i:number):boolean{
  if(i<0 || i>=book.length) return false
  if(!i) return true
  if(!book[i-1] || !open(book,i-1)) return false
  const city=Math.floor(i/5)
  if(i%5===0) return earned(book,city-1)>=10
  if(i%5===4) return earned(book,city)-stars(book[i])>=8
  return true
}
export function cleared(book:RecordBook){
  return !!book[14] && open(book,14) && earned(book,2)>=10
}
export function advice(book:RecordBook,city:number){
  const first=city*5
  const boss=first+4
  if(!open(book,first)) return {index:first-1,message:'前の街でボスを倒して★10を集めよう'}
  for(let i=first;i<=boss;i++){
    if(!book[i] && open(book,i)) return {index:i,message:code(i)+'「'+route[i].name+'」をクリアしよう'}
  }
  const goal=!book[boss]?8:earned(book,city)<10?10:15
  const missing=goal-earned(book,city)
  const index=book.slice(first,boss+(goal===8?0:1)).reduce((best,b,j)=>
    stars(b)<stars(book[best])?first+j:best,first)
  return {index,message:missing?'あと★'+missing+'。'+code(index)+'で'+(stars(book[index])===1?90:97)+'%を目指そう':'★15 達成！'}
}
export function resume(book:RecordBook){
  for(let city=0;city<3;city++){
    if(!book[city*5+4] || earned(book,city)<10) return advice(book,city).index
  }
  const city=[0,1,2].find(c=>earned(book,c)<15)
  if(city!==undefined) return advice(book,city).index
  const uncrowned=book.findIndex(b=>!b?.crown)
  return uncrowned<0?14:uncrowned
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
    for(const [i,b] of data.best.slice(0,15).entries()){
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
    localStorage.setItem(storage,JSON.stringify({version:1,best:book,resume:resume(book)}))
    return true
  } catch {return false}
}
