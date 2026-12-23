import fs from 'node:fs'
import {fresh} from '../src/growth.ts'
const integrated=process.argv[2]==='Integration'
const stars=integrated||process.argv[2]==='Collection'
const root='../Hangul-Quest-'+(integrated?'Integration':stars?'Collection':'Chronicle')
const trial={...fresh(),tickets:6,xp:178,last:18,curated:true,owned:[0,3],pin:[8,10,15,17],shelf:[10,17]}
if(stars){
  const {prizes}=await import('../src/collection.ts')
  const missing=['csb-wear-18','csb-wear-03','csb-wear-16','csb-head-01','csb-pet-08','csb-fx-12','csb-room-14','csb-room-04']
  trial.collection={
    owned:prizes.map(i=>i.id).filter(id=>!missing.includes(id)),
    equipped:{wear:'csb-wear-11',head:'csb-head-11',pet:'csb-pet-04',fx:'csb-fx-02',room:'csb-room-01'}
  }
  trial.tickets=12
}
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
store.setItem('quest.journey.v1',JSON.stringify({version:1,best:Array(90).fill({right:97,total:100,crown:false})}))
store.setItem('quest.chronicle.v1',JSON.stringify(${JSON.stringify(trial)}))
Object.defineProperty(window,'localStorage',{value:store})
window.addEventListener('storage',e=>e.stopImmediatePropagation(),true)
document.title='${integrated?'統合版':stars?'星月のコレクション':'Chronicle'} 一時試遊・再読込でリセット'
`
const html=fs.readFileSync(root+'.html','utf8')
const marker='<script type="module">'
if(!html.includes(marker))throw Error('Missing module')
fs.writeFileSync(root+'-Trial.html',html.replace(marker,()=>marker+prelude).replace('韓国魔法鉄道','一時試遊・釜山'))
