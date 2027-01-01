const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const page = $('#page'), menu = $('#menu'), nav = $('#navigation'), back = $('#back');
const viewer = $('#viewer'), cursor = $('#cursor'), sound = $('#sound');
const email = 'LongKitHang@yahoo.com.hk';
const vimeo = 'https://vimeo.com/232722435';
const hero = page.innerHTML;
// The separate full-effects preview always enables the desktop transitions.
const src = id => 'images/'+id+'.webp';
// Keep the original frame as a lightweight candidate and as a network fallback.
// Explicit width descriptors also cover the 3x and 4x sources.
const fullPhoto = id => 'images/hd/'+id+'.webp';
const photoSet = id => src(id)+' '+photoPixels[id][0]+'w, '+fullPhoto(id)+' '+photoPixels[id][2]+'w';
const featureSlot = '(max-width:800px) 92vw, 46vw';
const reelSlot = '(max-width:800px) 100vw, 87vw';
function photoAttrs(id,sizes){
 return 'src="'+src(id)+'" data-photo="'+id+'" sizes="'+sizes+'" srcset="'+photoSet(id)+'"';
}
function setPhoto(image,id,sizes){
 image.dataset.photo=id;image.sizes=sizes;image.srcset=photoSet(id);image.src=src(id);
}
function showFull(image,id){
 image.dataset.photo=id;
 image.removeAttribute('srcset');
 image.src=fullPhoto(id);
}
document.addEventListener('error',e=>{
 const image=e.target,id=image.dataset?.photo;
 if(!id||!image.currentSrc?.endsWith('/'+fullPhoto(id)))return;
 image.removeAttribute('srcset');image.src=src(id);
},true);
const img = (id,alt='',lazy=true,sizes=featureSlot) => '<img style="--ratio:'+imageAspect[id]+'" '+photoAttrs(id,sizes)+' alt="'+alt+'" decoding="async" '+(lazy?'loading="lazy"':'')+'>';
const pad = i => String(i).padStart(2,'0');
const url = p => '#project/'+p.id;
const reel = '<a class="line" target="_blank" rel="noopener" href="'+vimeo+'">Vimeo showreel ↗</a>';
const stills = [42,41,43,169,171,172,'dan1','dan3','dan5',152,151,153,155,72,125,123,158,115,104,236,237,134,136,138,233,83,189,191,186,'a86','a94','a93',255,261,263,'a84','a76'];
const chapters = [
 ['about','About me','I’m Kenneth Hang, a designer, videographer and animator based in Hong Kong.',
 `<div class="bio">${img('portrait','Kenneth’s geometric self-portrait')}<div><p>I was born in Hong Kong and studied animation at the University of the Arts London. Over more than twelve years, my work has taken me from game illustration to advertising and video production.</p><p>I’m drawn to the moment when a still image starts to move. Sometimes it’s a camera following the light through a room. Sometimes it’s a turntable in an animated film.</p>${reel}</div></div>
 <h2>Experience</h2>${rows([
 ['From 2023','Video Producer, APAC','Bank of America · APAC'],
 ['2022 – 2023','Assistant Multimedia Design Manager','ANKH · V&G Group'],
 ['2018 – 2022','Senior Multimedia Designer','Untitled Design'],
 ['2017 – 2018','Junior Creative','M&L Advertising Agency'],
 ['2013, 2017','Freelance Designer & Animator','Red Bull · XL Recordings'],
 ['2013','Graphic Design & Animation Intern','nxTomo']
 ])}<h2>Education</h2>${rows([['2014 – 2017','BA (Hons) Animation','University of the Arts London'],['2012 – 2014','Higher Diploma in Graphic Design','Caritas Bianchi College of Careers']])}`],
 ['approach','My approach','I start with a frame, then work out what needs to move.',
 `<div class="essay">${[
 [72,'Finding the detail','For the Maserati event, the red thread running through the leather gave the whole sequence its colour. I look for details like that before drawing the first storyboard.','maserati'],
 [155,'Building the scene','On Oops!, I modelled the room around a record player. Moving the camera through that space let me try different points of view before settling on a cut.','oops'],
 [236,'Changing scale','A race identity can appear on a shirt, a station wall and a phone. I check the lettering and proportions on each of those surfaces.','run2gather']
 ].map(([image,title,copy,id])=>`<a href="#project/${id}">${img(image,title)}<h3>${title} ↗</h3><p>${copy}</p></a>`).join('')}</div>`],
 ['services','Services','From a first drawing to a finished campaign.',
 rows([['Design','Brand identity','Key visuals, typography, print, packaging and event graphics'],['Film','Video production','Storyboards, camera work, editing and post-production'],['Motion','Animation','2D and 3D animation, motion graphics and visual effects'],['Digital','Campaign design','Social content, web banners and commercial adaptations']])],
 ['awards','Awards','Recognition in graphic design and animation.',
 rows([['Animation','Oops!','Festival of Animation Berlin · Participation'],['Graphic design','Silver Award for Excellence in Graphic Design','Caritas Bianchi College of Careers · First runner-up'],['2014','Academic Excellence Award','Caritas Bianchi College of Careers']])],
 ['clients','Clients','Selected brands and collaborators.',
 `<div class="clients">${projects.slice(0,-1).map(p=>`<a class="line" href="${url(p)}">${p.name} ↗</a>`).join('')}</div>`]
];
function rows(items){
 return '<div class="rows">'+items.map(([a,b,c])=>`<div><span>${a}</span><h3>${b}</h3><p>${c}</p></div>`).join('')+'</div>';
}
const footer = () => `<footer data-motif="contact"><div><p>Get in touch</p><a class="address" href="mailto:${email}">LongKitHang<wbr>@yahoo.com.hk</a>
 <div class="contact-links"><button class="line" data-copy>Copy email</button>${reel}<button class="line" data-news>Newsletter</button></div></div>
 <div class="footline"><a href="https://maps.google.com/?q=Hong+Kong" target="_blank" rel="noopener">Hong Kong ↗</a><span>© Kenneth Hang</span>${route==='contact'?'<a href="#home">Home ↗</a>':'<button data-top>Back to top ↑</button>'}</div></footer>`;
