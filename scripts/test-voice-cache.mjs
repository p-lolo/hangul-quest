// Local CLI regression, requires Node 24 + FFmpeg. Isolated cwd and fully mocked transport.
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,copyFileSync,unlinkSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {engine} from './azure.mjs'

const cwd=mkdtempSync(join(tmpdir(),'quest-audio-test-'))
try{
 const dir=join(cwd,'private/resonance/')
 mkdirSync(dir,{recursive:true})
 mkdirSync(join(cwd,'src/resonance'),{recursive:true})
 mkdirSync(join(cwd,'src/academy'))
 writeFileSync(join(cwd,'src/academy/training.ts'),'')
 copyFileSync('src/resonance/pack.ts',join(cwd,'src/resonance/pack.ts'))
 writeFileSync(dir+'rights.json',JSON.stringify({batch:true,store:true,evidence:'offline mock',engine,region:'mock',spendApproved:true,perMillion:1,cap:1,currency:'USD',priceDate:'2026-12-23',sampleApproved:true}))
 writeFileSync(join(cwd,'mock.mjs'),`
 import fs from 'node:fs'
 let n=0
 globalThis.fetch=async()=>{
   fs.appendFileSync('calls','x')
   if(n++>=Number(process.env.RESPONSES))return new Response('',{status:401})
   return new Response(fs.readFileSync('fixture.mp3'))
 }`)
 const run=(mode,n,success=true)=>{
   writeFileSync(join(cwd,'calls'),'')
   const result=spawnSync(process.execPath,['--import','./mock.mjs','--experimental-transform-types',resolve('scripts/voices.mjs'),mode],{cwd,env:{PATH:process.env.PATH,AZURE_SPEECH_KEY:'fake',RESPONSES:String(n)}})
   assert.equal(result.status,success?0:1,String(result.stderr))
   if(mode==='generate')assert.match(String(result.stderr),/rejected \(401\)/)
   const calls=readFileSync(join(cwd,'calls')).length
   assert.equal(calls,n+(mode==='generate'?1:0))
   console.log({mode,success,calls})
 }
 const audio=spawnSync('ffmpeg',['-v','error','-f','lavfi','-i','sine=frequency=800:duration=1.5','-af','afade=in:d=0.1,afade=out:st=1.35:d=0.1','-ar','24000','-ac','1','-b:a','48k','fixture.mp3'],{cwd})
 assert.equal(audio.status,0)
 run('sample',1)
 const [row]=JSON.parse(readFileSync(dir+'sample.json'))
 const mp3=dir+row.key+'.mp3'
 run('sample',0)
 writeFileSync(mp3,'broken')
 run('sample',1)
 unlinkSync(mp3)
 run('sample',1)
 writeFileSync(dir+'reviews.json',JSON.stringify({[row.key]:{...row,pronunciation:true}}))
 run('generate',1,false)
 run('generate',0,false)
 run('inspect',0,false)
 const checked=JSON.parse(readFileSync(dir+'status.json'))
 assert.equal(checked.length,1077)
 assert.equal(checked.filter(t=>t.reason==='same-file-different-text').length,2)
 run('release',0,false)
}finally{rmSync(cwd,{recursive:true,force:true})}
