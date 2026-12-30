// Closed models shared by the home page and the orbital inspection view.
// Mesh data is embedded for offline file: URLs, including vertex occlusion.
function createCarvings(gl){
 const projection=`
 uniform vec2 size;
 uniform float rangeZ;
 vec4 projectPoint(vec3 p,vec3 eye){
   float t=p.z/eye.z;
   vec2 q=(p.xy-size*.5)-t*(eye.xy-size*.5);
   return vec4(q*vec2(2.,-2.)/size,-p.z/rangeZ,1.-t);
 }
 `;
 const vs=`#version 300 es
 precision highp float;
 layout(location=0) in vec3 pos;
 layout(location=1) in vec3 norm;
 layout(location=2) in float occlusion;
 layout(location=3) in vec2 coordinates;
 out vec2 quill;
 uniform mat3 orientation;
 uniform vec3 eye,center;
 uniform vec2 scale;
 uniform vec3 band;
 uniform bool studio;
 uniform highp int kind;
 uniform sampler2D brush;
 out vec3 world,normal,local;
 out float ambient,coverage;
 `+projection+`
 float quintic(float t){t=clamp(t,0.,1.);return t*t*t*(10.+t*(-15.+6.*t));}
 void main(){
   quill=coordinates*vec2(2.,1.1)-vec2(1.,.1);
   local=pos/40.;
   vec3 q=orientation*local;
   if(!studio&&kind==2)q.xy-=vec2(.08,.19)*q.z;
   vec2 xy=center.xy+q.xy*scale.x;
   float gain=1.;
   vec2 slope=vec2(0.);
   if(!studio){
     vec2 uv=xy/size;
     // The same four brush taps give a smooth lift and its local slope.
     vec2 b=1.85/vec2(textureSize(brush,0));
     float east=textureLod(brush,uv+vec2(b.x,0.),0.).r;
     float west=textureLod(brush,uv-vec2(b.x,0.),0.).r;
     float south=textureLod(brush,uv+vec2(0.,b.y),0.).r;
     float north=textureLod(brush,uv-vec2(0.,b.y),0.).r;
     float a=.36*textureLod(brush,uv,0.).r+.16*(east+west+north+south);
     slope=vec2(east-west,south-north)/(2.*b*size);
     float p=(xy.y-band.x)/band.y;
     float seam=.5+.095*sin(uv.x*5.8-.94)+.038*sin(uv.x*13.3);
     if(band.z>0.){
       float join=1.-quintic(.5+(1.-(1.-p)/band.z-seam)/.72);
       a*=join;slope*=join;
     }
     gain=mix(a,smoothstep(0.,1.,a),.32);
     slope*=.68+1.92*a*(1.-a);
   }
   // Do not interpolate across the wide underside fan while the plinth
   // is pressed down into the page.
   if(!studio&&kind==2&&local.z< -10.)gain=0.;
   coverage=gain;
   world=vec3(xy,(center.z+q.z*scale.y)*gain);
   gl_Position=projectPoint(world,eye);
   vec3 n=orientation*norm;
   if(!studio&&kind==2)n.z+=dot(n.xy,vec2(.08,.19));
   // Differentiate h(x,y)*lift(x,y). Flatten the faces as the sheet
   // relaxes, preserving a low, rolling highlight at the advancing edge.
   if(studio)normal=n;
   else{
     float lift=pow(gain,.76);
     vec2 rolling=slope*max(0.,center.z+q.z*scale.y);
     rolling*=.36/(1.+length(rolling)*.65);
     vec2 surface=n.xy*pow(scale.y/scale.x,.34)*lift-n.z*rolling;
     normal=normalize(vec3(surface,n.z+(1.-lift)*.16+.0001));
   }
   ambient=occlusion;
 }`;
 const fs=`#version 300 es
 precision highp float;
 precision highp sampler2DShadow;
 in vec2 quill;
 in vec3 world,normal,local;
 in float ambient,coverage;
 uniform vec3 eye,light;
 uniform sampler2DShadow shadowMap;
 uniform bool studio,dark;
 uniform highp int kind;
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
   // A second depth comparison separates a remote caster from a
   // near-contact shadow without a second shadow map.
   float gap=studio?0.:1.-texture(shadowMap,uv-vec3(0.,0.,7./(2.*rangeZ)));
   float radius=studio?2.65:mix(1.45,kind==2?9.6:5.7,.22+.78*gap);
   vec2 px=radius/vec2(textureSize(shadowMap,0));
   const vec2 disc[12]=vec2[12](vec2(.09,.12),vec2(-.29,.18),vec2(.14,-.36),
     vec2(.41,.31),vec2(-.56,-.12),vec2(.57,-.32),vec2(-.31,.61),vec2(-.09,-.69),
     vec2(.29,.8),vec2(-.79,.42),vec2(.91,.12),vec2(-.68,-.65));
   float sum=0.,weight=0.;
   for(int i=0;i<12;i++){
     vec2 delta=px*disc[i];
     float w=1.-.69*dot(disc[i],disc[i]);weight+=w;
     sum+=w*texture(shadowMap,uv+vec3(delta,dot(grad,delta)));
   }
   return (1.-sum/weight)*(1.-gap*.103);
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
   vec3 N=normalize(normal);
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
   float speckle=chalk(local*.54);
   float pores=chalk(local*1.37+3.7);
   float plaster=chalk(local*.085);
   vec2 grainN=vec2(speckle,chalk(local*.54+13.1))*.125*grainWeight;
   grainN+=vec2(pores,chalk(local*1.37+7.8))*.135*small;
   grainN+=vec2(plaster,chalk(local*.085+19.))*.065*detail;
   N=normalize(N+vec3(grainN,0.));
   float plume=plaster*.022*detail+(pores*.034-.048*smoothstep(.30,.47,pores))*small;
   // A narrow ridge runs down each vane. Derivatives suppress it
   // when a sculpted feather occupies only a few pixels.
   if(kind==1){
     float u=quill.x,t=quill.y;
     float shaft=exp(-49.*u*u)*smoothstep(.12,.39,t)*(1.-smoothstep(.68,.99,t));
     float rel=detail*(1.-smoothstep(.11,.25,fwidth(u)));
     plume+=.042*shaft*rel;
     N=normalize(N+vec3(dFdx(u),-dFdy(u),0.)*(23.*u*shaft*rel));
   }
   float direct=clamp((dot(N,L)+.21)/1.21,0.,1.);
   float bounce=dot(N,normalize(vec3(.56,-.47,.82)));
   float gloss=4.4;
   float highlight=pow(max(0.,dot(N,H)),gloss);
   float paperHighlight=pow(max(0.,H.z),gloss);
   float key=studio?.45:(kind==2?mix(.21,.46,smoothstep(.29,.8,L.z)):.4);
   float raw=direct*(1.-key*shadow);
   float edge=1.-max(0.,dot(N,V));
   float rim=.062*edge*edge*(1.-shadow)*(1.-direct);
   highlight*=1.-.79*shadow;
   float cavity=(1.-clamp(ambient,0.,1.))*mix(.10,1.,detail);
   float rough=speckle*.023*grainWeight+plume+rim;
   float tone;
   if(studio){
     tone=.466+.468*raw+.091*bounce+.029*highlight-.407*cavity+rough;
   }else{
     float base=mix(.967,kind==2?.951:.915,depth);
     float lit=.662*(raw-(L.z+.21)/1.21)+.086*(bounce-.746);
     lit+=(.038)*(highlight-.86*paperHighlight)*mix(.38,1.,depth);
     lit+=.018*(1.-depth)*max(0.,dot(N,L)-L.z);
     tone=base+lit-.41*cavity+rough;
   }
   float v=tone>.9?.9+.098*(1.-exp(-10.2*(tone-.9))):.9-.87*(1.-exp((tone-.9)/.87));
   if(dark)v=clamp(.11+(tone-.9)*.62,.024,.42);
   float opacity=studio?1.:smoothstep(.006,.79,coverage);
   // Unlit sheet and emerging object meet at a gradual, soft edge.
   if(!studio&&!dark)v=mix(.963,v,smoothstep(.045,.46,coverage));
   if(!studio&&opacity<.003)discard;
   color=studio?vec4(v+.004,v+.002,v-.008,1.):vec4(v,world.z/96.,float(kind)*.5,opacity);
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
 const geometry=[];
 function upload(i){
   if(geometry[i])return geometry[i];
   const [name,nv,ni,encoded]=sculptures[i];
   let data;
   if(Uint8Array.fromBase64)data=Uint8Array.fromBase64(encoded);
   else{
     const raw=atob(encoded);data=new Uint8Array(raw.length);
     for(let j=0;j<raw.length;j++)data[j]=raw.charCodeAt(j);
   }
   const vao=gl.createVertexArray();gl.bindVertexArray(vao);
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
   gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,nv*(i===1?12:10)),gl.STATIC_DRAW);
   gl.vertexAttribPointer(0,3,gl.SHORT,false,10,0);
   gl.vertexAttribPointer(1,3,gl.BYTE,true,10,6);
   gl.vertexAttribPointer(2,1,gl.UNSIGNED_BYTE,true,10,9);
   for(let i=0;i<3;i++)gl.enableVertexAttribArray(i);
   if(i===1){
     gl.vertexAttribPointer(3,2,gl.UNSIGNED_BYTE,true,2,nv*10);
     gl.enableVertexAttribArray(3);
   }
   const large=nv>65535;
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
   // Restore delta-coded triangle indices once at upload time.
   const ids=large?new Uint32Array(ni):new Uint16Array(ni);
   for(let j=0,k=nv*(i===1?12:10),prev=0;j<ni;j++){
     let bits=0,shift=0,byte;
     do{byte=data[k++];bits|=(byte&127)<<shift;shift+=7}while(byte&128);
     prev+=(bits>>>1)^-(bits&1);ids[j]=prev;
   }
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ids,gl.STATIC_DRAW);
   gl.bindVertexArray(null);
   return geometry[i]={vao,ni,type:large?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT};
 }
 const identity=[1,0,0,0,1,0,0,0,1];
 function draw(shadow,config){
   const {size,light,view,rangeZ=120,dark=false,studio=false,items,band=[0,1,0]}=config;
   const {p,u}=shadow?depth:shade;
   gl.useProgram(p);
   gl.uniform1i(u.studio,studio);gl.uniform1i(u.brush,1);
   gl.uniform2fv(u.size,size);gl.uniform3fv(u.eye,shadow?light:view);gl.uniform3fv(u.band,band);
   gl.uniform1f(u.rangeZ,rangeZ);
   if(!shadow){
     gl.uniform3fv(u.light,light);gl.uniform1i(u.shadowMap,3);gl.uniform1i(u.dark,dark);
   }
   gl.frontFace(gl.CW);gl.enable(gl.CULL_FACE);
   for(const [index,center,xy,z,orientation=identity] of items){
     const {vao,ni,type}=upload(index);
     gl.bindVertexArray(vao);
     gl.uniform3fv(u.center,center);gl.uniform2f(u.scale,xy,z);
     gl.uniformMatrix3fv(u.orientation,false,orientation);
     gl.uniform1i(u.kind,index);
     if(studio){gl.drawElements(gl.TRIANGLES,ni,type,0);continue}
     const [x0,y0,x1,y1]=config.clip;
     const left=(x0-center[0])/xy,right=(x1-center[0])/xy+(index===2?32:0);
     const top=(y0-center[1])/xy,bottom=(y1-center[1])/xy+(index===2?114:0);
     const bytes=type===gl.UNSIGNED_INT?4:2;
     let from=-1,prev=0;
     // The bounds enclose complete triangles, including tips crossing a cell.
     for(const [l,t,r,b,end] of sculptures[index][4]){
       if(r>left&&l<right&&b>top&&t<bottom){
         if(from<0)from=prev;
       }else if(from>=0){
         gl.drawElements(gl.TRIANGLES,prev-from,type,from*bytes);from=-1;
       }
       prev=end;
     }
     if(from>=0)gl.drawElements(gl.TRIANGLES,ni-from,type,from*bytes);
   }
   gl.disable(gl.CULL_FACE);gl.frontFace(gl.CCW);
   gl.bindVertexArray(null);
 }
 return {draw,upload};
}
