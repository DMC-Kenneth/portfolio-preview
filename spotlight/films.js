// The active card uses a silent loop. The dialog loads the complete film.
const filmCuts=[
 {id:'oops',title:'Oops!',credit:'Animated short',frames:[152,148,153,151,155],
  duration:'05:22',preview:'films/oops/preview.mp4',video:'films/oops/index.m3u8',
  local:'films/oops/full.mp4',fallback:'https://drive.google.com/file/d/16GqvSmMb81gCmfNv85QjRRdXMU9Ym8jq/view'},
 {id:'jab-m',slug:'dan',title:'Dan',credit:'JAB.M',frames:['dan1','dan2','dan3','dan4','dan5'],
  intro:'My second music video with JAB.M. I animated a chase that moves from soft green hills into a world of black ink and speed lines.',
  duration:'02:07',preview:'films/dan/preview.mp4',video:'films/dan/index.m3u8',local:'films/dan/full.mp4'},
 {id:'zentral',slug:'zentral',title:'TMG',credit:'Zentral',frames:['tmg'],
  intro:'I filmed TMG at Zentral from inside the crowd. A hand reaches for the lens, a phone lights up a face, and the camera swings back to the microphone.',
  duration:'00:30',preview:'films/zentral/preview.mp4',video:'films/zentral/index.m3u8',
  local:'films/zentral/full.mp4',wide:true},
 {id:'jab-m',slug:'s-ex',intro:'I shot and edited S.EX, following the red light of a bedroom into the glow of an arcade.',title:'S.EX',credit:'JAB.M',frames:[169,171,172,167,177,181],video:''},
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
   <button class="film-card" data-cut="${i}" aria-label="${cut.video?'Play':'Open'} ${cut.title}, ${cut.credit} ${cut.duration||''}" aria-haspopup="dialog">
     <img alt="" ${photoAttrs(cut.frames[0],'(max-width:700px) and (orientation:portrait) 90vw, (orientation:portrait) 70vw, 50vw')} loading="lazy" decoding="async">
     <span class="film-label">${cut.slug?cut.credit+' — ':''}${cut.title}${cut.video?`<small>${cut.duration}</small>`:''}</span><span class="film-open" aria-hidden="true">${cut.video?'<i></i>':'↗'}</span>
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
   uniform float index,phase,flow,ground;
   out vec2 uv;
   out float bend;
   void main(){
     if(ground>.5){
       vec2 corner=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
       uv=corner*vec2(1.,.452); bend=0.;
       gl_Position=vec4(uv*2.-1.,0.,1.);
       return;
     }
     // Adjacent screens sample a shared travelling surface, including their gutters.
     uv=vec2(float(gl_VertexID/2)/96.,float(gl_InstanceID+gl_VertexID%2)/16.);
     float x=index+(uv.x-.5)*.985;
     float v=uv.y-.5;
     float a=3.52*x+phase;
     bend=cos(a);
     float depth=1.+(.205+.091*abs(flow))*bend+.027*sin(1.91*x);
     float lateral=x+.069*(sin(a)-sin(phase));
     float shear=.128*flow*sin(2.64*x+.37)*v;
     float px=cell.x*(lateral+shear-.018*bend*v);
     float py=cell.y*(v*depth+.021*flow*sin(a)+.013*x);
     float z=1./depth;
     gl_Position=vec4(2.*px/size.x,-2.*py/size.y,0.,1.)*z;
   }`);
 add(gl.FRAGMENT_SHADER,`
   precision highp float;
   uniform sampler2D artwork;
   uniform vec2 size,cell,crop,pointer;
   uniform float emphasis,hover,ground,travel,turn;
   in vec2 uv;
   in float bend;
   out vec4 color;
   void main(){
     if(ground>.5){
       // Floor lines recede towards a shared vanishing point.
       float y=.546-uv.y;
       float x=(uv.x-.5)*size.x/size.y;
       float dist=max(.08,y+x*.044);
       vec2 plane=vec2((x-.09+turn*.06)*4.64/dist+travel,2.49/dist);
       vec2 width=max(fwidth(plane),vec2(.0001));
       vec2 line=abs(fract(plane-.5)-.5)/width;
       float grid=1.-smoothstep(.07,1.03,min(line.x,line.y));
       float intensity=grid*.126*smoothstep(.14,.37,dist)*(1.-.81*smoothstep(.365,.605,dist));
       color=vec4(vec3(intensity),intensity);
       return;
     }
     float r=clamp(cell.y*.042,7.,20.);
     vec2 edge=abs(uv-.5)*cell-cell*.5+r;
     float d=length(max(edge,0.))+min(max(edge.x,edge.y),0.)-r;
     float aa=max(.35,fwidth(d)*.58);
     float alpha=1.-smoothstep(-aa,aa,d);
     vec2 st=(uv-.5)*crop/(1.+hover*.028)+.5;
     vec3 c=texture(artwork,st).rgb;
     float shade=.68+.32*emphasis+.19*hover*(1.-emphasis);
     shade*=.865+.135*bend;
     shade*=1.-.61*smoothstep(.54,1.,uv.y);
     float glint=exp(-5.5*dot(uv-pointer,uv-pointer))*.058*hover;
     c=c*shade+glint;
     color=vec4(c*alpha,alpha);
   }`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 const u={},textures=new Map();
 for(const name of 'size cell index phase turn ground travel flow emphasis crop pointer hover'.split(' '))u[name]=gl.getUniformLocation(program,name);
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
 return {canvas,begin(w,h,cw,ch,phase,turn,flow,travel){
   const scale=Math.min(devicePixelRatio,2,Math.sqrt(2260000/(w*h)));
   if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
     canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
     gl.viewport(0,0,canvas.width,canvas.height);
   }
   gl.clear(gl.COLOR_BUFFER_BIT);
   gl.uniform2f(u.size,w,h);gl.uniform2f(u.cell,cw,ch);
   gl.uniform1f(u.phase,phase);gl.uniform1f(u.turn,turn);
   gl.uniform1f(u.flow,flow);gl.uniform1f(u.travel,travel);
   gl.uniform1f(u.ground,1);gl.drawArrays(gl.TRIANGLES,0,3);gl.uniform1f(u.ground,0);
 },card(source,index,ratio,emphasis,hover,x,y){
   bind(source);
   const aspect=(source.videoWidth||source.naturalWidth)/(source.videoHeight||source.naturalHeight);
   gl.uniform2f(u.crop,Math.min(1,ratio/aspect),Math.min(1,aspect/ratio));
   gl.uniform1f(u.index,index);gl.uniform1f(u.emphasis,emphasis);
   gl.uniform2f(u.pointer,x,y);gl.uniform1f(u.hover,hover);
   gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,194,16);
 },clear(){
   textures.forEach(t=>gl.deleteTexture(t));textures.clear();
   canvas.remove();canvas.width=canvas.height=1;
 }};
}

let ribbon;
function mountFilms(){
 const root=$('.cinema'),stage=$('.cinema-stage'),strip=$('.cinema-strip'),cards=all('.film-card');
 const counter=$('.film-position'),n=cards.length;
 const narrow=matchMedia('(max-width:700px) and (orientation:portrait)');
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 const smooth=x=>clamp(x)**2*(3-2*clamp(x));
 const events=new AbortController();
 const on=(node,type,handler,opts={})=>node.addEventListener(type,handler,{...opts,signal:events.signal});
 const slots=cards.map((el,i)=>({el,img:el.querySelector('img'),label:el.querySelector('.film-label'),open:el.querySelector('.film-open'),cut:filmCuts[i],heat:0}));
 let w,h,top,depth,stride,small,frame=0,pos=0,target=0,active=0,over=-1,px=.5,py=.5,drag=null;
 let pinned=false,shown=false,last=0,webgl=false,locked=false,pointer=0,turn=0,mod=0;
 let flow=0,velocity=0,coasting=false,wheelStop=0,travel=0,wheeling=false;
 const wrap=x=>((x%n)+n)%n;
 const wake=()=>{if(!frame&&shown&&!locked&&!document.hidden)frame=requestAnimationFrame(draw)};
 function measure(){
   const switched=small!==undefined&&small!==narrow.matches;
   const keep=pinned&&(switched||w!==stage.clientWidth);
   small=narrow.matches;top=root.offsetTop;h=stage.clientHeight;w=stage.clientWidth;
   depth=root.offsetHeight;stride=Math.max(1,(depth-h)/(n-1+.32));
   if(small){
     strip.classList.remove('projected');
     for(const a of slots){
       a.el.hidden=false;a.el.removeAttribute('style');a.label.removeAttribute('style');a.open.removeAttribute('style');
     }
     depth=root.offsetHeight;
   }
   if(switched&&shown){setup();select(active);expose(level)}
   if(keep){
     clearTimeout(wheelStop);wheeling=false;strip.classList.remove('pulling');
     drag=null;last=velocity=flow=0;coasting=false;
     if(small){
       if(active===0)scrollTo(0,top);
       else cards[active].scrollIntoView({block:'center',behavior:'instant'});
     }else seek(active,true);
   }
   wake();
 }
 function start(slug){
   const i=slug?filmCuts.findIndex(cut=>cut.slug===slug):-1;
   if(i<=0)return small?top:top+.16*stride;
   active=i;
   if(small){
     const r=cards[i].getBoundingClientRect();
     return scrollY+r.top+(r.height-innerHeight)/2;
   }
   return top+(.16+i)*stride;
 }
 function seek(t,instant=false){
   cancelGlide();
   if(small){cards[t].scrollIntoView({block:'center',behavior:'smooth'});return}
   const y=start()+clamp(t,0,n-1)*stride;
   scrollTo({top:y,behavior:instant?'instant':'smooth'});
 }
 // Synchronise vertical travel once per gesture. No native smooth-scroll
 // animation competes with the horizontal momentum or with the user's finger.
 function settle(destination,speed=0){
   const index=wrap(destination);
   pos+=index-destination;
   target=index;velocity=speed;coasting=true;
   seek(index,true);wake();
 }
 function stepBy(k){
   if(small){seek(wrap(active+k));return}
   clearTimeout(wheelStop);wheeling=false;
   settle(Math.round(target)+k,velocity);
 }
 function select(k){
   active=k;
   counter.firstElementChild.textContent=pad(k+1);
   for(const [i,a] of slots.entries()){
     const here=i===k;
     a.el.tabIndex=small||here?0:-1;
     a.el.classList.toggle('current',here);
     if(a.cut.preview&&here&&shown&&!a.movie){
       const video=document.createElement('video');
       video.defaultMuted=video.muted=video.loop=video.playsInline=true;
       video.preload='none';video.poster=a.img.src;video.src=a.cut.preview;
       video.setAttribute('aria-hidden','true');video.disablePictureInPicture=true;
       if(location.protocol!=='file:'&&!nativeFilm(video))loadFilmEngine().catch(()=>{});
       a.movie=video;
       a.el.prepend(video);
       on(video,'loadeddata',wake);
       on(video,'playing',()=>{a.el.classList.add('playing');wake()});
       on(video,'error',()=>{a.el.classList.remove('playing');wake()});
       if(video.requestVideoFrameCallback){
         const present=()=>{
           if(events.signal.aborted)return;
           if(!small)wake();
           a.pending=video.requestVideoFrameCallback(present);
         };
         a.pending=video.requestVideoFrameCallback(present);
       }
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
 // Keep the paper visible through the first half of the fade. A softer
 // lower shadow leads the uniform black by a fraction of a screen.
 const shade=$('.film-dusk'),veil=$('.film-shadow'),edge=$('#rim');
 let level=-1,destination=0,fadeFrame=0,fadeTime=0;
 function expose(value){
   const progress=Math.pow(value,1.19),darkness=smooth(progress);
   const shadow=smooth(progress+.21*progress*(1-progress))-darkness;
   shade.style.opacity=darkness.toFixed(4);
   veil.style.opacity=(shadow*1.58).toFixed(4);
   const body=document.body;
   body.classList.toggle('in-cinema',darkness>.495);
   body.classList.toggle('twilight',darkness>.29&&darkness<.73);
   edge.classList.toggle('tinted',value>0);
   if(value>0){
     edge.style.transition='none';
     // Tint the existing navigation scrim to the paper beneath it. Do not
     // leave a fixed white gradient floating over the transition.
     const tone=Math.round(246-241*(darkness+shadow*.79*(1-darkness)));
     edge.style.setProperty('--paper','rgb('+tone+','+tone+','+(tone-Math.round(3*(1-darkness)))+')');
     edge.style.opacity=small?1:(w<=800?1:.82)*(1-smooth((value-.67)/.33));
   }else{
     edge.style.removeProperty('opacity');edge.style.removeProperty('transition');edge.style.removeProperty('--paper');
   }
 }
 function fade(t){
   fadeFrame=0;
   const dt=fadeTime?clamp(t-fadeTime,1,55):16.67;fadeTime=t;
   level+=(destination-level)*(1-Math.exp(-dt/84));
   if(Math.abs(destination-level)<.0008)level=destination;
   expose(level);
   if(level!==destination)fadeFrame=requestAnimationFrame(fade);
   else fadeTime=0;
 }
 function update(y,vh){
   if(small!==narrow.matches)return;
   const distance=top-y;
   pinned=distance<=.1*vh&&distance+depth>.85*vh;
   // Let the final title clear the centre of the paper before dusk.
   destination=clamp((1.27-distance/vh)/1.06);
   if(level<0||distance>vh*2.25||distance<-.28*vh){
     if(level!==destination){level=destination;expose(level)}
   }else if(level!==destination&&!fadeFrame)fadeFrame=requestAnimationFrame(fade);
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
   if(drag?.moved||wheeling)return;
   const progress=clamp((y-start())/stride,0,n-1);
   if(coasting&&Math.abs(progress-target)<.006)return;
   coasting=false;target=progress;
   if(!last||Math.abs(target-pos)>2.8){pos=target;velocity=0;flow=0}
   wake();
 }
 function cardWidth(){return Math.min(w*(w<h ? .677 : .428),h*.974)}
 function draw(t){
   frame=0;
   if(!shown||small||locked||document.hidden)return;
   const dt=last&&t-last<120?clamp(t-last,1,50):16.67;last=t;
   const prior=pos;
   if(coasting){
     // Exact critically damped response, with velocity in cards per millisecond.
     const k=.0115,fall=Math.exp(-k*dt),e=pos-target,c=velocity+k*e;
     pos=target+(e+dt*c)*fall;
     velocity=(velocity-k*dt*c)*fall;
   }else{
     const tau=drag?.moved?23:wheeling?34:75;
     pos+=(target-pos)*(1-Math.exp(-dt/tau));
     velocity=(pos-prior)/dt;
   }
   if(Math.abs(target-pos)<.00035&&Math.abs(velocity)<.00001){pos=target;velocity=0;coasting=false}
   travel+=(pos-prior)*1.42;
   const gust=Math.tanh((pos-prior)*275/dt);
   flow+=(gust-flow)*(1-Math.exp(-dt/(Math.abs(gust)>Math.abs(flow)?64:141)));
   if(!gust&&Math.abs(flow)<.001)flow=0;
   turn+=(pointer-turn)*(1-Math.exp(-dt/164));
   const next=wrap(Math.round(pos));
   if(active!==next)select(next);
   counter.style.setProperty('--cursor',clamp(pos/(n-1)));
   let again=pos!==target||coasting||flow!==0||Math.abs(pointer-turn)>.001;
   const cw=cardWidth(),ch=cw*.624;
   const phase=1.08+turn*.34+flow*.38;
   const angle=x=>3.52*x+phase;
   const scaleAt=x=>1+(.205+.091*Math.abs(flow))*Math.cos(angle(x))+.027*Math.sin(1.91*x);
   const xAt=(x,v=.5)=>w*.5+cw*(x+.069*(Math.sin(angle(x))-Math.sin(phase))+(.128*flow*Math.sin(2.64*x+.37)-.018*Math.cos(angle(x)))*(v-.5));
   const yAt=(x,v)=>h*.5+ch*((v-.5)*scaleAt(x)+.021*flow*Math.sin(angle(x))+.013*x);
   if(webgl)ribbon.begin(w,h,cw,ch,phase,turn,flow,travel);
   for(const [i,a] of slots.entries()){
     const d=wrap(i-pos+n*.5)-n*.5;
     const l=xAt(d-.4925),r=xAt(d+.4925);
     const visible=r>-.08*cw&&l<w+.08*cw;
     if(a.el.hidden===visible)a.el.hidden=!visible;
     if(!visible)continue;
     const emphasis=1-smooth(Math.abs(d));
     const hot=over===i&&!drag?.moved?1:0;
     a.heat+=(hot-a.heat)*(1-Math.exp(-dt/140));
     if(Math.abs(a.heat-hot)>.003)again=true;
     const source=a.movie?.readyState>=2&&active===i?a.movie:a.img;
     if(source===a.movie&&!a.movie.paused&&!a.movie.requestVideoFrameCallback)again=true;
     const ready=webgl&&(source.videoWidth||source.naturalWidth);
     if(ready){
       try{ribbon.card(source,d,cw/ch,emphasis,a.heat,px,py)}catch{webgl=false;strip.classList.remove('projected')}
     }
     const mapped=!!ready&&webgl;
     a.el.classList.toggle('mapped',mapped);
     if(mapped){
       // Keep hit areas and typography on the same surface, without forcing
       // layout on every pointer event. Align the baseline with the local slope.
       const topEdge=h*.5-ch*.54;
       const stretch=(r-l)/cw;
       a.el.style.transform='translate3d('+l+'px,'+topEdge+'px,0) scaleX('+stretch+')';
       a.el.style.width=cw+'px';
       a.el.style.height=ch*1.08+'px';
       const anchor=(node,x,edge)=>{
         const tilt=Math.atan2(yAt(x+.024,1)-yAt(x-.024,1),xAt(x+.024,1)-xAt(x-.024,1));
         const dx=xAt(x,1)-edge,dy=yAt(x,1)-topEdge-1.08*ch;
         node.style.transform='scaleX('+(1/stretch)+') translate3d('+dx+'px,'+dy+'px,0) rotate('+tilt*.49+'rad) scale('+(1+(scaleAt(x)-1)*.42)+')';
       };
       anchor(a.label,d-.443,l);anchor(a.open,d+.448,r);
     }else{
       a.el.style.transform='translate3d('+l+'px,'+(h*.5-ch*.5)+'px,0)';
       a.el.style.width=(r-l)+'px';a.el.style.height=ch+'px';
       a.el.style.setProperty('--focus',emphasis);
       a.label.style.transform=a.open.style.transform='';
     }
   }
   strip.classList.toggle('projected',webgl);
   stage.classList.toggle('has-wave',webgl);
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
   cancelGlide();clearTimeout(wheelStop);wheeling=false;
   drag={id:e.pointerId,start:e.clientX,x:e.clientX,stamp:e.timeStamp,speed:0,pos,moved:false};
 });
 on(strip,'pointermove',e=>{
   if(small)return;
   pointer=clamp((e.clientX/w-.5)*2,-1,1);
   if(drag&&drag.id===e.pointerId){
     const dx=drag.start-e.clientX;
     if(Math.abs(dx)>5&&!drag.moved){
       drag.moved=true;coasting=false;
       strip.setPointerCapture(e.pointerId);strip.classList.add('pulling');
     }
     if(drag.moved){
       const elapsed=Math.max(1,e.timeStamp-drag.stamp);
       const speed=(drag.x-e.clientX)/(elapsed*cardWidth());
       drag.speed+=(clamp(speed,-.009,.009)-drag.speed)*(1-Math.exp(-elapsed/43));
       drag.x=e.clientX;drag.stamp=e.timeStamp;
       target=drag.pos+dx/cardWidth();
     }
   }else if(over>=0){
     px=clamp(.5+(e.clientX-w*.5)/cardWidth()-wrap(over-pos+n*.5)+n*.5);
     py=clamp(.5+(e.clientY-h*.5)/(cardWidth()*.624));
   }
   wake();
 });
 function release(e){
   if(!drag||drag.id!==e.pointerId)return;
   const held=drag;drag=null;
   if(!held.moved)return;
   strip.classList.remove('pulling');
   mod=performance.now()+220;
   const speed=e.type==='pointerup'?held.speed*Math.exp(-Math.max(0,e.timeStamp-held.stamp-26)/65):0;
   const distance=target-held.pos;
   const lead=clamp(speed*135,-1.65,1.65);
   let dest=Math.round(target+lead);
   if(Math.abs(distance)>.21&&dest===Math.round(held.pos)&&distance*speed>=0)
     dest+=Math.sign(distance);
   settle(dest,clamp(speed,-.0065,.0065));
 }
 on(window,'pointerup',release);on(window,'pointercancel',release);
 on(strip,'lostpointercapture',e=>{if(e.target===strip)release(e)});
 on(strip,'pointerleave',()=>{pointer=0;over=-1;wake()});
 on(strip,'wheel',e=>{
   if(small||e.ctrlKey||Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;
   if(e.cancelable)e.preventDefault();
   cancelGlide();coasting=false;wheeling=true;
   target+=e.deltaX*(e.deltaMode===1?18:1)/cardWidth();
   wake();clearTimeout(wheelStop);
   wheelStop=setTimeout(()=>{wheeling=false;settle(Math.round(target),velocity)},108);
 },{passive:false});
 for(const btn of all('[data-film-step]'))on(btn,'click',()=>stepBy(+btn.dataset.filmStep));
 on(document,'keydown',e=>{
   if(!pinned||locked||!nav.hidden||viewer.open||e.metaKey||e.ctrlKey||e.altKey)return;
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
     e.preventDefault();stepBy(e.key==='ArrowRight'?1:-1);
   }
 });
 function lock(){
   locked=viewer.open||!nav.hidden;
   if(locked&&drag)release({pointerId:drag.id,type:'pointercancel'});
   select(active);if(!locked)wake();
 }
 const observer=new MutationObserver(lock);
 observer.observe(viewer,{attributes:true,attributeFilter:['open']});
 observer.observe(nav,{attributes:true,attributeFilter:['hidden']});
 on(document,'visibilitychange',lock);
 measure();
 return {measure,start,update,destroy(){
   clearTimeout(wheelStop);events.abort();observer.disconnect();cancelAnimationFrame(frame);
   slots.forEach(a=>{
     if(!a.movie)return;
     if(a.pending!=null)a.movie.cancelVideoFrameCallback(a.pending);
     a.movie.pause();a.movie.removeAttribute('src');a.movie.load();
   });
   if(ribbon?.canvas.parentNode===strip)ribbon.clear();
   cancelAnimationFrame(fadeFrame);expose(0);
 }};
}

// Use the Apple platform player when it supports HLS. Otherwise, load the
// local HLS adapter only when the film area is reached.
let filmEngine;
function loadFilmEngine(){
 if(!filmEngine)filmEngine=new Promise((resolve,reject)=>{
   const tag=document.createElement('script');
   tag.src='vendor/hls.light.min.js';
   tag.onload=()=>resolve(window.Hls);
   tag.onerror=()=>{filmEngine=null;reject(new Error('Player unavailable'))};
   document.head.append(tag);
 });
 return filmEngine;
}
function nativeFilm(player){
 return !!player.canPlayType('application/vnd.apple.mpegurl');
}
function startFilm(player,cut,signal){
 let engine,failed=false;
 const fallback=$('.film-fallback');
 const alive=()=>!signal.aborted&&player.isConnected;
 const fail=()=>{
   if(!alive()||failed)return;
   failed=true;
   engine?.destroy();engine=null;
   player.pause();player.hidden=true;
   fallback.hidden=false;
 };
 // Inline film playback owns the audio while the dialog is open.
 if(volume)volume.gain.setTargetAtTime(0,audio.currentTime,.05);
 const play=()=>{
   if(alive()&&!failed)player.play().catch(e=>{
     // Keep native controls available if the browser requires a second tap.
     if(e.name==='NotSupportedError')fail();
   });
 };
 signal.addEventListener('abort',()=>{
   player.pause();engine?.destroy();
   player.removeAttribute('src');player.load();
   if(volume&&sound.getAttribute('aria-pressed')==='true')volume.gain.setTargetAtTime(.29,audio.currentTime,.13);
 },{once:true});
 player.addEventListener('error',fail,{signal});
 if(location.protocol==='file:'||!cut.video.endsWith('.m3u8')||nativeFilm(player)){
   player.src=location.protocol==='file:'?cut.local:cut.video;
   play();return;
 }
 loadFilmEngine().then(Hls=>{
   if(!alive())return;
   if(!Hls?.isSupported())return fail();
   engine=new Hls({maxBufferLength:24,maxMaxBufferLength:36,backBufferLength:16});
   engine.on(Hls.Events.ERROR,(_,data)=>{if(data.fatal)fail()});
   engine.on(Hls.Events.MANIFEST_PARSED,play);
   engine.loadSource(cut.video);
   engine.attachMedia(player);
 }).catch(fail);
}

function openFilm(index){
 const cut=filmCuts[index],p=projects.find(p=>p.id===cut.id);
 const stills=cut.frames.map((f,i)=>`<img alt="${cut.title} — ${i+1}" data-photo="${f}" src="${i?src(f):fullPhoto(f)}" decoding="async" ${i?'':'class="lit"'}>`).join('');
 const media=cut.video?`<video aria-label="${cut.title}" playsinline controls preload="metadata" poster="${src(cut.frames[0])}"></video>
 <div class="film-fallback" hidden>${cut.fallback?`<a href="${cut.fallback}" target="_blank" rel="noopener">Watch ${cut.title} on Google Drive ↗</a>`:
   '<button type="button" class="line" data-retry>Retry playback ↻</button>'}</div>`:
 `<div class="still-screen">${stills}</div>
 <div class="still-controls">
   <button data-frame-toggle>Pause</button>
   <div class="still-meter">${cut.frames.map((_,i)=>`<button aria-label="Still ${i+1}" data-still="${i}"></button>`).join('')}</div>
   <span class="still-count"></span>
 </div>`;
 openDialog(`<article class="film-sheet"><header><div class="film-kicker">${cut.credit} &nbsp; / &nbsp; ${cut.video?cut.duration:'Film stills'}</div><h2>${cut.title}</h2><p>${cut.intro||p.intro}</p>
 ${project===p?'':`<a class="line" href="${url(p)}">View project ↗</a>`}</header><div class="screening${cut.wide?' wide-film':''}">${media}</div></article>`);
 viewer.classList.add('film-dialog');viewer.scrollTop=0;
 const still=$('.still-screen'),toggle=$('[data-frame-toggle]'),count=$('.still-count'),frames=all('.still-screen img'),ticks=all('[data-still]');
 let j=0,timer,x;
 const cleanup=new AbortController(),opts={signal:cleanup.signal};
 function display(i){
   j=(i+frames.length)%frames.length;
   if(frames[j].getAttribute('src')!==fullPhoto(cut.frames[j]))showFull(frames[j],cut.frames[j]);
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
 if(cut.video){
   const player=viewer.querySelector('video'),retry=viewer.querySelector('[data-retry]');
   let attempt;
   const start=()=>{
     attempt?.abort();
     attempt=new AbortController();
     player.hidden=false;
     viewer.querySelector('.film-fallback').hidden=true;
     startFilm(player,cut,attempt.signal);
   };
   cleanup.signal.addEventListener('abort',()=>attempt?.abort(),{once:true});
   if(retry)retry.addEventListener('click',start,opts);
   start();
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
