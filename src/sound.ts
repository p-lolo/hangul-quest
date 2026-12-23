import {cadence} from './academy/music.ts'
import {defaults,type Options,type volumes} from './options.ts'

import {Instruments} from './instruments.ts'
import {voyages} from './voyageScore.ts'
import {keyOffset,score,tempo} from './score.ts'
import {signal,flourish,impactTime,type Card,type Cue,type Win} from './signals.ts'

export type {Cue}
type Bus=keyof typeof volumes
class Mixer{
  private ctx?:AudioContext
  private out?:Record<Bus,GainNode>
  private instruments?:Instruments
  private district=0
  private activeCity=0
  private keyShift=0
  private level=0
  private requested=0
  private chorusAt=0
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
        this.instruments=new Instruments(c)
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
  private ducked=false
  duck(active:boolean){
    if(this.ducked===active)return
    this.ducked=active
    if(!this.ctx||!this.out)return
    const g=this.out.music.gain,t=this.ctx.currentTime
    g.cancelScheduledValues(t)
    g.setTargetAtTime(this.prefs.muted?0:this.prefs.music/100*(active?.22:1),t,active?.023:.09)
  }
  apply(p:Options){
    this.prefs=p
    if(!this.ctx || !this.out)return
    for(const key of Object.keys(this.out) as Bus[]){
      const gain=this.out[key].gain
      const target=p.muted?0:p[key]/100*(key==='music'&&this.ducked?.22:1)
      const now=this.ctx.currentTime
      if(typeof gain.cancelAndHoldAtTime==='function')gain.cancelAndHoldAtTime(now)
      else {
        const value=gain.value
        gain.cancelScheduledValues(now)
        gain.setValueAtTime(value,now)
      }
      gain.linearRampToValueAtTime(target,now+.02)
    }
    if(p.muted||!p.master||!p.keys)this.instruments?.cut('key')
    if(p.muted||!p.master||!p.effectsVolume){
      this.instruments?.cut('event')
      this.instruments?.cut('card')
    }
    this.sync()
  }
  city(index:number){
    const district=Number.isInteger(index)&&index>=0&&index<3+voyages.length?index:0
    if(this.district===district)return
    this.district=district
    if(this.active===2||this.active===3)this.sync()
  }
  musicBeat(){
    if(this.active!==13||this.ctx?.state!=='running')return
    return (this.ctx.currentTime-this.next)*1000+(this.beat%4)*150
  }
  applause(){
    if(!this.ctx||!this.instruments||!this.out||this.prefs.muted||document.hidden||!this.prefs.effectsVolume)return
    const play=this.instruments.instrument('event',this.out.effectsVolume,this.ctx.currentTime)
    for(let i=0;i<24;i++)play(60,i*.045+(i%3)*.013,.066,.09,'snare',undefined,Math.sin(i)*.7)
  }
  school(id:number,win=false){
    if(this.ctx&&this.instruments&&this.out&&!this.prefs.muted&&!document.hidden&&this.prefs.effectsVolume)cadence(id,win,this.instruments.instrument("event",this.out.effectsVolume,this.ctx.currentTime))
  }
  currentScene(){return this.scene}
  chime(tier:number){
    if(!this.ctx||!this.instruments||!this.out||this.prefs.muted||!this.prefs.master||!this.prefs.effectsVolume||document.hidden)return
    const ring=this.instruments.instrument('event',this.out.effectsVolume,this.ctx.currentTime)
    const tunes=[[71,78,83],[66,69,73,78,81],[62,69,74,78,81,86],[62,66,69,76,74,81,78,85,86,90],[69,73,76,81,85]]
    tunes[tier].forEach((n,i)=>{
      ring(n,i*.096,.39,.23,'pearl',undefined,i%2?.27:-.27)
      if(tier>=2)ring(n-12,i*.096,.29,.115,'tine')
    })
    if(tier===3){
      // A short 2-bar answer to the room melody, routed with the reward sound.
      for(const n of [50,54,57,61])ring(n,.86,1.1,.11,'reed')
      ;[81,78,74,76,78,85,83,81,86].forEach((n,i)=>{
        ring(n,1.04+i*.158,i===8?.91:.24,.19,'tine',undefined,i%2?.32:-.32)
        if(i%2===0)ring([45,43,40,45,50][i/2],1.04+i*.158,.44,.19,'bass')
      })
    }
  }
  change(scene:number){
    if(scene===1||scene===4){
      this.level=this.requested=0
      this.district=0
    }
    this.scene=scene
    this.stopPreview()
  }
  stopPreview(){
    window.clearTimeout(this.previewTimer)
    this.instruments?.cut('key')
    this.instruments?.cut('event')
    this.instruments?.cut('card')
    this.chorusAt=0
    this.last=-1
    this.sync()
  }
  private sync(preview=false){
    if(!this.ctx)return
    const {muted,bgm,music,master}=this.prefs
    const song=!master||!music||muted||document.hidden||bgm===5?0:preview?(bgm||this.scene||1):this.scene===13?13:this.scene&&(bgm||this.scene)
    // A pinned legacy theme should not turn into a new district song.
    const city=bgm&&this.district>=3?0:this.district
    // On the results screen the fanfare continues in the key of the last track.
    if(this.scene)this.keyShift=keyOffset(bgm||this.scene,city)
    if(this.active===song&&this.activeCity===city)return
    this.activeCity=city
    window.clearInterval(this.interval)
    this.instruments?.cut('music')
    this.active=song
    if(!song)return
    const step=15/tempo(song,city)
    this.beat=0
    this.next=this.ctx.currentTime+.03
    const schedule=()=>{
      const now=this.ctx!.currentTime
      if(this.next<now)this.next=now+.01
      while(this.next<now+.135){
        if(this.beat%4===0){
          this.level=this.requested
          if(this.chorusAt && this.next>=this.chorusAt){
            this.beat=16*16
            this.chorusAt=0
          }
        }
        if(!this.chorusAt){
          const play=this.instruments!.instrument('music',this.out!.music,this.next)
          score(song,city,this.beat,this.level,play)
        }
        this.next+=step
        this.beat=(this.beat+1)%512
      }
    }
    schedule()
    this.interval=window.setInterval(schedule,55)
  }
  comboReset(){
    this.requested=0
    this.chorusAt=0
    this.instruments?.cut('card')
  }
  combo(card:Card,win?:Win){
    this.requested=Number(card[0])
    if(!this.ctx||!this.instruments||!this.out||!this.prefs.master||this.prefs.muted||document.hidden)return
    const now=this.ctx.currentTime
    if(this.requested===3 && !win && (this.active===2||this.active===3))
      this.chorusAt=now+impactTime(card)
    if(!this.prefs.effectsVolume)return
    this.instruments.cut('card')
    const note=this.instruments.instrument('card',this.out.effectsVolume,now,1,this.keyShift)
    flourish(note,card,win)
  }
  play(cue:Cue,points?:number){
    if(!this.ctx||!this.instruments||!this.out||this.prefs.muted||document.hidden)return
    const key=cue==='spark'||cue==='soft'
    if(!this.prefs.master || (key ? !this.prefs.keys || this.prefs.key===2 : !this.prefs.effectsVolume))return
    if(key && this.prefs.key===1)cue='soft'
    const at=this.ctx.currentTime
    const victory=cue==='finish'||cue==='perfect'||cue==='unlock'
    const priority=cue==='stamp'?7:victory?6:cue==='meteor'?5:
      cue==='gold'||cue==='assist'||cue==='charge'?4:cue==='strike'?3:cue==='star'?2:1
    if(at-this.last<.035 && this.priority>=priority)return
    if(victory)this.instruments.cut('card')
    const rapid=at-this.last<.08
    this.last=at
    this.priority=priority
    const strength=points===undefined?1:.52+.48*points/100
    const note=this.instruments.instrument(key?'key':'event',key?this.out.keys:this.out.effectsVolume,at,this.scene===4?.57:strength,this.keyShift)
    signal(note,cue,rapid)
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
