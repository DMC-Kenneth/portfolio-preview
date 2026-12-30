// Populate video with a relative MP4 URL when the corresponding cut is ready.
// Until then, the player sequences the stills below. The first is the poster.
const filmCuts=[
 {id:'jab-m',title:'S.EX',credit:'JAB.M',frames:[169,171,172,167,177,181],video:''},
 {id:'oops',title:'Oops!',credit:'Animated short',frames:[152,148,153,151,155],video:''},
 {id:'zentral',title:'Zentral',credit:'Nightlife',frames:[42,43,41,44,39],video:''},
 {id:'amoeba',title:'Amoeba Interiors',credit:'Interior film',frames:[261,263,264,265,266],video:''},
 {id:'barcode',title:'Barcode Footballer',credit:'Campaign',frames:[134,135,136,139,142],video:''},
 {id:'evolution',title:'Evolution',credit:'Vin7ee',frames:[193,189,188,191,192,196],video:''}
];
function filmSection(){
 return `<section class="cinema" aria-label="Selected films" data-motif="camera" style="--steps:${filmCuts.length-1}">
 <div class="cinema-stage">
  <h2>Selected <em>films</em></h2>
  <div class="film-floor" aria-hidden="true"><div></div></div>
  <div class="cinema-strip">${filmCuts.map((cut,i)=>`
   <button class="film-card" data-cut="${i}" aria-label="Open ${cut.title}, ${cut.credit}" aria-haspopup="dialog">
     <img alt="" src="${src(cut.frames[0])}" loading="lazy" decoding="async">
     <span class="film-label">${cut.title}</span><span class="film-open" aria-hidden="true">↗</span>
   </button>`).join('')}</div>
  <div class="film-transport">
    <button data-film-step="-1" aria-label="Previous film">←</button>
    <div class="film-position"><span>01</span><i></i>${pad(filmCuts.length)}</div>
    <button data-film-step="1" aria-label="Next film">→</button>
  </div>
 </div>
 </section>`;
}

