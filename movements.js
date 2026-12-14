(()=>{
const pages=Array.from(document.querySelectorAll('.page'))
const canvas=document.getElementById('continuum'),g=canvas.getContext('2d')
const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches
const {sin,cos,PI,exp,min,max}=Math
const clamp=x=>max(0,min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
const mix=(a,b,p)=>a+(b-a)*p
let tone='#ff854d',track=0
window.addEventListener('recordchange',e=>{tone=e.detail.tone;track=e.detail.track;dirty=true})
const cloud=window.opusCloud,rail=document.querySelector('.rail')
// Every movement is sampled on the same mesh. Row and column identity never changes.
const rows=66,cols=111,N=rows*cols
const shapes=Array.from({length:5},()=>new Float32Array(N*2))
function vertex(shape,index,x,y,angle=0){
 const mesh=shapes[shape]
 mesh[index*2]=x*cos(angle)-y*sin(angle)
 mesh[index*2+1]=x*sin(angle)+y*cos(angle)
}
function summit(x,z){
 const h=-195*exp(-((x+45+z*.24)**2/9500+z*z/14000))-125*exp(-((x-87)**2/5900+(z+54)**2/4800))+12*sin(x*.04+z*.035)+7*cos(z*.08-x*.028)
 return [x+z*.39,65+z*.58+h-x*.04]
}
for(let i=0;i<N;i++){
 const j=Math.floor(i/cols),u=(i%cols)/(cols-1),v=j/(rows-1),t=u*2-1
 vertex(0,i,...summit(226*t,(v-.5)*300))
 const x=t*290
 vertex(2,i,x,(v-.5)*95+exp(-x*x/37000)*(97*sin(x*.018+v*5+2)+58*sin(x*.035-v*3+2)+33*cos(x*.012+3)),-.245)
 // Wave lines wind into a double helix, then close around the contact details.
 const b=t*PI*1.52+v*1.15+(j%2)*PI
 vertex(3,i,254*t+22*cos(b),86*sin(b)+(v-.5)*37,-.33)
 vertex(4,i,(298+v*47)*cos(2*PI*u),(139+v*35)*sin(2*PI*u),-.32+(v-.5)*.27)
}
const coords=new Float32Array(N*2)
const particles=cloud.dust.map(([a,r,z,v,l,id],i)=>({
 index:2*((i*3371)%N),phase:a,depth:z,strength:v,delay:l,hot:id===1
}))
let runwayEnd,W,H,mobile,dpr,chapters,first,dirty=true
function measure(){
 W=canvas.clientWidth;H=canvas.clientHeight;mobile=W<=760;dpr=min(2,devicePixelRatio)
 if(canvas.width!==Math.round(W*dpr)||canvas.height!==Math.round(H*dpr)){
 canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr)
 }
 chapters=pages.map((page,i)=>{
 const rect=page.getBoundingClientRect(),title=page.querySelector('h2').getBoundingClientRect()
 const top=page.offsetTop+page.offsetParent.getBoundingClientRect().top+scrollY, bottom=top+rect.height
 const titleEl=page.querySelector('h2')
 const y=i===4?rect.height*.5:mobile?titleEl.offsetTop+title.height+W*(i===1?.426:.28):titleEl.offsetTop+title.height*.5+(i===1?H*.035:0)
 const width=i===4?min(W*(mobile?1.48:1.02),H*1.38):mobile?W*.96:min(W*.55,H*.98)*(i===1?.93:1)
 return {top,bottom,x:i===4||mobile?W*.5:W*.744,y,width}
 })
 first=chapters[0].top
 runwayEnd=document.querySelector(".opening").offsetHeight-document.querySelector("#opus-zero").offsetHeight
 dirty=false
}
const watch=new ResizeObserver(()=>dirty=true)
for(const el of [...pages,canvas,document.querySelector('.opening')])watch.observe(el)
window.addEventListener('resize',()=>dirty=true)
function glow(x,y,r,color){
 const fade=g.createRadialGradient(x,y,0,x,y,r)
 fade.addColorStop(0,color);fade.addColorStop(1,'transparent')
 g.fillStyle=fade;g.fillRect(x-r,y-r,2*r,2*r)
}
// The camera follows the title, travels through the interlude and lands on the next title.
function shot(y){
 if(y<first){
 const p=clamp((y-runwayEnd)/(first-runwayEnd)),s=ease((p-.33)/.67)
 const dest=chapters[0]
 return {from:0,to:0,p:0,gather:p,x:mix(W*.5,dest.x,s),y:mix(H*.48,dest.y,s)+H*.08*sin(p*PI),width:mix(min(W*1.1,H*1.48),dest.width,s),light:1}
 }
 for(let i=0;i<4;i++){
 const start=chapters[i],end=chapters[i+1]
 if(y>=end.top)continue
 const mid=(start.bottom+end.top-H)*.5
 const p=clamp((y-start.top)/(mid-start.top)),q=clamp((y-mid)/(end.top-mid))
 const progress=.49*ease((p-.22)/.78)+.51*ease(q/.86)
 const center=min(W*1.1,H*1.48)
 const peak=H*.49
 const fade=.13+.87*max(1-ease(p/.39),ease((p-.36)/.54))
 return {from:i,to:i+1,p:progress,gather:1,
 x:mix(mix(start.x,W*.5,ease((p-.23)/.77)),end.x,ease(q)),
 y:mix(mix(start.y,peak,ease(p)),end.y,ease(q)),
 width:mix(mix(start.width,center,ease(p)),end.width,ease(q)),
 light:mix(fade,1,ease(q))*(mobile&&i<3?1-.47*sin(PI*q)**4:1)}
 }
 return {...chapters[4],from:4,to:4,p:0,gather:1,light:1}
}
// Fold a continuous ribbon around an inclined orbit. Each line keeps its
// vertex order as the summit rolls into the loop and unfolds into sound.
function ribbon(time){
 const phase=.38*sin(time*.32)
 for(let j=0;j<rows;j++){
  const v=2*j/(rows-1)-1
  for(let k=0;k<cols;k++){
   const a=2*PI*k/(cols-1)
   const twist=2*a+phase+.34*v
   const radius=192+68*v*cos(twist)+26*cos(3*a+phase)
   const z=82*sin(2*a+.55+phase)+75*v*sin(twist)
   const depth=1+.00053*(radius*sin(a)-z)
   vertex(1,j*cols+k,radius*cos(a)*depth,(.54*radius*sin(a)+.84*z)*depth,-.42+phase*.22)
  }
 }
}
function render(cam,scroll,time){
 const {from,to,p,x,y,width,light,gather}=cam
 const size=width/700,surge=sin(PI*p),arrival=ease((gather-.14)/.62)
 const musicWeight=from===2?1-p:to===2?p:0
 const accent=musicWeight>.5?tone:'#ff592c'
 const ribbonWeight=from===1?1-p:to===1?p:0
 if(ribbonWeight>0)ribbon(quiet?0:time)
 const A=shapes[from],B=shapes[to]
 const cameraTilt=.21*sin(2*PI*p)
 const ca=cos(cameraTilt),sa=sin(cameraTilt)
 g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H)
 g.globalAlpha=arrival
 glow(x,y,width*.55,'#27365285');if(musicWeight){g.globalAlpha=musicWeight*light;glow(x,y,width*.48,tone+'39')}
 for(let j=0;j<rows;j++){
 const v=j/(rows-1)
 const s=clamp(p+.115*surge*sin(v*4.1-.9))
 for(let i=j*cols;i<(j+1)*cols;i++){
 const k=i*2,t=(i%cols)/(cols-1)
 const u=mix(A[k],B[k],s)+surge*55*sin(v*5+t*4+p*5)
 const w=mix(A[k+1],B[k+1],s)+surge*68*cos(t*5-v*4+p*3)
 coords[k]=x+(u*ca-w*sa)*size
 coords[k+1]=y+(u*sa+w*ca)*size
 }
 }
 // Each filament grows out of its particles. It thins into dust while the camera turns.
 const ring=from===4?1:to===4?p:0
 const ink=light*ease((arrival-.28)/.72)*(1-.66*surge)*(1-.68*ring)
 for(let j=0;j<rows&&ink>.001;j++){
 const v=j/(rows-1),start=j*cols*2
 g.globalAlpha=ink*(.23+.54*sin(v*PI))
 g.lineWidth=mix(.82,.74,ribbonWeight)
 g.strokeStyle=j===27&&from!==0?accent:'#d1dfff'
 g.beginPath()
 for(let k=start;k<start+2*cols;k+=2)g.lineTo(coords[k],coords[k+1])
 g.stroke()
 }
 const take=cloud.blend,shift=sin(PI*gather)
 for(let i=0;i<particles.length;i++){
 const {index,phase,depth,strength,delay,hot}=particles[i]
 const v=ease((gather-.15*delay)/.85)
 const swirl=shift*(1-v)*min(W,H)*.36
 const flight=surge*size*(24+delay**3*180)
 const dx=cos(phase+gather*3.5+p*4),dy=sin(phase+gather*3.5+p*4)
 let xx=mix(cloud.positions[2*i],coords[index],v)+dx*(swirl+flight)
 let yy=mix(cloud.positions[2*i+1],coords[index+1],v)+dy*(swirl+flight)
 // A few far-away stars remain in orbit to preserve depth between chapters.
 if(i%6===0){
 xx=mix(xx,W*(depth+.5),v)
 yy=mix(yy,H*(.5+.58*sin(phase+scroll/H*.17)),v)
 }
 const power=(.18+.8*strength)*mix(take,light*(.38+.93*surge+1.25*shift),v)
 g.globalAlpha=min(1,power)*(i%6===0?1:1-.58*ribbonWeight)
 g.fillStyle=hot?accent:'#d8e5ff'
 const radius=.35+strength*strength*1.25+(surge+shift)*delay*1.4
 g.fillRect(xx,yy,radius,radius)
 if(flight>7&&strength>.55){
 g.globalAlpha*=.54;g.strokeStyle=g.fillStyle;g.lineWidth=.7
 g.beginPath();g.moveTo(xx,yy);g.lineTo(xx+dy*flight*.12,yy-dx*flight*.12);g.stroke()
 }
 }
 // A single orange point threads all five forms.
 const climb=ease((scroll-first+H*.54)/H)
 const route=u=>summit(-47+29*sin(u*6)-50*u,125*u)
 const strand=35+50*(.5+.5*sin(scroll/H*2))
 const orbit=(cols-1)*((time*.055+.09)%1)
 const k=2*(27*cols+Math.floor(strand))
 const weight=from===0?1-ease(p*2):0
 let ex=mix(coords[k],coords[k+2],strand%1),ey=mix(coords[k+1],coords[k+3],strand%1)
 if(weight){
 g.globalAlpha=weight*ink;g.lineWidth=1.45;g.strokeStyle='#ff592c';g.beginPath()
 for(let j=0;j<=80;j++){const [a,b]=route(j/80);g.lineTo(x+a*size,y+b*size)}
 g.stroke()
 const [a,b]=route(1-climb);ex=mix(ex,x+a*size,weight);ey=mix(ey,y+b*size,weight)
 }
 g.globalAlpha=light*arrival
 if(ribbonWeight>0){
  const m=2*(27*cols+Math.floor(orbit)),w=ease(ribbonWeight)
  ex=mix(ex,mix(coords[m],coords[m+2],orbit%1),w)
  ey=mix(ey,mix(coords[m+1],coords[m+3],orbit%1),w)
 }
 glow(ex,ey,27,accent+'dd');g.fillStyle=accent;g.beginPath();g.arc(ex,ey,3.6,0,PI*2);g.fill()
}
const music=document.querySelector('#soul audio')
let current=scrollY,last=-100,prev=0,musicFrame=-100
function wave(t){
 for(let i=0;i<N;i++){
  const v=Math.floor(i/cols)/(rows-1),x=(i%cols/(cols-1)*2-1)*290
  const envelope=exp(-x*x/37000)
  const pulse=track===0?sin(t*11)*.11:track===1?sin(t*1.45)*.16:sin(t*5.24)*.11
  const f=track===0?.021:track===1?.012:.026
  const y=sin(x*f+v*5+2+t*.85)*94+sin(x*f*2-v*3+2-t*.91)*(track===1?28:54)+33*cos(x*.012+3+t*.34)
  vertex(2,i,x,(v-.5)*95+envelope*(1+pulse)*y,-.245)
 }
}
function paint(t){
 requestAnimationFrame(paint)
 const dt=min(80,t-prev);prev=t
 current+=(scrollY-current)*(quiet?1:1-exp(-dt/80))
 const movingRibbon=!quiet&&chapters&&current>chapters[1].top-H&&current<chapters[1].bottom
 const animate=!quiet&&!music.paused&&chapters&&current>chapters[2].top-H&&current<chapters[2].bottom
 if(!dirty&&Math.abs(last-current)<.12&&current>first&&(!(animate||movingRibbon)||t-musicFrame<32))return
 if(animate||dirty)wave(quiet?0:music.currentTime)
 musicFrame=t
 if(dirty)measure()
 if(current<runwayEnd-H*.15){
  if(last>=runwayEnd-H*.15)g.clearRect(0,0,W,H)
  last=current;return
 }
 last=current
 const header=ease((current-first+H*.25)/(H*.16))
 rail.style.opacity=header
 rail.style.visibility=header===0?'hidden':'visible'
 let cam=shot(current)
 if(quiet){
 const near=chapters.findIndex(c=>current<c.bottom-H*.18)
 const idx=near<0?4:near
 cam={...chapters[idx],from:idx,to:idx,p:0,gather:1,light:current<first-H*.4?0:1}
 }
 if(cam.from===2&&cam.p<.55){
  const deckProgress=(current-chapters[2].top)/H
  cam.light*=1-.72*ease((deckProgress-.14)/.26)*(1-ease((cam.p-.22)/.33))
 }
 if(cam.from===3&&cam.p<.5){
  const reading=ease((current-chapters[3].top)/(.26*H))
  cam.light*=1-.86*reading*(1-ease(cam.p/.46))
 }
 render(cam,current,quiet?0:t/1000)
 for(let i=0;i<pages.length;i++){
 const c=chapters[i],dist=(c.top-current)/H
 const visibility=quiet?1:mobile&&i<4?ease((.41-dist)/.26):ease(((i===0?.62:.79)-dist)/.46)
 pages[i].style.opacity=visibility
 pages[i].style.setProperty('--lift',((1-visibility)*44)+'px')
 }
}
requestAnimationFrame(paint)
})()
