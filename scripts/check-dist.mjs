import {readdirSync,readFileSync} from 'node:fs'
for(const path of readdirSync('dist',{recursive:true,withFileTypes:true})){
  if(path.isDirectory())continue
  const image=path.parentPath==='dist/assets' && /^(nightAtlas|nightStages|folio|dokkaebi|magic|mimic|hero|cosmetic-slime|gate-golem)-[\w-]+\.png$/.test(path.name)
  const card=path.parentPath==='dist/assets' && /^(campus|desk|teacher|halls|stages|mirror|csb-(?:wear|head|room|pet|fx|cut)-[0-9]{2}-(?:stand|idle|attack|jump|icon|part|item|friend|motion|still|portrait|trail)|room|looks|costumes|fork|(?:view|boss|card|map)[0-9]+|trainLogo|[12]0[AB]|30[ABR])-[\w-]+\.webp$/.test(path.name)
  const font=path.parentPath==='dist/assets' && /^(Hangul|Rounded)-[\w-]+\.woff2$/.test(path.name)
  if(!card && !font && !image && !/^(index\.html|[\w-]+\.(js|css))$/.test(path.name))throw Error('Unexpected build asset')
  const content=readFileSync(path.parentPath+'/'+path.name,'utf8')
  if(/ANKINIZE_API_KEY|HQ_PRIVATE_CANARY|BEGIN [A-Z ]*PRIVATE KEY|github_pat_|ghp_|ankinize\.com\/api/i.test(content))
    throw Error('Private marker in build')
}
