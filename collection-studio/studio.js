'use strict'
const $=q=>document.querySelector(q)
const groups={wear:'衣装',head:'髪飾り',fx:'魔法',room:'家具',pet:'相棒',cut:'奥義'}
const all=g=>studio.items.filter(i=>i.group===g)
const find=id=>studio.items.find(i=>i.id===id)
const path=file=>window.embedded?.[file] || 'web/'+file
const src=(i,key)=>path(i.files[key].path)
const list=$('#list'), actors=$('#actors'), scene=$('#scene')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const reduce=$('#reduce')
reduce.checked=reduced.matches
// The sound switch is local to this visit. A blocked audio device must never block fitting.
const sound=$('#sound')
let audio,voice
function chime(){
  if(!sound.checked)return
  try{
    audio??=new AudioContext()
    if(audio.state==='suspended')audio.resume().catch(()=>{sound.checked=false})
    voice?.disconnect()
    voice=audio.createGain()
    voice.connect(audio.destination)
    const start=audio.currentTime
    for(const [offset,hz,level] of [[0,784,.055],[.056,1174.66,.035],[.09,1568,.014]]){
      const tone=audio.createOscillator(),volume=audio.createGain()
      const t=start+offset
      tone.frequency.value=hz
      volume.gain.setValueAtTime(0,t)
      volume.gain.linearRampToValueAtTime(level,t+.009)
      volume.gain.exponentialRampToValueAtTime(.0001,t+.25)
      tone.connect(volume).connect(voice)
      tone.start(t)
      tone.stop(t+.26)
    }
  }catch{sound.checked=false}
}
sound.onchange=()=>{if(sound.checked)chime();else voice?.disconnect()}
let lastPet=all('pet')[0]
const equip={wear:all('wear')[0],head:null,fx:null,pet:all('pet')[0]}
let tab='wear', current=equip.wear, pose='stand', night=true, mode='fit', study=false
let visible=[],timers=[], hidden=false, special=false
function button(text,fn,container,active){
  const b=document.createElement('button')
  b.textContent=text
  b.onclick=fn
  if(active!==undefined)b.setAttribute('aria-pressed',active)
  container.append(b)
  return b
}
function pic(item,key,holder,cls='layer'){
  const image=new Image()
  image.alt=''
  image.className=cls
  image.src=src(item,key)
  holder.append(image)
  return image
}
function div(cls,parent=actors){
  const node=document.createElement('div')
  node.className=cls
  parent.append(node)
  return node
}
function after(delay,fn){timers.push(setTimeout(fn,delay))}
function syncCards(){
  for(const card of list.children)card.setAttribute('aria-pressed',!hidden&&card.id===current.id)
}
function showPreview(){
  if(matchMedia('(max-width:950px)').matches){
    $('#play').scrollIntoView({block:'nearest',behavior:'instant'})
  }
  scene.scrollIntoView({block:'nearest',behavior:'instant'})
}
function choose(i,scroll=false){
  current=i

  hidden=false
  special=false
  if(i.group in equip&&equip[i.group]!==i){
    equip[i.group]=i
    chime()
  }
  if(tab==='pet')lastPet=i
  if(tab==='wear')pose='stand'
  if(tab==='room'&&!i.slots.study)study=false
  if(scroll)list.scrollTop=$('#'+i.id).offsetTop-list.offsetTop-12
  $('#name').textContent=i.name
  $('#code').textContent=i.id
  $('#rank').textContent=$('#rank').dataset.rank=i.rarity
  $('#design').textContent=[i.series,i.design,i.reward].join('　·　')
  draw()
}
function filter(){
  const series=$('#series').value, rank=$('#rarity').value
  visible=all(tab).filter(i=>(!series||i.series===series)&&(!rank||i.rarity===rank))
  $('#count').textContent=visible.length+' 点'
  list.replaceChildren()
  for(const i of visible){
    const b=button('',()=>{choose(i);showPreview()},list,false)
    b.className='item'
    b.id=i.id
    b.title=i.name+'　'+i.id
    const thumb=pic(i,'icon',b,'thumb')
    thumb.loading='lazy'
    const text=document.createElement('span')
    text.textContent=i.name
    const rank=document.createElement('b')
    rank.dataset.rank=rank.textContent=i.rarity
    b.append(rank,text)
  }
  for(const b of document.querySelectorAll('.controls button'))b.disabled=!visible.length
  if(!visible.length){
    list.textContent='該当なし'
    $('#code').textContent=$('#rank').textContent=''
    $('#name').textContent='条件に合う素材はありません'
    $('#design').textContent='系統またはレア度を変更してください'
    actors.replaceChildren()
    $('#actions').replaceChildren()
    timers.forEach(clearTimeout)
    return
  }
  // Browsing a cut-in previews its own illustration without equipping the matching outfit.
  const preferred=tab==='cut'?find(equip.wear.cut):equip[tab]
  choose(visible.includes(preferred)?preferred:visible[0],true)
}
function change(g){
  if(g==='pet'||g==='fx')pose='stand'
  tab=g
  $('#title').textContent=groups[g]
  for(const b of $('nav').children)b.setAttribute('aria-pressed',b.dataset.group===g)
  $('#series').replaceChildren(new Option('全系統',''))
  for(const value of new Set(all(g).map(i=>i.series)))$('#series').add(new Option(value,value))
  $('#series').hidden=$('#series').options.length===2
  $('#rarity').value=''
  mode='fit'
  filter()
}
function effect(i){
  const el=div('aura')
  const motion=!reduce.checked
  el.style.backgroundImage='url("'+src(i,motion?'motion':'still')+'")'
  if(!motion){el.style.backgroundSize='contain';return}
  let duration=0
  i.files.motion.ms.forEach((ms,n)=>{
    after(duration,()=>{
      el.dataset.frame=n
      el.style.backgroundPosition=(n%3*50)+'% '+(n<3?0:100)+'%'
    })
    duration+=ms
  })
  after(duration,()=>{
    if(tab==='fx'&&mode!=='fit'){
      el.style.backgroundImage='url("'+src(i,'still')+'")'
      el.style.backgroundSize='contain'
      el.style.backgroundPosition='center'
      delete el.dataset.frame
    }else el.remove()
  })
}
function model(pose,parent){
  const {wear,head}=equip
  const el=div(parent?'roomHero':'sprite'+(pose==='stand'?'':' battle'),parent)
  const [w,h]=wear.files[pose].size
  pic(wear,pose+'-body',el)
  pic(wear,pose+'-base',el)
  if(head){
    const [x,y,d]=wear.mounts[pose]
    const [dx,dy,mw,mh]=head.mount
    const [a,b]=head.files.part.size
    const size=Math.min(d*mw/a,d*mh/b,(y+dy*d-head.paddingTop)/b)
    const acc=pic(head,'part',el,'ornament')
    Object.assign(acc.style,{left:(x+dx*d-a*size/2)/w*100+'%',top:(y+dy*d-b*size)/h*100+'%',width:a*size/w*100+'%'})
  }
}
function hero(){
  const {wear,pet,fx}=equip
  const active=fx || (wear.effect && tab==='wear'?find(wear.effect):null)
  if(active)effect(active)
  model(pose)
  if(pet)pic(pet,'friend',actors,'pet')
}
function furnish(){
  const where=study?'study':'attic'
  const panel=div('roomPanel')
  const bg=new Image()
  bg.src=path(studio.scenes[where])
  bg.className='layer'
  bg.alt=study?'自習室':'マイルーム'
  bg.style.filter=night?'brightness(.72) saturate(1.1)':'brightness(1.18)'
  panel.append(bg)
  if(!study)model('stand',panel)
  if(hidden)return
  const [x,y,h]=current.slots[where]
  const obj=pic(current,'item',panel,'obj')
  Object.assign(obj.style,{left:x*100+'%',top:y*100+'%',height:h*100+'%'})
  if(night)obj.style.filter='drop-shadow(0 0 .6cqw #ffce7dab) drop-shadow(0 .5cqw .4cqw #21102280)'
}
function film(i){
  const panel=div('film')
  if(i.rarity==='UR'){
    const [color,symbol]={
      'csb-cut-01':['#ffadc5','✿'],'csb-cut-03':['#82ffff','♫'],
      'csb-cut-04':['#ffda74','✦'],'csb-cut-06':['#a7dbff','❄']
    }[i.id]
    panel.style.setProperty('--glow',color)
    panel.classList.add('signature')
    const orbit=div('orbit',panel)
    orbit.setAttribute('aria-hidden','true')
    for(let j=0;j<9;j++){
      const mark=document.createElement('span')
      mark.textContent=j%2?'✧':symbol
      mark.style.left=(4+j*11)+'%'
      mark.style.top=(12+19*Math.sin(j*1.65)**2)+'%'
      orbit.append(mark)
      if(!reduce.checked)mark.animate(
        [{translate:'0 4cqw',opacity:0},{translate:'0 -1cqw',opacity:1},{translate:'0 0',opacity:.82}],
        {duration:610,delay:140+j*44,fill:'backwards'})
    }
  }
  const sparks=document.createElement('i')
  sparks.style.backgroundImage='url("'+src(find(i.effect),'still')+'")'
  panel.append(sparks)
  if(i.group==='wear'){
    const ill=pic(i,'portrait',panel)
    ill.style.width='53%'
    if(!reduce.checked)sparks.animate([{opacity:0},{opacity:1}],700)
  }else{
    const beam=pic(i,'trail',panel,'layer beam')
    const portrait=pic(i,'portrait',panel)
    if(!reduce.checked){
      const [intro,charge,hold,end]=i.playMs
      portrait.animate([{translate:'-20% 0',opacity:0},{translate:'0 0',opacity:1}],{duration:intro})
      beam.animate([{scale:'.01 1',opacity:.1},{scale:'1 1',opacity:1}],{duration:charge,delay:intro,fill:'backwards'})
      sparks.animate([{scale:'.1',rotate:'-80deg',opacity:0},{scale:'1',rotate:'0deg',opacity:1}],{duration:hold+end,delay:intro,fill:'backwards'})
    }
  }
  const title=document.createElement('strong')
  title.textContent=i.name
  panel.append(title)
}
function scale(){return mode==='zoom'?1.5:1}
function draw(){
  if(!visible.length)return
  syncCards()
  timers.forEach(clearTimeout)
  timers=[]
  actors.replaceChildren()
  scene.classList.toggle('inspect',mode!=='fit')
  const room=tab==='room'
  const movie=(tab==='cut'&&!hidden)||special
  const actions=$('#actions')
  actions.replaceChildren()
  scene.classList.toggle('day',!night)
  scene.setAttribute('aria-label',current.name+' '+current.id)
  scene.classList.toggle('room',room)
  $('#back').style.backgroundImage='url("'+path(studio.scenes[room?(study?'study':'attic'):'mirror'])+'")'
  $('#day').textContent=night?'☀ 昼':'☾ 夜'
  const focusPart=mode!=='fit'&&!hidden&&['fx','pet'].includes(tab)
  $('#stageMode').hidden=mode==='fit'
  $('#stageMode').textContent=mode==='zoom'?'150%':'100%'
  $('#zoom').textContent={fit:'1:1 実寸',real:'＋ 拡大',zoom:'全体表示'}[mode]
  $('#remove').textContent=tab==='wear'?'初期衣装':'解除'
  $('#play').textContent=hidden?'もう一度表示':({wear:current.cut?'✦ 奥義を再生':current.illustration?'✦ 専用イラスト':'戦闘動作',head:'戦闘動作',pet:'ペアで試着',room:study?'部屋に置く':current.slots?.study?'机に置く':'昼夜を比較',fx:'✦ 魔法を再生',cut:'✦ 再生'})[tab]
  if(room){
    furnish()
    button('マイルーム',()=>{study=false;draw()},actions,!study)
    if(current.slots.study)button('自習室',()=>{study=true;draw()},actions,study)
  }else if(movie){
    film(special?(current.cut?find(current.cut):current):current)
    button('全身に戻る',()=>{special=false;if(tab==='cut')change('wear');else draw()},actions)
  }else{
    hero()
    for(const [key,name] of Object.entries({stand:'立ち絵',idle:'待機',attack:'攻撃',jump:'跳躍'})){
      button(name,()=>{pose=key;draw()},actions,pose===key)
    }
    if(tab==='wear'&&current.illustration)button(current.action?'専用動作':'戦闘動作',sequence,actions)
    button('相棒',()=>{equip.pet=equip.pet?null:lastPet; if(tab==='pet')hidden=!equip.pet;chime();draw()},actions,!!equip.pet)
  }
  if(focusPart){
    actors.querySelector('.sprite').remove()
    if(tab==='pet'){
      actors.querySelector('.aura')?.remove()
    }else{
      actors.querySelector('.pet')?.remove()
    }
  }
  if(mode!=='fit'){
    const focus=actors.querySelector(focusPart?'.pet,.aura':'.sprite,.film,.roomPanel')
    const [w,h]=focusPart?(tab==='pet'?[320,320]:[512,512]):room?[1672,941]:movie?[960,400]:equip.wear.files[pose].size
    Object.assign(focus.style,{width:w*scale()+'px',height:h*scale()+'px'})
    focus.classList.add('focusItem')
    const center=room?current.slots[study?'study':'attic']:[.5,.5]
    actors.scrollLeft=focus.offsetLeft+focus.offsetWidth*center[0]-actors.clientWidth/2
    actors.scrollTop=focus.offsetTop+focus.offsetHeight*(center[1]-(room?center[2]/2:0))-actors.clientHeight/2
  }
}
function sequence(){
  const steps=equip.wear.action || [['idle',500],['attack',230],['jump',420]]
  function show(n){
    pose=n===steps.length?'stand':steps[n][0]
    draw()
    if(n<steps.length&&!reduce.checked)after(steps[n][1],()=>show(n+1))
  }
  show(0)
}
$('#play').onclick=()=>{
  showPreview()
  if(hidden){choose(current);return}
  if(tab==='room'){
    if(current.slots.study)study=!study
    else night=!night
  }else if(tab==='pet'){
    mode='fit'
    pose='stand'
    if(current.pair!==equip.wear.id)chime()
    equip.wear=find(current.pair)
    equip.pet=current
  }else if(tab==='wear'&&current.illustration){
    special=true
  }else if(tab==='wear'||tab==='head'){
    sequence()
    return
  }
  draw()
}
$('#stageMode').onclick=()=>{mode='fit';draw()}
$('#day').onclick=()=>{night=!night;draw()}
$('#zoom').onclick=()=>{mode={fit:'real',real:'zoom',zoom:'fit'}[mode];draw()}
$('#remove').onclick=()=>{
  if(tab==='wear'){
    if(equip.wear!==all('wear')[0])chime()
    equip.wear=all('wear')[0]
    change('wear')
    return
  }
  if(tab in equip&&equip[tab]){equip[tab]=null;chime()}
  hidden=true
  special=false
  draw()
}
function step(by){choose(visible[(visible.indexOf(current)+by+visible.length)%visible.length],true)}
$('#prev').onclick=()=>step(-1)
$('#next').onclick=()=>step(1)
$('#series').onchange=$('#rarity').onchange=filter
reduce.onchange=draw
reduced.onchange=()=>{reduce.checked=reduced.matches;draw()}
for(const [key,label] of Object.entries(groups)){
  const b=button('',()=>change(key),$('nav'))
  b.dataset.group=key
  pic(all(key)[{head:10,room:2,fx:1}[key]||0],'icon',b,'')
  b.append(label)
}
change('wear')
