import type {Note} from './instruments.ts'

type Voice=NonNullable<Parameters<Note>[4]>
type Arrangement={
  voice?:Voice,intervals?:number[],hold?:number,volume?:number,
  leadGain?:number,tail?:number,soft?:boolean,reply?:Voice
}
// Chord voicing, duration (sixteenths), dynamics and the boss response.
// A dry electric piano triad is the default accompaniment.
const arrangements:Partial<Record<Voice,Arrangement>>={
  tine:{intervals:[2,4,6,8]},
  zither:{voice:'zither',hold:5,tail:2},
  drive:{voice:'drive',intervals:[0,4],volume:.086,leadGain:.8},
  glow:{voice:'glow',volume:.079,hold:5},
  pixel:{voice:'pixel',intervals:[4],volume:.102,hold:2,tail:-.38},
  horn:{voice:'zither',hold:5},
  trumpet:{tail:-.45,leadGain:1.17,reply:'trumpet'},
  vibes:{intervals:[2,4,6,8],tail:2,leadGain:1.14,hold:6,soft:true,reply:'tine'},
  duet:{leadGain:.84,reply:'prism'},
  pulse:{voice:'pulse',hold:2,reply:'drive'},
  guitar:{voice:'guitar',intervals:[2,4,6],reply:'reed'},
  silk:{voice:'zither',tail:3,leadGain:1.21,hold:6,soft:true,reply:'silk'},
  bamboo:{voice:'fiddle',hold:10,soft:true,reply:'fiddle'},
  surf:{voice:'surf',volume:.093,hold:4,reply:'pulse'},
  fiddle:{leadGain:.92,reply:'horn'}
}

