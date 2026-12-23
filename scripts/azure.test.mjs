import {test} from 'node:test'
import assert from 'node:assert/strict'
import {conflictingGlosses,engine,authorize,renderer,reserve,ssml} from './azure.mjs'
const a={engine,region:'koreacentral',batch:true,store:true,evidence:'test only',currency:'USD',perMillion:1,priceDate:'2026-12-23',cap:0.000004,spendApproved:true}
const lesson={key:'id',text:'같이'}
function mock(request,timeout){
 const calls=[]
 const speak=renderer({region:a.region,key:'fake',allowed:new Map([['id',lesson.text]]),charge:t=>calls.push(t),request,wait:async()=>{},timeout})
 return {calls,speak}
}
test('requires independent budget, sample and distribution approvals',()=>{
 for(const field of ['batch','store','spendApproved','priceDate','perMillion','cap','currency','region','evidence','engine']){
   assert.throws(()=>authorize({...a,[field]:null},'sample'))
 }
 assert.throws(()=>authorize({...a,region:'elsewhere.example'},'sample'))
 assert.throws(()=>authorize(a,'generate'))
 for(const flags of [{web:true},{download:true},{web:true,download:'true'}])assert.throws(()=>authorize({...a,...flags},'release'))
 authorize({...a,sampleApproved:true},'generate')
 const first=reserve(a,null,lesson.text)
 assert.throws(()=>reserve({...a,currency:'EUR'},first,lesson.text))
 assert.throws(()=>reserve(a,reserve(a,first,lesson.text),lesson.text))
})
test('allowlist, XML, fixed REST format and redirects',async()=>{
 assert.match(ssml('a<&>'),/a&lt;&amp;&gt;/)
 let seen
 const {speak,calls}=mock(async(url,options)=>{seen={url,...options};return new Response('ok')})
 await assert.rejects(speak({...lesson,text:'other'}))
 assert.equal((await speak(lesson)).toString(),'ok')
 assert.equal(calls.length,1)
 assert.equal(seen.url,'https://koreacentral.tts.speech.microsoft.com/cognitiveservices/v1')
 assert.equal(seen.redirect,'error')
 assert.equal(seen.headers['X-Microsoft-OutputFormat'],'audio-24khz-48kbitrate-mono-mp3')
 assert.match(seen.body,/ko-KR-SunHiNeural.*rate="-5%" pitch="\+0Hz" volume="\+0%">같이/)
})
test('auth stops immediately and transient errors reserve each attempt',async()=>{
 for(const status of [401,403,429,500]){
   const {speak,calls}=mock(async()=>new Response('',{status}))
   await assert.rejects(speak(lesson))
   assert.equal(calls.length,status<429?1:3)
 }
 let count=0
 const {speak}=mock(async()=>new Response('',{status:++count===1?429:200}))
 await speak(lesson)
 assert.equal(count,2)
})
test('timeout aborts, without echoing errors',async()=>{
 const keep=setTimeout(()=>{},5000)
 try{
   const {speak,calls}=mock((_,o)=>new Promise((_,reject)=>o.signal.addEventListener('abort',()=>reject(Error('private')))),5)
   await assert.rejects(speak(lesson),{message:'speech retries exhausted'})
   assert.equal(calls.length,3)
 }finally{clearTimeout(keep)}
})

test('one recording does not imply one safe listening gloss',()=>{
 const refs=[['쓰다','書く'],['쓰다','かぶる'],['같이','一緒に'],['같이',''],['같이','一緒に']].map(([spoken,ja])=>({spoken,ja}))
 assert.deepEqual([...conflictingGlosses(refs)],['쓰다'])
})
