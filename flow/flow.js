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
 let first,pitch,step,view,y,previous,when=0,energy=0,fold=0,until=0,frame=0,stamp=0,active,point;
 let cursorX=0,cursorY=0,stacked;
 function measure(){
   pitch=rows[0].getBoundingClientRect().height;
   first=root.offsetTop+rows[0].offsetTop+pitch/2;
   const w=innerWidth,h=innerHeight,small=w<=700,portrait=w<=1000||w<h;
   stacked=small;
   step=small?Math.min(w*.21,h*.109):portrait?w*.12:Math.min(w*.0755,h*.128);
   const unit=small?w*.0167:portrait?w*.013:Math.min(w*.01,h*.0178);
   for(const a of items){
     const css=getComputedStyle(a.row);
     const read=k=>parseFloat(css.getPropertyValue('--'+k));
     a.side=read('side');
     a.x=a.photo.offsetLeft-a.row.offsetWidth/2;
     a.y=pitch*read('art-y');
     a.endX=small?a.side*w*.37:read('lane')*w*(portrait ? .0146 : .01);
     a.endY=step*read('lift');
     a.scale=unit*read('size')/a.photo.offsetWidth;
     a.width=a.photo.offsetWidth;
     a.height=a.photo.offsetHeight;
     a.shiftX=a.shiftY=0;
     a.half=a.name.offsetWidth/2;
     a.emphasis=0;
   }
   previous=null;
 }
 function select(a){
   if(active===a)return;
   active?.row.classList.remove('current');
   active=a;active?.row.classList.add('current');
 }
 function draw(dt=16){
   const center=(y+view/2-first)/pitch;
   const nearest=items[Math.round(center)];
   const k=smooth(fold),index=smooth((fold-.35)/.58);
   const spacing=pitch+(step-pitch)*k;
   root.classList.toggle('folding',fold>.32);
   select(point||nearest);
   for(let i=0;i<items.length;i++){
     const a=items[i],d=i-center,offset=d*spacing;
     if(Math.abs(offset)>view*.5+pitch){
       if(!a.away){
         a.row.style.opacity='0';a.row.style.transform='';a.away=true;
       }
       continue;
     }
     if(a.away){a.row.style.opacity='';a.away=false}
     const phase=Math.tanh(2.5*offset/view);
     const drift=-phase*step*(i%2 ? .41 : .31);
     const lift=a.endY+drift;
     const over=point===a,amount=1-Math.exp(-dt/(over?85:155));
     const travel=Math.max(0,Math.min(a.width*a.scale*.39,Math.abs(a.endX)-a.half-a.width*a.scale*.68-10));
     a.shiftX+=((over?cursorX*travel:0)-a.shiftX)*amount;
     a.shiftY+=((over?cursorY*step*.32:0)-a.shiftY)*amount;
     a.emphasis+=((active===a?1:0)-a.emphasis)*amount;
     // On a phone the caption sits below the image. Keep both moving
     // in the same direction so their gap survives the parallax.
     const artY=(a.y-phase*pitch*(stacked ? .034 : .065))*(1-k)+k*(lift+a.shiftY);
     const dx=(a.endX+a.shiftX-a.x)*k;
     const scale=Math.pow(a.scale,k)*(1+a.emphasis*.14*k);
     const extra=offset-d*pitch;
     const edge=view*.5-Math.abs(offset);
     const copy=smooth((edge+pitch*.075)/(pitch*.37))*(1-smooth(fold/.49));
     const name=smooth((fold-.32-.025*Math.min(4,Math.abs(d)))/.54);
     const photoEdge=view*.5-Math.abs(offset+artY);
     const exposed=innerWidth<=1000?smooth((photoEdge-40)/Math.min(view*.19,spacing*1.14)):
       smooth((photoEdge+.45*a.height*scale)/Math.min(view*.23,spacing*1.22));
     const strength=a.pinned ? .89+.11*a.emphasis : a.emphasis;
     const alpha=exposed*(1+(strength-1)*index);
     a.row.style.transform=extra?'translate3d(0,'+px(extra)+',0)':'';
     a.copy.style.opacity=copy.toFixed(3);
     a.copy.style.translate='0 '+px(phase*pitch*(stacked ? -.026 : .047)+fold*24);
     a.copy.style.pointerEvents=copy>.32?'auto':'none';
     a.name.style.opacity=(name*smooth((edge-26)/56)).toFixed(3);
     a.name.style.pointerEvents=name>.5?'auto':'none';
     a.photo.style.opacity=alpha.toFixed(3);
     a.photo.style.pointerEvents=alpha>.27?'auto':'none';
     a.photo.style.transform='translate3d(calc(-50% + '+px(dx)+'),calc(-50% + '+px(artY)+'),0) scale('+scale.toFixed(5)+')';
   }
 }
 function animate(t){
   frame=0;
   const dt=stamp?Math.min(54,Math.max(1,t-stamp)):16;
   stamp=t;
   fold=clamp(fold+(t<until?dt/485:-dt/790));
   if(t>=until)point=null;
   draw(dt);
   if(fold>0||t<until)frame=requestAnimationFrame(animate);else stamp=0;
 }
 function update(scroll,h){
   const now=performance.now(),dy=previous==null?0:scroll-previous;
   const elapsed=now-when;
   previous=y=scroll;when=now;view=h;
   const center=(y+h/2-first)/pitch;
   if(center< -1.6||center>items.length+.6){
     if(frame)cancelAnimationFrame(frame);
     if(fold){fold=0;draw()}
     energy=until=stamp=frame=0;point=null;
     return;
   }
   if(dy)point=null;
   // Accumulate a short burst rather than interpreting one wheel notch
   // or a jump back from a detail page as a request for the index.
   if(dy&&elapsed>0){
     const speed=Math.min(Math.abs(dy)/h,.24);
     energy=(elapsed>250?0:energy*Math.exp(-elapsed/184))+speed;
     if(energy>.335&&center>-.6&&center<items.length-.35)until=now+1060;
     else if(until>now&&speed>.004)until=now+1060;
   }
   if(center>items.length-.42||center<-.62)until=0;
   if(until>now&&!frame)frame=requestAnimationFrame(animate);
   if(!frame)draw();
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
     until=performance.now()+1050;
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
