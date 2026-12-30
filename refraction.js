// A local displacement field moves over the real type and pictures. No duplicate
// text layers, rasterised fonts or reads from the artwork are required.
(()=>{
 const fine=matchMedia('(any-hover:hover) and (any-pointer:fine)');
 const reduce=matchMedia('(prefers-reduced-motion:reduce)');
 const cursor=document.querySelector('#cursor');
 const media='[data-cursor],.tiles .entry img,.peek,.next img,.essay img,.bio img';
 const type='.identity,.statement h2,.aside h3,.summary,.choices a,.archive h1,.list .entry h2,.caseTitle,.chapter header,.brief>div:first-child,.outro,.next h2,.contact h2';
 const active=media+','+type;
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('width',0);svg.setAttribute('height',0);svg.setAttribute('aria-hidden','true');
 svg.style.position='fixed';
 svg.innerHTML=`<defs>
 <filter id="paper-lens" x="-12%" y="-32%" width="124%" height="164%" color-interpolation-filters="sRGB">
  <feFlood flood-color="#808080" result="zero"/>
  <feImage preserveAspectRatio="none" result="field"/>
  <feComposite in="field" in2="zero" operator="over" result="mapped"/>
  <feColorMatrix type="matrix" result="flow"/>
  <feDisplacementMap in="SourceGraphic" in2="flow" xChannelSelector="R" yChannelSelector="G" scale="0" result="sharp"/>
  <feDisplacementMap in="SourceGraphic" in2="flow" xChannelSelector="R" yChannelSelector="G" scale="0" result="echo"/>
  <feComposite in="sharp" in2="echo" operator="arithmetic" k2=".8" k3=".2" result="ink"/>
  <feColorMatrix in="mapped" type="matrix" result="pressure"/>
  <feComposite in="ink" in2="pressure" operator="out" result="cut"/>
  <feComposite in="pressure" in2="ink" operator="in" result="bevel"/>
  <feOffset in="bevel" dx="1" dy="1" result="glint"/>
  <feMerge><feMergeNode in="glint"/><feMergeNode in="cut"/></feMerge>
 </filter></defs>`;
 document.body.append(svg);
 const field=svg.querySelector('feImage'),rotate=svg.querySelector('feColorMatrix'),[warp,echo]=svg.querySelectorAll('feDisplacementMap');
 const pressure=svg.querySelector('[result="pressure"]'),glint=svg.querySelector('feOffset');
 let ready=false,pen=null,idle;
 function hide(){
   clearTimeout(idle);
   pen?.classList.remove('under-pen');
   pen=null;cursor.classList.remove('visible','action');
 }
 function show(el,e){
   if(pen!==el){
     pen?.classList.remove('under-pen');
     pen=el;
     cursor.textContent=el.dataset.cursor||'';
     cursor.classList.toggle('action',!!el.dataset.cursor);
     pen.classList.add('under-pen');
   }
   cursor.style.transform='translate3d('+e.clientX+'px,'+e.clientY+'px,0)';
   cursor.classList.add('visible');
   clearTimeout(idle);
   if(el.matches('.hero'))idle=setTimeout(hide,1470);
 }
 function prepare(){
   const canvas=document.createElement('canvas'),n=256;
   canvas.width=canvas.height=n;
   const ctx=canvas.getContext('2d'),tex=ctx.createImageData(n,n);
   // R/G are the curved lens. B is the drag profile, rotated toward the
   // instantaneous direction of travel in the filter's colour matrix.
   for(let i=0;i<n*n;i++){
     const x=(i%n+.5)*2/n-1,y=(Math.floor(i/n)+.5)*2/n-1;
     const q=x*x+y*y,r=Math.sqrt(q),a=Math.max(0,1-q)**3;
     const wake=Math.sin(17*r-1.4+2.1*x-.8*y)*a;
     const lens=(-1.28+.28*Math.cos(12*r))*a;
     tex.data.set([128+255*(lens*x+.047*wake),128+255*(lens*y+.034*wake),
        128+124*a*(.78+.21*Math.cos(12*r+1.8*y)),255],i*4);
   }
   ctx.putImageData(tex,0,0);
   const source=canvas.toDataURL();
   field.setAttributeNS('http://www.w3.org/1999/xlink','xlink:href',source);
   field.setAttribute('href',source);ready=true;
 }
 let target=null,frame=0,last=0,move=0,x=0,y=0,cx=0,cy=0,vx=0,vy=0,force=0;
 let inside=false,photo=false,radius=0,amplitude=0;
 const now=()=>performance.now();
 let finger=null,parts=null,lens=null;
 function photoLens(img){
   const holder=img.parentElement;
   if(!holder.matches('.cover,.montage,.peek,.lead button,.gallery button')||!img.naturalWidth)return null;
   const a=holder.getBoundingClientRect(),b=img.getBoundingClientRect(),css=getComputedStyle(img);
   const sx=holder.offsetWidth/a.width,sy=holder.offsetHeight/a.height;
   const spot=document.createElement('div');
   spot.style.opacity=0;spot.className='touch-lens';spot.setAttribute('aria-hidden','true');
   Object.assign(spot.style,{width:b.width*sx+'px',height:b.height*sy+'px',
     backgroundImage:'url("'+img.currentSrc+'")',backgroundPosition:css.objectPosition,
     backgroundSize:css.objectFit==='contain'?'contain':'cover'});
   holder.append(spot);
   return {spot,sx,sy,left:b.left,top:b.top,x:(b.left-a.left)*sx,y:(b.top-a.top)*sy};
 }
 function magnify(){
   const {spot,sx,sy,left,top,x,y}=lens;
   const u=(cx-left)*sx,v=(cy-top)*sy,f=force*(reduce.matches?.55:1);
   const z=1+.19*f;
   const pos=(u-radius)+'px '+(v-radius)+'px';
   spot.style.maskSize=spot.style.webkitMaskSize=(2*radius)+'px '+(2*radius)+'px';
   spot.style.maskPosition=spot.style.webkitMaskPosition=pos;
   spot.style.transform='translate3d('+(x+u*(1-z))+'px,'+(y+v*(1-z))+'px,0) scale('+z+')';
   spot.style.opacity=Math.min(1,f*1.8);
 }
 // Filtering a whole composited text block can clip WebKit tiles. On touch,
 // move only the live letters or words near the contact, never the whole bitmap.
 function measureInk(el){
   const copy=el.matches('.summary')?el.querySelector('a:not(.line)'):el;
   if(copy?.matches('.statement h2,.aside h3,.summary a')&&!copy.children.length){
     const words=copy.textContent.split(/(\s+)/).map(word=>{
       if(!word.trim())return word;
       const span=document.createElement('span');span.className='ink-unit';span.textContent=word;return span;
     });
     copy.replaceChildren(...words);
   }
   const units=[...el.querySelectorAll('.ink-unit')];
   if(el.matches('.identity'))units.push(el.querySelector('p'));
   if(!units.length)units.push(el);
   return units.map(node=>{
     const b=node.getBoundingClientRect();
     return {node,x:b.left+b.width/2,y:b.top+b.height/2,w:b.width,h:b.height,
       glyph:node.parentElement.matches('.name-word'),active:false};
   });
 }
 function resetPart(p){
     p.node.style.removeProperty('translate');
     p.node.style.removeProperty('scale');
     p.node.style.removeProperty('rotate');
     p.active=false;
 }
 function clearInk(){
   if(parts)for(const p of parts)if(p.active)resetPart(p);
 }
 function bend(){
   const motion=reduce.matches?.56:1;
   const drag=Math.max(-1,Math.min(1,vx*1.22));
   for(const p of parts){
     const dx=p.x-cx,dy=p.y-cy;
     const rx=radius+(p.glyph?0:p.w*.44),ry=radius+p.h*.28;
     const d=Math.max(0,1-dx*dx/(rx*rx)-dy*dy/(ry*ry));
     if(!d){
       if(p.active)resetPart(p);
       continue;
     }
     const amount=d*d*force*motion;
     const weight=p.glyph?1:.58;
     const lift=weight*amount;
     const tx=(Math.max(-9,Math.min(9,dx*.093))+drag*5.5)*lift;
     const ty=(Math.max(-6,Math.min(6,dy*.08))-5)*lift;
     p.node.style.translate=tx.toFixed(2)+'px '+ty.toFixed(2)+'px';
     p.node.style.scale=(1+lift*(p.glyph?.072:.036)).toFixed(3)+' '+(1+.19*lift).toFixed(3);
     p.node.style.rotate=((drag*2.8-3*dx/rx)*lift).toFixed(2)+'deg';
     p.active=true;
   }
 }

 function reset(){finger=null;hide();release()}
 function release(){
   cancelAnimationFrame(frame);frame=0;last=0;force=0;
   clearInk();parts=null;
   lens?.spot.remove();lens=null;
   if(target)target.classList.remove('refracting');
   target=null;inside=false;
 }
 function paint(){
   frame=0;
   if(!target?.isConnected||document.hidden||document.querySelector('dialog[open]'))return reset();
   const t=now(),dt=last?Math.max(1,Math.min(50,t-last)):16;last=t;
   const age=t-move;
   const held=finger!==null&&inside;
   const goal=held?1:inside?Math.exp(-Math.max(0,age-90)/175):0;
   force+=(goal-force)*(1-Math.exp(-dt/(goal>force?58:112)));
   const catchup=1-Math.exp(-dt/(parts||lens?35:54));
   const dx=(x-cx)*catchup,dy=(y-cy)*catchup;
   vx+=(dx/dt-vx)*(1-Math.exp(-dt/69));
   vy+=(dy/dt-vy)*(1-Math.exp(-dt/69));
   cx+=dx;cy+=dy;
   if(!held&&(age>1120||(force<.012&&goal<.01))){
     clearInk();target.classList.remove("refracting");force=0;last=0;vx=vy=0;
     if(!inside||parts||lens)release();
     return;
   }
   if(parts||lens){
     if(lens)magnify();else bend();
     if(!held||age<470)frame=requestAnimationFrame(paint);
     return;
   }
   const b=target.getBoundingClientRect();
   const sx=target.offsetWidth/b.width,sy=target.offsetHeight/b.height;
   if(!isFinite(sx+sy)||!sx||!sy)return reset();
   const speed=Math.hypot(vx,vy),k=Math.min(1.05,.95*speed)/(speed||1);
   const ax=-vx*k,ay=-vy*k;
   const radiusNow=radius*(.94+.12*force+.15*Math.min(1,speed));
   field.setAttribute('x',((cx-b.left-radiusNow)*sx).toFixed(2));
   field.setAttribute('y',((cy-b.top-radiusNow)*sy).toFixed(2));
   field.setAttribute('width',(2*radiusNow*sx).toFixed(2));
   field.setAttribute('height',(2*radiusNow*sy).toFixed(2));
   const offset=d=>.5-(1+d)*128/255;
   rotate.setAttribute('values',[1,0,ax,0,offset(ax),0,1,ay,0,offset(ay),0,0,0,0,0,0,0,0,1,0].join(' '));
   const strength=amplitude*force*(.58+.45*Math.min(1,speed));
   warp.setAttribute('scale',strength.toFixed(2));
   echo.setAttribute('scale',(strength*(photo?.88:1-.41*Math.min(1,speed))).toFixed(2));
   // Blue is the local brush pressure. Lift the ink just within the moving
   // spot and leave a narrow, illuminated edge opposite the dragging hand.
   const fade=force*(photo?.36:.93)*(.52+.87*Math.min(speed,1));
   pressure.setAttribute('values',[0,0,0,0,.986,0,0,0,0,.979,0,0,0,0,.965,0,0,fade,0,-128/255*fade].join(' '));
   glint.setAttribute('dx',(.7+ax*strength*.24).toFixed(2));
   glint.setAttribute('dy',(1.1+ay*strength*.24).toFixed(2));
   target.classList.add('refracting');
   // A stationary fingertip holds the lens without continuously repainting it.
   if(!held||age<580)frame=requestAnimationFrame(paint);
 }
 function leave(){
   if(!target||!inside)return;
   inside=false;
   if(!frame)release();
 }
 function track(e){
   const touch=e.pointerType==='touch';
   if(touch&&finger!==e.pointerId)return;
   if(!touch&&(finger!==null||e.pointerType!=='mouse'||!fine.matches))return;
   if(reduce.matches&&!touch)return reset();
   // Touch implicitly captures the first element, even after crossing a letter or image.
   const hit=touch?document.elementFromPoint(e.clientX,e.clientY):e.target;
   if(!touch&&e.buttons&&!hit?.closest('.hero'))return reset();
   const item=hit?.closest(active);
   const zone=hit?.closest('.hero')||item;
   if(!zone||hit.closest('.line,dialog,.down')||(!touch&&!CSS.supports('filter','url(#paper-lens)'))){
     hide();return leave()
   }
   if(!touch)show(zone,e);
   if(!item)return leave();
   // WebKit can drop composited children when their clipping parent is filtered.
   const picture=item.matches(media);
   const el=picture?item.querySelector('img:not(.prior)')||item:item;
   const native=touch||navigator.maxTouchPoints>0;
   if(!native&&!ready)prepare();
   const t=now();
   if(el!==target){
     release();target=el;photo=picture;
     if(native&&picture)lens=photoLens(el);
     if(native&&!lens)parts=measureInk(el);
     const rect=el.getBoundingClientRect();
     const size=Math.min(rect.width,Math.max(rect.height*1.5,85));
     radius=photo?Math.min(247,size*.56,innerWidth*.19):Math.min(216,Math.max(78,size*.73),innerWidth*.16);
     amplitude=photo?radius*.369:Math.min(49,radius*.166);
     if(touch){
       radius=Math.min(photo?215:155,Math.max(90,size*.74),innerWidth*.35);
       amplitude=radius*(photo?.43:.33);
       force=.46;
     }
   }
   if(!inside||t-move>290||Math.hypot(x-e.clientX,y-e.clientY)>innerWidth*.45){cx=e.clientX;cy=e.clientY;vx=vy=0}
   x=e.clientX;y=e.clientY;inside=true;move=t;
   if(!frame)frame=requestAnimationFrame(paint);
 }
 document.addEventListener('pointerdown',e=>{
   reset();
   if(e.pointerType!=='touch'||!e.isPrimary||e.target.closest('dialog,input,.down,#menu,#sound,#all,.mark'))return;
   finger=e.pointerId;
   track(e);
 },{passive:true});
 document.addEventListener('pointermove',track,{passive:true});
 document.addEventListener('pointerup',e=>{
   if(e.pointerId!==finger)return;
   finger=null;
   if(!target||!inside)return;
   // Let even a quick tap bloom after the finger uncovers the type.
   move=now();last=0;
   if(!frame)frame=requestAnimationFrame(paint);
 },{passive:true});
 document.addEventListener('pointerout',e=>{if(e.pointerType==='mouse'&&!e.relatedTarget&&finger===null)reset()});
 for(const event of ['pointercancel','keydown','scroll','resize','blur','hashchange','pagehide'])window.addEventListener(event,reset,{passive:true});
 document.addEventListener('visibilitychange',reset);
 reduce.addEventListener('change',reset);fine.addEventListener('change',reset);
})();
