// Capture only the built-in first encounter in fresh browser contexts.
// The original build uses the same dependencies as the candidate.
import {chromium} from '@playwright/test'
import {preview} from 'vite'
import {resolve} from 'node:path'

const [base,output]=process.argv.slice(2)
if(!base||!output)throw Error('Pass the base checkout and a separate output folder')
const keys='rhdgkddurnjsdkssudgktpdyrkatkgkqslekgksrnrdp dugodgkfj dhkTdjdy'
const browser=await chromium.launch()
async function capture(root,name){
  const server=await preview({root,preview:{host:'127.0.0.1',port:4197,strictPort:true}})
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}})
    const button=name=>page.getByRole('button',{name}).first().click()
    async function shot(label,wait){
      await page.waitForTimeout(wait)
      await page.screenshot({path:resolve(output,name+'-'+label+'.jpg'),quality:91})
    }
    await page.goto('http://127.0.0.1:4197'+server.config.base)
    await button('旅行マップ')
    await page.evaluate(()=>document.fonts.ready)
    await shot('01-map',500)
    await page.reload()
    await button('アドベンチャー')
    if(await page.locator('.ticketModes').count())await button('冒険を続ける')
    await shot('02-word',500)
    for(const [i,key] of [...keys].entries()){
      await page.keyboard.press(key===' '?'Space':/[A-Z]/.test(key)?'Shift+Key'+key:key)
      if(i===1)await shot('03-cast',70)
      if(i===29)await shot('04-combo',180)
      if(i===31)await shot('05-impact',165)
      await page.waitForTimeout(65)
    }
    await page.locator('.trophy').waitFor({timeout:5000})
    await shot('06-result',2400)
    await page.close()
  }finally{await server.close()}
}
try{
  await capture(resolve(base),'before')
  await capture(process.cwd(),'after')
}finally{await browser.close()}
