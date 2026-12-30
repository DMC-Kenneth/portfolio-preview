(()=>{
 const fine=matchMedia('(any-hover:hover) and (any-pointer:fine)');
 const quiet=matchMedia('(prefers-reduced-motion:reduce)');
 const cursor=document.getElementById('cursor'),label=cursor.firstElementChild;
 const media='[data-cursor],.tiles .entry img,.next img,.essay img,.bio img';
 const type='.identity,.statement h2,.aside h3,.summary,.choices a,.archive h1,.list .entry h2,.caseTitle,.chapter header h1,.chapter header p,.brief>div:first-child,.outro,.next h2,.address,.rows h3';
 const targets=media+','+type;
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('width','0');svg.setAttribute('height','0');svg.setAttribute('aria-hidden','true');
 svg.style.cssText='position:fixed;overflow:hidden;pointer-events:none';
 // Red and green encode a gentle convex surface. Blue carries the
 // footprint of a moving stroke, independent of its direction.
 let mapURL;
 function brush(){
   if(mapURL)return mapURL;
   const tile=document.createElement('canvas'),n=256;
   tile.width=tile.height=n;
   const ctx=tile.getContext('2d'),map=ctx.createImageData(n,n);
   for(let i=0;i<n*n;i++){
     const x=(i%n+.5)*2/n-1,y=(Math.floor(i/n)+.5)*2/n-1;
     // A slightly asymmetric footprint displaces strokes of type without
     // expanding whole lines. The boundary and its first derivative vanish.
     const r=Math.min(1,x*x+y*y),w=(1-r)**3;
     const ripple=.077*w*Math.sin(7*x-3*y)*Math.cos(5*y+x);
     const lens=-(.65+.48*r)*w;
     map.data.set([128+255*(x*lens+ripple*.62),128+255*(y*lens-ripple),255*w,255],4*i);
   }
   ctx.putImageData(map,0,0);
   return mapURL=tile.toDataURL();
 }
 document.body.append(svg);
 // Independent surfaces allow the last photograph to settle while the
 // next line of type starts bending. Only photographs receive motion blur.
 function surface(photo){
   const defs=document.createElementNS(svg.namespaceURI,'defs');
   svg.append(defs);
   defs.innerHTML='<filter id="'+(photo?'photo-flow':'type-flow')+'" x="-13%" y="-21%" width="126%" height="142%" color-interpolation-filters="sRGB">'+
     '<feFlood flood-color="#808000" result="neutral"/>'+
     '<feImage preserveAspectRatio="none" result="field"/>'+
     '<feComposite in="field" in2="neutral" operator="over" result="map"/>'+
     '<feColorMatrix in="map" type="matrix" result="pull"/>'+
     '<feDisplacementMap in="SourceGraphic" in2="pull" xChannelSelector="R" yChannelSelector="G" scale="0" result="bent"/>'+
     (photo?
       '<feGaussianBlur in="bent" stdDeviation="0" edgeMode="duplicate" result="trail"/>'+
       '<feColorMatrix in="map" type="matrix" result="blurMask"/>'+
       '<feComposite in="trail" in2="blurMask" operator="in" result="soft"/>'+
       '<feComposite in="bent" in2="blurMask" operator="out" result="clear"/>'+
       '<feComposite in="soft" in2="clear" operator="arithmetic" k2="1" k3="1" result="sweep"/>'+
       '<feColorMatrix in="map" type="matrix" result="veil"/>'+
       '<feComposite in="sweep" in2="veil" operator="out"/>':'')+'</filter>';
   const image=defs.querySelector('feImage'),distort=defs.querySelector('feDisplacementMap');
   const [pull,blurMask,veil]=defs.querySelectorAll('feColorMatrix');
   const blur=defs.querySelector('feGaussianBlur');
   const alpha=(node,v)=>node.setAttribute('values','0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 '+v.toFixed(3)+' 0 0');
   let el=null,pageY=0,cx=0,cy=0,vx=0,vy=0,px=0,py=0,at=0,amount=0,radius=0,live=false;
   function clear(){
     el?.classList.remove('refracting',photo?'photo-flow':'type-flow');
     el=null;vx=vy=amount=0;live=false;
   }
   function aim(node,x,y,t){
     if(!node){live=false;return}
     if(node!==el){
       clear();el=node;
       if(!image.hasAttribute('href'))image.setAttribute('href',brush());
       const sz=Math.min(node.offsetWidth,Math.max(82,node.offsetHeight*1.5));
       radius=photo?Math.min(285,sz*.64,innerWidth*.208):Math.min(178,Math.max(82,sz*.76),innerWidth*.15);
     }
     if((!live&&t-at>95)||t-at>390||Math.hypot(x-px,y-py)>innerWidth*.46){
       cx=x;cy=y;vx=vy=0;
     }
     px=x;py=y;pageY=scrollY;at=t;live=true;
   }
   function scroll(){
     if(!el)return;
     // A receding stroke stays attached to the cover during a wheel glide.
     const delta=scrollY-pageY;
     cy-=delta;py-=delta;pageY=scrollY;
     if(performance.now()-at>48)live=false;
   }
   function draw(now,dt){
     if(!el)return false;
     if(!el.isConnected){clear();return false}
     const age=Math.max(now-at,0);
     const goal=live?Math.exp(-Math.max(0,age-69)/(photo?236:154)):0;
     amount+=(goal-amount)*(1-Math.exp(-dt/(goal>amount?55:photo?118:94)));
     if((amount<.009&&goal<.01)||age>1510){clear();return false}
     const lag=1-Math.exp(-dt/(held?116:photo?99:65)),dx=(px-cx)*lag,dy=(py-cy)*lag;
     const catchup=1-Math.exp(-dt/(photo?99:84));
     vx+=(dx/dt-vx)*catchup;vy+=(dy/dt-vy)*catchup;
     cx+=dx;cy+=dy;
     const b=el.getBoundingClientRect(),sx=el.offsetWidth/b.width,sy=el.offsetHeight/b.height;
     if(!isFinite(sx+sy)||!sx||!sy){clear();return false}
     const speed=Math.hypot(vx,vy),motion=Math.tanh(speed*1.34);
     const ax=vx/(speed||1),ay=vy/(speed||1);
     const r=radius*(.86+.13*amount+.10*motion);
     const rx=r*(1+.39*motion*ax*ax),ry=r*(1+.39*motion*ay*ay);
     image.setAttribute('x',((cx-b.left-rx)*sx).toFixed(2));
     image.setAttribute('y',((cy-b.top-ry)*sy).toFixed(2));
     image.setAttribute('width',(2*rx*sx).toFixed(2));
     image.setAttribute('height',(2*ry*sy).toFixed(2));
     // Keep letter stems readable even on fast reversals. The centre follows
     // the hand, while the shoulders stretch and return to the baseline.
     const power=amount*(held?1.12:1)*(photo?radius*.465:Math.min(23,radius*.135));
     const swell=photo?.16+.10*motion:.6+.22*motion;
     const bias=.5-swell*128/255;
     // Shear perpendicular to the motion. A diagonal gesture stretches
     // along its path and only slightly compresses the cross section.
     const tug=(photo?-.372:-.28)*motion;
     const skew=ax*ay*motion*(photo?.45:.26);
     const bx=bias-skew*128/255;
     pull.setAttribute('values',[swell,skew,tug*ax,0,bx,skew,swell,tug*ay,0,bx,0,0,0,0,0,0,0,0,1,0].join(' '));
     distort.setAttribute('scale',power.toFixed(2));
     if(photo){
       const smear=motion*amount*Math.min(23,radius*.098);
       blur.setAttribute('stdDeviation',(smear*Math.pow(Math.abs(ax),2.65)+.01).toFixed(2)+' '+(smear*Math.pow(Math.abs(ay),2.65)+.01).toFixed(2));
       alpha(blurMask,1.42*motion*amount);
       alpha(veil,amount*(.25-.17*motion));
     }
     if(!el.classList.contains('refracting'))el.classList.add('refracting',photo?'photo-flow':'type-flow');
     return true;
   }
   return {aim,draw,clear,scroll};
 }
 const lettering=surface(false),artwork=surface(true);
 let raf=0,last=0,x=0,y=0,held=false,down=null,scrolled=0,tx=0,ty=0;
 // Native touch scrolling can cancel a PointerEvent before the finger
 // is lifted. Track passive touch events independently of the mouse and
 // apply individual transforms so scroll-timeline transforms still run.
 let contact=null,touchFrame=0,tip=null;
 function release(){
   cancelAnimationFrame(touchFrame);touchFrame=0;tip=null;
   if(!contact)return;
   const {node,origin}=contact;
   for(const prop of ['scale','translate','rotate'])node.style.removeProperty(prop);
   node.style.transformOrigin=origin;
   node.classList.remove('touch-flow');contact=null;
 }
 function bend(now){
   touchFrame=0;
   if(quiet.matches||document.hidden)return release();
   if(tip){
     const {x,y,t}=tip;tip=null;
     const hit=document.elementFromPoint(x,y);
     const el=hit&&!hit.closest('dialog,input,textarea,.line,#menu')&&hit.closest(targets);
     if(el){
       const photo=el.matches(media);
       if(contact?.node!==el){
         release();
         const rect=el.getBoundingClientRect();
         contact={node:el,origin:el.style.transformOrigin,x,y,t,photo,dx:0,dy:0,gain:0};
         el.style.transformOrigin=(x-rect.left)+'px '+(y-rect.top)+'px';
         el.classList.add('touch-flow');
       }
       const c=contact;
       c.dx=.55*c.dx+.45*(x-c.x);c.dy=.55*c.dy+.45*(y-c.y);
       c.t=t;c.x=x;c.y=y;
     }
   }
   if(!contact)return;
   const c=contact,age=Math.max(0,now-c.t),dt=Math.min(70,now-(c.last||now-16));
   if(age>865||!c.node.isConnected)return release();
   c.last=now;
   c.gain+=(Math.exp(-Math.max(0,age-82)/149)-c.gain)*(1-Math.exp(-dt/62));
   const amount=c.gain*(c.photo?1:.72);
   const dx=Math.tanh(c.dx/11),dy=Math.tanh(c.dy/11);
   c.node.style.scale=(1+.041*amount)+' '+(1+amount*(.057+.035*Math.abs(dy)));
   c.node.style.translate=(dx*amount*8)+'px '+((dy*9-2)*amount)+'px';
   c.node.style.rotate=(amount*(dx*.86-dy*.5))+'deg';
   touchFrame=requestAnimationFrame(bend);
 }
 function touch(e){
   if(quiet.matches||e.touches.length!==1||document.body.classList.contains('modal'))return release();
   const t=e.touches[0];
   tip={x:t.clientX,y:t.clientY,t:performance.now()};
   if(!touchFrame)touchFrame=requestAnimationFrame(bend);
 }
 for(const event of ['touchstart','touchmove'])document.addEventListener(event,touch,{passive:true});
 document.addEventListener('touchcancel',release,{passive:true});
 function reset(e){
   if(e?.pointerType==='touch')return;
   release();
   lettering.clear();artwork.clear();
   cancelAnimationFrame(raf);raf=last=0;held=false;down=null;
   cancelAnimationFrame(scrolled);scrolled=0;
   cursor.className='';document.body.classList.remove('has-pen');
 }
 window.resetPen=reset;
 function draw(now){
   raf=0;
   if(document.hidden||quiet.matches)return reset();
   const dt=last?Math.max(1,Math.min(70,now-last)):16;last=now;
   const a=lettering.draw(now,dt),b=artwork.draw(now,dt);
   const gain=1-Math.exp(-dt/(cursor.classList.contains('action')?71:39));
   tx+=(x-tx)*gain;ty+=(y-ty)*gain;
   cursor.style.transform='translate3d('+tx.toFixed(2)+'px,'+ty.toFixed(2)+'px,0)';
   if(a||b||Math.hypot(tx-x,ty-y)>.15)raf=requestAnimationFrame(draw);
   else last=0;
 }
 function indicate(el){
   if(!el||el.closest('dialog,input,textarea,select,[contenteditable=true]'))return reset();
   const action=el.closest('[data-cursor]')?.dataset.cursor||
     (el.closest('.tiles .entry,.next,.essay a')?'View':'');
   const title=action==='View'?'Discover':action;
   if(label.textContent!==title)label.textContent=title;
   cursor.classList.toggle('action',!!title);
   cursor.classList.toggle('corner',!!el.closest('#menu'));
   cursor.classList.toggle('link',!title&&!!el.closest('a,button'));
   cursor.classList.toggle('dragging',held);
   cursor.classList.add('visible');document.body.classList.add('has-pen');
 }
 function track(e){
   if(e.pointerType==='touch')return;
   if(e.pointerType!=='mouse'||!fine.matches||quiet.matches||e.buttons>1)return reset();
   const hit=e.target instanceof Element?e.target:document.elementFromPoint(e.clientX,e.clientY);
   if(!hit||hit.closest('dialog,input,textarea,select,[contenteditable=true]'))return reset();
   const t=performance.now();
   x=e.clientX;y=e.clientY;held=!!(e.buttons&1);
   if(!cursor.classList.contains('visible')||Math.hypot(tx-x,ty-y)>innerWidth*.46){tx=x;ty=y}
   indicate(hit);
   if(down&&Math.hypot(x-down.x,y-down.y)>7)down.moved=true;
   const el=hit.closest('.line')||!canBend||(held&&window.getSelection()?.isCollapsed===false)?null:hit.closest(targets);
   const photo=el?.matches(media);
   artwork.aim(photo?el:null,x,y,t);
   lettering.aim(photo?null:el,x,y,t);
   if(!raf)raf=requestAnimationFrame(draw);
 }
 const canBend=CSS.supports('filter','url(#type-flow)');
 document.addEventListener('pointermove',track,{passive:true});
 document.addEventListener('pointerdown',e=>{
   if(quiet.matches||e.pointerType!=='mouse'||e.button!==0)return;
   held=true;cursor.classList.add('dragging');
   const node=e.target.closest('[data-cursor],.tiles .entry,.next');
   down=node?{node,x:e.clientX,y:e.clientY,moved:false}:null;
 },{passive:true});
 document.addEventListener('dragstart',e=>{if(down&&down.node.contains(e.target))e.preventDefault()});
 document.addEventListener('pointerup',()=>{held=false;cursor.classList.remove('dragging')},{passive:true});
 document.addEventListener('click',e=>{
   if(down?.moved&&e.detail>0&&down.node.contains(e.target)){
     e.stopImmediatePropagation();e.preventDefault();
   }
   down=null;
 },true);
 document.addEventListener('scroll',()=>{
   if(!document.body.classList.contains('has-pen'))return;
   lettering.scroll();artwork.scroll();
   if(!scrolled)scrolled=requestAnimationFrame(()=>{scrolled=0;indicate(document.elementFromPoint(x,y))});
 },{passive:true});
 document.addEventListener('pointerout',e=>{if(!e.relatedTarget&&e.pointerType!=='touch')reset()});
 for(const event of ['pointercancel','keydown','resize','blur','hashchange','pagehide'])window.addEventListener(event,reset,{passive:true});
 document.addEventListener('visibilitychange',reset);
 fine.addEventListener('change',reset);quiet.addEventListener('change',reset);
})();
