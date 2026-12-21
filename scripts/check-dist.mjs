import {readdirSync,readFileSync} from 'node:fs'
for(const path of readdirSync('dist',{recursive:true,withFileTypes:true})){
  if(path.isDirectory())continue
  if(!/^(index\.html|[\w-]+\.(js|css))$/.test(path.name))throw Error('Unexpected build asset')
  const content=readFileSync(path.parentPath+'/'+path.name,'utf8')
  if(/ANKINIZE_API_KEY|HQ_PRIVATE_CANARY|BEGIN [A-Z ]*PRIVATE KEY|github_pat_|ghp_|ankinize\.com\/api/i.test(content))
    throw Error('Private marker in build')
}
