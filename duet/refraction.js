(()=>{
 const fine=matchMedia('(any-hover:hover) and (any-pointer:fine)');
 let gpu=null;
 try{gpu=window.createPaperSurface()}catch(error){console.warn('Using SVG refraction',error)}
 let tracing=null;
 function hover(item){
   if(item===tracing)return;
   tracing?.classList.remove('tracing');tracing=item;item?.classList.add('tracing');
 }
 const mainCursor=document.querySelector('#cursor');
 let cursor=mainCursor;
 const modalCursor=mainCursor.cloneNode(false);
 modalCursor.removeAttribute('id');modalCursor.className='dialog-pen';
 const media='[data-cursor],.entry img,.peek,.next img,.essay img,.bio img,.making img';
 const type=[
   '.identity','.work-name','.work-intro','.work-credit','h1,h2,h3','.summary>a:first-child','.choices a','.address','.outro a',
   '.chapter header p','.bio p','.essay p','.rows p,.rows span','.clients a',
   '.caseTitle>span','.brief p','.entry span','.aside>span','.next>span',
   'footer p','.footline span','.film-sheet p,.film-kicker','.making p,.newsletter p',
   '.sequence-name,.still-count','.cinema-strip:not(.pulling) .film-label','.studio #help'
 ].join(',');
 const active=media+','+type;
 // A narrow band outside the photograph lets a stroke enter and leave
 // continuously without expanding the clickable link or covering any type.
 const frames=new Set();
 const nearby=new IntersectionObserver(entries=>{
   for(const {target,isIntersecting} of entries){
     if(isIntersecting&&target.isConnected)frames.add(target);else frames.delete(target);
   }
 },{rootMargin:'96px'});
 function watch(root,add){
   if(root.nodeType!==1||root.matches('canvas'))return;
   const change=node=>{
     if(add)nearby.observe(node);
     else{nearby.unobserve(node);frames.delete(node)}
   };
   if(root.matches(media))change(root);
   root.querySelectorAll(media).forEach(change);
 }
 watch(document.body,true);
 new MutationObserver(records=>{
   for(const r of records){
     r.removedNodes.forEach(n=>watch(n,false));
     r.addedNodes.forEach(n=>watch(n,true));
   }
 }).observe(document.body,{childList:true,subtree:true});
 function nearFrame(hit,x,y){
   const open=hit.closest('dialog');
   let nearest=null,distance=Infinity;
   for(const frame of frames){
     if(frame.closest('dialog')!==open)continue;
     if(frame.matches('.work-frame')&&!frame.closest('.current,.pinned,.previewing,.story:not(.folding)'))continue;
     const b=frame.getBoundingClientRect();
     if(!b.width||!b.height)continue;
     const dx=Math.max(b.left-x,x-b.right,0),dy=Math.max(b.top-y,y-b.bottom,0);
     const gap=Math.hypot(dx,dy);
     if(gap<distance&&gap<Math.min(92,Math.max(28,Math.min(b.width,b.height)*.26))){
       nearest=frame;distance=gap;
     }
   }
   return nearest;
 }
 const control='a,button,[data-cursor]';
 const ignored='video,audio,iframe,input,textarea,select,[contenteditable=true],.studio>canvas:not(.paper-surface)';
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
 let ready=false,pen=null;
 function hide(){
   pen?.classList.remove('under-pen');
   pen=null;cursor.classList.remove('visible','action','link','pull');
   document.documentElement.classList.remove('ink-input');
 }
 function show(el,e,hit){
   const dialog=hit.closest('dialog[open]'),touch=e.pointerType==='touch';
   const next=dialog?modalCursor:mainCursor;
   if(dialog&&modalCursor.parentNode!==dialog)dialog.append(modalCursor);
   if(cursor!==next){hide();cursor=next}
   const card=hit.closest('.film-card'),pull=!!hit.closest('.cinema-strip.pulling');
   const label=pull||hit.closest('.film-label')?'':el?.dataset.cursor||(card?(card.querySelector('video,.film-open i')?'Play':'View'):'');
   const link=!!hit.closest(control);
   if(pen!==el){
     pen?.classList.remove('under-pen');pen=el;
     if(pen&&!touch)pen.classList.add('under-pen');
   }
   if(cursor.textContent!==label)cursor.textContent=label;
   cursor.classList.toggle('action',!!label);
   cursor.classList.toggle('fingertip',touch);
   cursor.classList.toggle('link',link&&!label&&!touch);
   cursor.classList.toggle('pull',pull);
   const width=label&&e.clientX>innerWidth-72?62:0;
   cursor.style.transform='translate3d('+e.clientX+'px,'+e.clientY+'px,0)';
   cursor.style.setProperty('--label-x',width?'-62px':'0px');
   cursor.classList.add('visible');
   document.documentElement.classList.toggle('ink-input',!touch);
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
 let finger=null;
 // Sample the recent path in milliseconds, independent of the display rate.
 const history=[],trail=new Float32Array(16),ages=[42,101,188,324];
 function wetPath(t,ax,ay){
   const head={t,x:cx,y:cy,ax,ay};
   if(!history.length||t-history.at(-1).t>=12)history.push(head);
   while(history.length>1&&history[1].t<t-350)history.shift();
   let j=history.length-1,b=head;
   for(let i=0;i<4;i++){
     const at=t-ages[i];
     while(j>0&&history[j].t>at)b=history[j--];
     const a=history[j],k=Math.max(0,Math.min(1,(at-a.t)/(b.t-a.t||1)));
     trail[4*i]=a.x+(b.x-a.x)*k-cx;
     trail[4*i+1]=a.y+(b.y-a.y)*k-cy;
     trail[4*i+2]=a.ax+(b.ax-a.ax)*k;
     trail[4*i+3]=a.ay+(b.ay-a.ay)*k;
   }
 }
 function reset(){mouse=null;finger=null;hover(null);hide();leave();release()}
 function release(){
   gpu?.release();cancelAnimationFrame(frame);frame=0;last=0;force=0;
   if(target)target.classList.remove('refracting');
   target=null;inside=false;history.length=0;
 }
 function paint(){
   frame=0;
   if(!target?.isConnected||document.hidden||target.closest('[hidden]')||(!target.closest('dialog')&&document.querySelector('dialog[open]')))return reset();
   if(photo&&target.matches('.prior')){
     const fresh=target.parentElement.querySelector('img:not(.prior)');
     if(!fresh?.naturalWidth)return release();
     target=fresh;
     try{gpu?.start(target,true)}catch{gpu?.release()}
   }
   const t=now(),dt=last?Math.max(1,Math.min(50,t-last)):16;last=t;
   const age=t-move;
   const drying=1-Math.exp(-Math.max(0,age-38)/210);
   const goal=inside?Math.exp(-Math.max(0,age-(photo?122:80))/(photo?186:190)):0;
   force+=(goal-force)*(1-Math.exp(-dt/(goal>force?47:photo?136:149)));
   const catchup=1-Math.exp(-dt/(photo?52:41));
   const dx=(x-cx)*catchup,dy=(y-cy)*catchup;
   vx+=(dx/dt-vx)*(1-Math.exp(-dt/69));
   vy+=(dy/dt-vy)*(1-Math.exp(-dt/69));
   cx+=dx;cy+=dy;
   if(age>1280||(force<.012&&goal<.01)){
     target.classList.remove("refracting");force=0;last=0;vx=vy=0;
     release();
     return;
   }
   const speed=Math.hypot(vx,vy),k=Math.min(1.05,1.16*speed)/(speed||1);
   const ax=-vx*k,ay=-vy*k;
   const radiusNow=radius*(.94+.12*force+.15*Math.min(1,speed));
   const strength=amplitude*force*(.56+.56*Math.min(1,speed));
   const second=strength*(photo?.88:1-.41*Math.min(1,speed));
   const fade=force*(photo?.36:.85)*(.49+.9*Math.min(speed,1));
   wetPath(t,ax,ay);
   const blend=Math.min(1,force*3.4);
   if(gpu?.draw(target,cx,cy,radiusNow*1.34,ax,ay,strength,fade,drying,blend,trail)){
     frame=requestAnimationFrame(paint);return;
   }
   const b=target.getBoundingClientRect();
   const sx=target.offsetWidth/b.width,sy=target.offsetHeight/b.height;
   if(!isFinite(sx+sy)||!sx||!sy)return reset();
   if(!ready)prepare();
   field.setAttribute('x',((cx-b.left-radiusNow)*sx).toFixed(2));
   field.setAttribute('y',((cy-b.top-radiusNow)*sy).toFixed(2));
   field.setAttribute('width',(2*radiusNow*sx).toFixed(2));
   field.setAttribute('height',(2*radiusNow*sy).toFixed(2));
   const offset=d=>.5-(1+d)*128/255;
   rotate.setAttribute('values',[1,0,ax,0,offset(ax),0,1,ay,0,offset(ay),0,0,0,0,0,0,0,0,1,0].join(' '));
   warp.setAttribute('scale',strength.toFixed(2));
   echo.setAttribute('scale',second.toFixed(2));
   // Blue is the local brush pressure. Lift the ink just within the moving
   // spot and leave a narrow, illuminated edge opposite the dragging hand.
   pressure.setAttribute('values',[0,0,0,0,.986,0,0,0,0,.979,0,0,0,0,.965,0,0,fade,0,-128/255*fade].join(' '));
   glint.setAttribute('dx',(.7+ax*strength*.24).toFixed(2));
   glint.setAttribute('dy',(1.1+ay*strength*.24).toFixed(2));
   target.classList.add('refracting');
   frame=requestAnimationFrame(paint);
 }
 function leave(){
   if(!target||!inside)return;
   inside=false;
   if(!frame)frame=requestAnimationFrame(paint);
 }
 // Re-hit-test the last screen position once per moving frame. This is
 // a visual sample, never a synthetic mouse event or a selection request.
 let mouse=null,pendingHit=0;
 function remember(e){
   mouse={clientX:e.clientX,clientY:e.clientY,pointerType:'mouse',isPrimary:true,buttons:0,sample:true};
 }
 window.refreshWorkPointer=root=>{
   if(!mouse||pendingHit||finger!==null||pressed)return;
   pendingHit=requestAnimationFrame(()=>{
     pendingHit=0;
     if(!mouse||pressed||finger!==null||!root.isConnected||document.hidden)return;
     const hit=document.elementFromPoint(mouse.clientX,mouse.clientY);
     if(!hit||!root.contains(hit)){
       if(pen&&root.contains(pen)){show(null,mouse,document.body);leave()}
       return;
     }
     const sample={...mouse,target:hit};
     work?.follow(sample);
     track(sample);
   });
 };
 document.addEventListener('wheel',e=>{
   if((e.clientX||e.clientY)&&!e.ctrlKey&&!e.buttons&&fine.matches)remember(e);
 },{passive:true});
 function track(e){
   const touch=e.pointerType==='touch';
   if(touch&&finger!==e.pointerId)return;
   if(!touch&&(finger!==null||!['mouse','pen'].includes(e.pointerType)))return;
   if(!e.sample&&e.pointerType==='mouse'&&!e.buttons)remember(e);
   const hit=touch?document.elementFromPoint(e.clientX,e.clientY):e.target;
   if(!hit?.closest||hit.closest(ignored)||(!touch&&e.buttons&&!pressed&&!hit.closest('.cinema-strip')&&
       !(e.buttons===1&&hit.closest(media)&&getSelection()?.isCollapsed))){
     hover(null);hide();return leave();
   }
   const direct=hit.closest('.identity')||hit.closest(active);
   const item=direct||(!hit.closest('button,#navigation,.cinema,.mark')&&nearFrame(hit,e.clientX,e.clientY));
   if(pressed&&e.buttons&&Math.hypot(e.clientX-pressed.x,e.clientY-pressed.y)>8)pressed.moved=true;
   const zone=hit.closest(control)||direct;
   hover(touch?direct:null);
   if(!touch||item||zone||hit.closest('.hero'))show(zone,e,hit);
   else hide();
   if(!item)return leave();
   const picture=item.matches(media);
   const el=picture?item.querySelector('img:not(.prior)')||item:item;
   if(picture&&!el.naturalWidth)return leave();
   const t=now();
   if(el!==target){
     const same=picture&&photo&&el.parentElement===target?.parentElement&&target.matches('.prior');
     if(!same)release();
     target=el;photo=picture;
     try{gpu?.start(el,photo)}catch(error){gpu?.release()}
     const rect=el.getBoundingClientRect();
     const size=Math.min(rect.width,Math.max(rect.height*1.5,85));
     const font=parseFloat(getComputedStyle(el.querySelector('h1')||el).fontSize)||16;
     const scale=Math.min(1,Math.max(.3,font/48));
     radius=photo?Math.min(247,size*.56,Math.max(108,innerWidth*.19)):
       Math.min(221,Math.max(62,font*3.45),Math.max(87,innerWidth*.175));
     amplitude=photo?radius*.342:Math.min(51,radius*(.158+.086*scale),font*.76);
   }
   if(!inside||t-move>290||Math.hypot(x-e.clientX,y-e.clientY)>innerWidth*.45){cx=e.clientX;cy=e.clientY;vx=vy=0;history.length=0}
   x=e.clientX;y=e.clientY;inside=true;move=t;
   if(!frame)frame=requestAnimationFrame(paint);
 }
 let pressed=null;
 document.addEventListener('dragstart',e=>{
   if(pressed&&e.target.closest(media+',.entry,.next,.essay a'))e.preventDefault();
 });
 document.addEventListener('click',e=>{
   if(pressed?.moved&&e.detail){e.preventDefault();e.stopImmediatePropagation();reset()}
   pressed=null;
 },true);
 document.addEventListener('pointerdown',e=>{
   pressed=null;
   if(e.pointerType==='mouse'&&e.button===0&&e.target.closest(media)){
     pressed={x:e.clientX,y:e.clientY};track(e);return;
   }
   reset();
   if(e.pointerType!=='touch'||!e.isPrimary||e.target.closest(ignored+',.down,#menu,#sound,#all,.mark,.dismiss,.player'))return;
   finger=e.pointerId;
   track(e);
 },{passive:true});
 document.addEventListener('pointermove',track,{passive:true});
 document.addEventListener('pointerup',e=>{
   if(pressed){const held=pressed;setTimeout(()=>{if(pressed===held)pressed=null},0)}
   cursor.classList.remove('pull');
   if(e.pointerId!==finger)return;
   finger=null;hover(null);hide();leave();
   // The same envelope that follows the last mouse sample finishes a swipe.
 },{passive:true});
 document.addEventListener('pointerout',e=>{if(e.pointerType==='mouse'&&!e.relatedTarget&&finger===null)reset()});
 // Scroll can move the underlying hit target without another pointer event.
 document.addEventListener('scroll',()=>{
   if(finger!==null)return reset();
   // Preserve the active texture across scroll events. The next painted
   // position may still be on exactly the same name or image.
   if(mouse&&(target?.closest('.work-index')||pen?.closest('.work-index')))return;
   if(target)release();
   pen?.classList.remove('under-pen');pen=null;
   cursor.classList.remove('action','link','pull');
   if(cursor.textContent)cursor.textContent='';
 },{capture:true,passive:true});
 document.addEventListener('close',reset,true);
 document.addEventListener('click',reset,true);
 for(const event of ['pointercancel','keydown','resize','blur','hashchange','pagehide'])window.addEventListener(event,reset,{passive:true});
 document.addEventListener('visibilitychange',reset);
 fine.addEventListener('change',reset);
})();
