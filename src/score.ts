import {bpms,schoolMusic,rain} from './academy/music.ts'
import {voyages,voyageScore} from './voyageScore.ts'
import type {Note} from './instruments.ts'

// Retain the original station and café themes.
const themes=[
  {bpm:96,bass:[48,45,41,43,48,45,41,43],tune:[
    [64,0,67,69,0,67,64,0],[60,0,64,0,69,0,0,0],
    [65,0,69,72,0,69,67,0],[62,0,0,64,67,0,0,0],
    [72,0,71,67,0,64,67,0],[69,0,64,0,60,0,0,0],
    [65,0,64,60,0,62,64,0],[67,0,62,0,59,0,0,0]]},
  {bpm:74,bass:[41,43,40,45,41,43,48,48],tune:[
    [69,0,0,0,67,0,64,0],[62,0,0,0,0,0,0,0],
    [64,0,0,67,0,0,71,0],[69,0,0,0,0,0,0,0],
    [65,0,0,0,69,0,72,0],[71,0,0,0,67,0,62,0],
    [64,0,0,0,0,0,0,0],[0,0,0,0,60,0,64,0]]}
]

// Night Express. Each line is one bar, with an eighth-note melody.
// First two values are bass root and third, followed by the melody (0 = rest).
const verse=[
  [38,4,66,0,69,71,0,69,66,64],
  [33,4,64,0,61,64,69,0,64,0],
  [35,3,66,0,69,71,0,74,73,71],
  [42,3,69,0,66,0,61,0,0,64],
  [43,4,67,0,71,74,0,71,69,67],
  [38,4,66,0,64,62,66,0,69,0],
  [40,3,67,0,64,0,71,69,67,64],
  [33,4,69,0,0,0,64,66,67,69],
  [35,3,71,0,66,71,0,73,74,0],
  [43,4,71,69,67,0,0,66,67,69],
  [38,4,74,0,69,0,66,64,62,64],
  [33,4,64,0,61,0,69,0,71,73],
  [35,3,74,0,71,74,0,78,76,74],
  [43,4,71,0,67,0,69,71,74,0],
  [40,3,76,0,74,71,69,0,67,0],
  [33,4,69,71,73,0,0,0,69,73]
]
const chorus=[
  [43,4,74,0,74,78,0,76,74,71],
  [33,4,73,0,69,0,73,74,76,0],
  [42,3,78,0,78,81,0,78,76,73],
  [35,3,74,0,71,0,0,69,71,74],
  [43,4,79,0,78,76,74,0,71,0],
  [33,4,76,0,74,73,69,0,73,0],
  [38,4,74,0,69,74,0,66,69,0],
  [38,4,74,0,0,0,0,69,71,73],
  [43,4,74,0,74,78,0,76,74,71],
  [33,4,73,0,69,0,73,74,76,0],
  [42,3,78,0,78,81,0,78,76,73],
  [35,3,74,0,71,0,78,0,74,0],
  [40,3,76,0,74,71,0,67,69,71],
  [33,4,73,0,74,76,0,69,73,0],
  [38,4,74,0,78,76,74,0,69,66],
  [33,4,69,0,0,0,0,0,64,0]
]
const tunnel=[
  [35,3,71,0,66,71,74,71,66,0],
  [43,4,67,71,74,0,79,78,74,71],
  [40,3,76,0,71,76,79,76,71,0],
  [42,4,78,73,70,0,66,70,73,78],
  [35,3,83,0,78,74,78,74,71,66],
  [43,4,67,0,71,74,0,79,78,74],
  [40,3,76,74,71,67,76,0,74,71],
  [42,4,73,0,70,73,0,66,70,73]
]

export function tempo(song:number,city:number){
  if(song>=7)return bpms[song-7]
  if(song===6)return 78
  const track=voyages[city-3]
  if(track&&(song===2||song===3))return track.bpm+(song===3?8:0)
  return song===2?[150,156,160][city]:song===3?164:themes[song===4?1:0].bpm
}

// Adventure and boss tracks share this key with the melodic effect voices.
export function keyOffset(song:number,city:number){
  const shift=voyages[city-3]?.shift??[0,3,5][city]
  return song===2||song===3?shift-(song===3?2:0):0
}