// The same continuous wave controls the mesh and the clickable card edges.
function filmSurface(){
 const canvas=document.createElement('canvas');
 canvas.className='film-wave';canvas.setAttribute('aria-hidden','true');
 const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:true,depth:false});
 if(!gl)return;
 const program=gl.createProgram();
 function add(kind,code){
   const shader=gl.createShader(kind);
   gl.shaderSource(shader,'#version 300 es\n'+code);
   gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 add(gl.VERTEX_SHADER,`
   precision highp float;
   uniform vec2 size,cell;
   uniform float index,phase,turn;
   out vec2 uv;
   out float across;
   void main(){
     uv=vec2(float(gl_VertexID/2)/96.,float(gl_VertexID%2));
     float x=index+(uv.x-.5)*.982;
     float px=cell.x*(x+.05*sin(2.65*x));
     float curve=cos(3.24*x+phase);
     float rise=1.+.181*curve+.048*sin(1.7*x);
     float py=cell.y*((uv.y-.5)*rise+.032*sin(x*3.14+turn));
     gl_Position=vec4(2.*px/size.x,-2.*py/size.y,0.,1.);
     across=x;
   }`);
 add(gl.FRAGMENT_SHADER,`
   precision highp float;
   uniform sampler2D artwork;
   uniform vec2 cell,crop,pointer;
   uniform float emphasis,phase,hover;
   in vec2 uv;
   in float across;
   out vec4 color;
   void main(){
     float r=clamp(cell.y*.039,7.,18.);
     vec2 edge=abs(uv-.5)*cell-cell*.5+r;
     float d=length(max(edge,0.))+min(max(edge.x,edge.y),0.)-r;
     float a=1.-smoothstep(-.9,.3,d);
     vec2 st=(uv-.5)*crop/(1.+hover*.032)+.5;
     vec3 c=texture(artwork,st).rgb;
     float shade=.52+.48*emphasis+.22*hover*(1.-emphasis);
     shade*=1.-.11*(1.-cos(across*3.24+phase));
     shade*=1.-.58*smoothstep(.56,1.,uv.y);
     float glint=exp(-6.*dot(uv-pointer,uv-pointer))*.063*hover;
     c=c*shade+glint;
     color=vec4(c*a,a);
   }`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const u={},textures=new Map();
 for(const name of 'size cell index phase turn emphasis crop pointer hover'.split(' '))u[name]=gl.getUniformLocation(program,name);
 function bind(source){
   let tex=textures.get(source);
   if(!tex){
     tex=gl.createTexture();textures.set(source,tex);
     gl.bindTexture(gl.TEXTURE_2D,tex);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
   }else gl.bindTexture(gl.TEXTURE_2D,tex);
   if(source.videoWidth)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,source);
 }
 return {canvas,begin(w,h,cw,ch,phase,turn){
   const scale=Math.min(devicePixelRatio,2,Math.sqrt(2260000/(w*h)));
   if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
     canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
     gl.viewport(0,0,canvas.width,canvas.height);
   }
   gl.clear(gl.COLOR_BUFFER_BIT);
   gl.uniform2f(u.size,w,h);gl.uniform2f(u.cell,cw,ch);
   gl.uniform1f(u.phase,phase);gl.uniform1f(u.turn,turn);
 },card(source,index,ratio,emphasis,hover,x,y){
   bind(source);
   const aspect=(source.videoWidth||source.naturalWidth)/(source.videoHeight||source.naturalHeight);
   gl.uniform2f(u.crop,Math.min(1,ratio/aspect),Math.min(1,aspect/ratio));
   gl.uniform1f(u.index,index);gl.uniform1f(u.emphasis,emphasis);
   gl.uniform2f(u.pointer,x,y);gl.uniform1f(u.hover,hover);
   gl.drawArrays(gl.TRIANGLE_STRIP,0,194);
 },clear(){
   textures.forEach(t=>gl.deleteTexture(t));textures.clear();
   canvas.remove();canvas.width=canvas.height=1;
 }};
}

