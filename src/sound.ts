import {defaults,type Options,type volumes} from './options.ts'

// Eight bars, eight steps per bar. Notes are MIDI pitches. Zero leaves a rest.
const songs=[
  {bpm:96,bass:[48,45,41,43,48,45,41,43],tune:[
    [64,0,67,69,0,67,64,0],[60,0,64,0,69,0,0,0],
    [65,0,69,72,0,69,67,0],[62,0,0,64,67,0,0,0],
    [72,0,71,67,0,64,67,0],[69,0,64,0,60,0,0,0],
    [65,0,64,60,0,62,64,0],[67,0,62,0,59,0,0,0]]},
  {bpm:124,bass:[50,45,47,43,50,45,43,45],tune:[
    [66,69,0,74,0,69,66,0],[64,0,69,0,73,0,71,69],
    [71,66,0,62,0,66,71,0],[67,0,0,69,71,0,69,0],
    [74,0,69,66,0,69,74,76],[73,0,69,64,0,69,0,0],
    [71,0,69,67,0,62,67,0],[69,0,73,0,76,0,0,69]]},
  {bpm:144,bass:[45,41,38,40,45,41,38,40],tune:[
    [69,0,64,0,69,71,72,0],[69,0,65,0,60,0,65,0],
    [62,65,69,0,74,0,72,0],[71,0,68,0,64,0,0,68],
    [69,0,72,0,76,0,72,71],[69,0,65,0,69,72,77,0],
    [74,0,69,0,65,0,62,65],[68,71,76,0,71,0,68,0]]},
  {bpm:74,bass:[41,43,40,45,41,43,48,48],tune:[
    [69,0,0,0,67,0,64,0],[62,0,0,0,0,0,0,0],
    [64,0,0,67,0,0,71,0],[69,0,0,0,0,0,0,0],
    [65,0,0,0,69,0,72,0],[71,0,0,0,67,0,62,0],
    [64,0,0,0,0,0,0,0],[0,0,0,0,60,0,64,0]]}
]
const sounds={
  menu:[72,79],spark:[77],soft:[55],star:[81,88],strike:[72,76,79],
  miss:[48],assist:[76,83,88],gold:[72,76,79,84],meteor:[69,72,76,81,84,88],
  medalOne:[76],medalTwo:[79],medalThree:[84,91],
  finish:[67,72,76,79,84],perfect:[72,76,79,84,88,91],unlock:[67,72,76,79,84,91,96]
}
export type Cue=keyof typeof sounds
type Voice={tone:OscillatorNode,env:GainNode,music:boolean}
type Bus=keyof typeof volumes
class Mixer{
  private ctx?:AudioContext
  private out?:Record<Bus,GainNode>
  private voices=new Set<Voice>()
  private prefs=defaults
  private scene=1
  private active=0
  private beat=0
  private next=0
  private interval?:number
  private previewTimer?:number
  private last=-1
  private priority=0
  onBlocked=(blocked:boolean):void=>void blocked
  unlock(){
    try{
      if(!this.ctx){
        const c=new AudioContext()
        const master=c.createGain()
        master.gain.value=0
        const limiter=c.createDynamicsCompressor()
        limiter.threshold.value=-8
        limiter.attack.value=.002
        limiter.release.value=.125
        limiter.ratio.value=8
        // Compressor makeup gain can overshoot on simultaneous boss and hit notes.
        // Unity to ±0.84, then a continuous knee with zero slope at ±0.92 output.
        const guard=c.createWaveShaper()
        guard.curve=Float32Array.from({length:4097},(_,i)=>{
          const x=i/2048-1
          const excess=Math.max(0,Math.abs(x)-.84)
          return x-Math.sign(x)*excess**2/.32
        })
        master.connect(limiter).connect(guard).connect(c.destination)
        const bus=()=>{const b=c.createGain();b.connect(master);return b}
        this.out={master,music:bus(),effectsVolume:bus(),keys:bus()}
        this.ctx=c
        c.onstatechange=()=>this.onBlocked(c.state!=='running' && !document.hidden)
        this.apply(this.prefs)
      }
      const ctx=this.ctx
      if(ctx.state!=='running'){
        this.onBlocked(true)
        void ctx.resume().then(()=>{this.onBlocked(ctx.state!=='running');this.sync()}).catch(()=>this.onBlocked(true))
      }else {this.onBlocked(false);this.sync()}
    }catch{this.onBlocked(true)}
  }
  apply(p:Options){
    this.prefs=p
    if(!this.ctx || !this.out)return
    for(const key of Object.keys(this.out) as Bus[]){
      const gain=this.out[key].gain
      const target=p.muted?0:p[key]/100
      const now=this.ctx.currentTime
      if(typeof gain.cancelAndHoldAtTime==='function')gain.cancelAndHoldAtTime(now)
      else {
        const value=gain.value
        gain.cancelScheduledValues(now)
        gain.setValueAtTime(value,now)
      }
      gain.linearRampToValueAtTime(target,now+.02)
    }
    if(p.muted||!p.master)this.cut(false)
    this.sync()
  }
  change(scene:number){
    this.scene=scene
    this.stopPreview()
  }
  stopPreview(){
    window.clearTimeout(this.previewTimer)
    this.cut(false)
    this.sync()
  }
  private cut(music:boolean){
    if(!this.ctx)return
    const now=this.ctx.currentTime
    for(const v of this.voices)if(v.music===music){
      v.env.gain.cancelScheduledValues(now)
      v.env.gain.setTargetAtTime(0,now,music?.035:.008)
      v.tone.stop(now+(music?.16:.04))
      this.voices.delete(v)
    }
    if(!music)this.last=-1
  }
  private note(pitch:number,at:number,time:number,amp:number,bus:Bus,wave:OscillatorType='sine'){
    const c=this.ctx!
    const tone=c.createOscillator(),env=c.createGain()
    const voice={tone,env,music:bus==='music'}
    this.voices.add(voice)
    tone.onended=()=>{tone.disconnect();env.disconnect();this.voices.delete(voice)}
    tone.type=wave
    tone.frequency.value=440*2**((pitch-69)/12)
    env.gain.value=0
    env.gain.setValueAtTime(0,at)
    // Boost the source mix before the shared compressor, keeping saved faders intact.
    env.gain.linearRampToValueAtTime(amp*(bus==='keys'?1.6:1.9),at+.009)
    env.gain.exponentialRampToValueAtTime(.0001,at+time)
    tone.connect(env).connect(this.out![bus])
    tone.start(at)
    tone.stop(at+time+.01)
  }
  private sync(preview=false){
    if(!this.ctx)return
    const {muted,bgm,music,master}=this.prefs
    const song=!master||!music||muted||document.hidden||bgm===5?0:preview?(bgm||this.scene||1):this.scene&&(bgm||this.scene)
    if(this.active===song)return
    window.clearInterval(this.interval)
    this.cut(true)
    this.active=song
    if(!song)return
    const {bpm,bass,tune}=songs[song-1]
    const step=30/bpm
    this.beat=0
    this.next=this.ctx.currentTime+.03
    const schedule=()=>{
      const now=this.ctx!.currentTime
      if(this.next<now)this.next=now+.01
      while(this.next<now+.16){
        const bar=this.beat>>3, i=this.beat%8,root=bass[bar]
        const at=this.next, pitch=tune[bar][i], cafe=song===4
        if(pitch)this.note(pitch,at,step*(cafe?5:2.8),cafe?.14:.21,'music',song===3?'triangle':'sine')
        if(i===0||i===4)this.note(root+(i===4?7:0),at,step*4,.21,'music','triangle')
        if(i%2===1 && (!cafe||i===3))this.note(root+(i%4===1?12:19),at,step*2,.095,'music')
        if(song===2||song===3){
          if(i%2===0)this.note(i%4===0?35:51,at,.14,.19,'music','triangle')
          if(song===3 && i%2)this.note(root,at,.16,.15,'music','triangle')
        }
        this.next+=step
        this.beat=(this.beat+1)%64
      }
    }
    schedule()
    this.interval=window.setInterval(schedule,70)
  }
  play(cue:Cue){
    if(!this.ctx||this.prefs.muted||document.hidden)return
    const key=cue==='spark'
    if(!this.prefs.master || (key ? !this.prefs.keys || this.prefs.key===2 : !this.prefs.effectsVolume))return
    if(key && this.prefs.key===1)cue='soft'
    const at=this.ctx.currentTime
    const priority=['finish','perfect','unlock'].includes(cue)?6:cue==='meteor'?5:
      cue==='gold'||cue==='assist'?4:cue==='strike'?3:cue==='star'?2:1
    if(at-this.last<.045 && this.priority>=priority)return
    if(priority>=4 || this.voices.size>25)this.cut(false)
    this.last=at
    this.priority=priority
    sounds[cue].forEach((n,i)=>{
      const duration=cue==='soft'?.045:key?.088:cue==='miss'?.12:priority>=4?.34:.2
      this.note(n,at+i*(cue==='strike'?.012:priority>=5?.085:.055),duration,
        key?.15:cue==='miss'?.12:cue==='star'&&i===1?.095:.18,key?'keys':'effectsVolume',cue==='soft'?'triangle':'sine')
    })
  }
  preview(bus:Bus){
    this.unlock()
    this.stopPreview()
    if(bus==='music'||bus==='master'){
      this.sync(true)
      this.previewTimer=window.setTimeout(()=>this.sync(),3500)
    }
    if(bus!=='music')this.play(bus==='keys'?'spark':'strike')
  }
}
export const audio=new Mixer()
