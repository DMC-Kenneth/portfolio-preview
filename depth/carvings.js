function createCarvings(gl){
 const projection=`
 uniform vec2 size;
 uniform float rangeZ;
 // Bend only the raised portion of the cast. The same mapping is used
 // by the mould, the light camera and the viewing camera.
 const vec2 lean=vec2(.415,.56);
 float curl(float z,out float slope){
   float scale=studio?1.:S.z/.978;
   float base=(studio?22.:48.)*scale,w=22.*scale;
   float a=z-base+6.*scale, b=z-base-31.*scale;
   float u=clamp(a/w,0.,1.),v=clamp(b/(23.*scale),0.,1.);
   slope=u-v;
   if(studio&&D.w>.5)return 0.;
   return .5*(w*u*u-23.*scale*v*v)+max(0.,a-w)-max(0.,b-23.*scale);
 }
 vec4 projectPoint(vec3 p,vec3 eye){
   float t=p.z/eye.z;
   vec2 q=(p.xy-size*.5)-t*(eye.xy-size*.5);
   return vec4(q*vec2(2.,-2.)/size,-p.z/rangeZ,1.-t);
 }
 `;
 const vs=`#version 300 es
 precision highp float;
 layout(location=0) in vec3 pos;
 layout(location=1) in vec3 vertexNormal;
 uniform highp int part;
 out vec3 underNormal;
 uniform mat3 orientation;
 uniform vec3 eye,center;
 uniform vec2 origin;
 uniform float pitch;
 uniform vec3 band;
 uniform bool studio;

 uniform sampler2D brush;
 out vec3 world,local;
 out vec2 grad;
 out float coverage,side;
uniform highp sampler2D scorpion,raven,desert,drift;
 uniform vec2 halfSpan,wind;
 uniform vec4 S,R,D;
 vec2 coord(vec2 p,vec4 c,vec2 dimensions){
   return .5+(p-c.xy)/(dimensions*c.z);
 }
 vec3 decodeField(vec4 t){
   return vec3(dot(t.rg,vec2(65280.,255.)/128.),(t.ba*255.-128.)/45.);
 }
 // Smooth union, with its analytic derivative. Sand can hide a toe
 // without translating the rest of the animal or opening a seam.
 vec3 cover(vec3 a,vec3 b){
   float k=3.4;
   float t=clamp(.5+.5*(b.x-a.x)/k,0.,1.);
   float x=a.x+b.x;
   float f=smoothstep(0.,4.5,x);
   float df=6.*clamp(x/4.5,0.,1.)*(1.-clamp(x/4.5,0.,1.))/4.5;
   float q=max(0.,k-abs(a.x-b.x));
   vec3 dominant=a.x>=b.x?a:b;
   float shoulder=q*q/(4.*k);
   return vec3(dominant.x+f*shoulder,mix(dominant.yz,mix(a.yz,b.yz,t),f)+shoulder*df*(a.yz+b.yz));
 }
 vec3 reliefAt(vec2 p){
   vec2 uv=coord(p,S,vec2(600));
   vec3 a=decodeField(textureLod(scorpion,uv,0.));
   vec3 dune=decodeField(textureLod(drift,uv-wind/600.,0.));
   vec3 b=decodeField(textureLod(raven,coord(p,R,vec2(670)),0.));
   vec3 d=decodeField(textureLod(desert,coord(p,D,vec2(1440,960))-.32*wind/vec2(1440,960),0.));
   return d*vec3(D.z,1.,1.)*D.w+cover(a,dune)*vec3(S.z,1.,1.)*S.w+b*vec3(R.z,1.,1.)*R.w;
 }
 float elevation(vec2 p){return reliefAt(p).x;}

`+projection+`
 float smooth5(float t){t=clamp(t,0.,1.);return t*t*t*(10.+t*(-15.+6.*t));}
 void main(){
   bool overhang=part!=0;
   side=overhang?0.:pos.z;grad=vec2(0.);
   underNormal=vec3(0.,0.,1.);
   // The camera and the shadow map use the very same vertices.
   if(studio){
     local=vec3(pos.xy,0.);
     float z=overhang?pos.z:elevation(pos.xy);
     float rim=side;
     if(rim>0.)z=rim<2.5?z-(rim<1.5?.28:1.05):(-9.-rim);
     local.z=z;
     vec2 shift=sign(pos.xy)*step(halfSpan-.01,abs(pos.xy));
     float pad=rim<.5?0.:(rim<1.5?.72:(rim<3.5?1.18:(rim<4.5?.68:0.)));
     float dz;
     world=center+orientation*vec3(pos.xy+pad*shift+lean*curl(z,dz),z)*pitch;
     coverage=1.;
   }else{
     vec4 item=part==1?S:R;
     vec2 xy=overhang?item.xy+item.z*pos.xy:origin+pos.xy*pitch;
     vec2 uv=xy/size;
     vec2 b=1.25/vec2(textureSize(brush,0));
     float east=textureLod(brush,uv+vec2(b.x,0.),0.).r;
     float west=textureLod(brush,uv-vec2(b.x,0.),0.).r;
     float south=textureLod(brush,uv+vec2(0.,b.y),0.).r;
     float north=textureLod(brush,uv-vec2(0.,b.y),0.).r;
     float a=.36*textureLod(brush,uv,0.).r+.16*(east+west+north+south);
     grad=vec2(east-west,south-north)/(2.*b*size);
     if(band.z>0.){
       float p=(xy.y-band.x)/band.y;
       float seam=.5+.095*sin(uv.x*5.8-.94)+.038*sin(uv.x*13.3);
       float join=1.-smooth5(.5+(1.-(1.-p)/band.z-seam)/.72);
       a*=join;grad*=join;
     }
     coverage=mix(a,smoothstep(0.,1.,a),.26);
     grad*=.74+1.56*a*(1.-a);
     float z=0.;
     if(overhang){
       // At the root, match the local dune. Further out the tip follows the
       // shoulder or tail joint instead, leaving clear air above the sand.
       vec2 root=part==1?vec2(-201.,-90.):vec2(40.,-68.);
       vec2 anchor=item.xy+item.z*root;
       float run=part==1?-pos.y-75.:dot(pos.xy,vec2(.754,-.657))-94.;
       float t=smoothstep(0.,116.,run);
       vec2 footprint=vec2(1440,960);
       vec2 flow=.32*wind/footprint;
       float floorZ=decodeField(textureLod(desert,coord(xy,D,footprint)-flow,0.)).x;
       float rootZ=decodeField(textureLod(desert,coord(anchor,D,footprint)-flow,0.)).x;
       z=mix(floorZ,rootZ,t)*D.z*D.w+pos.z*item.z*item.w;
     }else if(a>.001)z=elevation(xy);
     local=vec3(xy,z);
     float dz;
     world=vec3(xy+lean*curl(z*coverage,dz),z*coverage);
   }
   if(overhang){
     vec3 n=normalize(vertexNormal);
     float scale=studio?1.:(part==1?S.w:R.w);
     n.xy=n.xy*(scale*coverage)-grad*local.z*n.z;
     float derivative;
     curl(local.z*coverage,derivative);
     n.z-=derivative*dot(n.xy,lean);
     underNormal=orientation*normalize(n);
   }
   gl_Position=projectPoint(world,eye);
 }
`;
 const fs=`#version 300 es
 precision highp float;
 precision highp sampler2DShadow;
 uniform highp sampler2D scorpion,raven,desert,drift;
 uniform vec2 halfSpan,wind;
 uniform vec4 S,R,D;
 vec2 coord(vec2 p,vec4 c,vec2 dimensions){
   return .5+(p-c.xy)/(dimensions*c.z);
 }
 vec3 decodeField(vec4 t){
   return vec3(dot(t.rg,vec2(65280.,255.)/128.),(t.ba*255.-128.)/45.);
 }
 // Smooth union, with its analytic derivative. Sand can hide a toe
 // without translating the rest of the animal or opening a seam.
 vec3 cover(vec3 a,vec3 b){
   float k=3.4;
   float t=clamp(.5+.5*(b.x-a.x)/k,0.,1.);
   float x=a.x+b.x;
   float f=smoothstep(0.,4.5,x);
   float df=6.*clamp(x/4.5,0.,1.)*(1.-clamp(x/4.5,0.,1.))/4.5;
   float q=max(0.,k-abs(a.x-b.x));
   vec3 dominant=a.x>=b.x?a:b;
   float shoulder=q*q/(4.*k);
   return vec3(dominant.x+f*shoulder,mix(dominant.yz,mix(a.yz,b.yz,t),f)+shoulder*df*(a.yz+b.yz));
 }
 vec3 reliefAt(vec2 p){
   vec2 uv=coord(p,S,vec2(600));
   vec3 a=decodeField(textureLod(scorpion,uv,0.));
   vec3 dune=decodeField(textureLod(drift,uv-wind/600.,0.));
   vec3 b=decodeField(textureLod(raven,coord(p,R,vec2(670)),0.));
   vec3 d=decodeField(textureLod(desert,coord(p,D,vec2(1440,960))-.32*wind/vec2(1440,960),0.));
   return d*vec3(D.z,1.,1.)*D.w+cover(a,dune)*vec3(S.z,1.,1.)*S.w+b*vec3(R.z,1.,1.)*R.w;
 }
 float elevation(vec2 p){return reliefAt(p).x;}

 uniform mat3 orientation;in vec2 grad;in float side;
 in vec3 world,local,underNormal;
 uniform highp int part;
 in float coverage;
 uniform vec3 eye,light;
 uniform sampler2DShadow shadowMap;
 uniform bool compact;
 uniform highp sampler2D gypsum,basinA,basinB;
 uniform bool studio,dark;

 out vec4 color;
 `+projection+`
 float occlusionAt(vec3 p, vec3 n, vec3 L){

   vec4 projected=projectPoint(p+n*(studio?.86:.58),light);
   vec3 uv=projected.xyz/projected.w*.5+.5;
   // Estimate the local slope in the lamp's projection. This keeps broad,
   // gently sloping dunes free from bands as the light sweeps across them.
   vec3 dx=dFdx(uv),dy=dFdy(uv);
   float det=dx.x*dy.y-dx.y*dy.x;
   vec2 grad=vec2(dy.y*dx.z-dx.y*dy.z,dx.x*dy.z-dy.x*dx.z);
   grad=clamp(grad/(abs(det)<1.e-10?1.e-10:det),-2.5,2.5);
   if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)return 0.;
   uv.z-=(.41+1.12*(1.-clamp(dot(n,L),0.,1.)))/(rangeZ*2.);
   // Probe the blocker at a coarser scale before filtering the penumbra.
   vec2 pixel=1./vec2(textureSize(shadowMap,0));
   vec2 probe=vec2(7.,3.)*pixel*(studio?1.8:1.);
   float gap=0.;
   for(int j=0;j<4;j++){
     vec2 d=probe*vec2((j&1)==0?-1.:1.,(j&2)==0?-1.:1.);
     if(j>=2)d=d.yx;
     gap+=.25*(1.-texture(shadowMap,uv+vec3(d,dot(grad,d)-12./(2.*rangeZ))));
   }
   float radius=mix(studio?6.:2.5,studio?36.:17.,smoothstep(0.,.68,gap));
   vec2 px=radius*pixel;
   // Rotate a low-discrepancy disk per fragment. Avoid a stamped ring of
   // duplicate silhouettes along the outer edge of the high feathers.
   float theta=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
   vec2 axis=vec2(cos(theta),sin(theta));
   float sum=0.,weight=0.;
   int taps=studio?18:(compact?9:18);
   for(int i=0;i<taps;i++){
     float r=(float(i)+.5)/float(taps);
     vec2 delta=px*axis*sqrt(r);
     axis=mat2(-.737369,.67549,-.67549,-.737369)*axis;
     float w=1.-.83*r;weight+=w;
     sum+=w*texture(shadowMap,uv+vec3(delta,dot(grad,delta)));
   }
   vec2 rim=min(uv.xy,1.-uv.xy);
   return (1.-sum/weight)*(1.-gap*.22)*smoothstep(0.,.05,min(rim.x,rim.y));
 }
 float grain(vec3 p){
   vec3 h=fract(p*.1031);h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);
 }
 // A low amplitude, object-space plaster texture stays attached during orbit.
 float chalk(vec3 p){
   vec3 a=floor(p),t=fract(p);t=t*t*(3.-2.*t);
   vec3 x=vec3(1,0,0),y=x.zxy,z=x.yzx;
   return mix(mix(mix(grain(a),grain(a+x),t.x),mix(grain(a+y),grain(a+x+y),t.x),t.y),
              mix(mix(grain(a+z),grain(a+x+z),t.x),mix(grain(a+y+z),grain(a+x+y+z),t.x),t.y),t.z)-.5;
 }
 void main(){

   vec3 surface=part==0?reliefAt(local.xy):vec3(0.);
   vec2 slope=surface.yz*pow(max(coverage,0.),.82);
   slope+=grad*surface.x*.68;
   // Transform normals with the inverse transpose of the curl.
   float dz;
   curl(local.z*coverage,dz);
   if(studio&&D.w>.5)dz=0.;
   vec3 N=normalize(orientation*vec3(-slope,1.+dz*dot(slope,lean)));
   if(studio&&side>.001)N=normalize(-cross(dFdx(world),dFdy(world)));
   if(part!=0)N=normalize(underNormal);
   vec2 concavity=vec2(dFdx(slope.x),-dFdy(slope.y));
   float ambient=1.-clamp(dot(concavity,vec2(.5)),0.,.24);
   if(studio&&side>.001)ambient=1.;
   vec3 L=normalize(light-world),V=normalize(eye-world),H=normalize(V+L);
   float shadow=occlusionAt(world,N,L);
   float depth=studio?1.:smoothstep(.02,.92,coverage);
   float detail=studio?1.:smoothstep(.21,.945,coverage);
   shadow*=mix(.24,1.,depth);
   float footprint=length(fwidth(local));
   if(coverage<.009)discard;
   // Matte cast plaster. Two object-space frequencies, filtered at a distance.
   float grainWeight=detail*(1.-smoothstep(1.3,4.7,footprint));
   float small=detail*(1.-smoothstep(.48,2.,footprint));
   // Plaster strokes stay fixed to the casting as it rises or rotates.
   // R/G are the slopes of the trowelled surface and B its micro-height.
   vec2 co=studio?local.xy:(local.xy-D.xy)/D.z;
   vec2 st=co*.00214;
   vec3 layer=texture(gypsum,st).rgb;
   mat2 turn=mat2(.8,-.6,.6,.8);
   vec3 thin=texture(gypsum,turn*st*1.74+.293).rgb;
   vec2 tool=layer.rg*2.-1.+.42*(transpose(turn)*(thin.rg*2.-1.));
   float speckle=chalk(vec3(co*.68,2.31));
   float pores=chalk(vec3(co*1.37,1.94));
   vec2 grit=.128*vec2(speckle,pores)*grainWeight;
   vec3 castNormal=orientation*vec3(grit-.49*tool*detail,0.);
   N=normalize(N+castNormal);
   float air=max(0.,.467-layer.b)+.42*max(0.,.439-thin.b);
   float plume=detail*((layer.b-.5)*.146-.28*air)+small*.019*pores;
   vec2 auv=coord(local.xy,S,vec2(600));
   float under=texture(basinA,auv).r;
   float driftZ=decodeField(textureLod(drift,auv-wind/600.,0.)).x;
   float cut=decodeField(textureLod(scorpion,auv,0.)).x;
   float shadeA=under*(1.-smoothstep(-2.,3.,driftZ-cut)*smoothstep(.1,2.7,driftZ));
   float shadeB=texture(basinB,coord(local.xy,R,vec2(670))).r;
   float contact=shadeA*S.w+shadeB*R.w;
   if(part!=0||(studio&&side>.001))contact=0.;
   plume-=.177*contact*detail;
   float direct=clamp((dot(N,L)+.21)/1.21,0.,1.);
   float bounce=dot(N,normalize(vec3(.56,-.47,.82)));
   float gloss=4.1;
   float highlight=pow(max(0.,dot(N,H)),gloss);
   float paperHighlight=pow(max(0.,H.z),gloss);
   float key=studio?.45:(mix(.32,.535,smoothstep(.28,.81,L.z)));
   float raw=direct*(1.-key*shadow);
   float edge=1.-max(0.,dot(N,V));
   float rim=.062*edge*edge*(1.-shadow)*(1.-direct);
   highlight*=1.-.79*shadow;
   float cavity=(1.-clamp(ambient,0.,1.))*mix(.10,1.,detail);
   float rough=speckle*.023*grainWeight+plume+rim;
   float tone;
   if(studio){
     tone=.391+.503*raw+.087*bounce+.024*highlight-.225*cavity+rough;
   }else{
     float base=mix(.966,.935,depth);
     float lit=.59*(raw-(L.z+.21)/1.21)+.086*(bounce-.746);
     lit+=(.038)*(highlight-.86*paperHighlight)*mix(.38,1.,depth);
     lit+=.018*(1.-depth)*max(0.,dot(N,L)-L.z);
     tone=base+lit-.235*cavity+rough;
   }
   float v=tone>.9?.9+.098*(1.-exp(-10.2*(tone-.9))):.9-.87*(1.-exp((tone-.9)/.87));
   if(dark)v=clamp(.11+(tone-.9)*.62,.024,.42);
   float opacity=studio?1.:smoothstep(.006,.79,coverage);
   // Unlit sheet and emerging object meet at a gradual, soft edge.
   if(!studio&&!dark)v=mix(.963,v,smoothstep(.045,.46,coverage));
   if(!studio&&opacity<.003)discard;
   color=studio?vec4(v+.004,v+.002,v-.008,1.):vec4(v,world.z/(148.*S.z/.978),0.,opacity);
 }`;
 function program(fragment){
   const p=gl.createProgram();
   for(const [type,code] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fragment]]){
     const shader=gl.createShader(type);gl.shaderSource(shader,code);gl.compileShader(shader);
     if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
     gl.attachShader(p,shader);gl.deleteShader(shader);
   }
   gl.linkProgram(p);
   if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
   const u={};
   for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
     const key=gl.getActiveUniform(p,i).name;u[key]=gl.getUniformLocation(p,key);
   }
   return {p,u};
 }
 const shade=program(fs),depth=program('#version 300 es\nprecision highp float;in float coverage;void main(){if(coverage<.015)discard;}');
 // Decode the regularly spaced vertex heights once, in millimetres.
 // Interleaved derivatives keep the chisel marks smooth on a small display.
 const buffers=[];
 function texture(unit,w,h,format,pixels,repeat=false){
   const tex=gl.createTexture();
   gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);
   gl.texImage2D(gl.TEXTURE_2D,0,format===gl.RED?gl.R8:gl.RGBA8,w,h,0,format,gl.UNSIGNED_BYTE,pixels);
   const wrap=repeat?gl.REPEAT:gl.CLAMP_TO_EDGE;
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,repeat?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);
   if(repeat)gl.generateMipmap(gl.TEXTURE_2D);
   return tex
 }
 function sendCoat(){
   const z=Uint8Array.fromBase64?Uint8Array.fromBase64(skimCoat):Uint8Array.from(atob(skimCoat),v=>v.charCodeAt(0));
   const texels=new Uint8Array(512*512*4);
   const encode=v=>Math.max(0,Math.min(255,Math.round(127.5+v*.87)));
   for(let i=0;i<z.length;i++){
     const x=i&511,y=i-x;
     texels[i*4]=encode(z[y+((x+1)&511)]-z[y+((x-1)&511)]);
     texels[i*4+1]=encode(z[(i+512)&262143]-z[(i-512)&262143]);
     texels[i*4+2]=z[i];texels[i*4+3]=255;
   }
   texture(9,512,512,gl.RGBA,texels,true);
 }
 // Bake a broad cavity term once on upload. Opposing samples cancel on a
 // plane, including tilted dunes. The live shadow map handles direct light.
 function cavityMap(i,z,w,h,width){
   const map=new Uint8Array(w*h);
   for(const mm of [4,11,24]){
     const r=Math.round(mm*w/width),step=r*w,scale=.42/(mm*128);
     for(let y=r;y<h-r;y++)for(let x=r;x<w-r;x++){
       const t=y*w+x;
       const a=z[t+r]+z[t-r]+z[t+step]+z[t-step]-4*z[t];
       const b=z[t+step+r]+z[t-step-r]+z[t+step-r]+z[t-step+r]-4*z[t];
       const occl=Math.max(0,(a+.68*b)*scale);
       map[t]=Math.min(255,map[t]+Math.round(104*occl/(1+occl)));
     }
   }
   texture(10+i,w,h,gl.RED,map);
 }

 function upload(i){
   if(buffers[i])return;
   const [,w,h,sx,sy,encoded]=sculptures[i];
   const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(encoded):Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
   const height=new Uint16Array(w*h),data=new Uint8Array(w*h*4);
   let j=0,k=0,z=0;
   function read(){
     let b,v=0,q=0;
     do{b=bytes[j++];v|=(b&127)<<q;q+=7}while(b&128);
     return v;
   }
   while(j<bytes.length){
     const val=read();
     if(val===0){const n=read();height.fill(z,k,k+n);k+=n}
     else{z+=(val>>>1)^-(val&1);height[k++]=z}
   }
   if(k!==w*h)throw Error('Incomplete relief');
   const slope=n=>Math.max(1,Math.min(255,Math.round(128+n)));
   const dx=w*45/(256*sx),dy=h*45/(256*sy);
   for(let t=0;t<height.length;t++){
     data[4*t]=height[t]>>8;data[4*t+1]=height[t]&255;
     data[4*t+2]=t%w===0||t%w===w-1?128:slope((height[t+1]-height[t-1])*dx);
     data[4*t+3]=t<w||t>=height.length-w?128:slope((height[t+w]-height[t-w])*dy);
   }
   if(i===2)sendCoat();
   if(i<2)cavityMap(i,height,w,h,sx);
   const tex=texture(5+i,w,h,gl.RGBA,data);
   buffers[i]=tex;
   if(i<2)freeform(i);
 }
 // Closed meshes for the rising tail and wing. Both surfaces are drawn
 // in the same depth and light passes as the bed, including their undersides.
 const shells=[];
 function freeform(i){
   if(shells[i])return shells[i];
   const [nv,nf,encoded]=undercuts[i];
   const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(encoded):Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
   const points=new Float32Array(nv*3),normals=new Float32Array(nv*3);
   const faces=new Uint32Array(nf*3);
   let at=0;
   function read(){
     let n=0,b,k=0;
     do{b=bytes[at++];n|=(b&127)<<k;k+=7}while(b&128);
     return n;
   }
   for(let t=0;t<points.length;t++){
     const d=read();
     points[t]=(t<3?0:points[t-3])+((d>>>1)^-(d&1))/128;
   }
   let prev=0;
   for(let t=0;t<faces.length;t+=3){
     const a=prev+=read(),b=a+read(),c=a+read();
     faces[t]=a;faces[t+1]=b;faces[t+2]=c;
     const x=points[b*3]-points[a*3],y=points[b*3+1]-points[a*3+1],z=points[b*3+2]-points[a*3+2];
     const u=points[c*3]-points[a*3],v=points[c*3+1]-points[a*3+1],w=points[c*3+2]-points[a*3+2];
     const dx=y*w-z*v,dy=z*u-x*w,dz=x*v-y*u;
     const fac=1/Math.sqrt(Math.max(.01,Math.hypot(dx,dy,dz)));
     for(let j=t;j<t+3;j++){
       const k=3*faces[j];
       normals[k]+=dx*fac;normals[k+1]+=dy*fac;normals[k+2]+=dz*fac;
     }
   }
   if(at!==bytes.length)throw Error('Truncated sculpture surface');
   const vao=gl.createVertexArray();gl.bindVertexArray(vao);
   for(const [id,data] of [points,normals].entries()){
     gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
     gl.vertexAttribPointer(id,3,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(id);
   }
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,faces,gl.STATIC_DRAW);
   gl.bindVertexArray(null);
   return shells[i]={vao,count:faces.length};
 }

 const meshes=new Map();
 function grid(nx,ny,sx,sy,slab){
   const key=[nx,ny,sx,sy,slab].join('/');
   if(meshes.has(key))return meshes.get(key);
   const row=nx+1,n=row*(ny+1),perimeter=2*(nx+ny);
   const xyz=new Float32Array(3*(n+(slab?5*perimeter+1:0)));
   const idx=new Uint32Array(6*nx*ny+(slab?33*perimeter:0));
   let k=0;
   for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){
     const a=y*row+x;
     xyz[a*3]=slab?(x/nx-.5)*sx:x;
     xyz[a*3+1]=slab?(y/ny-.5)*sy:y;
     if(x===nx||y===ny)continue;
     idx[k++]=a;idx[k++]=a+1;idx[k++]=a+row;
     idx[k++]=a+1;idx[k++]=a+row+1;idx[k++]=a+row;
   }
   if(slab){
     const ring=[];
     for(let i=0;i<nx;i++)ring.push(i);
     for(let i=0;i<ny;i++)ring.push(i*row+nx);
     for(let i=0;i<nx;i++)ring.push(n-1-i);
     for(let i=0;i<ny;i++)ring.push((ny-i)*row);
     let start=n;
     for(let layer=1;layer<=5;layer++){
       for(let i=0;i<perimeter;i++){
         const j=(i+1)%perimeter,c=start+i,d=start+j;
         const a=layer===1?ring[i]:c-perimeter,b=layer===1?ring[j]:d-perimeter;
         xyz[3*c]=xyz[3*a];xyz[3*c+1]=xyz[3*a+1];xyz[3*c+2]=layer;
         idx.set([a,c,b,b,c,d],k);k+=6;
       }
       start+=perimeter;
     }
     xyz[3*start+2]=5;
     for(let i=0;i<perimeter;i++){idx.set([start,start-perimeter+(i+1)%perimeter,start-perimeter+i],k);k+=3}
   }
   const vao=gl.createVertexArray();gl.bindVertexArray(vao);
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,xyz,gl.STATIC_DRAW);
   gl.vertexAttribPointer(0,3,gl.FLOAT,false,12,0);gl.enableVertexAttribArray(0);
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);
   const obj={vao,count:idx.length};meshes.set(key,obj);return obj;
 }
 const identity=[1,0,0,0,1,0,0,0,1];
 function draw(shadow,config){
   const {size,light,view,rangeZ=360,dark=false,studio=false,items,band=[0,1,0]}=config;
   const {p,u}=shadow?depth:shade;
   gl.useProgram(p);
   for(let i=0;i<4;i++)upload(i);
   gl.uniform1i(u.part,0);
   gl.uniform1i(u.studio,studio);gl.uniform1i(u.brush,1);
   gl.uniform2fv(u.size,size);gl.uniform3fv(u.eye,shadow?light:view);gl.uniform3fv(u.band,band);
   gl.uniform1f(u.rangeZ,rangeZ);
   gl.uniform1i(u.scorpion,5);gl.uniform1i(u.raven,6);gl.uniform1i(u.desert,7);gl.uniform1i(u.drift,8);
   gl.uniform2fv(u.wind,config.wind||[0,0]);
   if(!shadow){gl.uniform1i(u.gypsum,9);gl.uniform1i(u.basinA,10);gl.uniform1i(u.basinB,11)}
   if(!shadow){
     gl.uniform3fv(u.light,light);gl.uniform1i(u.shadowMap,3);gl.uniform1i(u.compact,!studio&&sculptures[0][1]<600);gl.uniform1i(u.dark,dark);
   }
   if(studio){
     const [i,center,scale,,orientation]=items[0], [,,,sx,sy]=sculptures[i];
     const g=grid(i===2?384:432,i===2?256:432,sx,sy,true);
     gl.uniform2f(u.halfSpan,sx/2,sy/2);
     gl.uniformMatrix3fv(u.orientation,false,orientation);
     gl.uniform3fv(u.center,center);gl.uniform1f(u.pitch,scale);
     for(let j=0;j<3;j++)gl.uniform4f([u.S,u.R,u.D][j],0,0,1,+(j===i));
     gl.frontFace(gl.CW);gl.enable(gl.CULL_FACE);
     gl.bindVertexArray(g.vao);gl.drawElements(gl.TRIANGLES,g.count,gl.UNSIGNED_INT,0);
     gl.disable(gl.CULL_FACE);gl.frontFace(gl.CCW);
   }else{
     gl.uniformMatrix3fv(u.orientation,false,identity);
     gl.uniform4fv(u.S,items[0]);gl.uniform4fv(u.R,items[1]);gl.uniform4fv(u.D,items[2]);
     // The individual patches share an identical origin and spacing, aligned
     // to the page, so a slow scroll cannot change the sampling phase.
     const [l,t,r,b]=config.clip;
     const pitch=Math.max(sculptures[0][1]<600?2.18:1.53,Math.sqrt(size[0]*size[1]/510000));
     const n=96,span=n*pitch;
     const g=grid(n,n,1,1,false);
     gl.bindVertexArray(g.vao);gl.uniform1f(u.pitch,pitch);
     const ax=items[2][0],ay=items[2][1];
     for(let y=Math.floor((t-ay)/span);y<(b-ay)/span;y++)
       for(let x=Math.floor((l-ax)/span);x<(r-ax)/span;x++){
         gl.uniform2f(u.origin,ax+span*x,ay+span*y);
         gl.drawElements(gl.TRIANGLES,g.count,gl.UNSIGNED_INT,0)
       }
   }
   gl.frontFace(gl.CW);gl.enable(gl.CULL_FACE);
   for(let i=0;i<2;i++){
     if(studio&&items[0][0]!==i)continue;
     if(!studio){
       const [x,y,s]=items[i],r=s*355;
       const [l,t,h,b]=config.clip;
       if(x+r<l||x-r>h||y+r<t||y-r>b)continue;
     }
     const g=freeform(i);
     gl.uniform1i(u.part,i+1);
     gl.bindVertexArray(g.vao);gl.drawElements(gl.TRIANGLES,g.count,gl.UNSIGNED_INT,0);
   }
   gl.disable(gl.CULL_FACE);gl.frontFace(gl.CCW);
   gl.bindVertexArray(null);
 }
 return {draw,upload};
}
