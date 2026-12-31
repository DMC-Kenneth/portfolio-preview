// One continuous displacement field for the title and artwork on all pointers.
// The original DOM still measures, lays out and labels the title. Upload a
// snapshot of its typeset runs once, not a group of animated letters.
window.createPaperSurface=function(){
 const surface=document.createElement('canvas');
 surface.className='paper-surface';surface.setAttribute('aria-hidden','true');
 const gl=surface.getContext('webgl2',{depth:false,antialias:false,premultipliedAlpha:true,alpha:true});
 if(!gl)return null;
 const program=gl.createProgram();
 function shader(kind,source){
   const part=gl.createShader(kind);
   gl.shaderSource(part,'#version 300 es\n'+source);gl.compileShader(part);
   if(!gl.getShaderParameter(part,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(part));
   gl.attachShader(program,part);gl.deleteShader(part);
 }
 shader(gl.VERTEX_SHADER,`
 out vec2 uv;
 void main(){
   vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
   uv=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0.,1.);
 }`);
 shader(gl.FRAGMENT_SHADER,`
 precision highp float;
 in vec2 uv;
 out vec4 color;
 uniform sampler2D source;
 uniform vec2 size,center,drag,glint;
 uniform float radius,strength,second,fade;
 uniform bool photo;
 // Use the same RG displacement and B pressure curves as paper-lens.
 vec3 field(vec2 p){
   float q=dot(p,p),r=sqrt(q),a=max(0.,1.-q);a=a*a*a;
   float wave=sin(17.*r-1.4+2.1*p.x-.8*p.y)*a;
   float lens=(-1.28+.28*cos(12.*r))*a;
   float b=(124./255.)*a*(.78+.21*cos(12.*r+1.8*p.y));
   return vec3(clamp(lens*p+vec2(.047,.034)*wave+drag*b,vec2(-.5),vec2(.5)),b);
 }
 void main(){
   vec2 d=(uv*size-center)/radius;
   if(dot(d,d)>1.){color=vec4(0.);return;}
   vec3 f=field(d);
   vec2 delta=f.xy/size;
   vec2 hit=uv+delta*strength;
   vec4 ink=mix(texture(source,hit),texture(source,uv+delta*second),.20);
   if(!photo){
     // Pull a short, tapered ribbon of ink in the direction of travel.
     // The unblurred sample stays at the front of each stroke.
     float speed=min(length(drag),1.);
     float pressure=1.-smoothstep(0.,.92,length(d));
     float thread=sin(d.y*27.+d.x*10.)*.13+sin(d.x*13.-d.y*7.)*.17;
     vec2 sweep=drag*strength*(.94+thread)*pressure/size;
     vec4 stroke=ink;
     for(int i=1;i<=9;i++){
       float t=float(i)/9.;
       stroke+=texture(source,hit+sweep*(t-.25))*(1.-.5*t);
     }
     ink=mix(ink,stroke/7.5,min(.91,1.22*speed*pressure));
   }
   vec3 rim=field(d-glint/radius);
   float edge=texture(source,uv+(rim.xy*strength-glint)/size).a*rim.z*fade;
   ink*=1.-min(.54,f.z*fade);
   color=ink+(1.-ink.a)*vec4(.986,.979,.965,1.)*edge;
   if(photo)color.a=1.;
   color*=1.-smoothstep(.82,1.,length(d));
 }`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const u={};
 for(const name of 'size center drag glint radius strength second fade photo'.split(' '))u[name]=gl.getUniformLocation(program,name);
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 const source=document.createElement('canvas'),ctx=source.getContext('2d');
 let active=null,holder=null,lastTitle=null;
 function release(){
   if(active?.line){
     active.line.style.removeProperty('--spot');
     active.line.classList.remove('ink-window');
   }
   if(active?.hero)holder?.classList.remove('drawing');
   surface.remove();holder=active=null;
 }
 surface.addEventListener('webglcontextlost',release);
 function textLayer(el,box,pad){
   const range=document.createRange();
   const walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
   let runs=0;
   for(let node;node=walk.nextNode();){
     const s=getComputedStyle(node.parentElement);
     if(s.visibility==='hidden'||s.display==='none')continue;
     ctx.fillStyle=s.color;ctx.font=s.fontStyle+' '+s.fontWeight+' '+s.fontSize+' '+s.fontFamily;
     ctx.letterSpacing=s.letterSpacing==='normal'?'0px':s.letterSpacing;
     ctx.fontKerning='normal';
     // Measure unbroken runs, so mobile line breaks and the italic overhang
     // come from the browser's own layout rather than estimated line metrics.
     for(const match of node.data.matchAll(/\S+/gu)){
       const word=match[0];
       range.setStart(node,match.index);range.setEnd(node,match.index+word.length);
       const r=range.getBoundingClientRect(),m=ctx.measureText(word);
       if(!r.width||!m.width)continue;
       if(!Number.isFinite(m.fontBoundingBoxAscent)||range.getClientRects().length>1)return false;
       const baseline=r.top+r.height/2+(m.fontBoundingBoxAscent-m.fontBoundingBoxDescent)*.5;
       ctx.save();ctx.translate(r.left-box.left+pad,baseline-box.top+pad);
       ctx.scale(r.width/m.width,1);ctx.fillText(word,0,0);ctx.restore();runs++;
     }
   }
   for(const dot of el.querySelectorAll('p s')){
     const b=dot.getBoundingClientRect();
     ctx.beginPath();ctx.arc(b.left-box.left+pad+b.width/2,b.top-box.top+pad+b.height/2,b.width/2,0,Math.PI*2);ctx.fill();
   }
   return runs>0;
 }
 function imageLayer(img,b){
   const css=getComputedStyle(img),w=img.naturalWidth,h=img.naturalHeight;
   if(!w||!h)return false;
   const scale=(css.objectFit==='contain'?Math.min:Math.max)(b.width/w,b.height/h);
   const [px,py]=css.objectPosition.split(' ').map(v=>parseFloat(v)*.01);
   ctx.drawImage(img,(b.width-w*scale)*px,(b.height-h*scale)*py,w*scale,h*scale);
   return true;
 }
 function start(el,photo){
   release();
   if(gl.isContextLost())return false;
   const hero=!photo&&el.matches('.identity');
   const local=hero||(photo&&el.parentElement.matches('.cover,.peek,.montage,.lead button,.gallery button'));
   if(!photo&&(!document.fonts.check('1em Instrument')||!CSS.supports('mask-image','radial-gradient(black,transparent)')))return false;
   if(hero)for(const line of el.querySelectorAll('h1,p')){
     for(const animation of line.getAnimations())if(animation.animationName==='rise')animation.finish();
   }
   const dialog=el.closest('dialog');
   const host=local?(photo?el.parentElement:el):(dialog||document.body);
   const box=el.getBoundingClientRect(),p=local?host.getBoundingClientRect():box;
   if(!box.width||!box.height||!p.width||!p.height)return false;
   const pad=photo?0:hero?24:32,w=box.width+2*pad,h=box.height+2*pad;
   const ratio=Math.min(devicePixelRatio,photo?1.65:2.5,Math.sqrt(2000000/(w*h)),4048/Math.max(w,h));
   const sx=local?host.offsetWidth/p.width:1,sy=local?host.offsetHeight/p.height:1;
   if(!hero||lastTitle!==el||photo||surface.width!==Math.ceil(w*ratio)||surface.height!==Math.ceil(h*ratio)){
     lastTitle=null;
     source.width=surface.width=Math.ceil(w*ratio);
     source.height=surface.height=Math.ceil(h*ratio);
     ctx.setTransform(source.width/w,0,0,source.height/h,0,0);
     if(!(photo?imageLayer(el,box):textLayer(el,box,pad)))return false;
     gl.viewport(0,0,surface.width,surface.height);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
     if(gl.getError()!==gl.NO_ERROR)return false;
     if(hero)lastTitle=el;
   }
   // Only the hero and the original image holders have local stacking
   // contexts. A fixed overlay leaves grid/flex metrics and links intact.
   const layer=el.closest('#navigation,dialog')?9:5;
   Object.assign(surface.style,{position:local?'absolute':'fixed',
     left:local?(box.left-p.left-pad)*sx+'px':'0px',top:local?(box.top-p.top-pad)*sy+'px':'0px',
     width:w*sx+'px',height:h*sy+'px',zIndex:local?'1':String(layer),
     transform:'none',opacity:'1'});
   gl.uniform2f(u.size,w,h);gl.uniform1i(u.photo,photo);
   const line=photo?null:hero?el.querySelector('.typeset'):el;
   const r=hero?line.getBoundingClientRect():box;
   active={el,pad,photo,src:el.currentSrc,line,hero,local,box,left:r.left-box.left,top:r.top-box.top};
   holder=host;
   return true;
 }
 function draw(el,x,y,radius,dx,dy,strength,echo,fade){
   if(!active||active.el!==el||gl.isContextLost())return false;
   const box=el.getBoundingClientRect();
   if(active.photo&&(active.src!==el.currentSrc||el.matches('.prior'))){release();return false}
   if(!active.local){
     const {pad}=active;
     surface.style.transform='translate3d('+(box.left-pad)+'px,'+(box.top-pad)+'px,0)';
   }
   gl.uniform2f(u.center,x-box.left+active.pad,y-box.top+active.pad);
   gl.uniform2f(u.drag,dx,dy);
   gl.uniform2f(u.glint,.7+dx*strength*.24,1.1+dy*strength*.24);
   gl.uniform1f(u.radius,radius);gl.uniform1f(u.strength,strength);
   gl.uniform1f(u.second,echo);gl.uniform1f(u.fade,fade);
   gl.drawArrays(gl.TRIANGLES,0,3);
   // Keep native typography everywhere outside the moving lens. The
   // interactive surface only replaces the affected part of each line.
   if(active.line){
     const {line,left,top}=active;
     line.style.setProperty('--spot','radial-gradient(circle '+radius+'px at '+
       (x-box.left-left)+'px '+(y-box.top-top)+'px, transparent 82%, black 100%)');
   }
   if(!surface.isConnected){
     holder.append(surface);
     if(active.hero)holder.classList.add('drawing');
     else if(!active.photo)active.line.classList.add('ink-window');
   }
   return true;
 }
 const invalidate=()=>{lastTitle=null;release()};
 addEventListener('resize',invalidate,{passive:true});
 document.fonts.addEventListener('loadingdone',invalidate);
 return {start,draw,release};
};
