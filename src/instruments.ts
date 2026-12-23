// Additive, band-limited timbres. No sample files or shared game RNG.
const harmonics={
  lead:[1,.36,.22,.11,.07,.035,.02],
  reed:[1,.12,.36,.04,.14,.01,.04],
  bass:[1,.47,.21,.09,.045],
  pearl:[1,.045,.04,0,.085,.012,.03],
  brass:[1,.63,.37,.17,.09,.035],
  flute:[1,.11,.036,.064,.02,.008],
  tine:[1,.055,.1,.02,.072,.03,.012,.08],
  zither:[1,.51,.22,.09,.19,.03,.078,.014,.04,.034],
  drive:[1,.23,.66,.17,.36,.05,.2,.025,.113,.015,.059],
  prism:[1,.52,.274,.197,.139,.098,.077,.046,.026,.015],
  glow:[1,.49,.29,.198,.113,.076,.04,.02],
  pixel:[1,0,.333,0,.2,0,.143,0,.111,0,.091,0,.077],
  horn:[1,.69,.43,.28,.12,.066,.024],
  trumpet:[1,.76,.64,.34,.14,.12,.04,.022],
  guitar:[1,.32,.17,.065,.16,.031,.032,.021],
  vibes:[1,.022,.011,.15,.019,.009,.006,.064],
  duet:[1,.42,.11,.31,.072,.14,.056,.08,.038],
  pulse:[1,.65,.078,.29,.04,.12,.21,.03,.14,.058],
  silk:[1,.44,.18,.22,.075,.17,.057,.08,.11,.05,.024],
  bamboo:[1,.27,.039,.025,.092,.012,.007],
  surf:[1,.62,.42,.31,.225,.19,.16,.13,.09,.08,.05,.035],
  fiddle:[1,.47,.42,.21,.16,.11,.084,.057,.043,.032],
  whistle:[1,.28,.072,.16,.021,.043,.009]
}
type Color=keyof typeof harmonics|'sine'|'noise'|'snare'|'cymbal'
// Maximum attack in seconds. Busan's chord swells leave room for the kick.
const swells:Partial<Record<Color,number>>={
  fiddle:.032,bamboo:.027,surf:.14,duet:.02,trumpet:.02,flute:.02,horn:.02,glow:.055,drive:.02
}
export type Note=(pitch:number,after:number,length:number,level:number,color?:Color,endPitch?:number,pan?:number)=>void
export type Group='music'|'event'|'key'|'card'
type Voice={source:AudioScheduledSourceNode,env:GainNode,group:Group,at:number}
const hz=(midi:number)=>440*2**((midi-69)/12)