let ribbon;
function mountFilms(){
 const root=$('.cinema'),stage=$('.cinema-stage'),strip=$('.cinema-strip'),cards=all('.film-card');
 const counter=$('.film-position'),floor=$('.film-floor div'),n=cards.length;
 const narrow=matchMedia('(max-width:700px) and (orientation:portrait)');
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 const smooth=x=>clamp(x)**2*(3-2*clamp(x));
 const events=new AbortController();
 const on=(node,type,handler,opts={})=>node.addEventListener(type,handler,{...opts,signal:events.signal});
 const slots=cards.map((el,i)=>({el,img:el.querySelector('img'),label:el.querySelector('.film-label'),open:el.querySelector('.film-open'),cut:filmCuts[i],heat:0}));
 let w,h,top,depth,stride,small,frame=0,pos=0,target=0,active=0,over=-1,px=.5,py=.5,drag=null;
 let pinned=false,shown=false,last=0,webgl=false,locked=false,pointer=0,turn=0,mod=0;
 const wake=()=>{if(!frame&&shown&&!locked&&!document.hidden)frame=requestAnimationFrame(draw)};
 function measure(){
   const switched=small!==undefined&&small!==narrow.matches;
   const keep=pinned&&(switched||w!==stage.clientWidth);
   small=narrow.matches;top=root.offsetTop;h=stage.clientHeight;w=stage.clientWidth;
   depth=root.offsetHeight;stride=Math.max(1,(depth-h)/(n-1+.32));
   if(small){
     strip.classList.remove('projected');
     for(const a of slots){
       a.el.hidden=false;a.el.removeAttribute('style');a.label.style.bottom='';a.open.style.bottom='';
     }
     depth=root.offsetHeight;
   }
   if(switched&&shown){setup();select(active)}
   if(keep){
     drag=null;last=0;
     if(small){
       if(active===0)scrollTo(0,top);
       else cards[active].scrollIntoView({block:'center',behavior:'instant'});
     }else seek(active,true);
   }
   wake();
 }
 function start(){return small?top:top+.16*stride}
 function seek(t,instant=false){
   cancelGlide();
   if(small){cards[t].scrollIntoView({block:'center',behavior:'smooth'});return}
   const y=start()+clamp(t,0,n-1)*stride;
   scrollTo({top:y,behavior:instant?'instant':'smooth'});
 }
 function stepBy(k){seek((Math.round(target)+k+n)%n)}
 function select(k){
   active=k;
   counter.firstElementChild.textContent=pad(k+1);
   for(const [i,a] of slots.entries()){
     const here=i===k;
     a.el.tabIndex=small||here?0:-1;
     a.el.classList.toggle('current',here);
     if(a.cut.video&&here&&shown&&!a.movie){
       const video=document.createElement('video');
       video.muted=video.loop=video.playsInline=true;video.preload='metadata';video.poster=a.img.src;video.src=a.cut.video;
       a.movie=video;
       a.el.prepend(video);
       on(video,'loadeddata',wake);
     }
     if(a.movie){
       if(here&&shown&&!locked&&!document.hidden)a.movie.play().catch(()=>{});
       else a.movie.pause();
     }
   }
 }
 function setup(){
   slots.forEach(a=>{a.img.loading='eager'});
   if(small||webgl||strip.dataset.init||location.protocol==='file:')return;
   strip.dataset.init='1';
   try{
     ribbon??=filmSurface();
     if(!ribbon)return;
     strip.prepend(ribbon.canvas);webgl=true;
     on(ribbon.canvas,'webglcontextlost',()=>{webgl=false;strip.classList.remove('projected')});
   }catch(e){webgl=false}
 }
 function update(y,vh){
   if(small!==narrow.matches)return;
   const distance=top-y;
   pinned=distance<=.1*vh&&distance+depth>.85*vh;
   const tint=smooth((1.42-distance/vh)/1.09);
   const body=document.body;
   body.style.setProperty('--dusk',tint.toFixed(4));
   body.classList.toggle('in-cinema',tint>.535);
   const inside=distance<vh*1.12&&distance+depth>-.15*vh;
   if(shown!==inside){
     shown=inside;
     if(shown){setup();last=0}
     select(active);
   }
   if(!shown)return;
   if(small){
     let best=Infinity,idx=0;
     const origin=strip.getBoundingClientRect().top;
     for(const [i,a] of slots.entries()){
       const mid=origin+a.el.offsetTop+a.el.offsetHeight/2;
       const delta=(mid-vh/2)/vh;
       if(Math.abs(delta)<best){best=Math.abs(delta);idx=i}
       a.el.style.setProperty('--depth',clamp(Math.abs(delta)*1.8).toFixed(3));
     }
     if(idx!==active)select(idx);
     target=pos=idx;return;
   }
   target=clamp((y-start())/stride,0,n-1);
   if(!last||Math.abs(target-pos)>2.8)pos=target;
   wake();
 }
 function cardWidth(){return Math.min(w*(w<h ? .68 : .436),h*1.01)}
 function draw(t){
   frame=0;
   if(!shown||small||locked||document.hidden)return;
   const dt=last?clamp(t-last,1,60):17;last=t;
   const ease=1-Math.exp(-dt/(drag?37:91));
   pos+=(target-pos)*ease;
   if(Math.abs(target-pos)<.0004)pos=target;
   turn+=(pointer-turn)*(1-Math.exp(-dt/154));
   const next=Math.round(pos);
   if(active!==next)select(next);
   counter.style.setProperty('--cursor',pos/(n-1));
   floor.style.transform='perspective(41vh) rotateX(67deg) translate3d('+(-pos*3+turn*1.8)+'%,0,0)';
   let again=pos!==target||Math.abs(pointer-turn)>.001;
   const cw=cardWidth(),ch=cw*.604;
   const phase=.76+turn*.72+Math.sin(pos*1.8)*.44+clamp(target-pos,-1,1)*.57;
   const xAt=x=>w*.5+cw*(x+.05*Math.sin(2.65*x));
   const yAt=(x,v)=>h*.5+ch*((v-.5)*(1+.181*Math.cos(3.24*x+phase)+.048*Math.sin(1.7*x))+.032*Math.sin(x*Math.PI+turn));
   if(webgl)ribbon.begin(w,h,cw,ch,phase,turn);
   for(const [i,a] of slots.entries()){
     const d=(i-pos+n*1.5)%n-n*.5;
     const l=xAt(d-.491),r=xAt(d+.491);
     const visible=r>0&&l<w;
     a.el.hidden=!visible;
     if(!visible)continue;
     const emphasis=1-smooth(Math.abs(d));
     a.heat+=((over===i?1:0)-a.heat)*(1-Math.exp(-dt/140));
     if(Math.abs(a.heat-(over===i?1:0))>.003)again=true;
     const source=a.movie?.readyState>=2&&active===i?a.movie:a.img;
     if(source===a.movie&&!a.movie.paused)again=true;
     const ready=webgl&&(source.videoWidth||source.naturalWidth);
     if(ready){
       try{ribbon.card(source,d,cw/ch,emphasis,a.heat,px,py)}catch{webgl=false;strip.classList.remove('projected')}
     }
     const tl=yAt(d-.491,0),tr=yAt(d+.491,0),bl=yAt(d-.491,1),br=yAt(d+.491,1);
     const y=Math.min(tl,tr,yAt(d,0)),bottom=Math.max(br,bl,yAt(d,1));
     a.el.classList.toggle('mapped',!!ready&&webgl);
     Object.assign(a.el.style,{left:l+'px',width:r-l+'px',top:y+'px',height:bottom-y+'px'});
     a.el.style.setProperty('--focus',emphasis);
     a.label.style.bottom=(bottom-yAt(d-.424,1))+'px';
     a.open.style.bottom=(bottom-yAt(d+.423,1))+'px';
   }
   strip.classList.toggle('projected',webgl);
   if(again)wake();
 }
 for(const [i,a] of slots.entries()){
   on(a.img,'load',wake);
   on(a.el,'pointerenter',()=>{over=i;wake()});
   on(a.el,'pointerleave',()=>{over=-1;wake()});
   on(a.el,'click',e=>{
     if(performance.now()<mod&&e.detail)return;
     openFilm(i);
   });
 }
 on(strip,'pointerdown',e=>{
   if(small||!e.isPrimary||e.button!==0)return;
   cancelGlide();drag={id:e.pointerId,start:e.clientX,pos:target,moved:false};
 });
 on(strip,'pointermove',e=>{
   if(small)return;
   pointer=clamp((e.clientX/w-.5)*2,-1,1);
   if(drag&&drag.id===e.pointerId){
     const dx=drag.start-e.clientX;
     if(Math.abs(dx)>6&&!drag.moved){drag.moved=true;strip.setPointerCapture(e.pointerId)}
     if(drag.moved)seek(drag.pos+dx/cardWidth(),true);
   }else if(over>=0){
     const b=cards[over].getBoundingClientRect();
     px=clamp((e.clientX-b.left)/b.width);py=clamp((e.clientY-b.top)/b.height);
   }
   wake();
 });
 function release(e){
   if(!drag||drag.id!==e.pointerId)return;
   if(drag.moved){
     mod=performance.now()+320;
     const diff=(drag.start-e.clientX)/cardWidth();
     seek(Math.round(drag.pos+diff+(Math.abs(diff)>.16?Math.sign(diff)*.33:0)));
   }
   drag=null;
 }
 on(window,'pointerup',release);on(window,'pointercancel',()=>{drag=null});
 on(strip,'pointerleave',()=>{pointer=0;over=-1;wake()});
 on(strip,'wheel',e=>{
   if(small||e.ctrlKey||Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;
   if(e.cancelable)e.preventDefault();
   seek(target+e.deltaX/cardWidth(),true);
 },{passive:false});
 for(const btn of all('[data-film-step]'))on(btn,'click',()=>stepBy(+btn.dataset.filmStep));
 on(document,'keydown',e=>{
   if(!pinned||locked||!nav.hidden||viewer.open||e.metaKey||e.ctrlKey||e.altKey)return;
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
     e.preventDefault();stepBy(e.key==='ArrowRight'?1:-1);
   }
 });
 function lock(){locked=viewer.open||!nav.hidden;select(active);if(!locked)wake()}
 const observer=new MutationObserver(lock);
 observer.observe(viewer,{attributes:true,attributeFilter:['open']});
 observer.observe(nav,{attributes:true,attributeFilter:['hidden']});
 on(document,'visibilitychange',lock);
 measure();
 return {measure,start,update,destroy(){
   events.abort();observer.disconnect();cancelAnimationFrame(frame);
   slots.forEach(a=>a.movie?.pause());
   if(ribbon?.canvas.parentNode===strip)ribbon.clear();
   document.body.classList.remove('in-cinema');document.body.style.removeProperty('--dusk');
 }};
}

