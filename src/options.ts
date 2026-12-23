export const tracks=['おまかせ','旅立ちのホーム','空色の切符','最終列車','午後のカフェ','なし']
export const choices={
  speed:['0.75倍','1.0倍','1.1倍','1.25倍'],bgm:tracks, key:['魔法','静かなキー音','なし'],size:['小','標準','大','特大'],
  effects:['標準','軽減','なし'],finger:['入門のみ','表示','非表示']
}
export const volumes={master:'マスター',music:'音楽',effectsVolume:'効果音',keys:'打鍵音'}
export const defaults={
  master:70,music:30,effectsVolume:70,keys:40,muted:true,
  speech:80,character:88,speed:1,autoStudy:true,autoBattle:false,onCorrect:false,
  bgm:0,key:0,size:1,effects:0,finger:0,translation:true,motion:true,shake:false
}
export type Options=typeof defaults
export const optionsKey='quest.options.v1'
export function validate(raw:unknown){
  const prefs={...defaults}
  if(!raw || typeof raw!=='object')return prefs
  for(const [key,value] of Object.entries(raw)){
    if(!Object.hasOwn(prefs,key)) continue
    const max=choices[key as keyof typeof choices]?.length-1
    if(typeof defaults[key as keyof Options]==='boolean'?typeof value==='boolean':
      Number.isInteger(value) && value>=0 && value<=(Number.isNaN(max)?100:max))
      Object.assign(prefs,{[key]:value})
  }
  return prefs
}
export function loadOptions(){
  try{return validate(JSON.parse(localStorage.getItem(optionsKey)??'null'))}
  catch{return {...defaults}}
}
