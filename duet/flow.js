// Measure the large layouts once. Both arrangements use the same photographs,
// links and native scroll range, including during a touch momentum scroll.
function mountSequence(root,rows){
 const items=rows.map(row=>({
   row,photo:row.querySelector('.work-drift'),name:row.querySelector('.work-name'),
   copy:row.querySelector('.work-copy'),credit:row.querySelector('.work-credit'),pinned:row.classList.contains('pinned')
 }));
 const clamp=x=>Math.max(0,Math.min(1,x));
 const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 const px=x=>x.toFixed(2)+'px';
 let first,pitch,step,view,previous,active,point;
 let when=0,energy=0,until=0,stamp=0;
 let lead=0,beat=0,fold=0,trail=0,wake=0;
 let entered=false,rate=0;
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
     a.shiftX??=0;a.shiftY??=0;a.pullX??=0;a.pullY??=0;a.light??=0;
     // In the compact layout the inner lanes pass in front of the type.
     // Depth is independent of the responsive width of the open photograph.
     a.depth=1-fade(15.5,22.5,Math.abs(read('lane')));
     a.half=a.name.offsetWidth/2;
     a.limit=w*.5-(small?11:20);
     a.reach=Math.max(0,Math.min(a.width*a.scale*.36,Math.abs(a.endX)-a.half-a.width*a.scale*.77-10));
     a.emphasis??=0;
   }
   previous=null;trail=wake=0;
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
   // Open gently, then shorten the nearly invisible tail at full size.
   const requested=target?10.1+Math.min(2.4,energy*2.2):6.05+2.25*(1-fade(.025,.39,fold));
   // When the enlargement is interrupted, continue from its current
   // velocity. Blend into the faster closing cadence over several frames.
   rate=target&&entered?mix(rate,requested,1-Math.exp(-dt/82)):requested;
   const t=rate*dt*.001,e=Math.exp(-t);
   const a=lead-target,b=beat-target,c=fold-target;
   lead=target+a*e;
   beat=target+(b+t*a)*e;
   fold=clamp(target+(c+t*b+t*t*a*.5)*e);
   if(Math.max(Math.abs(a),Math.abs(b),Math.abs(c))<.0006)lead=beat=fold=target;
 }
 function draw(center,dt,correction=0){
   // Compress the gaps proportionally. A remote row approaches the frame
   // gradually rather than covering most of the screen in the last frames.
   const gap=pitch*Math.pow(step/pitch,fold*(.84+.16*fold));
   const motion=beat-fold;
   const release=Math.max(0,-motion)*fade(0,.078,-motion);
   const tracking=Math.tanh(trail/(view*.235));
   const depthMotion=Math.tanh(wake/(view*.246));
   // Suppress recoil from isolated notches. Wide, sustained movements
   // still carry the foreground past the type as the index comes to rest.
   const momentum=depthMotion*depthMotion;
   const passing=fade(.24,.91,Math.abs(tracking))*fold;
   // The residual movement fades with speed, without a cut-off as the
   // foreground catches up. Keep the title on the shorter response.
   const drift=depthMotion*(.19+.81*momentum);
   const index=fade(.41,.95,fold);
   const near=items[Math.round(center)];
   const small=innerWidth<=1000;
   const t=dt/51,decay=Math.exp(-t);
   const hover=(value,lead,goal)=>goal+((value-goal)+t*(lead-goal))*decay;
   root.classList.toggle('folding',fold>.12);
   select(near);
   let moving=false;
   for(let i=0;i<items.length;i++){
     const a=items[i],d=i-center;
     const distance=Math.min(1,Math.abs(d)*.34);
     const outside=fade(.22,1.16,Math.abs(d));
     const offset=d*gap*(1+release*outside*.78);
     const edge=view*.5-Math.abs(offset);
     if(edge < -mix(pitch*.86,step*2.25,fold)){
       if(!a.away){
         a.row.style.opacity='0';a.row.style.transform='';a.away=true;
         a.pullX=a.pullY=a.shiftX=a.shiftY=a.emphasis=a.light=0;
       }
       continue;
     }
     if(a.away){a.row.style.opacity='';a.away=false}
     const phase=Math.tanh(2.5*offset/view);
     const over=point===a;
     // Preview and navigation are independent. A resting pointer can
     // illuminate another title without changing the expansion target.
     const centreWeight=1-fade(.1,.92+passing*.28,Math.abs(d));
     const aim=Math.max(over ? .69 : 0,centreWeight);
     // A name passing under a parked cursor still reacts. The second
     // stage keeps the photo moving continuously across hit boundaries.
     const x=over?cursorX*a.reach:0,y=over?cursorY*step*.27:0;
     a.shiftX=hover(a.shiftX,a.pullX,x);
     a.shiftY=hover(a.shiftY,a.pullY,y);
     a.emphasis=hover(a.emphasis,a.light,aim);
     a.pullX=mix(x,a.pullX,decay);
     a.pullY=mix(y,a.pullY,decay);
     a.light=mix(aim,a.light,decay);
     if(fold&&Math.abs(a.emphasis-aim)+Math.abs(a.shiftX-x)+Math.abs(a.shiftY-y)>.005)moving=true;

     // Project the stills around a stable line of type. The foreground
     // travels with the gesture and the background has a longer response.
     // At speed the ink follows the title more closely than the
     // photographs do, keeping the centre legible through a reversal.
     const emphasis=mix(a.emphasis,aim,passing*.62);
     const z=a.depth;
     const impulse=mix(drift,tracking,.18+.46*z);
     const pass=step*(stacked ? .76 : 1);
     const depthY=pass*(phase*mix(-.74,.53,z)+impulse*mix(.61,-.43,z));
     const lift=a.endY+depthY+a.shiftY;
     const travel=clamp(fold+motion*(.16-.22*z));
     // Keep the selected image on one continuous growth curve while
     // adjacent photographs travel out of view at smaller sizes.
     const zoom=clamp(fold+motion*(.15-.12*z)+release*(.58*outside-.05));
     const parallax=phase*pitch*(stacked ? .034 : .05+.081*z);
     const carry=drift*pitch*(stacked ? .031 : .042+.052*z);
     const artY=mix(a.y-parallax+carry,lift,travel);
     // Ease out of the optical zoom without changing the photo's aspect
     // ratio. On release the image settles a little later inside the crop.
     const focus=1+index*((z-.5)*.27+.18*emphasis+momentum*(z-.45)*.14);
     const thumb=a.scale*focus;
     const scale=mix(Math.pow(thumb,zoom),mix(1,thumb,zoom),.48-.32*outside);
     const halfWidth=a.width*scale*.5;
     const sweep=pass*(.12*momentum+.075*phase*impulse)*(.35+.65*z);
     const lane=Math.min(a.limit-halfWidth,Math.abs(a.endX)+sweep);
     const dx=(a.side*lane+a.shiftX-a.x)*travel;
     const inset=release*(.21+.13*z)+momentum*(.03+.053*z);
     const pan=inset*a.height*.39*Math.tanh(-impulse*1.5-phase*.85);
     const photoEdge=view*.5-Math.abs(offset+artY);
     const exposed=small?fade(40,40+Math.min(view*.19,gap*1.14),photoEdge):
       fade(0,Math.min(view*.23,gap*1.22),photoEdge+.45*a.height*scale);
     const opacity=mix(.72,.97,z)-momentum*(1-z)*.10;
     const strength=a.pinned?mix(opacity,1,emphasis):emphasis;
     // Fade neighbours by position and progress, not speed. They must
     // stay clear of the central image as the opening slows to a stop.
     const peripheral=fade(.61,.99,Math.abs(d));
     const surround=1-peripheral*(1-fade(.38,.99,fold));
     const alpha=exposed*mix(1,strength,Math.max(index,peripheral))*surround;

     // Fade the description into a moving title. The title reaches the
     // centre before the gaps finish closing, then clears first on release.
     const reveal=fade(.3,.84,fold+motion*.55-distance*.1-release*(.16+outside*.56));
     const room=Math.abs(a.x+dx)-halfWidth-a.half;
     const name=reveal*fade(small?43:24,small?105:81,edge)*fade(-step*.34,2,room);
     const copyPhase=fold+motion*.23+release*(.04+outside*1.92);
     const written=1-fade(.065,.615,copyPhase);
     const copy=fade(-pitch*.075,pitch*.295,edge)*written;
     const credit=1-fade(.035,.31,copyPhase);
     const copyY=phase*pitch*(stacked ? -.026 : .055)+carry*(stacked ? .6 : -.1);
     const rise=(1-written)*Math.min(22,pitch*.036);
     const nameX=-a.side*Math.max((1-reveal)*Math.min(step*.39,a.width*.12),Math.min(step*.36,6-room));
     const nameY=(1-reveal)*step*(.17+.16*phase)+tracking*fold*step*.068;
     const extra=offset-d*pitch+correction;
     const row=a.row.style;
     row.transform=extra?'translate3d(0,'+px(extra)+',0)':'';
     if(copy||a.copyOn!==false){
       a.copy.style.opacity=copy.toFixed(3);
       a.copy.style.translate=px(a.side*fold*step*.34)+' '+px(copyY+rise);
       a.credit.style.opacity=credit.toFixed(3);
       a.credit.style.translate='0 '+px(10*(1-credit));
       a.copy.style.pointerEvents=copy>.32?'auto':'none';
       a.copyOn=copy>0;
     }
     if(name||a.titleOn!==false){
       a.name.style.opacity=(name*(.48+.52*emphasis)).toFixed(3);
       a.name.style.translate=px(nameX)+' '+px(nameY);
       a.name.style.pointerEvents=name>.5?'auto':'none';
       a.titleOn=name>0;
     }
     if(inset>.0002||a.cropping){
       a.cropping=inset>.0002;
       a.photo.style.setProperty('--photo-pan',a.cropping?
         'translate3d(0,'+px(pan)+',0) scale('+(1+inset).toFixed(4)+')':'none');
     }
     a.photo.style.opacity=alpha.toFixed(3);
     a.photo.style.pointerEvents=alpha>.27?'auto':'none';
     a.photo.style.transform='translate3d(calc(-50% + '+px(dx)+'),calc(-50% + '+px(artY)+'),0) scale('+scale.toFixed(5)+')';
   }
   return moving;
 }
 // Use the page's scroll clock. Subpixel correction cancels rounding
 // by the browser when it stores the document scroll offset as an integer.
 function update(scroll,h,now,correction){
   const dt=stamp?Math.max(0,now-stamp):16;
   const dy=previous==null?0:scroll-previous;
   const elapsed=now-when;
   previous=scroll;view=h;
   const center=(scroll+h*.5-first)/pitch;
   window.workMargins?.(items[Math.round(center)]?.row.dataset.id,center,
     fade(-.5,.32,center)*fade(-.5,.32,items.length-1-center)*(.39+.61*fade(.03,.8,fold)));
   if(center< -1.6||center>items.length+.6){
     point=null;entered=false;energy=trail=wake=until=stamp=lead=beat=fold=rate=0;
     if(root.classList.contains('folding'))draw(center,16);
     return;
   }
   if(dy){
     when=now;
     if(stepping&&Math.abs(dy)>pitch*.004)until=Math.max(until,now+440);
     const speed=Math.abs(dy)/h;
     if(dy*trail<0)energy*=.28;
     energy=stepping?0:(elapsed>250?0:energy*Math.exp(-elapsed/184))+Math.min(speed,.24);
     // Enter on the fourth spread. Once folded, the first three names
     // stay reachable on the way back up until the gesture settles.
     if(!stepping&&energy>.335&&center>=indexStart-.28&&center<items.length-.35){
       until=now+680+Math.min(170,energy*145);
     }else if(!stepping&&until>now&&speed>.003)until=Math.max(until,now+690);
   }
   // Discontinuous navigation and resize must not inject a false impulse.
   // A second low-pass follows changes of direction, including a new
   // swipe halfway through opening. Both terms decay in wall-clock time.
   if(!stepping&&Math.abs(dy)>h*.56)trail=wake=0;
   else{
     // Integrate a uniform displacement over the whole frame. The
     // secondary response takes longer to settle after a fast pass.
     const ms=Math.max(dt,1),fast=Math.exp(-ms/98),slow=Math.exp(-ms/142);
     const drive=dy*Math.pow(step/pitch,fold*(.84+.16*fold))*98/ms;
     wake=drive+(wake-drive)*slow+(trail-drive)*(fast-slow)*98/(98-142);
     trail=drive+(trail-drive)*fast;
   }
   if(Math.abs(wake)<.18)wake=0;
   if(Math.abs(trail)<.18)trail=0;
   if(center>items.length-.42||center<-.42){until=0;entered=false}
   const target=now<until||stepping?1:0;
   const prevFold=fold;
   if(!target&&fold<.5)point=null;
   progress(target,dt);
   // Use separate entry and exit thresholds. A wheel tick during
   // expansion belongs to the index until the spread has settled.
   if(!entered&&target&&fold>=.64){
     entered=true;
     if(now-lastWheel<850&&!stepping)landOnRow(ruler(),0,now);
   }else if(!target&&fold<.012)entered=false;
   const moving=draw(center,dt,correction);
   if(dy||fold!==prevFold||trail||wake)window.refreshWorkPointer?.(root);
   stamp=now;
   if(trail||wake||fold!==target||moving||target)queueUpdate();
 }
 function ruler(){
   if(!entered)return null;
   // A full spread is several times taller than a compact row. Keep
   // vertical travel small until the card is back in its thumbnail lane.
   const pace=Math.pow(step/pitch,1-fold*(.84+.16*fold));
   return {base:first-innerHeight*.5,pitch,step,last:items.length-1,pace};
 }
 function hold(now){
   // Repeated direction changes within a gesture only change the row
   // destination. The zoom gets a single, soft push on interruption.
   if(now>=until&&entered&&beat<fold)lead=mix(lead,1,.29);
   until=now+1040;
 }
 function follow(e){
   if(fold<.5||e.pointerType==='touch')return;
   const row=e.target.closest('.work-row');
   const next=row?items[rows.indexOf(row)]:null;
   let x=0,y=0;
   if(next&&e.target.closest('.work-name')){
     const b=next.name.getBoundingClientRect();
     x=2*clamp((e.clientX-b.left)/b.width)-1;
     y=2*clamp((e.clientY-b.top)/b.height)-1;
   }
   if(next===point&&cursorX===x&&cursorY===y)return;
   point=next;cursorX=x;cursorY=y;queueUpdate();
 }
 root.addEventListener('pointermove',follow,{passive:true});
 root.addEventListener('pointerleave',()=>{point=null;queueUpdate()});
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
 return {measure,update,root,ruler,hold,follow,start:(i=0)=>Math.round(first+i*pitch-innerHeight*.5),restore(){},
   destroy(){}};
}
