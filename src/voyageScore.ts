import type {Note} from './instruments.ts'

// Four 8-bar phrases, A A′ B B′. Lead and percussion are written in
// eighths and sixteenths respectively. Degrees 1..c span D4..A5 before
// transposition. A dot lets a note ring, a dash leaves room for a reply.
type Chart={
  name:string,bpm:number,shift:number,swing:number,lead:NonNullable<Parameters<Note>[4]>,
  changes:string,melody:string[],
  kick:number[],snare:number[],hat:number[],bass:string,chords:number[]
}

export const voyages:Chart[]=[
  { // 광장시장 · A flute call, then an answer from the far stall.
    name:'提灯の呼び声',bpm:132,shift:3,swing:.23,lead:'flute',
    changes:'11655425'+'41654151',
    melody:[
      '356-538.','5-321.2-','356-9.86','5..-235-',
      '56-96532','4.681.4-','2346-923','5..-2.3-',
      '8.8-a986','5-638..-','69-8a986','5..-2356',
      '8.46-b86','a9865.32','5.65-29-','8..5-321'
    ],
    kick:[0,6,10],snare:[4,12,15],hat:[2,6,9,14],bass:'1..5..8.1.5.3...',chords:[2,7,11,14]
  },
  { // 성수 · Electric piano, syncopated minor sevenths and a muted bass.
    name:'午後のラテアート',bpm:108,shift:-2,swing:.12,lead:'tine',
    changes:'25364215'+'43622515',
    melody:[
      '-46.89-6','5.72-5..','-35.7a97','68.5-3..',
      '4.36-8.5','-29.6542','3.5-7.9.','-57.2..-',
      '6.8-6.43','5-79a.7-','6.3-58.9','4..692-4',
      '686-4.92','5.79-.25','38.a-97.','5..-27.5'
    ],
    kick:[0,3,9,10],snare:[4,12],hat:[0,2,5,6,10,13,14],bass:'1..8.5.3.1..8.5.',chords:[3,6,11,14]
  },
  { // 경복궁 · Open fifth drums frame a spacious plucked-string phrase.
    name:'丹青と花の門',bpm:92,shift:0,swing:0,lead:'zither',
    changes:'62645626'+'41624566',
    melody:[
      '6..8-65.','4.2..-24','68.96..3','4..-642.',
      '5..926-5','3.6.83..','4.29-642','6...3.5-',
      '8..6-b86','a.8.53-5','6.98-a86','4...2.46',
      '8.6.4.86','59.5-2.5','6..98.65','6...-356'
    ],
    kick:[0,7,12],snare:[6,14],hat:[3,10],bass:'1......5....8...',chords:[0,6,12]
  },
  { // 홍대 · Fast picked eighth notes under a singing electric lead.
    name:'アンコールは路地裏で',bpm:172,shift:-1,swing:0,lead:'drive',
    changes:'64156435'+'45164551',
    melody:[
      '6-638.65','4-468..6','5.3-58.7','5..29-75',
      '6-68a.98','6-648.6-','757.a9.7','9..-2.57',
      '8.86b.86','9-759.75','8.a.8.53','6.58a.98',
      'b..86.46','9.7.5-75','279-7.95','8..-5358'
    ],
    kick:[0,2,6,8,11,14],snare:[4,12],hat:[0,2,4,6,8,10,12,14],bass:'1.1.1.5.1.1.8.5.',chords:[0,3,6,8,11,14]
  },
  { // 강남 · A glassy repeating ostinato over a four-on-the-floor pulse.
    name:'ガラスの街のシグナル',bpm:124,shift:1,swing:0,lead:'prism',
    changes:'63456345'+'41564325',
    melody:[
      '6.3-6.38','7.3-5.37','6.4-8.64','5-729.75',
      '6.3-8.69','7.5-a.75','6.48-b86','7-95.25-',
      '8.b-68.b','a.8-5.3a','9.7-59.7','68.a-986',
      '4.86.48b','a-75a.97','6.429-64','5.7-9..7'
    ],
    kick:[0,4,8,12],snare:[4,12],hat:[2,6,10,14],bass:'..1..5.8..1..5.8',chords:[2,6,10,14]
  },
  { // 한강 · Wide, breathing chords and a half-time backbeat.
    name:'水面を渡る星',bpm:144,shift:2,swing:0,lead:'glow',
    changes:'41564156'+'64154511',
    melody:[
      '6...8.46','5...3..-','2.5.9-75','6...5.3-',
      '4...6.8.','a..85.3.','5.9..-75','68..6..-',
      'a..9-86.','8...6.48','a.8-5..8','9..-7.5.',
      'b.86-4.6','9..7.529','8..a-985','8...5.3-'
    ],
    kick:[0,3,10,14],snare:[8],hat:[2,4,6,11,12,14,15],bass:'1..8..5...1...5.',chords:[1,5,10,13]
  },
  { // 편의점 · Short pulse-wave chirps answer a jumping octave bass.
    name:'午前零時のレシート',bpm:152,shift:5,swing:0,lead:'pixel',
    changes:'14251625'+'36451251',
    melody:[
      '35-83-58','46-8b-86','246-9-64','5-72-57-',
      '38-53-85','36-86-53','46-924-6','5.729-7-',
      '357a-753','368a-863','468b-864','579-7-52',
      '8-35a-85','9-642-46','5-29.752','8.5-3-21'
    ],
    kick:[0,6,8],snare:[4,12],hat:[2,7,10,15],bass:'1.8.5.8.1.8.5.8.',chords:[3,7,11,15]
  },
  { // 수원 · Dotted horn calls over a procession of side drums.
    name:'城壁の向こうへ',bpm:116,shift:-3,swing:0,lead:'horn',
    changes:'15144651'+'64152451',
    melody:[
      '1..35.8.','7..52..-','3..58.53','4.6.8..6',
      '4..68.b8','6.3.6..8','9..75.72','1...3.5-',
      '6..8a.86','8..64.68','a..85.38','9...7.5-',
      '4..69.64','8..6b..8','7.5.9.72','8...5..3'
    ],
    kick:[0,4,8,12],snare:[4,7,12,14,15],hat:[0,8],bass:'1...5...8...5...',chords:[0,4,8,12]
  }
]

