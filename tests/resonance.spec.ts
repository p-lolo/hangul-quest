import {test,expect} from '@playwright/test'

test('speech settings migrate without MP3 startup requests or deck uploads',async({page})=>{
 const voices:string[]=[]
 page.on('request',r=>{if(r.url().includes('/voice/')||r.url().endsWith('.mp3'))voices.push(r.url())})
 await page.goto('./')
 await page.evaluate(()=>localStorage.setItem('quest.options.v1',JSON.stringify({master:68,muted:true})))
 await page.reload()
 await page.locator('.switches').getByRole('button',{name:/設定/}).first().click()
 const settings=page.locator('.options')
 await expect(settings.getByLabel('教材音量',{exact:true})).toHaveValue('80')
 await settings.getByLabel('教材の再生速度').selectOption('3')
 await settings.locator('summary').first().click()
 await settings.locator('input[type=file]').setInputFiles({name:'empty.zip',mimeType:'application/zip',buffer:Buffer.from('not audio')})
 await expect(settings.locator('.pack [role=status]')).toContainText('専用ZIP')
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('quest.options.v1')!))).toMatchObject({speed:3,master:68,muted:true})
 expect(voices).toEqual([])
})
