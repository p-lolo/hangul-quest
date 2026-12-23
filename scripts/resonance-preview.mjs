import fs from 'node:fs'
const root='../Hangul-Quest-Resonance'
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
Object.defineProperty(window,'localStorage',{value:store})
window.addEventListener('storage',e=>e.stopImmediatePropagation(),true)
document.title='Resonance 一時試遊・再読込でリセット'
`
const html=fs.readFileSync(root+'.html','utf8')
const marker='<script type="module">'
if(!html.includes(marker))throw Error('Missing module')
fs.writeFileSync(root+'-Trial.html',html.replace(marker,()=>marker+prelude).replace('韓国魔法鉄道','試遊版・一時保存'))
