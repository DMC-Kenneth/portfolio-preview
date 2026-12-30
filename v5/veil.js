// A continuous progress value drives the corner wash and both directions of
// the menu. At the midpoint the screen is opaque, so the paper can change.
function createMenuVeil(button,nav,reduced,changePaper){
 const canvas=document.createElement('canvas');
 canvas.id='veil';canvas.setAttribute('aria-hidden','true');
 nav.before(canvas);
 const links=Array.from(nav.querySelectorAll('a'));
 const clamp=x=>Math.min(1,Math.max(0,x));
 const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
 let focused=false,hover=false,amount=0,progress=0,open=false,dark=false,frame=0,last=0,phase=0;
 let paint,hotX=0,hotY=0,mx=0,my=0;
 function makeWash(){
   const gl=canvas.getContext('webgl2',{antialias:false,depth:false,alpha:true,powerPreference:'low-power'});
   if(!gl)return null;
   const program=gl.createProgram();
   function shader(type,source){
     const sh=gl.createShader(type);
     gl.shaderSource(sh,'#version 300 es\n'+source);gl.compileShader(sh);
     if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
     gl.attachShader(program,sh);gl.deleteShader(sh);
   }
   shader(gl.VERTEX_SHADER,`out vec2 uv;
    void main(){
      vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      uv=vec2(1.)-p;
      gl_Position=vec4(2.*p-1.,0.,1.);
    }`);
   shader(gl.FRAGMENT_SHADER,`precision highp float;
    in vec2 uv;
    uniform vec2 size,offset;
    uniform float radius,clock,bloom;
    uniform sampler2D pulp;
    out vec4 color;
    float noise(vec2 p){
      vec2 cell=floor(p),f=fract(p);
      return texture(pulp,(cell+.5+f*f*(3.-2.*f))/256.).r-.5;
    }
    float wash(vec2 p){
      mat2 m=mat2(1.71,1.17,-1.17,1.71);
      return noise(p)+.54*noise(m*p)+.27*noise(m*m*p)+.16*noise(m*m*m*p);
    }
    void main(){
      vec2 point=uv*size;
      float spread=mix(1.,min(3.1,length(size)/595.),bloom);
      float r=length(point*vec2(.95,1.05)-offset);
      if(r>radius+235.*spread)discard;
      vec2 p=(point-offset)/spread;
      // Stretch the fibres diagonally into the page. Two different speeds
      // of absorption keep the silhouette and the darker core independent.
      vec2 st=vec2(p.x-p.y,p.x+p.y)*vec2(.0105,.0056);
      vec2 drift=vec2(.08*sin(clock*.6),-.20*clock);
      vec2 turb=vec2(wash(st*.72+drift),wash(st.yx*.56-drift.yx+13.));
      float grain=wash(st*1.8+turb*1.62+drift);
      float hairs=wash(st*vec2(8.2,1.55)+turb*3.+drift);
      float edge=(r-radius)/spread+87.*turb.x+60.*turb.y+43.*grain+12.*hairs;
      float dark=1.-smoothstep(-155.,-12.,edge);
      float stain=(1.-smoothstep(-34.,19.,edge))*(.74+.26*dark);
      float wisp=.21*(1.-smoothstep(-25.,42.,edge+25.*grain));
      float alpha=clamp(stain+(1.-stain)*wisp,0.,1.);
      float c=.040+.04*(1.-dark)+(.073*grain+.025*hairs)*(1.-dark);
      color=vec4(vec3(c)*alpha,alpha);
    }`);
   gl.linkProgram(program);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
   gl.useProgram(program);
   const keys=['size','radius','clock','offset','bloom'];
   const u=Object.fromEntries(keys.map(k=>[k,gl.getUniformLocation(program,k)]));
   const data=new Uint8Array(256*256);
   let seed=193;
   for(let i=0;i<data.length;i++){seed=seed*16807%2147483647;data[i]=seed%256}
   gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
   gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,data);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   return (w,h,r,t,s)=>{
     const scale=Math.min(1,Math.sqrt(870000/(w*h)));
     const cw=Math.round(w*scale),ch=Math.round(h*scale);
     if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
     gl.viewport(0,0,cw,ch);gl.clear(gl.COLOR_BUFFER_BIT);
     const limit=Math.ceil((r+290+590*s)*scale);
     gl.enable(gl.SCISSOR_TEST);gl.scissor(Math.max(0,cw-limit),Math.max(0,ch-limit),limit,limit);
     gl.uniform2f(u.size,w,h);gl.uniform2f(u.offset,mx,my);
     gl.uniform1f(u.clock,t);gl.uniform1f(u.radius,r);gl.uniform1f(u.bloom,s);
     gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.SCISSOR_TEST);
   };
 }
 function prepare(){
   if(paint!==undefined||reduced.matches)return;
   try{paint=makeWash()}catch(e){console.warn('Menu wash unavailable',e);paint=null}
   canvas.classList.toggle('plain',!paint);
 }
 function request(){if(!frame)frame=requestAnimationFrame(tick)}
 function display(){
   const next=progress>=.5;
   if(next!==dark){
     dark=next;changePaper(dark);
   }
   const entering=open&&progress>.56;
   if(!nav.hidden){
     nav.inert=!entering;
     for(let i=0;i<links.length;i++){
       const a=links[i],v=ease((progress-.522-i*.019)/.342);
       a.style.opacity=v>=1?'':String(v);
       a.style.transform=v>=1?'':'translateY('+(1-v)*.68+'em) scaleY('+(.8+.2*v)+')';
       a.style.maskPosition=v>=1?'':((1-v)*76)+'% 50%';
     }
   }
   if(entering&&!focused){
     focused=true;
     if(document.activeElement===button)links[0].focus({preventScroll:true});
   }
   const w=innerWidth,h=innerHeight;
   const spread=ease(progress*2)**1.48;
   const visible=1-ease((progress-.50)/.29);
   const alpha=Math.max(ease(amount*6.5),ease(progress*7))*visible;
   button.classList.toggle('over-ink',progress>.124||amount>.063);
   document.body.classList.toggle('crossing',progress>.23&&progress<.68);
   if(alpha<.001){canvas.hidden=true;return}
   prepare();
   const r=(1-spread)*Math.min(306,Math.max(199,w*.239))*Math.pow(amount,.54)+spread*(Math.hypot(w,h)+530);
   canvas.hidden=false;canvas.style.opacity=alpha;
   if(paint)paint(w,h,r,phase,spread);
   else canvas.style.background='radial-gradient(circle at 100% 0,#0c0c0c '+Math.max(0,r-98)+'px,transparent '+(r+22)+'px)';
 }
 function tick(now){
   frame=0;
   const dt=last?Math.max(1,Math.min(65,now-last)):16;last=now;
   phase+=dt*.001;
   amount=clamp(amount+(hover?dt/1240:-dt/554));
   progress=clamp(progress+(open?dt/1300:-dt/1080));
   mx+=(hotX-mx)*(1-Math.exp(-dt/147));my+=(hotY-my)*(1-Math.exp(-dt/147));
   display();
   if(progress!==(open?1:0)||(!open&&(amount>0||hover)))request();
   else last=0;
 }
 function set(next,instant=false){
   open=next;
   focused=false;if(!open)hover=false;
   if(instant||reduced.matches){
     cancelAnimationFrame(frame);frame=last=0;progress=open?1:0;amount=0;display();
   }else request();
 }
 button.addEventListener('pointerdown',e=>{
   if(e.pointerType==='mouse'||open||reduced.matches)return;
   amount=Math.max(amount,.126);hover=true;request();
 },{passive:true});
 for(const type of ['pointercancel','pointerup'])button.addEventListener(type,e=>{
   if(e.pointerType!=='mouse')leave();
 },{passive:true});
 button.addEventListener('pointerenter',e=>{
   if(e.pointerType!=='mouse'||open||reduced.matches)return;
   hover=true;request();
 });
 button.addEventListener('pointermove',e=>{
   hotX=(innerWidth-e.clientX-65)*.32;hotY=(e.clientY-50)*.5;
 },{passive:true});
 function leave(){hover=false;if(!open&&amount)request()}
 button.addEventListener('pointerleave',leave);
 window.addEventListener('blur',leave);
 reduced.addEventListener('change',()=>{hover=false;set(open,true)});
 canvas.addEventListener('webglcontextlost',()=>{paint=null;canvas.classList.add('plain');request()});
 canvas.hidden=true;
 return {set,get open(){return open},get progress(){return progress}};
}
