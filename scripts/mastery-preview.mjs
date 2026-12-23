import fs from 'node:fs'
import {fresh,add,ledger,codes} from '../src/academy/mastery.ts'
import {lessons,blank,bookKey} from '../src/academy/training.ts'
import {localDay,shiftDay} from '../src/trends.ts'
import {split} from '../src/guided.ts'

const root='../Hangul-Quest-Mastery'
const sample=fresh()
for(let d=-6;d<=0;d++)for(const [i,key] of codes.slice(0,23).entries()){
  for(let j=0;j<4;j++){
    const ok=key==='j'?j<Math.floor((d+8)/3):j!==0||i%5!==0
    add(sample,{key,date:shiftDay(localDay(),d),guide:6,mode:'もくもく自習室',ok,first:j===1,
      ms:540-28*d+i,mix:ok?[]:['h'],topics:[],help:i%3===0})
  }
}
const book=blank()
book.ghost=Array.from({length:lessons(4,'j').reduce((n,p)=>n+split(p.ko).code.length,0)},(_,i)=>780*(i+1))
const prelude=`
const store=Object.create(null)
Object.defineProperties(store,{
 length:{get(){return Object.keys(this).length}},
 key:{value(i){return Object.keys(this)[i]??null}},
 getItem:{value(k){return this[k]??null}},
 setItem:{value(k,v){this[k]=String(v)}},
 removeItem:{value(k){delete this[k]}},
 clear:{value(){for(const k of Object.keys(this))delete this[k]}}
})
if(location.hash==='#weak')store.setItem('${ledger}',JSON.stringify(${JSON.stringify(sample)}))
if(location.hash==='#ghost')store.setItem('${bookKey}',JSON.stringify(${JSON.stringify(book)}))
Object.defineProperty(window,'localStorage',{value:store})
window.addEventListener('storage',e=>e.stopImmediatePropagation(),true)
document.title='魔法学校 · 一時試遊 / 再読込でリセット'
const menu=document.createElement("select")
menu.setAttribute("aria-label","試遊データ")
menu.style.cssText="position:fixed;left:6px;bottom:3px;background:#191133;color:#ffe299;border:1px solid gold;z-index:50;font-size:13px"
for(const [hash,label] of [['#new','初回'],['#weak','弱点あり'],['#ghost','ゴーストあり']])menu.add(new Option("試遊 · "+label,hash,false,location.hash===hash))
menu.onchange=()=>{location.hash=menu.value;location.reload()}
document.body.append(menu)
const syncMenu=()=>menu.hidden=!document.querySelector('.terminal')
new MutationObserver(syncMenu).observe(document.body,{childList:true,subtree:true})
syncMenu()
`
const html=fs.readFileSync(root+'.html','utf8')
const marker='<script type="module">'
if(!html.includes(marker))throw Error('Missing module')
fs.writeFileSync(root+'-Trial.html',html.replace(marker,()=>marker+prelude))
