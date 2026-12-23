import {cities} from './route.ts'
const files=import.meta.glob('./voyage/*.webp',{eager:true,query:'?url',import:'default'}) as Record<string,string>
const assets=(prefix:string)=>Array.from({length:cities.length},(_,i)=>files['./voyage/'+prefix+i+'.webp'])
export const postcards=assets('card')
export const panoramas=assets('view')
export const maps=assets('map')
export const bosses=assets('boss')
export const hub=files['./voyage/fork.webp']
export function prepare(city:number){
  return Promise.all([panoramas[city],bosses[city]].filter(Boolean).map(src=>{
    const img=new Image()
    img.src=src
    return img.decode()
  }))
}