const scale=[0,2,4,5,7,9,11]
function degree(n:number){
  return 38+12*Math.floor(n/7)+scale[n%7]
}

export function voyageScore(track:Chart,boss:boolean,tick:number,level:number,step:number,shift:number,play:Note){
  const bar=Math.floor(tick/16)%32,i=tick%16,beat=i>>1
  const hook=bar>=16,answer=bar%16>=8
  const phrase=bar%8+(hook?8:0)
  const chord=Number(track.changes[phrase])-1
  const tone=(interval:number)=>degree(chord+interval)+shift-(chord>=4?12:0)
  const swing=i%4===2?track.swing*step:0
  const {lead}=track
  const drum=lead==='zither'||lead==='horn'
  const rock=lead==='drive'
  const pad=lead==='glow'
  const chip=lead==='pixel'
  const breakBar=bar%8===7
  if(track.kick.includes(i)||(boss&&i===13)){
    play(drum?50:54,swing,drum?.34:.205,drum?.33:.36,'sine',29)
    play(drum?78:99,swing,.039,.108,'noise')
  }
  if(track.snare.includes(i)||(breakBar&&i>12)){
    const accent=i%4===0
    play(drum?57:54,swing,.12,accent?.141:.09,'sine',drum?45:47)
    play(drum?90:99,swing,rock?.193:.134,accent?.305:.146,'snare',undefined,.13)
    if(drum)play(68,swing,.119,.085,'zither',undefined,-.3)
    if(pad)play(106,.018,.14,.162,'snare',undefined,-.39)
  }
  if(track.hat.includes(i)||(level>=1&&i%4===3)){
    play(113,swing,breakBar&&i===14?.145:.067,i%2?.053:rock?.125:.091,'cymbal',undefined,i%4===2?.37:-.4)
  }
  if(!i&&bar%4===0&&(boss||hook))play(108,0,.46,.148,'cymbal',undefined,-.35)

  const bass=track.bass[i]
  if(bass!=='.'){
    const pitch=tone(Number(bass)-1)
    play(pitch,swing+.004,step*(drum?6:chip||rock?2.5:3.7),.217,'bass')
    if(boss)play(pitch+12,swing,step*2,.083,'drive',undefined,-.23)
  }
  if(track.chords.includes(i)){
    const chordNotes=rock?[0,4]:chip?[4]:lead==='tine'?[2,4,6,8]:[0,2,4]
    const voice=pad?'glow':rock?'drive':drum?'zither':chip?'pixel':'tine'
    const volume=rock?.086:chip?.102:pad?.079:.073
    for(const k of chordNotes){
      const pitch=tone(k)+(rock?12:24)
      play(pitch,swing+.003*k,step*(pad||drum?5:chip?2:3),volume,voice,undefined,-.4)
      if(rock&&i%4===0)play(pitch-.13,.012,step*4,.063,'drive',undefined,.57)
      if(pad)play(pitch+.085,swing,step*5,.047,'glow',undefined,.46)
    }
  }
  if(!(i%2)){
    const line=track.melody[phrase]
    const value=parseInt(line[beat],16)
    if(value){
      const pitch=degree(value-1+14)+shift
      let slots=1
      while(line[beat+slots]==='.')slots++
      const len=step*(2*slots+(chip?-.38:lead==='zither'?2:1))
      play(pitch,swing,len,(hook?.231:.214)*(rock?.8:1),lead)
      if(lead==='zither')play(pitch+12,swing+.018,Math.min(step*7,len*1.6),.044,'pearl',undefined,-.64)
      if(lead==='flute')play(pitch+12,swing,.11,.08,'noise')
      if(!chip)play(pitch,swing+3*step,len*.75,.047,lead,undefined,.48)
      if(boss||hook&&answer)play(pitch-12,swing,len,.088,boss?'brass':'reed',undefined,-.28)
    }
  }
  if(lead==='zither'&&breakBar&&i===14)play(tone(4)+24,0,step*6,.123,'reed',undefined,.34)
  if(answer&&i%4===1)
    play(tone([4,2,0,4][i>>2])+36,0,step*2,.074,chip?'pixel':'pearl',undefined,-.41)
  if(level>=2&&i%4===2)
    play(tone([2,4,7,4][i>>2])+24,swing,step*3,.126,lead==='flute'?'zither':'reed',undefined,.44)
}
