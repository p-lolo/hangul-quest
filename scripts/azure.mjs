// Offline by default. The CLI supplies its own immutable list of fixed lessons.
import {setTimeout as delay} from 'node:timers/promises'
export const engine='azure-speech-rest-v1'
export const config={language:'ko-KR',voice:'SunHiNeural',rate:'-5%',pitch:'+0Hz',volume:'+0%',format:'mp3/24000/mono/48',engine,version:2}
const xml=s=>s.replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]))
export const ssml=text=>`<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="ko-KR"><voice name="ko-KR-SunHiNeural"><prosody rate="-5%" pitch="+0Hz" volume="+0%">${xml(text)}</prosody></voice></speak>`
export const chars=text=>[...text].length
export const retries=3
export function authorize(a,mode){
 const proof=v=>typeof v==='string'&&v.trim().length>0
 if(a.engine!==engine||a.batch!==true||a.store!==true||!proof(a.evidence)||!proof(a.region)||!/^[a-z][a-z0-9]{2,31}$/.test(a.region))throw Error('rights or region missing')
 if(mode==='release'){
   if(a.web!==true||a.download!==true)throw Error('distribution not approved')
   return
 }
 if(mode==='generate'&&a.sampleApproved!==true)throw Error('review sample first')
 if(!['sample','generate'].includes(mode)||a.spendApproved!==true||!proof(a.currency)||!/^[A-Z]{3}$/.test(a.currency)||
    !proof(a.priceDate)||!/^\d{4}-\d\d-\d\d$/.test(a.priceDate)||![a.perMillion,a.cap].every(n=>Number.isFinite(n)&&n>0))throw Error('budget approval missing')
}
export function reserve(a,ledger,text){
 const {region,currency,perMillion,priceDate}=a
 const scope=JSON.stringify([region,currency,perMillion,priceDate])
 if(ledger&&(ledger.scope!==scope||!Number.isSafeInteger(ledger.units)||ledger.units<0))throw Error('check spend ledger')
 const units=(ledger?.units??0)+chars(text)
 if(!Number.isSafeInteger(units)||units*perMillion/1e6>a.cap)throw Error('budget exhausted')
 return {scope,units}
}
export function renderer({region,key,allowed,charge,request=fetch,wait=delay,timeout=45000}){
 if(!key||!/^[a-z][a-z0-9]{2,31}$/.test(region))throw Error('missing Azure credentials')
 return async task=>{
   if(!allowed.has(task.key)||allowed.get(task.key)!==task.text)throw Error('unknown lesson')
   const body=ssml(task.text)
   for(let i=0;i<retries;i++){
     if(i)await wait(1000*2**i)
     charge(task.text)
     let response
     try{
       response=await request('https://'+region+'.tts.speech.microsoft.com/cognitiveservices/v1',{
         method:'POST',redirect:'error',body,signal:AbortSignal.timeout(timeout),
         headers:{'Ocp-Apim-Subscription-Key':key,'Content-Type':'application/ssml+xml',
          'User-Agent':'HangulQuest','X-Microsoft-OutputFormat':'audio-24khz-48kbitrate-mono-mp3'}
       })
       if(response.status===200)return Buffer.from(await response.arrayBuffer())
     }catch{continue} // Never echo transport errors or request headers.
     if(response.status!==429&&response.status<500)throw Error('speech rejected ('+response.status+')')
   }
   throw Error('speech retries exhausted')
 }
}

// Identical spelling can have different meanings across courses. Preserve every
// display text, but do not infer a unique listening gloss from the first row.
export function conflictingGlosses(refs){
 const first=new Map(),conflicts=new Set()
 for(const {spoken,ja,exclude} of refs){
   if(exclude||!ja.trim())continue
   if(first.has(spoken)&&first.get(spoken)!==ja.trim())conflicts.add(spoken)
   else first.set(spoken,ja.trim())
 }
 return conflicts
}
