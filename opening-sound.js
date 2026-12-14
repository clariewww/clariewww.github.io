function openingSound(){
 let context,clips,output,enabled=true
 const files=['gather','ignite'].map(name=>fetch('effects/'+name+'.wav')
  .then(response=>response.arrayBuffer()).catch(()=>null))
 function stop(){
  if(!output)return
  const fade=output,now=context.currentTime
  output=null
  fade.gain.setTargetAtTime(0,now,.006)
  setTimeout(()=>fade.disconnect(),55)
 }
 function unavailable(){
  stop()
  enabled=false
 }
 function begin(){
  stop()
  if(!enabled||document.hidden||scrollY>2)return
  try{
   if(!context){
    context=new AudioContext({latencyHint:'interactive'})
    clips=files.map(file=>file.then(data=>context.decodeAudioData(data)).catch(unavailable))
   }
   context.resume().catch(unavailable)
   output=context.createGain()
   output.connect(context.destination)
  }catch{unavailable()}
 }
 function play(index,when){
  if(!output)return
  const channel=output
  clips[index].then(buffer=>{
   if(!buffer||channel!==output||document.hidden||scrollY>2)return
   const late=(performance.now()-when)/1000
   if(late>=buffer.duration)return
   const src=context.createBufferSource()
   src.buffer=buffer
   src.connect(channel)
   src.onended=()=>src.disconnect()
   src.start(context.currentTime+Math.max(0,-late),Math.max(0,late))
  })
 }
 addEventListener('scroll',()=>{if(scrollY>2)stop()},{passive:true})
 addEventListener('pagehide',stop)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 return {gather(t){begin();play(0,t)},ignite(t){play(1,t)},stop}
}
