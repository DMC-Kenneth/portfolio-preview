// Measure the large layouts once. Both arrangements use the same photographs,
// links and native scroll range, including during a touch momentum scroll.
function mountSequence(root,rows){
 const items=rows.map(row=>({
   row,photo:row.querySelector('.work-drift'),name:row.querySelector('.work-name'),
   copy:row.querySelector('.work-copy'),pinned:row.classList.contains('pinned')
 }));
 const clamp=x=>Math.max(0,Math.min(1,x));
 const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 const px=x=>x.toFixed(2)+'px';
 let first,pitch,step,view,previous,active,point;
 let when=0,energy=0,until=0,frame=0,stamp=0;
 let lead=0,beat=0,fold=0,trail=0;
 const mix=(a,b,t)=>a+(b-a)*t;
 const fade=(lo,hi,v)=>smooth((v-lo)/(hi-lo));
 let cursorX=0,cursorY=0,stacked;
 function measure(){
   pitch=rows[0].getBoundingClientRect().height;
   first=root.offsetTop+rows[0].offsetTop+pitch/2;
   const w=innerWidth,h=innerHeight,small=w<=700,portrait=w<=1000||w<h;
   stacked=small;
   const landscape=h<520&&w>h;
   step=small?Math.min(w*.21,h*.109):portrait?w*.12:Math.min(w*.0755,h*.128);
   if(landscape)step=h*.17;
   const unit=landscape?h*.0184:small?w*.0167:portrait?w*.013:Math.min(w*.01,h*.0178);
   for(const a of items){
     const css=getComputedStyle(a.row);
     const read=k=>parseFloat(css.getPropertyValue('--'+k));
     a.side=read('side');
     a.x=a.photo.offsetLeft-a.row.offsetWidth/2;
     a.y=pitch*read('art-y');
     a.endX=landscape?read('lane')*w*.0125:small?a.side*w*.37:read('lane')*w*(portrait ? .0146 : .01);
     a.endY=step*read('lift');
     a.scale=unit*read('size')/a.photo.offsetWidth;
     a.width=a.photo.offsetWidth;
     a.height=a.photo.offsetHeight;
     a.shiftX??=0;a.shiftY??=0;
     a.depth=clamp((a.width/w-.22)*3);
     a.half=a.name.offsetWidth/2;
     a.reach=Math.max(0,Math.min(a.width*a.scale*.39,Math.abs(a.endX)-a.half-a.width*a.scale*.68-10));
     a.emphasis??=0;
   }
   previous=null;trail=0;
 }
 function select(a){
   if(active===a)return;
   active?.row.classList.remove('current');
   active=a;active?.row.classList.add('current');
 }
 // Exact solution of three cascaded dampers for a constant input over dt.
 // Keeping the three states lets a second flick redirect an opening spread
 // without discarding the velocity of the previous gesture.
 function progress(target,dt){
   const rate=target?10.1+Math.min(2.4,energy*2.2):6.95;
   const t=rate*dt*.001,e=Math.exp(-t);
   const a=lead-target,b=beat-target,c=fold-target;
   lead=target+a*e;
   beat=target+(b+t*a)*e;
   fold=clamp(target+(c+t*b+t*t*a*.5)*e);
   if(Math.max(Math.abs(a),Math.abs(b),Math.abs(c))<.0006)lead=beat=fold=target;
 }
 function draw(center,dt){
   // Compress the gaps proportionally. A remote row approaches the frame
   // gradually rather than covering most of the screen in the last frames.
   const gap=pitch*Math.pow(step/pitch,fold*(.84+.16*fold));
   const motion=beat-fold;
   const tracking=Math.tanh(trail/(view*.26));
   const index=fade(.41,.95,fold);
   const near=items[Math.round(center)];
   const small=innerWidth<=1000;
   const pointerMix=1-Math.exp(-dt/94);
   root.classList.toggle('folding',fold>.12);
   select(point||near);
   let moving=false;
   for(let i=0;i<items.length;i++){
     const a=items[i],d=i-center;
     const distance=Math.min(1,Math.abs(d)*.34);
     // The centre is the pivot. Give the adjacent rows extra space as
     // they leave, without moving the anchor or snapping the scroll.
     const outside=fade(.22,1.16,Math.abs(d));
     const release=Math.max(0,-motion);
     const offset=d*gap*(1+release*outside*.48);
     const edge=view*.5-Math.abs(offset);
     if(edge < -mix(pitch*.86,step*1.65,fold)){
       if(!a.away){
         a.row.style.opacity='0';a.row.style.transform='';a.away=true;
         a.shiftX=a.shiftY=a.emphasis=0;
       }
       continue;
     }
     if(a.away){a.row.style.opacity='';a.away=false}
     const phase=Math.tanh(2.5*offset/view);
     const over=point===a;
     const aim=point?Number(over):1-fade(.1,.92,Math.abs(d));
     const x=over?cursorX*a.reach:0,y=over?cursorY*step*.32:0;
     a.shiftX=mix(a.shiftX,x,pointerMix);
     a.shiftY=mix(a.shiftY,y,pointerMix);
     a.emphasis=mix(a.emphasis,aim,pointerMix);
     if(fold&&Math.abs(a.emphasis-aim)+Math.abs(a.shiftX-x)+Math.abs(a.shiftY-y)>.005)moving=true;

     // Use slightly different depth and timing for each image. The
     // translation is separate from the zoom so its centre stays anchored.
     const zoom=clamp(fold+motion*(.26-.14*distance-.09*a.depth)-release*(.19-.35*outside));
     const travel=clamp(fold+motion*(.08-.22*a.depth));
     const drift=step*(.32+.17*a.depth);
     const lift=a.endY-phase*drift+a.shiftY;
     const parallax=phase*pitch*(stacked ? .034 : .06+.038*a.depth);
     const carry=tracking*mix(pitch*(stacked ? .035 : .073),step*.27,fold);
     const artY=mix(a.y-parallax,lift,travel)+carry*(.69+.42*a.depth);
     const dx=(a.endX+a.shiftX-a.x)*travel;
     const scale=Math.pow(a.scale,zoom)*(1+a.emphasis*.14*zoom);
     const photoEdge=view*.5-Math.abs(offset+artY);
     const exposed=small?fade(40,40+Math.min(view*.19,gap*1.14),photoEdge):
       fade(0,Math.min(view*.23,gap*1.22),photoEdge+.45*a.height*scale);
     const strength=a.pinned ? .89+.11*a.emphasis : a.emphasis;
     const alpha=exposed*mix(1,strength,index);

     // Fade the description into a moving title. The title reaches the
     // centre before the gaps finish closing, then clears first on release.
     const reveal=fade(.19,.75,fold+motion*.57-distance*.085);
     const room=Math.abs(a.x+dx)-a.width*scale*.5-a.half;
     const name=reveal*fade(small?43:24,small?105:81,edge)*fade(-step*.34,2,room);
     const copyPhase=fold+motion*.24+outside*release*1.62;
     const copy=fade(-pitch*.075,pitch*.295,edge)*(1-fade(.045,.47,copyPhase));
     const copyY=phase*pitch*(stacked ? -.026 : .045)+carry*(stacked ? .78 : -.26);
     const nameX=-a.side*Math.max((1-reveal)*Math.min(step*.39,a.width*.12),Math.min(step*.36,6-room));
     const nameY=(1-reveal)*step*(.17+.16*phase)+tracking*fold*step*.036;
     const extra=offset-d*pitch;
     const row=a.row.style;
     row.transform=extra?'translate3d(0,'+px(extra)+',0)':'';
     if(copy||a.copyOn!==false){
       a.copy.style.opacity=copy.toFixed(3);
       a.copy.style.translate=px(a.side*fold*step*.34)+' '+px(copyY+fold*19);
       a.copy.style.pointerEvents=copy>.32?'auto':'none';
       a.copyOn=copy>0;
     }
     if(name||a.titleOn!==false){
       a.name.style.opacity=(name*(.48+.52*a.emphasis)).toFixed(3);
       a.name.style.translate=px(nameX)+' '+px(nameY);
       a.name.style.pointerEvents=name>.5?'auto':'none';
       a.titleOn=name>0;
     }
     a.photo.style.opacity=alpha.toFixed(3);
     a.photo.style.pointerEvents=alpha>.27?'auto':'none';
     a.photo.style.transform='translate3d(calc(-50% + '+px(dx)+'),calc(-50% + '+px(artY)+'),0) scale('+scale.toFixed(5)+')';
   }
   return moving;
 }
 // Read the latest scroll position on the frame being painted. The page's
 // scroll handler may itself be queued for later in this same frame.
 function animate(t){
   frame=0;
   renderFrame(t,scrollY,innerHeight);
 }
 function renderFrame(now,scroll,h){
   const dt=stamp?Math.max(0,now-stamp):16;
   const dy=previous==null?0:scroll-previous;
   const elapsed=now-when;
   previous=scroll;view=h;
   const center=(scroll+h*.5-first)/pitch;
   if(center< -1.6||center>items.length+.6){
     point=null;energy=trail=until=stamp=lead=beat=fold=0;
     if(root.classList.contains('folding'))draw(center,16);
     return;
   }
   if(dy){
     point=null;when=now;
     const speed=Math.abs(dy)/h;
     energy=(elapsed>250?0:energy*Math.exp(-elapsed/184))+Math.min(speed,.24);
     if(energy>.335&&center>-.6&&center<items.length-.35){
       until=now+740+Math.min(175,energy*145);
     }else if(until>now&&speed>.003)until=Math.max(until,now+730);
   }
   // Discontinuous navigation and resize must not inject a false impulse.
   trail=Math.abs(dy)>h*.56?0:trail*Math.exp(-dt/114)+dy;
   if(Math.abs(trail)<.18)trail=0;
   if(center>items.length-.42||center<-.62)until=0;
   const target=now<until?1:0;
   if(!target)point=null;
   progress(target,dt);
   const moving=draw(center,dt);
   stamp=now;
   if(trail||fold!==target||moving||(target&&now<until))frame=requestAnimationFrame(animate);
 }
 function update(scroll,h){
   if(!frame)renderFrame(performance.now(),scroll,h);
 }
 root.addEventListener('pointermove',e=>{
   if(fold<.82||e.pointerType==='touch')return;
   const row=e.target.closest('.work-row');
   point=row?items[rows.indexOf(row)]:null;
   if(point){
     if(e.target.closest('.work-name')){
       const b=point.name.getBoundingClientRect();
       cursorX=2*clamp((e.clientX-b.left)/b.width)-1;
       cursorY=2*clamp((e.clientY-b.top)/b.height)-1;
     }else cursorX=cursorY=0;
     until=performance.now()+970;
   }
 },{passive:true});
 root.addEventListener('pointerleave',()=>{point=null});
 root.addEventListener('keydown',e=>{
   if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
   const i=rows.indexOf(e.target.closest('.work-row'));
   if(i<0)return;
   e.preventDefault();
   const n=e.key==='Home'?0:e.key==='End'?rows.length-1:Math.max(0,Math.min(rows.length-1,i+(e.key==='ArrowDown'?1:-1)));
   rows[n].focus({preventScroll:true});
   scrollTo({top:first+n*pitch-innerHeight/2,behavior:'smooth'});
 });
 measure();
 return {measure,update,root,start:()=>Math.round(first-innerHeight*.5),restore(){},
   destroy(){cancelAnimationFrame(frame)}};
}
