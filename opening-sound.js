// Two directions of one stereo timeline. The Soul uses its own audio element.
function openingSound(){
 let ctx,bus,tracks,voice,notes=-1,muted=false
 const data=Promise.all(['gather','ignite'].map(n=>fetch('effects/'+n+'.wav').then(r=>r.arrayBuffer()))).catch(()=>null)
 function unlock(){
  if(document.hidden)return
  if(!ctx){
   const Audio=window.AudioContext||window.webkitAudioContext
   if(!Audio)return
   ctx=new Audio({latencyHint:'interactive'})
   bus=ctx.createGain()
   bus.gain.value=.8
   bus.connect(ctx.destination)
   data.then(files=>Promise.all(files.map(f=>ctx.decodeAudioData(f)))).then(([inward,outward])=>{
    const rate=ctx.sampleRate,n=Math.round(rate*3.645)
    const buffers=[0,1].map(()=>ctx.createBuffer(2,n,rate))
    for(let i=0;i<2;i++){
     const line=buffers[0].getChannelData(i)
     line.set(inward.getChannelData(i))
     line.set(outward.getChannelData(i),Math.round(rate*.945))
     buffers[1].getChannelData(i).set(line.slice().reverse())
    }
    tracks=buffers
   }).catch(()=>{})
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
 }
 function pause(){
  if(!voice)return
  const now=ctx.currentTime
  voice.gain.gain.setTargetAtTime(0,now,.009)
  voice.src.stop(now+.05)
  voice=null
 }
 function stop(){
  pause()
  if(bus&&!muted){muted=true;bus.gain.setTargetAtTime(0,ctx.currentTime,.009)}
 }
 function follow(pos,speed){
  if(!tracks||document.hidden||Math.abs(speed)<.02){pause();return}
  const now=ctx.currentTime,back=speed<0,offset=back?3.645-pos:pos
  if(offset>=3.645){pause();return}
  const rate=Math.min(3.5,Math.max(.28,Math.abs(speed)))
  if(voice&&voice.back===back){
   voice.offset+=(now-voice.at)*voice.rate
   if(Math.abs(offset-voice.offset)<.14){
    voice.at=now;voice.rate=rate
    voice.src.playbackRate.value=rate
    return
   }
  }
  pause()
  const src=ctx.createBufferSource(),gain=ctx.createGain()
  src.buffer=tracks[+back];src.playbackRate.value=rate
  muted=false;bus.gain.setTargetAtTime(.8,now,.008)
  gain.gain.value=0;gain.gain.setTargetAtTime(back?.76:1,now,.009)
  src.connect(gain).connect(bus)
  src.onended=()=>{src.disconnect();gain.disconnect();if(voice?.src===src)voice=null}
  src.start(now,Math.max(0,offset))
  voice={src,gain,back,at:now,offset,rate}
 }
 function note(step,strength,pan){
  if(!ctx)unlock()
  if(!ctx||ctx.state!=='running'||document.hidden||ctx.currentTime-notes<.058)return
  const t=notes=ctx.currentTime
  muted=false;bus.gain.setTargetAtTime(.8,t,.008)
  const scale=[0,7,12,15,19,22,26,27,31,27,26,22,19,15,12,7]
  const freq=146.83*2**(scale[step%scale.length]/12)
  const space=ctx.createStereoPanner()
  space.pan.value=pan*1.5
  space.connect(bus)
  for(const [harmonic,vol,decay] of [[1,.145,1.15],[2.002,.069,.63],[3.01,.037,.32],[5.04,.024,.095]]){
   const osc=ctx.createOscillator(),gain=ctx.createGain()
   osc.frequency.value=freq*harmonic
   gain.gain.setValueAtTime(0,t)
   gain.gain.linearRampToValueAtTime(vol*strength,t+.006)
   gain.gain.exponentialRampToValueAtTime(.0001,t+decay)
   osc.connect(gain).connect(space)
   osc.start(t);osc.stop(t+decay+.01)
   osc.onended=()=>{osc.disconnect();gain.disconnect();if(harmonic===1)space.disconnect()}
  }
  return true
 }
 addEventListener('pagehide',stop)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 return {unlock,follow,stop,note}
}
