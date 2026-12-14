(()=>{
 const $=s=>document.querySelector(s)
 const player=$('#soul audio'),disc=$('#vinyl'),toggle=$('#playback')
 const tracks=[
  {title:'Adventure',style:'Jazz funk',description:'I brought the playful energy of the Mario games into my favourite genre, jazz funk.',color:'#ff854d',src:'music/adventure.mp3'},
  {title:'Depression',style:'Piano improvisation',description:'I improvised this piece at five in the morning.',color:'#8fb5ee',src:'music/depression.m4a'},
  {title:'Street Market · 香港街市',style:'Chinese instrumental',description:'The street market near my home in Hong Kong inspired this piece.',color:'#75d6af',src:'music/street-market.mp3'}
 ]
 let index=0
 function sync(){
  const playing=!player.paused&&!player.ended
  const action=playing?'Pause':'Play'
  $('#action').textContent=action
  toggle.classList.toggle('active',playing)
  disc.classList.toggle('playing',playing)
  disc.setAttribute('aria-label',playing?'Next record':'Play '+tracks[index].title)
 }
 function play(){
  const source=player.src
  $('#audio-error').textContent=''
  player.play().catch(error=>{
   if(source!==player.src||error.name==='AbortError')return
   $('#audio-error').textContent='Playback couldn’t start. Press Play to try again.'
   sync()
  })
 }
 function select(n,autoplay=true){
  player.pause()
  index=(n+tracks.length)%tracks.length
  const item=tracks[index]
  $('#soul').style.setProperty('--tone',item.color)
  $('#piece').textContent=item.title
  $('#genre').textContent=item.style
  $('#description').textContent=item.description
  $('#count').textContent=String(index+1).padStart(2,'0')+' / '+String(tracks.length).padStart(2,'0')
  player.src=item.src
  sync()
  if(autoplay)play()
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
   disc.animate([{transform:'scale(.96)'},{transform:'scale(1)'}],{duration:360,easing:'ease-out'})
  window.dispatchEvent(new CustomEvent('recordchange',{detail:{tone:item.color,track:index}}))
 }
 $('#next').onclick=()=>select(index+1)
 $('#prev').onclick=()=>select(index-1)
 disc.onclick=()=>player.paused?play():select(index+1)
 toggle.onclick=()=>player.paused?play():player.pause()
 player.onended=()=>{if(index+1<tracks.length)select(index+1);else sync()}
 player.onplay=player.onpause=sync
 player.volume=.65
 select(0,false)
})()