export class Instruments{
  private voices=new Set<Voice>()
  private waves=new Map<Color,PeriodicWave>()
  private noise:AudioBuffer
  constructor(private ctx:AudioContext){
    for(const [key,partials] of Object.entries(harmonics))
      this.waves.set(key as Color,ctx.createPeriodicWave(new Float32Array(partials.length+1),new Float32Array([0,...partials])))
    this.noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
    const data=this.noise.getChannelData(0)
    let seed=6149
    for(let i=0;i<data.length;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      data[i]=seed/2147483648-1
    }
  }
  cut(group:Group){
    const now=this.ctx.currentTime
    for(const v of this.voices)if(v.group===group){
      // Never fade an unsounded note. Cancelling its envelope would otherwise
      // expose the default gain before the scheduled start (especially on win).
      if(v.at>=now){
        v.source.stop(now)
        this.voices.delete(v)
        continue
      }
      const gain=v.env.gain
      if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(now)
      else gain.cancelScheduledValues(now)
      gain.setTargetAtTime(0,now,group==='music'?.018:.006)
      v.source.stop(now+(group==='music'?.1:.04))
      this.voices.delete(v)
    }
  }
  instrument(group:Group,out:GainNode,start:number,volume=1,transpose=0):Note{
    const c=this.ctx
    return (pitch,after,length,level,color='sine',endPitch,pan=0)=>{
      const at=start+after
      const percussion=color==='snare'||color==='cymbal'
      const source=percussion||color==='noise'?c.createBufferSource():c.createOscillator()
      const env=c.createGain()
      let filter:BiquadFilterNode|undefined
      if('buffer' in source){
        source.buffer=this.noise
        filter=c.createBiquadFilter()
        filter.type='bandpass'
        filter.frequency.value=hz(pitch)
        filter.Q.value=color==='snare'?.52:.7
        source.connect(filter).connect(env)
      }else{
        const wave=this.waves.get(color)
        if(wave)source.setPeriodicWave(wave)
        // Keep impact sweeps down in the sub-bass across all cities.
        const shift=endPitch===29?0:transpose
        source.frequency.setValueAtTime(hz(pitch+shift),at)
        if(color==='whistle'){
          // The pressure in a steam whistle takes a moment to build, then sags.
          const f=hz(pitch+shift)
          source.frequency.setValueAtTime(f*.933,at)
          source.frequency.exponentialRampToValueAtTime(f,at+.033)
          source.frequency.exponentialRampToValueAtTime(f*1.008,at+length*.56)
          source.frequency.exponentialRampToValueAtTime(f*.962,at+length)
        }else if(color==='trumpet'){
          const f=hz(pitch+shift)
          source.frequency.setValueAtTime(f*.966,at)
          source.frequency.exponentialRampToValueAtTime(f,at+.018)
        }else if(color==='silk'){
          const f=hz(pitch+shift)
          source.frequency.setValueAtTime(f*1.037,at)
          source.frequency.exponentialRampToValueAtTime(f,at+.04)
          if(length>.48){
            source.frequency.linearRampToValueAtTime(f*1.032,at+.16)
            source.frequency.linearRampToValueAtTime(f,at+.29)
          }
        }else if(color==='flute'||color==='horn'||color==='zither'||color==='fiddle'||color==='bamboo'){
          const f=hz(pitch+shift)
          source.frequency.setValueAtTime(f*(color==='zither'?1.023:.981),at)
          source.frequency.exponentialRampToValueAtTime(f,at+.029)
          if(length>.33 && color!=='zither'){
            for(let t=.2;t<length;t+=.18){
              source.frequency.linearRampToValueAtTime(f*1.006,at+t)
              source.frequency.linearRampToValueAtTime(f*.996,at+t+.09)
            }
          }
        }else if(endPitch!==undefined)source.frequency.exponentialRampToValueAtTime(hz(endPitch+shift),at+Math.min(.12,length*.65))
        source.connect(env)
      }
      const balance=pan?c.createStereoPanner():undefined
      if(balance){
        balance.pan.value=pan
        env.connect(balance).connect(out)
      }else env.connect(out)
      const gain=env.gain
      gain.value=0
      const peak=volume*level
      const swell=swells[color]
      const attack=percussion?.001:swell?Math.min(swell,length*(color==='surf'?.4:.18)):
        color==='whistle'?.022:color==='brass'?.018:color==='noise'?.001:.004
      gain.setValueAtTime(0,at)
      gain.linearRampToValueAtTime(peak,at+attack)
      if(color==='whistle')gain.linearRampToValueAtTime(peak*.88,at+length*.75)
      else if(percussion)gain.exponentialRampToValueAtTime(peak*.31,at+length*.38)
      else if(swell)gain.linearRampToValueAtTime(peak*.64,at+length*.61)
      else if(length>.13 && color!=='noise')
        gain.exponentialRampToValueAtTime(peak*.55,at+length*(color==='pearl'||color==='tine'||color==='zither'||color==='silk'?.13:.34))
      gain.exponentialRampToValueAtTime(.0001,at+length)
      const voice={source,env,group,at}
      this.voices.add(voice)
      source.onended=()=>{
        source.disconnect()
        filter?.disconnect()
        env.disconnect()
        balance?.disconnect()
        this.voices.delete(voice)
      }
      source.start(at)
      source.stop(at+length+.006)
    }
  }
}