export function score(song:number,city:number,tick:number,level:number,play:Note){
  if(song>=7)return schoolMusic(song-7,tick,play,song===7&&rain())
  const step=15/tempo(song,city)
  const bar=Math.floor(tick/16)%32,i=tick%16,j=i>>1
  if(song===6){
    // Window seat. Slow compound arpeggios, with a flute answering the glass bells.
    const chords=[[50,57,61,66],[49,57,64,69],[47,54,62,66],[45,52,61,66],
      [43,50,59,66],[42,49,57,62],[40,47,55,62],[45,52,59,61]]
    const chord=chords[bar%8]
    const tune=[[78,0,76,74],[73,69,0,71],[74,0,78,81],[76,0,0,73],
      [71,74,78,0],[76,74,69,0],[67,71,76,78],[73,71,69,0]]
    if(i%2)return
    const offset=j%2?.035:0
    play(chord[[0,1,2,3,1,2,3,2][j]],offset,.88,j===0?.16:.094,j?'tine':'bass',undefined,j%2?.26:-.24)
    const top=tune[bar%8][j>>1]
    if(j%2===0&&top)play(top,0,.61,.14,bar%16<8?'pearl':'flute')
    if(bar>=16&&j===5)play(chord[2]+12,.03,.6,.08,'zither')
    return
  }
  if(song===1||song===4){
    if(i%2)return
    const cafe=song===4
    const {bass,tune}=themes[cafe?1:0]
    const root=bass[bar%8],lead=tune[bar%8][j]
    if(lead)play(lead,0,step*(cafe?8:5),cafe?.145:.23,'pearl')
    if(j===0||j===4)play(root+(j===4?7:0),0,step*6,.19,'bass')
    if(j%2 && (!cafe||j===3))play(root+(j%4===1?12:19),0,step*3,.12,'pearl',undefined,-.3)
    if(!cafe && j===6)play(root+24,0,step*4,.09,'reed',undefined,.35)
    return
  }
  const boss=song===3,hook=bar>=16
  const track=voyages[city-3]
  if(track)return voyageScore(track,boss,tick,level,step,keyOffset(song,city),play)
  const sheet=hook?chorus:boss?tunnel:verse
  const [fundamental,third,...melody]=sheet[bar%sheet.length]
  const transpose=keyOffset(song,city)
  const root=fundamental+transpose
  const tones=[root+24,root+24+third,root+31,root+36]
  // Downbeats, backbeat and an off-centre click-clack between the wheels.
  if(i===0||i===8||i===11||((boss||hook||level>=1)&&i===6)){
    play(54,0,.18,.36,'sine',29)
    play(97,0,.028,.1,'noise')
  }
  if(i===4||i===12||(bar%8===7 && i>12)){
    play(54,0,.105,.13,'sine',47)
    play(98,0,.15,i%4?.14:.32,'noise')
  }
  if(i%4===2 || (level>=1 && i%2===1))
    play(112,0,i===14?.105:.052,i%2?.055:.095,'noise',undefined,i%4===1?.38:-.38)
  if(i%8===3||i%8===7)play(i===3?80:76,0,.041,.053,'reed',undefined,.34)
  if(i===0||i===3||i===6||i===8||i===12||i===14)
    play(root+([0,3,8].includes(i)?0:i===6?7:i===12?12:third),.009,step*(i%4?2:3.5),.21,'bass')
  if(i===0||i===6||i===12)
    for(const t of tones.slice(0,3))play(t,0,step*(i?3:6),.068,'lead',undefined,-.36)
  if(i%2===0){
    const pitch=melody[j]
    if(pitch){
      const p=pitch+transpose
      const duration=step*(melody[j+1]?3:5)
      play(p,0,duration,hook?.235:.214,boss?'brass':city===1?'reed':'lead')
      play(p,step*3,duration*.74,.048,'pearl',undefined,.48)
      if(hook)play(p-12,0,duration,.083,'reed',undefined,-.27)
    }
  }
  // Counterpoint enters on off-beats. Different cities have distinct broken chords.
  if(i%4===2 && level>=2)
    play(tones[[2,1,0,1][i>>2]],0,step*3,.13,'reed',undefined,.46)
  if(i%4===1 && (city!==0||hook||boss))
    play(tones[(i+city+bar)%3]+12,0,step*2,.075,'pearl',undefined,-.42)
}