nav.innerHTML = `<div class="choices"><a href="#home">Home</a><a href="#projects">All projects</a>${chapters.map(([id,name])=>`<a href="#${id}">${name}</a>`).join('')}<a href="#contact">Contact</a></div><a class="modelsLink" href="sculptures.html">3D studies ↗</a>`;
all('.choices a').forEach((item,index)=>item.style.setProperty('--order',index));
let route='', project, filter='All', grid=false, galleryTimer, gallery, pos, noticeTimer, activeIndex=0;
const previewImages = new Set();
function announce(s){
 $('#alert').textContent=s;clearTimeout(noticeTimer);
 noticeTimer=setTimeout(()=>$('#alert').textContent='',3000);
}
function showMenu(open){
 if(open===!nav.hidden)return;
 nav.hidden=!open;
 cancelGlide();window.menuInk(open);
 page.getAnimations().forEach(anim=>anim.cancel());
 cursor.classList.remove('visible');
 all('.choices a').forEach(link=>{if(link.hash===(location.hash||'#home'))link.setAttribute('aria-current','page');else link.removeAttribute('aria-current')});
 menu.setAttribute('aria-expanded',open);
 menu.firstElementChild.textContent=open?'Close':'Menu';
 page.inert=open;
 document.body.classList.toggle('open',open);
 if(open){nav.scrollTop=0;nav.querySelector('a').focus({preventScroll:true})}else menu.focus({preventScroll:true});
 restoreControls();
 update();
}
function restoreControls(){
 back.hidden=route==='home'||!nav.hidden;
 $('#all').hidden=route==='projects'&&nav.hidden;
}
menu.onclick=()=>showMenu(nav.hidden);
const stillLayout={
 // photo, signed horizontal offset, width, height/width, vertical offset, always visible
 maserati:  [72,-20,9.8,.66,.12,1],
 oops:      [152,17,8.8,.81,.08,1],
 piaget:    [158,-19,9.6,.67,.17,1],
 zentral:   [40, 18, 6.6,1.32, .02,1],
 amoeba:    [258,-22,9.2,.77,-.06,0],
 durex:     [233, 16,7.3,1.17, .04,1],
 'jab-m':   ['dan1',-17,9.6,.78, .15,1],
 run2gather:[236,21,7.9,1.03, .18,0],
 evolution: [187,-18,8.5,.91, .10,1],
 wynn:      [73, 19,9.8,.72, .21,1],
 ankh:      [220,-17,6.9,1.04, .01,0],
 barcode:   [134,23,9.1,.77, .13,1],
 thisisda:  ['a86',-16,8.3,.94, .16,1],
 archive:   ['a76',18,9.8,.76, .06,0]
};
// Zero-based trigger for fast scrolling. All projects share the same list.
const indexStart=3;
function workIndex(){
 const story=location.hash!=='#work';
 const rows=projects.map((p,i)=>{
   const [photo,offset,w,ratio,shift,pin]=stillLayout[p.id]||[p.frames[0],i%2?-20:20,8,1,0,0];
   const attr='--lane:'+offset+';--side:'+Math.sign(offset)+';--size:'+w+';--shape:'+ratio+';--lift:'+shift;
   const side=offset<0?'on-left':'on-right';
   const copy=story?`<span class="work-copy"><span class="work-intro"><span class="work-glyphs">${p.intro}</span></span><span class="work-credit">${p.name}<i></i>${p.type}</span></span>`:'';
   return `<a class="work-row ${side}${pin?' pinned':''}" style="${attr}" data-project="${p.id}" data-id="${p.id}" href="${url(p)}" aria-label="View ${p.name}">
    <span class="work-name"><span class="work-glyphs">${p.name}</span></span>${copy}
    <span class="work-drift" aria-hidden="true"><span class="work-frame" data-cursor="View" data-preview="${i}">${img(photo,'',true,story?featureSlot:'(max-width: 700px) 16vw, 11vw')}</span></span>
   </a>`;
 }).join('');
 return `<section class="work-index${story?' story':''}" tabindex="-1" data-motif="archive" aria-labelledby="index-heading">
    <h2 id="index-heading">${story?'Selected work':'All projects'}</h2>${rows}</section>`;
}
let work=null;
function mountIndex(){
 const root=$('.work-index');
 if(!root)return null;
 const rows=Array.from(root.querySelectorAll('.work-row'));
 if(root.classList.contains('story'))return mountSequence(root,rows);
 let chosen,underHand,focused,top=0,step=0,lastY,visible=false;
 function select(row){
   if(chosen===row)return;
   chosen?.classList.remove('current');chosen=row;chosen?.classList.add('current');
 }
 function center(y=scrollY,h=innerHeight){
   const i=Math.round((y+h*.5-top)/step);
   return rows[Math.min(rows.length-1,Math.max(0,i))];
 }
 // The link stays still. Only the photograph moves, with the scroll
 // position and the attraction to the pointer integrated independently.
 const stills=rows.map((row,i)=>({
   row,layer:row.querySelector('.work-drift'),side:+row.style.getPropertyValue('--side'),
   lift:+row.style.getPropertyValue('--lift'),depth:[.42,.57,.35,.51,.4,.34][i%6],
   x:0,y:0,tx:0,ty:0,px:0,py:0,lag:0,target:0
 }));
 let held=null,raf=0,stamp=0,depart=0;
 const bound=(v,l,h)=>Math.max(l,Math.min(h,v));
 function paint(t){
   const dt=stamp?bound(t-stamp,1,50):16;
   stamp=t;raf=0;
   let moving=false;
   for(const a of stills){
     const mix=1-Math.exp(-dt/(a===held?92:144));
     a.x+=(a.tx-a.x)*mix;a.y+=(a.ty-a.y)*mix;
     a.lag+=(a.target-a.lag)*(1-Math.exp(-dt/94));
     if(Math.abs(a.x-a.tx)+Math.abs(a.y-a.ty)+Math.abs(a.target-a.lag)>.08)moving=true;
     else{a.x=a.tx;a.y=a.ty;a.lag=a.target}
     const x=(a.px+a.x).toFixed(2),y=(a.py+a.y+a.lag).toFixed(2);
     const pos='translate3d(calc(-50% + '+x+'px),calc(-50% + '+y+'px),0)';
     if(a.pos!==pos){a.layer.style.transform=pos;a.pos=pos}
   }
   if(moving)raf=requestAnimationFrame(paint);else stamp=0;
 }
 function animate(){if(!raf)raf=requestAnimationFrame(paint)}
 function drop(){
   clearTimeout(depart);depart=0;
   if(held){
     held.row.classList.remove('tracking');held.tx=held.ty=0;held=null;animate();
   }
   underHand?.classList.remove('previewing');underHand=null;
 }
 function leave(delay=105){
   if(!depart&&underHand)depart=setTimeout(()=>{drop();select(focused||center())},delay);
 }
 function follow(e){
   if(!e.isPrimary)return;
   const row=e.target.closest('.work-row');
   if(!row){
     // Keep the path from the name to its preview open for a slow mouse.
     if(held){
       const along=(e.clientX-innerWidth/2)*held.side;
       const dy=e.clientY-(top+held.i*step-scrollY);
       if(along>0&&along<Math.abs(held.base+held.px+held.tx)+held.w*.76&&Math.abs(dy)<step*.65){
         clearTimeout(depart);depart=0;leave(310);return;
       }
     }
     leave();return;
   }
   clearTimeout(depart);depart=0;
   if(underHand!==row)drop();
   if(!e.sample)focused=null;
   underHand=row;row.classList.add('previewing');
   if(e.target.closest('.work-drift'))return;
   const a=stills[rows.indexOf(row)];
   if(!a.w)return;
   held=a;row.classList.add('tracking');
   const dx=e.clientX-innerWidth*.5,dy=e.clientY-(top+a.i*step-scrollY);
   const gap=bound(step*.14,7,24);
   const near=a.clearance+a.w*.69+gap,far=innerWidth*.5-a.w*.7-gap;
   // Limit travel to less than half a still in either direction. Its
   // original centre stays clickable when moving out across a long name.
   const gain=Math.min(.88,a.w*.46/a.half);
   const lane=Math.min(near+(a.half+dx*a.side)*gain,far);
   a.tx=a.side*lane-a.base-a.px;
   a.ty=bound(dy*.82,-step*.38,step*.38)-a.py;
   animate();
 }
 root.addEventListener('pointermove',follow,{passive:true});
 root.addEventListener('pointerdown',follow,{passive:true});
 root.addEventListener('pointerleave',()=>leave());
 root.addEventListener('pointercancel',()=>leave());
 root.addEventListener('pointerup',e=>{if(e.pointerType==='touch')leave()});
 root.addEventListener('focusin',e=>{
   if(e.target.matches(':focus-visible'))drop();
   focused=e.target.closest('.work-row:focus-visible');
   if(focused)select(focused);
 });
 root.addEventListener('focusout',()=>{focused=null;select(center())});
 root.addEventListener('keydown',e=>{
   const row=e.target.closest('.work-row');
   if(!row||!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
   e.preventDefault();
   const pos=e.key==='Home'?0:e.key==='End'?rows.length-1:rows.indexOf(row)+(e.key==='ArrowDown'?1:-1);
   const next=rows[Math.max(0,Math.min(rows.length-1,pos))];
   next.focus({preventScroll:true});
   next.scrollIntoView({block:'center',behavior:'smooth'});
 });
 function measure(){
   const r=rows[0].getBoundingClientRect();
   step=r.height;top=r.top+scrollY+step*.5;lastY=null;
   stills.forEach((a,i)=>{
     a.i=i;a.half=a.row.offsetWidth/2;a.w=a.layer.offsetWidth;
     a.base=a.layer.offsetLeft-a.half;
   });
   for(const a of stills){
     a.clearance=Math.max(a.half,stills[a.i-1]?.half||0,stills[a.i+1]?.half||0);
   }
 }
 function update(y,h,now,correction){
   window.workMargins?.(center(y,h)?.dataset.id,(y+.5*h-top)/step,
     Math.min(1,(y+h*.68-top)/h*3,(top+step*rows.length-y-h*.32)/h*3));
   const within=y+h>top-step*1.8&&y<top+step*rows.length;
   if(!within){if(visible){drop();root.style.translate=''}visible=false;return}
   const small=innerWidth<=700,narrow=innerWidth<=1000;
   root.style.translate=correction?'0 '+correction.toFixed(3)+'px':'';
   const snap=!visible||lastY==null||Math.abs(y-lastY)>h*.55;
   if(lastY!==y)window.refreshWorkPointer?.(root);
   lastY=y;
   const mid=y+.5*h;
   if(focused&&Math.abs(top+rows.indexOf(focused)*step-mid)>h*.5)focused=null;
   select(focused||center(y,h));
   rows.forEach((row,i)=>{
     const distance=top+i*step-mid;
     if(!snap&&Math.abs(distance)>h*.5+step*2)return;
     const a=stills[i],phase=Math.tanh(distance*2.65/h);
     const drift=-phase*step*a.depth;
     a.px=phase*phase*step*a.side*(small ? .035 : .14);
     a.py=step*a.lift+drift*.78;
     a.target=drift*.22;
     if(snap)a.lag=a.target;
     const rim=bound((h*.5-Math.abs(distance+a.py+a.target)+a.w*.47)/(step*1.18),0,1);
     a.layer.style.setProperty('--exposure',(rim*rim*(3-2*rim)).toFixed(3));
     // Keep the fixed mobile navigation clear as stills pass behind it.
     const edge=h*.5-Math.abs(distance);
     const fade=narrow&&edge<112;
     row.style.opacity=fade?Math.max(0,(edge-64)/48):'';
     row.classList.toggle('at-rim',fade&&edge<=64);
   });
   if(raf)cancelAnimationFrame(raf);
   paint(now);visible=true;
 }
 function destroy(){clearTimeout(depart);cancelAnimationFrame(raf)}
 measure();
 function restore(id){
   underHand=rows.find(row=>row.dataset.id===id);
   if(underHand)select(underHand);
 }
 function ruler(){return {base:top-innerHeight*.5,pitch:step,step,last:rows.length-1}}
 return {measure,update,restore,destroy,follow,ruler,start:()=>Math.max(0,Math.round(top-innerHeight*.22)),root};
}
function home(){
 return hero+`
 <section class="statement" data-motif="hongkong"><h2>I’m a Hong Kong designer and filmmaker working across print, animation and live action.</h2></section>
 <section class="screen" data-motif="camera"><button data-play class="montage" data-cursor="Play" aria-label="Play selected stills">${img(169,'An arcade scene from S.EX',true,reelSlot)}<span>▶ &nbsp; Play selected stills</span></button></section>
 <div class="aside" data-motif="approach"><span>My approach</span><div><h3>I start with a single frame. A stitch in leather, a needle on vinyl, a face in the crowd.</h3><a class="line" href="#approach">Explore the process ↗</a><a class="line jump-index" href="#work">More projects ↓</a></div></div>
 ${workIndex()}
 ${filmSection()}
 <div class="outro film-end" data-motif="archive"><a href="#projects">All projects <em>↗</em></a></div>`+footer();
}
function archive(){
 return `<section class="archive"><h1>All projects<sup>${projects.length}</sup></h1>
 <div class="tools"><div>${['All','Film','Animation','Design','3D'].map(t=>`<button data-filter="${t}" aria-pressed="${filter===t}">${t}</button>`).join('')}</div>
 <button class="line" data-view>${grid?'List':'Grid'} view</button></div>
 <div id="results"></div></section>`+footer();
}
function results(){
 const items=projects.filter(p=>filter==='All'||p.tags.includes(filter));
 $('#results').className=grid?'tiles':'list';
 $('#results').innerHTML=(grid?'':'<div class="peek" aria-hidden="true">'+img(items[0].frames[0],items[0].name,false)+'</div>')+
 '<div class="entries">'+items.map((p,i)=>`<a class="entry" style="--order:${Math.min(i,8)}" data-id="${p.id}" href="${url(p)}">${img(p.frames[0],p.name,true,grid?'(max-width:800px) 45vw, 30vw':'24vw')}<span>${p.type}</span><h2>${p.name}</h2><i>↗</i></a>`).join('')+'</div>';
 $('.archive sup').textContent=items.length;
}
// Each row uses the real width/height ratios. Matching visual sequences
// stay together, and each frame opens in the original narrative order.
const rhythm={
 maserati:[1,3,2,1,2],oops:[2,1,2,2,1],piaget:[2,2,3,3],
 zentral:[2,3,1,3],amoeba:[1,2,2,1,2,2],durex:[3,2,3],
 'jab-m':[2,1,2,1,2,2],run2gather:[2,1,2,3,1,2],
 evolution:[1,2,1,2,1],wynn:[6,1,2],ankh:[2,1,3,3,1],
 barcode:[2,1,2,2,1,2],thisisda:[1,1],archive:[1,2,2,1,2,1,2,3,1]
};
function galleryRows(p,frame){
 let index=1,rows=[];
 for(const count of (rhythm[p.id]||[]).concat(p.frames.map(()=>2))){
    if(index>=p.frames.length)break;
    const group=p.frames.slice(index,index+count);
    const ratios=group.map(id=>imageAspect[id]||1);
    const total=ratios.reduce((a,b)=>a+b,0);
    const responsive=group.length===6||group.length===3?30:
      group.length===2&&['piaget','durex','run2gather','ankh'].includes(p.id)?0:90;
    const slot=j=>'(max-width:800px) '+(responsive||Math.ceil(90*ratios[j]/total))+'vw, '+Math.ceil(88*ratios[j]/total)+'vw';
    rows.push(`<div class="spread" data-count="${group.length}" style="--columns:${ratios.map(r=>r+'fr').join(' ')}">${group.map((id,j)=>frame(id,index++,slot(j))).join('')}</div>`);
 }
 return rows.join('');
}
function musicVideos(p,frame,next){
 const dan=filmCuts.findIndex(c=>c.slug==='dan'),sex=filmCuts.findIndex(c=>c.slug==='s-ex');
 const split=filmCuts[dan].frames.length;
 const frames=p.frames.slice(split);
 return `<article class="case music-videos" data-project="${p.id}">
 <header><div class="caseTitle"><span>${p.type}</span><h1>${p.name}</h1><h2>${p.title}</h2></div>
 <div class="actions"><button class="line" data-watch="${dan}">Watch Dan</button><button class="line" data-watch="${sex}">S.EX stills</button><button class="line" data-making>See backstage</button></div></header>
 <div class="lead"><button class="music-cover" data-watch="${dan}" aria-label="Watch JAB.M — Dan" data-cursor="Play">
 ${img(p.frames[0],'A winged creature in the hills of Dan',false,reelSlot)}
 <span>▶  Dan <small>${filmCuts[dan].duration}</small></span></button></div>
 <section class="brief"><div><p>${p.story}</p></div><div class="credits">
 <p><small>Dan · M9DY</small>Animation by Kenneth Hang</p><p><small>Producer / Editor</small>Hin Kwok / Gary Au</p>
 <p><small>Music arrangement</small>JNYBeatz</p></div></section>
 <div class="gallery">${galleryRows({id:'dan',frames:filmCuts[dan].frames},frame)}</div>
 <div class="music-chapter"><h2>S.EX</h2><button class="line" data-watch="${sex}">Play stills</button></div>
 <div class="lead">${frame(frames[0],split)}</div>
 <section class="brief"><div><p>I shot and edited S.EX, moving between close views of hands on the controls and wide shots of the arcade. The red of the bedroom returns in the glow of the machines.</p></div><div class="credits">
 <p><small>S.EX · M9DY</small>Videography and editing by Kenneth Hang</p><button class="line" data-series>Play both sequences</button></div></section>
 <div class="gallery">${galleryRows({id:p.id,frames},(id,i,slot)=>frame(id,split+i,slot))}</div>
 ${next}</article>`+footer();
}
function detail(p){
 const filmIndex=filmCuts.findIndex(cut=>cut.id===p.id&&cut.video);
 const next=projects[(projects.indexOf(p)+1)%projects.length];
 const frame=(id,i,sizes=reelSlot)=>`<button data-frame="${i}" aria-label="Enlarge ${p.name} image ${i+1}" data-cursor="Zoom">${img(id,p.name+' — '+p.type+' '+(i+1),i>0,sizes)}</button>`;
 const nextLink=` <a class="next" href="${url(next)}"><span>Next project</span><h2>${next.name} ↗</h2>${img(next.frames[0],next.name,true,'(max-width:800px) 60vw, 30vw')}</a>`;
 if(p.id==='jab-m')return musicVideos(p,frame,nextLink);
 const eventFilm=p.id==='zentral'&&filmCuts[filmIndex];
 return `<article class="case" data-project="${p.id}">
 <header><div class="caseTitle"><span>${p.type}</span><h1>${p.name}</h1><h2>${p.title}</h2></div>
 <div class="actions">${filmIndex<0?'':`<button class="line" data-watch="${filmIndex}">Watch ${eventFilm?eventFilm.title:'film'}</button>`}<button class="line" data-series>Play sequence</button><button class="line" data-making>See backstage</button></div></header>
 <div class="lead">${frame(p.frames[0],0)}</div>
 <section class="brief"><div><p>${p.story}</p></div><div class="credits"><p><small>Project with</small>${p.studio}</p><p><small>My role</small>${p.roles}</p></div></section>
 <div class="gallery">${eventFilm?`<div class="spread" data-count="1" style="--columns:1fr">
 <button class="music-cover" data-watch="${filmIndex}" data-cursor="Play" aria-label="Play TMG at Zentral" aria-haspopup="dialog">
 ${img(eventFilm.frames[0],'TMG performing under blue and green lights at Zentral',true,reelSlot)}
 <span>▶  ${eventFilm.title} <small>${eventFilm.duration}</small></span></button></div>`:''}${galleryRows(p,frame)}</div>
${nextLink}</article>`+footer();
}
function chapter(idx){
 const [id,name,desc,body]=chapters[idx],next=chapters[idx+1]||['contact','Contact'];
 return `<article class="chapter"><header><h1>${name}</h1><p>${desc}</p><button class="down" data-down>Scroll down<i></i></button></header>
 <section>${body}</section><a class="next" href="#${next[0]}"><span>Next</span><h2>${next[1]} ↗</h2></a></article>`+footer();
}
const reveal=new IntersectionObserver(items=>items.forEach(({target,isIntersecting})=>{
 if(isIntersecting){target.classList.add('revealed');reveal.unobserve(target)}
}),{rootMargin:'0px 0px 5% 0px'});
const playing=new IntersectionObserver(items=>items.forEach(({target,isIntersecting})=>{
 if(isIntersecting)previewImages.add(target);else previewImages.delete(target);
}),{threshold:.48});
function crossfade(el,id,alt){
 const old=el.querySelector('img');
 if(!old)return;
 el.dataset.requested=id;
 if(old.getAttribute('src')===src(id))return;
 const fresh=new Image();fresh.alt=alt||old.alt;
 fresh.onload=()=>{
   if(!old.isConnected||el.dataset.requested!=id)return;
   if(el.matches('.work-frame')&&workScrolling())return;
   if(el.matches('.montage:hover')&&performance.now()-recentScroll<100)return;
   el.querySelectorAll('.prior').forEach(node=>node.remove());
   old.className='prior';old.setAttribute('aria-hidden','true');
   el.prepend(fresh);
   
   const slice=fresh.animate([{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0 0 0% 0)'}],{duration:el.classList.contains('peek')?370:680,easing:'cubic-bezier(.5,.02,.19,1)'});
   slice.onfinish=()=>old.remove();
 };
 setPhoto(fresh,id,old.sizes||featureSlot);
}
setInterval(()=>{
 if(document.hidden||!nav.hidden||viewer.open||performance.now()-recentScroll<320)return;
 activeIndex++;
 for(const el of previewImages){
  if(!el.isConnected||el.closest('.folding'))continue;
  if(el.hasAttribute('data-play'))crossfade(el,stills[activeIndex%stills.length],'Selected work, frame '+(activeIndex%stills.length+1));
  else if(el.matches('.tracing') || (el.matches('.under-pen,:focus-visible')&&matchMedia('(hover:hover)').matches)){
   const p=projects[+el.dataset.preview];
   const i=(Number(el.dataset.sequence||0)+1)%p.preview.length;
   el.dataset.sequence=i;crossfade(el,p.preview[i]);
  }
 }
},2900);
history.scrollRestoration='manual';
let currentKey=0;
const positions=new Map(), selections=new Map();
let cinema;
function render(restore=null){
 cinema?.destroy();work?.destroy();cinema=null;work=null;
 cancelGlide();window.reliefPageChanged();
 cursor.classList.remove('visible');
 if(viewer.open)viewer.close();
 showMenu(false);
 const [key,slug]=(location.hash.slice(1)||'home').split('/');
 const ci=chapters.findIndex(([id])=>id===key);
 project=key==='project'?projects.find(p=>p.id===slug):null;
 route=project||ci>=0||['projects','contact'].includes(key)?key:'home';
 document.title=(project?.name||chapters[ci]?.[1]||({projects:'All projects',contact:'Contact',home:'Design, Film & Animation'})[route])+' — Kenneth Hang';
 document.body.dataset.route=route;
 reveal.disconnect();playing.disconnect();previewImages.clear();
 page.innerHTML=project?detail(project):ci>=0?chapter(ci):route==='projects'?archive():route==='contact'?footer():home();
 if(route==='home'){
   work=mountIndex();
   cinema=mountFilms();
   if(restore===null&&['work','flow','sequence'].includes(key))restore=work.start(key==='sequence'?indexStart:0);
   if(restore===null&&key==='films')restore=cinema.start(slug);
 }
 restore??=0;
 if(route==='projects'){
   results();
   const prior=selections.get(currentKey);
   const selected=prior&&page.querySelector('.list [data-id="'+prior+'"]');
   if(selected&&innerWidth>800){
     const p=projects.find(item=>item.id===prior);
     selected.classList.add('selected');setPhoto($('.peek img'),p.frames[0],featureSlot);$('.peek img').alt=p.name;
   }
 }
 restoreControls();
 page.focus({preventScroll:true});
 scrollTo(0,restore); cacheScrollNodes();update();
 if(work&&selections.has(currentKey))work.restore(selections.get(currentKey));
 all('.story .work-frame,.montage').forEach(el=>{
   playing.observe(el);
   if(!el.matches('.work-frame'))return;
   // A photo can pass under a parked pointer. Restore its poster once
   // after travel ends instead of starting another wipe at each crossing.
   let timer;
   function poster(){
     if(!el.isConnected||el.matches(':hover'))return;
     if(workScrolling()){timer=setTimeout(poster,140);return}
     el.dataset.sequence=0;
     crossfade(el,stillLayout[projects[+el.dataset.preview].id][0]);
   }
   el.addEventListener('pointerleave',()=>{
     clearTimeout(timer);
     if(+el.dataset.sequence)timer=setTimeout(poster,90);
   });
 });
 all('.feature,.aside,.statement h2,.brief,.spread,.rows>div,.essay a,.next').forEach(el=>{
   if((timelines&&el.matches('.feature,.aside,.statement h2'))||(desktopFlow.matches&&el.matches('.feature')))return;
   if(restore>0&&el.offsetTop<restore+innerHeight)return;
   el.classList.add('reveal');reveal.observe(el)
 });
 if(!document.startViewTransition)page.animate([{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],{duration:520,easing:'ease-out'});
}
let moving;
function transition(change,hash,reverse=false){
 cancelGlide();
 if(!nav.hidden||!document.startViewTransition||document.hidden){change();return}
 moving?.skipTransition();
 const oldID=project?.id;
 const id=reverse?oldID:hash?.startsWith('#project/')?hash.split('/')[1]:null;
 function picture(){
   if(!id||!nav.hidden)return;
   if(project?.id===id)return $('.lead');
   const link=page.querySelector('a[href="#project/'+CSS.escape(id)+'"]');
   if(!link)return;
   if(link.classList.contains('cover'))return link;
   if(link.classList.contains('work-row')){
     link.classList.add('return-work');
     return link.querySelector('.work-frame');
   }
   if(link.classList.contains('entry')&&link.closest('.list')&&innerWidth>800){
     return $('.peek img')?.getAttribute('src')===src(projects.find(p=>p.id===id)?.frames[0])?$('.peek'):null;
   }
   return link.querySelector('img');
 }
 const before=picture(),r=before?.getBoundingClientRect();
 const visible=r&&r.top<innerHeight&&r.bottom>0&&r.width>10;
 if(visible)before.style.viewTransitionName='artwork';
 document.documentElement.classList.toggle('returning',reverse);
 let after;
 moving=document.startViewTransition(()=>{
   change();
   if(visible){
     after=picture();
     if(after){
       after.style.viewTransitionName='artwork';
       const img=after.matches('img')?after:after.querySelector('img');
       if(img){
         img.loading='eager';
         return Promise.race([img.decode().catch(()=>{}),new Promise(resolve=>setTimeout(resolve,140))]);
       }
     }
   }
 });
 const active=moving;
 active.finished.finally(()=>{
   if(after)after.style.viewTransitionName='';
   if(before)before.style.viewTransitionName='';
   for(const el of [before,after])el?.closest('.work-row')?.classList.remove('return-work');
   if(moving===active)moving=null;
 });
}
function go(hash){
 if(hash==='#work'&&work&&location.hash==='#work'){
   cancelGlide();
   work.root.focus({preventScroll:true});
   scrollTo({top:work.start(),behavior:'smooth'});return;
 }
 if(hash===(location.hash||'#home')){
   showMenu(false);scrollTo({top:hash==='#films'&&cinema?cinema.start():0,behavior:'smooth'});return;
 }
 if((route==='projects'||work)&&hash.startsWith('#project/')){
   const p=projects.find(item=>url(item)===hash);
   if(p)selections.set(currentKey,p.id);
 }
 positions.set(currentKey,scrollY);
 currentKey=Date.now();
 history.pushState({key:currentKey,from:true},'',hash);
 transition(()=>render(),hash);
}
currentKey=history.state?.key??location.hash;
addEventListener('popstate',()=>{
 positions.set(currentKey,scrollY);
 currentKey=history.state?.key??location.hash;
 const restore=positions.get(currentKey)??null;
 transition(()=>render(restore),location.hash,true);
});
back.onclick=()=>history.state?.from?history.back():go('#home');
// Keep native momentum for touch and trackpads. A stepped wheel is the
// only input that needs interpolation. Cancel it as soon as the user
// switches input, follows a link, opens a dialog, or changes route.
const indicator=$('#reading');
const timelines=CSS.supports('animation-timeline: view()')&&CSS.supports('animation-range: entry 0% exit 100%');
let recentScroll=-1000,scheduled=0,gliding=false,goalY=0,virtualY=0,previousTick=0,driveY=0,followY=0;
let identity,screenPanel,screenTop,hint,maxScroll=0,sections=[];
const desktopFlow=matchMedia('(min-width:801px) and (min-aspect-ratio:1/1) and (max-aspect-ratio:23/10)');
const unit=x=>Math.max(0,Math.min(1,x));
const smooth=x=>x*x*(3-2*x);
function sectionFlow(y,h){
 for(const item of sections){
   const {node,top,height}=item;
   const t=unit((y+h-top)/(height+h));
   if(t===item.last)continue;
   item.last=t;
   const sign=t<.5?1:-1,p=Math.min(t,1-t);
   const art=smooth(unit((p-.06)/.33)),copy=smooth(unit((p-.12)/.29));
   node.style.setProperty('--art',art);
   node.style.setProperty('--art-y',sign*2.7*(1-art)+'svh');
   node.style.setProperty('--art-scale',.965+.035*art);
   node.style.setProperty('--copy',copy);
   node.style.setProperty('--copy-y',sign*3.8*(1-copy)+'svh');
 }
}
let nativeUntil=0,lastWheel=-Infinity,lastDelta=0;
// Defer slideshow wipes only. Tracking and ink stay live throughout.
function workScrolling(){
 return gliding||performance.now()-Math.max(recentScroll,lastWheel)<110;
}
// A notch selects a row. Fine trackpad events accumulate in units of
// the displayed row height, then settle on a whole project at rest.
let cadence=43,runSpeed=0;
let stepping=false,freeUntil=0,singleGoal=null;
function cancelGlide(){
 gliding=stepping=false;nativeUntil=freeUntil=0;singleGoal=null;lastWheel=-Infinity;
}
function landOnRow(metrics,direction,now,fine=false,isolated=false){
 const {base,pitch,last}=metrics;
 const here=gliding?virtualY:scrollY;
 const pos=(here-base)/pitch;
 if(pos<-.48||pos>last+.48)return false;
 const pending=gliding&&stepping?(goalY-base)/pitch:pos;
 let next=fine?pending+direction:Math.round(pending)+direction;
 // Do not queue a long run in the old direction on a sudden reversal.
 if((pending-pos)*direction<0&&Math.abs(pending-pos)>1)
   next=fine?pos+direction:Math.round(pos)+direction;
 if(direction&&((next<0&&pos<.05)||(next>last&&pos>last-.05)))return false;
 next=Math.max(0,Math.min(last,next));
 const dest=Math.round(base+next*pitch);
 if(!gliding||!stepping){
   cadence=fine?29:43;runSpeed=0;
   driveY=followY=virtualY=here;
   previousTick=now-8;
 }else if((goalY-here)*direction<0&&(dest-here)*(followY-here)<0){
   // Redirect the acceleration, retaining velocity and the remaining
   // braking distance. Small alternating ticks barely disturb the lead.
   const velocity=followY-here;
   const speed=Math.abs(velocity)/pitch;
   const brake=Math.min(1,speed/.35);
   driveY+=(followY-velocity*(.4-.3*brake)-driveY)*brake*(1-.54*smooth(unit((speed-.35)/.29)));
 }
 goalY=dest;
 gliding=stepping=true;
 // Some low-speed wheels emit just a few pixels per click. Treat the
 // first sample as fine travel until we know whether a stream follows.
 freeUntil=fine?now+80:0;
 singleGoal=isolated?Math.round(base+pitch*Math.max(0,Math.min(last,Math.round(pending)+Math.sign(direction)))):null;
 work.hold?.(now);
 queueUpdate();
 return true;
}
function tickGlide(now){
 // Integrate in elapsed time, including on high refresh displays.
 const dt=Math.min(64,Math.max(0,now-previousTick));
 previousTick=Math.max(previousTick,now);
 if(freeUntil&&now>=freeUntil){
   freeUntil=0;
   const m=work?.ruler();
   if(m)goalY=singleGoal??Math.round(m.base+Math.round((goalY-m.base)/m.pitch)*m.pitch);
   singleGoal=null;
 }
 // Keep every notch in the destination. Limit how far ahead the
 // filters aim so dense wheel events cannot hurl names past the centre.
 const ruler=stepping?work?.ruler():null;

 const pace=ruler?.pace??1;
 const count=ruler?Math.ceil(dt/8):1;
 for(let i=0;i<count;i++){
   const ms=dt/count;
   let tau=50;
   if(ruler){
     // Let a sustained run coast through the last few lines. Continuously
     // blend the clock across fine events, snapping and direction changes.
     const speed=Math.abs(followY-virtualY)/ruler.pitch;
     const fast=unit((speed-.26)/.34);
     runSpeed+=(fast-runSpeed)*(1-Math.exp(-ms/(fast>runSpeed?64:226)));
     const tail=1-smooth(unit((Math.abs(goalY-virtualY)/ruler.pitch-.35)/2.65));
     const desired=freeUntil?29:43+runSpeed*(3+17*tail);
     cadence+=(desired-cadence)*(1-Math.exp(-ms/59));
     tau=cadence;
   }
   const t=ms*pace/tau,e=Math.exp(-t);
   let aim=goalY;
   if(ruler){
     const distance=(goalY-virtualY)/ruler.pitch;
     const excess=Math.abs(distance)-1;
     if(excess>0){
       const range=freeUntil ? .65 : 1.1;
       aim=virtualY+Math.sign(distance)*ruler.pitch*(1+range*Math.tanh(excess/range));
     }
   }
   const a=driveY-aim,b=followY-aim,c=virtualY-aim;
   driveY=aim+a*e;
   followY=aim+(b+t*a)*e;
   virtualY=aim+(c+t*b+.5*t*t*a)*e;
 }
 if(!freeUntil&&Math.abs(virtualY-goalY)<.12&&Math.abs(followY-virtualY)<.12){
   virtualY=goalY;gliding=stepping=false;
 }
 scrollTo(0,virtualY);
}
function wheel(e){
 if(viewer.open||!nav.hidden||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||
    Math.abs(e.deltaX)>=Math.abs(e.deltaY)||e.defaultPrevented){cancelGlide();return}
 const now=performance.now(),mode=e.deltaMode;
 const delta=e.deltaY*(mode===1?34:mode===2?innerHeight:1);
 const size=Math.abs(delta),interval=now-lastWheel;
 // An isolated small integer tick is common on low-speed wheels. Leave
 // fine, diagonal and continuous trackpad streams with the browser.
 const notch=!e.deltaX&&size>=12&&Number.isInteger(size)&&
   (interval>=200||(size===lastDelta&&interval>32));
 const equal=size===lastDelta;
 lastDelta=size;lastWheel=now;
 const m=work?.ruler();
 if(m&&mode!==2&&e.cancelable&&Math.abs(e.deltaX)<size*.3){
   const fine=!mode&&(e.deltaX!==0||!Number.isInteger(size)||size<12||
      (interval<30&&(!equal||size<40)&&size<65)||(freeUntil>now&&interval<45));
   const isolated=fine&&!e.deltaX&&Number.isInteger(size)&&size<12&&interval>85;
   if(landOnRow(m,fine?delta/m.step:Math.sign(delta),now,fine,isolated)){
     e.preventDefault();return;
   }
   // Allow travel out of the list at either end.
   stepping=false;freeUntil=0;
 }
 if(!e.cancelable||(!mode&&(Math.abs(e.deltaX)>size*.12||
    (!notch&&(now<nativeUntil||size<12||(!gliding&&size<32)))))){
   cancelGlide();lastWheel=now;nativeUntil=now+165;return;
 }
 const pos=scrollY;
 if(gliding&&Math.abs(pos-virtualY)>2){cancelGlide();lastWheel=now}
 if(!gliding){
   driveY=followY=goalY=virtualY=pos;
   previousTick=now-8;
 }
 const pending=goalY-virtualY;
 if(pending*delta<0){
   // Brake both stages together. Opposite single ticks cancel precisely.
   // Discard queued travel from a fast run if it would mask the reversal.
   driveY=followY=virtualY;
   if(Math.abs(pending)>size+.01)goalY=virtualY;
 }
 goalY=Math.min(maxScroll,Math.max(0,goalY+delta));
 if(!maxScroll||(goalY===pos&&!gliding))return;
 e.preventDefault();
 if(!gliding){
   gliding=true;
   queueUpdate();
   window.syncReliefFrame?.();
 }
}
addEventListener('wheel',wheel,{passive:false});
for(const input of ['pointerdown','touchstart','keydown'])addEventListener(input,cancelGlide,{passive:true});
function cacheScrollNodes(){
 cinema?.measure();work?.measure();
 identity=$('.identity');hint=$('.hero .down');screenPanel=$('.screen');
 screenTop=screenPanel?.offsetTop||0;
 maxScroll=Math.max(0,document.documentElement.scrollHeight-innerHeight);
 if(!timelines)sections=all('.feature').map(node=>({node,top:node.offsetTop,height:node.offsetHeight}));
}
// Advance wheel input before positioning any work on this same frame.
function pageFrame(now){
 scheduled=0;
 if(gliding)tickGlide(now);
 update(now);
 if(gliding)queueUpdate();
}
function update(now=performance.now()){
 const y=scrollY,h=innerHeight,ratio=y/h;
 const logicalY=gliding?virtualY:y;
 cinema?.update(y,h);work?.update(logicalY,h,now,y-logicalY);
 const positions=[];
 if(!timelines){
   for(const el of previewImages){
     if(el.matches('.cover')){
       const box=el.getBoundingClientRect();
       positions.push([el,Math.max(-.035,Math.min(.035,(.5-(box.top+box.height*.5)/h)*.1))]);
     }
   }
 }
 const panelTop=screenPanel&&!timelines?(screenTop-y)/h:null;
 document.body.classList.toggle('framed',nav.hidden&&route!=='contact'&&(route!=='home'||ratio>.18));
 if(!timelines){
   if(desktopFlow.matches)sectionFlow(y,h);
   indicator.style.transform='scaleX('+Math.min(1,Math.max(0,y/(maxScroll||1)))+')';
   if(hint){
     hint.style.opacity=Math.max(0,1-ratio/.22);
     hint.style.visibility=ratio>.22?'hidden':'';
   }
   if(identity&&ratio<1.5){
     const t=Math.min(1,ratio);
     identity.style.transform='translateY('+t*18+'svh) scale('+(1-.06*t)+')';
     identity.style.opacity=Math.max(0,1-1.62*t);
   }
   for(const [el,amount] of positions)el.style.setProperty('--drift',amount*100+'%');
   if(panelTop!==null&&panelTop>-1.4&&panelTop<1.2)
     screenPanel.firstElementChild.style.transform='scale('+(1-Math.min(.15,Math.abs(panelTop-.1)*.16))+')';
 }
}
function queueUpdate(){if(!scheduled)scheduled=requestAnimationFrame(pageFrame)}
document.addEventListener('scroll',()=>{recentScroll=performance.now();queueUpdate()},{passive:true});
new ResizeObserver(()=>requestAnimationFrame(()=>{cacheScrollNodes();queueUpdate()})).observe(page);
addEventListener('resize',()=>{cancelGlide();cacheScrollNodes();queueUpdate()});

function openDialog(content){
 cancelGlide();window.reliefPageChanged();
 viewer.innerHTML='<button class="dismiss" aria-label="Close dialog">Close &nbsp; ×</button>'+content;
 viewer.showModal();document.body.classList.add('modal');
 viewer.querySelector('.dismiss').onclick=()=>viewer.close();
}
viewer.onclose=()=>{backstageScroll=null;clearInterval(galleryTimer);gallery=null;viewer.classList.remove('running');document.body.classList.remove('modal');viewer.replaceChildren()};
function galleryAt(index){
 pos=(index+gallery.length)%gallery.length;
 const image=$('.slide img');showFull(image,gallery[pos]);
 const owner=project||projects.find(p=>p.frames.includes(gallery[pos]));
 $('.sequence-name').textContent=owner?.id==='jab-m'?'JAB.M — '+(String(gallery[pos]).startsWith('dan')?'Dan':'S.EX'):owner?.name||'Selected works';
 image.alt=(project?.name||'Selected works')+' — '+(pos+1);
 $('.count').textContent=pad(pos+1)+' / '+pad(gallery.length);
 {
   image.getAnimations().forEach(a=>a.cancel());
   image.animate([{opacity:.35},{opacity:1}],{duration:330});
   if(viewer.classList.contains('running'))image.animate([{transform:'scale(.958)'},{transform:'scale(1)'}],{duration:2150,easing:'ease-out'});
 }
 // Do not compete with the current full-size image on a mobile connection.
 const next=gallery[(pos+1)%gallery.length];
 image.onload=()=>{
   if(!viewer.open||!gallery||navigator.connection?.saveData)return;
   const preload=new Image();preload.fetchPriority='low';preload.src=fullPhoto(next);
 };
}
function autoplay(on){
 viewer.classList.toggle('running',on);
 clearInterval(galleryTimer);
 $('.playback').textContent=on?'Pause':'Play';
 if(on)galleryTimer=setInterval(()=>galleryAt(pos+1),2100);
}
function step(n){autoplay(false);galleryAt(pos+n)}
function view(frames,start=0,play=false){
 backstageScroll=viewer.querySelector('.making')?viewer.scrollTop:null;
 viewer.scrollTop=0;
 gallery=frames;
 openDialog(`${backstageScroll===null?'':'<button data-boards class="to-boards">← Backstage</button>'}<div class="sequence-name"></div><div class="slide"><img alt=""></div><div class="player"><button data-prev aria-label="Previous image">←</button><span class="count" aria-live="polite"></span><button data-next aria-label="Next image">→</button><button class="playback"></button></div>`);
 autoplay(play);galleryAt(start);
}
let swipe, backstageScroll=null;
viewer.addEventListener('touchstart',e=>{
  const t=e.touches[0];
  swipe=gallery&&e.touches.length===1&&!e.target.closest('button')?[t.clientX,t.clientY]:null;
},{passive:true});
viewer.addEventListener('touchcancel',()=>swipe=null,{passive:true});
viewer.addEventListener('touchend',e=>{
  if(!swipe||!gallery||e.touches.length)return;
  const [x,y]=swipe,t=e.changedTouches[0];swipe=null;
  const dx=t.clientX-x,dy=t.clientY-y;
  if(Math.abs(dx)>42&&Math.abs(dx)>1.4*Math.abs(dy))step(dx<0?1:-1);
},{passive:true});
function making(){
 clearInterval(galleryTimer);gallery=null;
 viewer.classList.remove('running');
 const y=backstageScroll||0;
 backstageScroll=null;
 openDialog(`<section class="making"><h2>Backstage</h2><p>${project.note}</p><div>${project.frames.map((id,i)=>`<button data-frame="${i}">${img(id,'View frame '+(i+1),true,'(max-width:800px) 40vw, 23vw')}</button>`).join('')}</div></section>`);
 viewer.scrollTop=y;
}
async function copyEmail(){
 try{await navigator.clipboard.writeText(email);announce('Email copied')}
 catch{
  const field=document.createElement('textarea');field.value=email;document.body.append(field);field.select();
  const ok=document.execCommand('copy');field.remove();announce(ok?'Email copied':email)
 }
}
function updates(){
 const hostForm=document.forms['portfolio-updates'];
 if(hostForm?.querySelector('input[name="form-name"]') && location.protocol==='https:'){
  openDialog(`<section class="newsletter"><h2>Studio updates</h2><p>Leave your email to receive occasional updates about my work.</p>
    <form name="updates" method="POST"><input type="hidden" name="form-name" value="portfolio-updates"><input hidden name="company" tabindex="-1" autocomplete="off">
    <label>Email address<input type="email" name="email" required autocomplete="email" placeholder="you@example.com"></label><button class="line">Request updates ↗</button></form><p role="status"></p></section>`);
  const form=viewer.querySelector('form'), status=viewer.querySelector('[role="status"]');
  form.onsubmit=async event=>{
   event.preventDefault();const submit=form.querySelector('button');submit.disabled=true;
   status.textContent='Sending…';
   try{
    const result=await fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(new FormData(form)).toString()});
    if(!result.ok)throw Error();
    status.textContent='Thank you. Your request has been received.';form.remove();
   }catch{
    status.innerHTML='Unable to submit. <a class="line" href="mailto:'+email+'?subject=Portfolio%20updates">Request by email ↗</a>';submit.disabled=false;
   }
  };
  return;
 }
 openDialog(`<section class="newsletter"><h2>Studio updates</h2><p>Request occasional updates about new work by email. Your mail app will open with a request ready to send.</p><a class="line" href="mailto:${email}?subject=Portfolio%20updates&body=Please%20add%20me%20to%20your%20portfolio%20updates.">Request updates ↗</a></section>`);
}
document.addEventListener('click',e=>{
 const el=e.target.closest('a,button');
 if(!el)return;
 if(el.closest('.film-sheet')&&el.matches('a[href^="#"]'))viewer.close();
 if(el.matches('a[href^="#"]')&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();go(el.hash);return}
 const d=el.dataset;
 if('top' in d){if(location.hash.split('/')[0]==='#films')go('#home');else scrollTo({top:0,behavior:'smooth'})}
 if('down' in d){
   const target=el.parentNode.nextElementSibling;
   target.tabIndex=-1;target.focus({preventScroll:true});
   target.scrollIntoView({behavior:'smooth'});
 }
 if('filter' in d){
   filter=d.filter;all('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',b===el));results();
 }
 if('view' in d){grid=!grid;el.textContent=grid?'List view':'Grid view';results()}
 if('play' in d)view(stills,0,true);
 if('watch' in d)openFilm(+d.watch);
 if('series' in d)view(project.frames,0,true);
 if('frame' in d)view(project.frames,+d.frame);
 if('making' in d||'boards' in d)making();
 if('next' in d)step(1);
 if('prev' in d)step(-1);
 if(el.classList.contains('playback'))autoplay(el.textContent==='Play');
 if('copy' in d)copyEmail();
 if('news' in d)updates();
});
document.addEventListener('keydown',e=>{
 if(viewer.open){
   if(e.key==='Escape'&&backstageScroll!==null){e.preventDefault();making();return}
   if(gallery&&['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
   if(gallery&&e.code==='Space'&&!e.target.matches('button')){e.preventDefault();autoplay(!viewer.classList.contains('running'))}
   return;
 }
 if(e.key==='Escape'){if(!nav.hidden)showMenu(false);else if(location.hash.split('/')[0]==='#films')go('#home');else if(route!=='home')back.click()}
});
function preview(e){
 const row=e.target.closest('.list .entry');
 if(row&&$('.peek')&&innerWidth>800){
  const p=projects.find(q=>q.id===row.dataset.id);
  crossfade($('.peek'),p.frames[0],p.name);
  all('.list .entry').forEach(link=>link.classList.toggle('selected',link===row));
 }
}
document.addEventListener('focusin',preview);
document.addEventListener('pointerover',preview);
// Only air and soft paper noise. Audio starts on an explicit gesture.
let audio,volume,filterNode;
sound.onclick=async()=>{
 if(!audio){
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!Context)return announce('Audio unavailable');
  audio=new Context();volume=audio.createGain();volume.gain.value=0;volume.connect(audio.destination);
  const buffer=audio.createBuffer(2,audio.sampleRate*6,audio.sampleRate);
  for(let c=0;c<2;c++){
    const data=buffer.getChannelData(c);let sample=0;
    for(let i=0;i<data.length;i++){sample=.975*sample+.025*(Math.random()*2-1);data[i]=sample}
  }
  const air=audio.createBufferSource();air.buffer=buffer;air.loop=true;
  filterNode=audio.createBiquadFilter();filterNode.type='lowpass';filterNode.frequency.value=480;
  air.connect(filterNode).connect(volume);air.start();
 }
 await audio.resume();
 const on=sound.getAttribute('aria-pressed')!=='true';
 sound.setAttribute('aria-pressed',on);sound.lastElementChild.textContent=on?'Sound on':'Sound off';
 volume.gain.setTargetAtTime(on?.29:0,audio.currentTime,.13);
};
document.addEventListener('pointerover',e=>{
 if(!audio||!e.target.closest('a,button'))return;
 const f=filterNode.frequency,t=audio.currentTime;
 f.cancelScheduledValues(t);f.setTargetAtTime(1650,t,.065);f.setTargetAtTime(430,t+.14,.18);
});
render();

// Load the type and first still in parallel. Navigation is never gated by the intro.
const loadLayer=$('#load');
if(route!=='home'||location.hash.split('/')[0]==='#films'||['#work','#flow','#sequence'].includes(location.hash))loadLayer.remove();
else{
 const poster=new Image();setPhoto(poster,169,reelSlot);
 const resources=[window.plasterReady,document.fonts.load('1em Instrument'),document.fonts.load('italic 1em Instrument'),document.fonts.load('1em DM'),poster.decode()];
 let completed=0,progress=0;
 resources.forEach(job=>job.then(()=>completed++,()=>completed++));
 const started=performance.now();
 const tick=now=>{
   if(!loadLayer.isConnected)return;
   const done=now-started>1450||progress>=99;
   progress+=(100*completed/resources.length-progress)*.22;
   $('#percent').textContent=done?100:Math.floor(progress);
   if(done){
    loadLayer.classList.add('done');setTimeout(()=>loadLayer.remove(),480);
   }else requestAnimationFrame(tick);
 };
 const skip=()=>loadLayer.remove();
 for(const event of ['wheel','pointerdown','keydown','touchstart'])addEventListener(event,skip,{once:true,passive:true});
 requestAnimationFrame(tick);
}