function openFilm(index){
 const cut=filmCuts[index],p=projects.find(p=>p.id===cut.id);
 const stills=cut.frames.map((f,i)=>`<img alt="${cut.title} — ${i+1}" src="${src(f)}" ${i?'':'class="lit"'}>`).join('');
 const media=cut.video?`<video src="${cut.video}" autoplay playsinline controls poster="${src(cut.frames[0])}"></video>`:
 `<div class="still-screen">${stills}</div>
 <div class="still-controls">
   <button data-frame-toggle>Pause</button>
   <div class="still-meter">${cut.frames.map((_,i)=>`<button aria-label="Still ${i+1}" data-still="${i}"></button>`).join('')}</div>
   <span class="still-count"></span>
 </div>`;
 openDialog(`<article class="film-sheet"><header><div class="film-kicker">${cut.credit} &nbsp; / &nbsp; ${cut.video?'Film':'Film stills'}</div><h2>${cut.title}</h2><p>${p.intro}</p>
 <a class="line" href="${url(p)}">View project ↗</a></header><div class="screening">${media}</div></article>`);
 viewer.classList.add('film-dialog');viewer.scrollTop=0;
 const still=$('.still-screen'),toggle=$('[data-frame-toggle]'),count=$('.still-count'),frames=all('.still-screen img'),ticks=all('[data-still]');
 let j=0,timer,x;
 const cleanup=new AbortController(),opts={signal:cleanup.signal};
 function display(i){
   j=(i+frames.length)%frames.length;
   count.textContent=pad(j+1)+' / '+pad(frames.length);
   frames.forEach((el,k)=>{
     el.classList.toggle('lit',j===k);
     el.setAttribute('aria-hidden',j!==k);
     ticks[k].setAttribute('aria-current',j===k);
   });
 }
 function play(on){
   clearInterval(timer);timer=0;toggle.textContent=on?'Pause':'Play';
   if(on)timer=setInterval(()=>{if(!document.hidden)display(j+1)},2800);
 }
 if(still){
   display(0);play(true);
   toggle.onclick=()=>play(!timer);
   ticks.forEach((tick,i)=>tick.onclick=()=>{play(false);display(i)});
   still.onpointerdown=e=>{x=e.clientX;still.setPointerCapture(e.pointerId)};
   still.onpointerup=e=>{
     if(Math.abs(x-e.clientX)>28){play(false);display(j+(e.clientX<x?1:-1))}
     else play(!timer);
   };
   viewer.addEventListener('keydown',e=>{
     if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();play(false);display(j+(e.key==='ArrowLeft'?-1:1))}
     if(e.code==='Space'&&!e.target.matches('a,button')){e.preventDefault();play(!timer)}
   },opts);
 }
 viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close()},opts);
 viewer.addEventListener('close',()=>{
   clearInterval(timer);cleanup.abort();viewer.classList.remove('film-dialog');
 },{once:true});
}
