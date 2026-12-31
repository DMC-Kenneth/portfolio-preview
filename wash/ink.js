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
 uniform vec2 size,center,drag;
 uniform vec4 trail[4]; // xy displacement in CSS pixels, zw local drag
 uniform float radius,strength,fade,drying,blend;
 uniform bool photo;
 // A stationary, multi-scale fibre field. No per-frame random numbers.
 float hash(vec2 p){
   vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
   q+=dot(q,q.yzx+33.33);
   return fract((q.x+q.y)*q.z);
 }
 float pulp(vec2 p){
   vec2 i=floor(p),u=fract(p);
   u=u*u*(3.-2.*u);
   return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),
              mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y)-.5;
 }
 float spot(vec2 p){
   float a=max(0.,1.-dot(p,p));
   return a*a*(.8+.2*a);
 }
 void main(){
   vec2 px=uv*size,delta=px-center;
   float edge=length(delta)/radius;
   if(edge>=1.){color=vec4(0.);return;}
   float coverage=(1.-smoothstep(.82,1.,edge))*blend;
   vec2 fibre=vec2(pulp(px*.053),pulp(px*.087+17.));
   float fine=pulp(px*.38),tooth=hash(floor(px))-.5;
   vec2 d=delta/radius+(photo?.036:.09)*fibre;
   float bloom=.64+.115*drying;
   float wet=spot(d/bloom);
   vec2 flow=drag*wet;
   float sum=wet;
   for(int i=0;i<4;i++){
     float t=(float(i)+1.)*.25;
     vec2 p=d-trail[i].xy/radius;
     float stain=spot(p/(bloom+.13*t))*(1.-.74*t);
     wet=max(wet,stain);
     flow+=trail[i].zw*stain;
     sum+=stain;
   }
   flow/=max(.001,sum);
   float speed=min(1.,length(flow));
   float graininess=photo?.24:1.;
   float bleed=clamp(wet*(1.+graininess*(.40*fibre.x+.22*fine+.12*tooth)),0.,1.);
   float r=length(d);
   vec2 pull=flow*(.37+.18*fibre.y*graininess)-d*(.91+.25*sin(14.*r-drying*3.));
   vec2 hit=uv+strength*bleed*(pull+fibre*.13*graininess)/size;
   if(photo){
     // A transient ripple and a narrow trailing wash of the actual image.
     float ripple=sin(19.*r-4.*drying+fibre.y*.25)*wet;
     hit+=strength*.16*ripple*d/size;
     vec2 streak=flow*strength*.23*bleed/size;
     vec4 grain=texture(source,hit)*.56;
     grain+=texture(source,hit+streak)*.18+texture(source,hit-streak*.42)*.16;
     grain+=texture(source,hit+streak*1.8)*.10;
     grain.rgb*=1.+.09*ripple*fade;
     color=grain*coverage;
     return;
   }
   // Pigment follows the path first, then diffuses across the paper fibres.
   // Mix fixed fibres instead of rotating a noise pattern around the page.
   float thread=mix(pulp(px*vec2(.48,.039)),pulp(px*vec2(.039,.48)),
                    abs(flow.x)/(.001+abs(flow.x)+abs(flow.y)));
   float spread=strength*bleed;
   vec2 smear=flow*spread*(1.16+.84*thread+.26*fibre.x);
   float soak=spread*(.066+.14*drying);
   vec4 ink=texture(source,hit);
   vec4 wash=vec4(0.);
   for(int i=0;i<12;i++){
     float t=(float(i)+.5)/12.;
     float a=float(i)*2.39996+fine;
     vec2 offset=smear*(t-.33)+vec2(cos(a),sin(a))*sqrt(t)*soak;
     wash+=texture(source,hit+offset/size)*(1.5-t);
   }
   float diffuse=clamp((.55+speed*1.36)*sqrt(bleed)*blend,0.,.96);
   ink=mix(ink,wash/12.,diffuse);
   // Thin out at different rates. Keep a legible core even on quick sweeps.
   ink*=1.-min(.69,fade*bleed*(.46+.28*thread+.15*tooth));
   color=ink*coverage;
 }`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const u={};
 for(const name of 'size center drag radius strength fade drying blend photo trail[0]'.split(' '))u[name]=gl.getUniformLocation(program,name);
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
     transform:'none',transformOrigin:'0 0',opacity:'1'});
   gl.uniform2f(u.size,w,h);gl.uniform1i(u.photo,photo);
   const line=photo?null:hero?el.querySelector('.typeset'):el;
   const r=hero?line.getBoundingClientRect():box;
   active={el,pad,photo,src:el.currentSrc,line,hero,local,box,left:r.left-box.left,top:r.top-box.top};
   holder=host;
   return true;
 }
 function draw(el,x,y,radius,dx,dy,strength,fade,drying,blend,trail){
   if(!active||active.el!==el||gl.isContextLost())return false;
   const box=el.getBoundingClientRect();
   if(active.photo&&(active.src!==el.currentSrc||el.matches('.prior'))){release();return false}
   if(active.local&&active.photo){
     // Covers zoom while hovered. Keep the sampled crop registered to the
     // moving native image, even before its CSS transition has finished.
     const host=holder.getBoundingClientRect();
     const sx=holder.offsetWidth/host.width,sy=holder.offsetHeight/host.height;
     const tx=(box.left-host.left)*sx-parseFloat(surface.style.left);
     const ty=(box.top-host.top)*sy-parseFloat(surface.style.top);
     const zoom=box.width*sx/parseFloat(surface.style.width);
     surface.style.transform='translate3d('+tx+'px,'+ty+'px,0) scale('+zoom+')';
     gl.uniform2f(u.size,box.width,box.height);
   }else if(!active.local){
     const {pad}=active;
     surface.style.transform='translate3d('+(box.left-pad)+'px,'+(box.top-pad)+'px,0)';
   }
   gl.uniform2f(u.center,x-box.left+active.pad,y-box.top+active.pad);
   gl.uniform2f(u.drag,dx,dy);
   gl.uniform4fv(u['trail[0]'],trail);
   gl.uniform1f(u.drying,drying);gl.uniform1f(u.blend,blend);
   gl.uniform1f(u.radius,radius);gl.uniform1f(u.strength,strength);
   gl.uniform1f(u.fade,fade);
   gl.drawArrays(gl.TRIANGLES,0,3);
   // Keep native typography everywhere outside the moving lens. The
   // interactive surface only replaces the affected part of each line.
   if(active.line){
     const {line,left,top}=active;
     line.style.setProperty('--spot','radial-gradient(circle '+radius+'px at '+
       (x-box.left-left)+'px '+(y-box.top-top)+'px, rgba(0,0,0,'+(1-blend)+') 82%, black 100%)');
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