// Four 8-bar phrases, A A′ B B′. Lead and percussion are written in
// eighths and sixteenths respectively. Degrees 1..c span D4..A5 before
// transposition. A dot lets a note ring, a dash leaves room for a reply.
type Chart={
  name:string,bpm:number,shift:number,swing:number,lead:Voice,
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
  },
  { // 치킨집 · Short brass calls, snapped off against the bass.
    name:'揚げたてブラス',bpm:116,shift:1,swing:.12,lead:'trumpet',
    changes:'11416525'+'41654125',
    melody:[
      '3-5-6.53','-356-5-3','4-6-8.64','-532-3-5',
      '6-3-6.8-','7-5-2.35','4-2-6.42','-57-9.75',
      '8-6-4.68','a-8-5.35','6.86-3-6','7.97-5-2',
      '864-6.8-','a85-3.5-','46-9-6-4','5-7-9-75'
    ],
    kick:[0,3,6,9,14],snare:[4,11,12],hat:[2,3,6,8,10,13,14],bass:'1..8..5..1.3..5.',chords:[3,7,10,14]
  },
  { // 호텔 · Vibraphone suspended over brushed snare and ninth chords.
    name:'真夜中のルームキー',bpm:96,shift:-2,swing:.43,lead:'vibes',
    changes:'25163625'+'42513621',
    melody:[
      '6..-4.29','7..-5.27','8..75.3-','6..35.6-',
      '7.5-3.57','8.6-3.68','9..-6.42','5...-257',
      'b..a8.6-','9..86.4-','7..65.2-','3...-135',
      '7.5-3.57','8.6-3.68','9.6-4.29','8...5..-'
    ],
    kick:[0,8],snare:[4,12],hat:[2,6,10,14],bass:'1.....5.8.....3.',chords:[0,6,11]
  },
  { // 노래방 · Two voices trading lines over a straight disco pulse.
    name:'もう一曲、ふたりで',bpm:128,shift:2,swing:0,lead:'duet',
    changes:'64156415'+'45364521',
    melody:[
      '6.6-8.65','4.4-6.45','3.53-58.','7..-5-57',
      '6.6-8.65','4.4-6.48','5.85-89.','7..-5-79',
      '8-8-a.86','9-9-a.97','a-7-535.','6...-568',
      'b-8-b.a8','9-7-9.a7','9-6-4.69','8...5.35'
    ],
    kick:[0,4,8,12],snare:[4,12,15],hat:[2,6,7,10,14],bass:'1.8..5.81.8..5.8',chords:[2,6,9,10,14]
  },
  { // 지하철 · Two rail joints per bar against a broken backbeat.
    name:'改札までダッシュ',bpm:162,shift:-1,swing:0,lead:'pulse',
    changes:'66453625'+'46156435',
    melody:[
      '6-36-8.6','-3686-3-','4-14-6.4','-2579-7-',
      '7-35-7.5','-368a-8-','6-42-4.6','5.-7-9-7',
      '8.b8-6-4','6.a6-8-6','5.85-3-5','7.97-5-7',
      'a.86-3.6','b.86-4.6','a.75-3.5','9.-7-5-2'
    ],
    kick:[0,3,7,10,13],snare:[4,9,12,15],hat:[0,2,5,8,10,13,14],bass:'1..1...5..8..5..',chords:[3,7,12]
  },
  { // 대전 · Walking bass, upstroke chords and a guitar flourish.
    name:'小麦色の朝',bpm:145,shift:3,swing:.62,lead:'guitar',
    changes:'14652511'+'42513625',
    melody:[
      '3-5.65-3','4-6.86-4','3-6.86-3','2.57-5-3',
      '24-6.4-2','57-9.7-5','8.5-3-21','3...5-68',
      'b-8.68-4','9-6.46-2','7-5.25-7','8.53-5-8',
      'a.75-357','8.63-368','9-64-2-6','5..-2579'
    ],
    kick:[0,8,14],snare:[4,12],hat:[0,4,6,8,12,14],bass:'1...3...5...8...',chords:[2,6,10,14]
  },
  { // 전주 · Bent plucked strings in a 3 + 3 + 2 grouping.
    name:'韓屋のひだまり',bpm:107,shift:0,swing:0,lead:'silk',
    changes:'14651251'+'64152651',
    melody:[
      '1.35.653','4.68.654','6.35.368','5..2..35',
      '8.65.321','2.46.542','5.23.562','1..3..5-',
      '6.8a.865','4.68.654','3.58.653','5..9..86',
      '4.69.864','3.68.653','2.35.965','8..5..32'
    ],
    kick:[0,6,12],snare:[6,14],hat:[3,9],bass:'1.....5.....8.5.',chords:[0,6,12]
  },
  { // 경주 · Breath and a bowed answer reflected across the water.
    name:'月を映す池',bpm:102,shift:1,swing:0,lead:'bamboo',
    changes:'64253641'+'42653541',
    melody:[
      '6...8.96','8..65.4-','2...4.65','5..32..-',
      '3...5.75','6..38.6-','4..68.65','3...1..-',
      '8.6.b.86','9...6.4-','a.8.a.86','9..75..-',
      'a..75.3-','6.8.a.86','8..64.68','5...3..5'
    ],
    kick:[0,10],snare:[8],hat:[2,6,14],bass:'1.......5.....8.',chords:[0,8]
  },
  { // 부산 · Half-time drop with a swell between the kick and snare.
    name:'海風とサイリウム',bpm:148,shift:4,swing:0,lead:'surf',
    changes:'41654165'+'45614561',
    melody:[
      '4..-6-85','3..-5-85','6..-8-a8','9..-7-5-',
      '4..-6-8b','a..-8-53','6..-8-a8','9..-5-79',
      'b.86-8.6','9.75-9.7','a.86-a.8','5..-3-58',
      'b.8b-8.6','9.79-7.5','a.8a-8.6','8...-358'
    ],
    kick:[0,5,11,14],snare:[8,15],hat:[2,6,7,10,12,13,14],bass:'1....8..1..5..8.',chords:[1,5,10,13]
  },
  { // 제주도 · Night Express returns at the opening and the refrain.
    name:'また会おう、みかんの海',bpm:150,shift:0,swing:0,lead:'fiddle',
    changes:'15634125'+'45364521',
    melody:[
      '3.56-532','2.5-7.92','3.56-876','5.3-7.57',
      '4.68-6.4','5.38-5.3','2.46-9.6','7...5.79',
      '8.8a-986','7.5-789.','a.7c-a97','8.6-568a',
      'b..a8.68','9..75.79','9.64-269','8...5.32'
    ],
    kick:[0,6,8,11,14],snare:[4,12],hat:[2,3,6,10,11,14],bass:'1..1..5.1..5..8.',chords:[0,6,12]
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
  const arrangement=arrangements[lead]??{}
  const {leadGain=1,tail=1,soft,reply}=arrangement
  const breakBar=bar%8===7
  if(lead==='pulse'&&(i%8===2||i%8===3)){
    const near=i%8===2
    play(near?84:78,0,.048,.143,'noise',undefined,near?-.5:.5)
    play(near?80:74,0,.058,.11,'tine',undefined,near?-.5:.5)
  }
  if(lead==='surf'&&bar%4===0&&!i)play(92,0,step*9,.148,'noise',undefined,.54)
  if(lead==='fiddle'&&i%4===3)play(i===3?80:76,0,.041,.053,'reed',undefined,.34)
  // Rising answer in the gaps of the main line, below the combo part.
  if(boss&&reply&&i%4===3)
    play(tone([0,4,7,9][i>>2])+12,0,step*2,.113,reply,undefined,.35)
  if(track.kick.includes(i)||(boss&&i===13)){
    play(drum?50:54,swing,drum?.34:.205,soft?.275:drum?.33:.36,'sine',29)
    play(drum?78:99,swing,.039,.108,'noise')
  }
  if(track.snare.includes(i)||(breakBar&&i>12)){
    const accent=i%4===0
    play(drum?57:54,swing,.12,accent?.141:.09,'sine',drum?45:47)
    play(drum?90:99,swing,soft?.25:rock?.193:.134,soft?.136:accent?.305:.146,'snare',undefined,.13)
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
    const {voice='tine',intervals=[0,2,4],hold=3,volume=.073}=arrangement
    for(const k of intervals){
      const pitch=tone(k)+(rock?12:24)
      play(pitch,swing+.003*k,step*hold,volume,voice,undefined,-.4)
      if(lead==='surf')play(pitch-.14,swing,step*hold,.083,'surf',undefined,.57)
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
      const len=step*(2*slots+tail)
      if(lead==='bamboo')play(pitch+12,swing,.17,.098,'noise')
      if(lead==='surf')play(pitch+12,swing,.15,.072,'pearl',undefined,-.4)
      if(lead==='duet')play(pitch+(bar%2?-.08:.08),swing+.03,len,.093,'prism',undefined,bar%2?-.58:.58)
      if(lead==='silk'){
        play(pitch+12,swing,.075,.09,'tine',undefined,.51)
        if(beat===0)play(pitch+7,swing+step,step*3,.062,'silk',undefined,-.4)
      }
      if(lead==='trumpet'&&beat%2===0)
        play(degree(value-1+12)+shift,swing,len,.105,'brass',undefined,-.42)
      play(pitch,swing,len,(hook?.231:.214)*leadGain,lead)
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
