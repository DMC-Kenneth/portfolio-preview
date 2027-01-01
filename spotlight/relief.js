// Each sample belongs to a point on the page, independent of the viewport.
// The paper itself is CSS. The drawing surface is transparent at rest.
(() => {
 const stage=document.querySelector('#relief'), page=document.querySelector('#page');
 let surface=stage.querySelector('canvas');
 const touchScreen=matchMedia('(any-pointer:coarse)');

 const symbols={
   home:0,maserati:1,oops:2,piaget:3,zentral:4,amoeba:5,durex:6,'jab-m':7,
   run2gather:8,evolution:9,wynn:10,ankh:11,barcode:12,thisisda:13,archive:14,
   camera:15,hongkong:16,about:15,approach:14,services:15,awards:8,
   clients:16,projects:14,contact:16
 };
 const images=reliefSheets.map(url=>{const im=new Image();im.src=url;return im});
 window.plasterReady=Promise.all([images[0].decode().catch(()=>{}),window.castsReady]);
 const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
 function ease(t){t=clamp(t);return t*t*(3-2*t)}
 const ttl=2940;
 function press(x){
   x=clamp(x);
   return x*x*x*(10+x*(6*x-15));
 }
 let gesture=null,brushes=[],loaded=false;
 let sandX=0,sandY=0,lightX=0,lightY=0,frameTime=0;
 let panels=[],samples=[],last=null,raf=0,measureFrame=0,cleared=true;
 let width,height,ratio,mw,mh,mask,renderer;
 let minX,minY,maxX,maxY;
 // Project sections are measured on navigation, font load and layout changes,
 // never once per scroll event. A long gallery has its own sequence of panels.
 function layout(){
   measureFrame=0;
   const sections=Array.from(page.children);
   const entries=sections.flatMap(el=>{
     if(el.classList.contains('story')){
       return Array.from(el.querySelectorAll('.work-row'),node=>({
         y:el.offsetTop+node.offsetTop,h:node.offsetHeight,id:symbols[node.dataset.id]??0,el:node
       }));
     }
     const key=el.dataset.project||el.dataset.motif||document.body.dataset.route;
     const row={y:el.offsetTop,h:el.offsetHeight,id:symbols[key]??0,el};
     const next=el.querySelector(':scope > .next[href^="#project/"]');
     if(!next)return [row];
     const y=next.offsetTop;
     const end=row.y+row.h;
     if(y<=row.y||y>=end)return [row];
     row.h=y-row.y;
     return [row,{y,h:end-y,id:symbols[next.hash.split('/')[1]]??row.id,el:next}];
   });
   panels=[];
   entries.forEach(({y,h,id,el},i)=>{
     const next=entries[i+1],prev=entries[i-1];
     let a=prev?(prev.y+prev.h+y)*.5:0;
     const b=next?(y+h+next.y)*.5:y+h;
     if(b-a<1)return;
     const count=Math.max(1,Math.round((b-a)/Math.max(height,width*.55)));
     for(let n=0;n<count;n++){
       panels.push({a:a+(b-a)*n/count,b:a+(b-a)*(n+1)/count,id,
         hero:el.classList.contains('hero'),variant:n%3,
         side:width>800&&el.classList.contains('feature')?(el.classList.contains('flip')?-1:1):0});
     }
   });
   // Share exactly one overlap distance at each join. Each pair of
   // neighbouring weights sums to one throughout that strip.
   for(let i=1;i<panels.length;i++){
     const a=panels[i-1],b=panels[i];
     a.outset=b.inset=Math.min(height*.172,(a.b-a.a)*.235,(b.b-b.a)*.235);
   }
 }
 function scheduleLayout(){if(!measureFrame)measureFrame=requestAnimationFrame(layout)}
 function clear(){
   
   samples=[];last=null;sandX=sandY=0;frameTime=0;
   if(raf)cancelAnimationFrame(raf);
   raf=0;cleared=true;
   stage.style.visibility='hidden';
 }
 function resize(){
   stopMargins();gesture=null;clear();
   width=innerWidth;height=innerHeight;
   ratio=Math.min(1.75,Math.max(devicePixelRatio,1.22),Math.sqrt((touchScreen.matches?1050000:2350000)/(width*height)));
   surface.width=Math.round(width*ratio);surface.height=Math.round(height*ratio);
   // The mask is bilinearly sampled by the shader. Scale it with the
   // brush instead of rasterising hundreds of overlapping full-size dabs.
   const cell=touchScreen.matches?clamp(Math.min(width,height)/112,4.4,7.5):Math.max(3.5,width/430);
   mw=Math.ceil(width/cell);mh=Math.ceil(height/cell);
   mask=new Uint8Array(mw*mh);
   const radius=clamp(Math.min(height,width)*.317,128,348);
   // Three reusable kernels avoid per-pixel distance calculations in a stroke.
   brushes=[1,1.19,1.77].map(scale=>{
     const stamp=Math.ceil(scale*radius/cell),stride=stamp*2+1;
     const kernel=new Uint8Array(stride*stride);
     for(let y=-stamp;y<=stamp;y++)for(let x=-stamp;x<=stamp;x++){
       const r=Math.hypot(x,y)/stamp;
       kernel[(y+stamp)*stride+x+stamp]=Math.round(255*(1-press((r-.068)/.932)));
     }
     return {stamp,stride,kernel}
   });
   try{renderer?.resize()}catch(error){
     console.warn('Unable to start WebGL mesh',error);fallback();return
   }
   scheduleLayout();refreshInk();
 }
 function record(x,y,weight=0,amplitude=1){
   const ambient=weight===3;
   if(stage.classList.contains("inking")||document.hidden||document.body.matches('.modal')||(!ambient&&document.body.matches('.in-cinema')))return;
   const t=performance.now(),offset=scrollY;
   const gap=last?Math.hypot(x-last.x,y-last.y):Infinity;
   if(!last||last.ambient!==ambient){lightX=x;lightY=y}
   if(weight!==2&&(gap===0||gap<2&&last&&t-last.t<52))return;
   const start=weight!==2&&last&&last.ambient===ambient&&t-last.t<115&&gap<width*.65&&Math.abs(offset-last.offset)<height*.30?last:null;
   const length=start?Math.hypot(x-start.x,y+offset-start.y-start.offset):0;
   const coarse=touchScreen.matches;
   const spacing=coarse?clamp(Math.min(width,height)*.033,13,28):12;
   const steps=start?clamp(Math.ceil(length/spacing),1,40):1;
   const from=start||{x,y,t,offset};
   for(let i=1;i<=steps;i++){
     const f=i/steps;
     const px=from.x+f*(x-from.x),py=from.y+from.offset+f*(y+offset-from.y-from.offset);
     const prev=samples.at(-1);
     if(weight===2||!prev||Math.abs(px-prev.x)+Math.abs(py-prev.y)>(coarse?spacing*.62:5)||t-prev.t>(coarse?65:40))
       samples.push({x:px,y:py,tool:brushes[weight],weight,ambient,amplitude,t:from.t+f*(t-from.t)});
   }
   last={x,y,t,offset,ambient};
   // Decimate the old part of fast, high-frequency strokes without cutting
   // off their fading tail when the display runs at 120 Hz.
   const limit=coarse?76:330;
   if(samples.length>limit)samples=samples.filter((p,i)=>i>=limit*.55||i%2===0);
   if(!raf)raf=requestAnimationFrame(draw);
 }
 // Maximum coverage rather than accumulating opacity: moving slowly and moving
 // quickly have the same depth, with a separate time envelope along the path.
 function paint(now,offset){
   mask.fill(0);minX=mw;maxX=0;minY=mh;maxY=0;

   let priorX=-1e5,priorY=-1e5,priorGain=-1;
   for(const p of samples){
     const brush=p.tool,{stamp,stride,kernel}=brush;
     const age=now-p.t;
     const strength=p.amplitude*(p.release?1-press((now-p.release)/380):1);
     if(strength<.002)continue;
     const spread=p.weight===2;
     // The centre lifts before the skirt. The skirt subsides first.
     const gain=press(age/(spread?490:336))*(1-press((age-510)/(ttl-510)));
     const edge=press((age-32)/(spread?690:478))*(1-press((age-575)/(ttl-515)));
     if(gain<.002)continue;
     const fx=mw*p.x/width-.5,cx=Math.floor(fx),sub=fx-cx;
     const fy=mh*(p.y-offset)/height-.5,cy=Math.floor(fy),frac=fy-cy;
     if(cy+stamp<0||cy-stamp>=mh)continue;
     if(!p.weight&&Math.abs(cx-priorX)+Math.abs(cy-priorY)<4&&Math.abs(gain-priorGain)<.065)continue;
     priorX=cx;priorY=cy;priorGain=gain;
     const left=Math.max(0,cx-stamp),right=Math.min(mw,cx+stamp+2);
     const top=Math.max(0,cy-stamp),bottom=Math.min(mh,cy+stamp+2);
     minX=Math.min(minX,left);minY=Math.min(minY,top);maxX=Math.max(maxX,right);maxY=Math.max(maxY,bottom);
     // A touch sample stays on the paper while it fades. Reuse its
     // subpixel stamp until scrolling changes the sampling grid.
     const w=right-left;
     if(p.cache&&p.offset===offset&&p.brush===brush){
       const a=strength*edge,b=strength*(gain-edge)/255;
       let i=0;
       for(let v=top;v<bottom;v++){
         let k=v*mw+left;
         for(let end=k+w;k<end;k++){
           const value=p.cache[i++];
           if(value<=mask[k])continue;
           const alpha=value*(a+b*value);
           if(alpha>mask[k])mask[k]=alpha;
         }
       }
       continue;
     }
     const save=touchScreen.matches&&!p.cache;
     if(save){
       p.cache=new Uint8Array(w*(bottom-top));p.offset=offset;p.brush=brush;
     }
     let index=0;
     for(let v=top;v<bottom;v++){
       const row=v-cy+stamp;
       let s=row*stride+left-cx+stamp;
       let k=v*mw+left;
       for(let u=left;u<right;u++,s++,k++){
         const col=u-cx+stamp;
         const upper=row<stride?(col<stride?kernel[s]*(1-sub):0)+(col?kernel[s-1]*sub:0):0;
         const lower=row>0?(col<stride?kernel[s-stride]*(1-sub):0)+(col?kernel[s-stride-1]*sub:0):0;
         const k0=upper+(lower-upper)*frac;
         if(save)p.cache[index++]=k0+.5;
         const alpha=strength*k0*(edge+(gain-edge)*(k0/255));
         if(mask[k]<alpha)mask[k]=alpha;
       }
     }
   }
 }
 function fitPanel({id,hero,side,variant},span){
   const sheet=id===0?0:Math.ceil(id/4);
   const image=images[sheet];
   if(!image?.naturalWidth)return null;
   const tile=id===0?[0,0,1,1]:reliefTiles[id-1];
   const imgRatio=image.naturalWidth*tile[2]/(image.naturalHeight*tile[3]);
   // Centre the subject on exposed paper alongside the alternating photographs.
   const fraction=side?.65:1;
   const panelRatio=width*fraction/span;
   const portrait=hero&&panelRatio<.92;
   const sx=Math.min(1,panelRatio/imgRatio),sy=Math.min(1,imgRatio/panelRatio);
   const focus=variant===0?.5:variant===1?.28:.72;
   const focusX=id===16&&width<801?.69:focus;
   const uv=[(1-sx)*focusX,(1-sy)*focus,sx,sy];
   const left=side>0?1-fraction:0;
   return {sheet,image,tile,uv,portrait,left,fraction};
 }
 function draw(now){
   raf=0;
   while(samples.length&&now-samples[0].t>=ttl)samples.shift();
   if(!samples.length||document.hidden){clear();return}
   const offset=scrollY;
   const follow=1-Math.exp(-Math.min(80,frameTime?Math.max(0,now-frameTime):16)/99);
   lightX+=(last.x-lightX)*follow;
   lightY+=(last.y-lightY)*follow;
   // Sand follows the hand with inertia, then settles. A single tap
   // raises a little crest too. No separate clock runs on the idle page.
   const unit=Math.min(width,height);
   const inertia=1-Math.exp(-Math.min(84,frameTime?Math.max(0,now-frameTime):16)/318);
   const gust=Math.exp(-Math.max(0,now-last.t-345)/436);
   const sweep=clamp((last.x-lightX)/unit*3.5,-1,1);
   const rise=clamp((last.y-lightY)/unit*2.8,-1,1);
   sandX+=(gust*(9.5+22*sweep)-sandX)*inertia;
   sandY+=(gust*(-11.5+16*rise)-sandY)*inertia;
   frameTime=now;
   paint(now,offset);
   const dark=document.body.classList.contains('open');
   const layers=dark?[{a:offset,b:offset+height,id:0,hero:true,variant:0}]:panels;
   if(loaded&&maxX>minX&&maxY>minY){
     renderer.begin(dark);
     for(const panel of layers){
       const {a,b}=panel;
       const above=panel.inset||0,below=panel.outset||0;
       const y0=a-offset-above,y1=b-offset+below,span=y1-y0;
       if(y1<minY*height/mh||y0>maxY*height/mh)continue;
       const mapping=fitPanel(panel,span);
       if(!mapping)continue;
       renderer.panel({...mapping,y0,y1,span,top:2*above/span,bottom:2*below/span});
     }
     renderer.end();stage.style.visibility='visible';cleared=false;
   }else if(!cleared){stage.style.visibility='hidden';cleared=true}
   raf=requestAnimationFrame(draw);
 }

 function placement(h,y0=0,span=h){
     const portrait=width/h<.92;
     const s=portrait?Math.min(width/596,h/1160):Math.min(width/1195,h/755);
     const sand=Math.max(width/1430,span/948);
     const items=[
       [width*(portrait?(width<600?.545:.49):.255),y0+h*(portrait?.753:.628),s*(portrait?.835:.978),1.035],
       [width*(portrait?.516:.718),y0+h*(portrait?.26:.414),s*(portrait?.784:.872),.94],
       [width*.5,y0+span*.5,sand,Math.min(1,s/sand)]
     ];
     return {items};
 }
 function gpu(gl){
   const carvings=createCarvings(gl);
   // Warm meshes in idle slots.
   const queue=[2,0,1,3];
   const schedule=window.requestIdleCallback
     ?fn=>window.requestIdleCallback(fn,{timeout:900})
     :fn=>setTimeout(fn,125);
   function prepare(){
     if(!queue.length||gl.isContextLost()||gl.canvas!==surface)return;
     if(!raf&&!document.hidden)carvings.upload(queue.shift());
     if(queue.length&&!raf&&!document.hidden)schedule(prepare);
   }
   window.castsReady.then(ok=>{if(ok)schedule(prepare)});
   let landing=null;
   // An unbroken surface, sized independently of the screen aspect ratio.
   function place({span,y0,bottom}){
     const {items}=placement(span/(1+bottom*.5),y0,span);
     return {items,band:[y0,span,bottom],clip:[Math.max(-20,minX*width/mw-5),Math.max(-20,minY*height/mh-5),Math.min(width+20,maxX*width/mw+5),Math.min(height+20,maxY*height/mh+5)]};
   }
   function makeProgram(fragment,vertex){
   const program=gl.createProgram();
   function add(type,src){
     const sh=gl.createShader(type);
     gl.shaderSource(sh,'#version 300 es\n'+src);gl.compileShader(sh);
     if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
     gl.attachShader(program,sh);gl.deleteShader(sh);
   }
   add(gl.VERTEX_SHADER,vertex||`
   out vec2 screenUV;
   void main(){
     vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
     screenUV=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0.,1.);
   }`);
   add(gl.FRAGMENT_SHADER,fragment);
   gl.linkProgram(program);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
   return program;
   }
   const bake=makeProgram(`
// Integrate the source's upper-left shading along the light axis at six
// spatial scales. Store signed height in texture pixels, plus the original
// luminance and a broad ambient component, independently of cursor position.
precision highp float;
in vec2 screenUV;
uniform sampler2D source;
uniform bool atlas,hasHeight;
uniform sampler2D physical;
out vec4 data;
void main(){
 vec2 uv=vec2(screenUV.x,1.-screenUV.y), texel=1./vec2(textureSize(source,0));
 vec2 lo=atlas?step(vec2(.5),uv)*.5:vec2(0.);
 vec2 hi=lo+(atlas?.5:1.);
 vec2 axis=normalize(vec2(.84,1.));
 float h=0.;
 if(!hasHeight)for(int i=0;i<6;i++){
   float level=float(i),r=exp2(level);
   vec2 d=texel*axis*r*1.21, inset=r*texel;
   float a=textureLod(source,clamp(uv-d,lo+inset,hi-inset),level).g;
   float b=textureLod(source,clamp(uv+d,lo+inset,hi-inset),level).g;
   h+=(a-b)*r*(i==5?.68:1.12);
 }
 float raw=textureLod(source,uv,0.).g;
 float base=textureLod(source,uv,3.).g;
 h+=3.2*(base-.85)+.46*(raw-base);
 // Pack fractional height separately to preserve smooth normals in RGBA8.
 // On the hand-built panels read the author's actual model height.
 if(hasHeight)h=(textureLod(physical,uv,0.).g-.38)*35.;
 float code=clamp(h*4.+120.,0.,254.99);
 data=vec4(floor(code)/255.,raw,fract(code),base);
}
`);
   const program=makeProgram(`// Assemble one continuous, signed height field before either camera sees it.
// X and Y are positive and negative heights; Z and W carry paper detail and coverage.
precision highp float;
in vec2 screenUV;
uniform sampler2D stone,brush;
uniform vec4 tile,fit,region;
uniform vec2 layoutX;
uniform float depthScale;
uniform bool portrait;
out vec4 field;
float ramp(float x){x=clamp(x,0.,1.);return x*x*x*(10.+x*(6.*x-15.));}
void main(){
 vec2 spread=1.18/vec2(textureSize(brush,0));
 float fade=.4*texture(brush,screenUV).r+
    .15*(texture(brush,screenUV+spread).r+texture(brush,screenUV-spread).r+
         texture(brush,screenUV+vec2(spread.x,-spread.y)).r+texture(brush,screenUV-vec2(spread.x,-spread.y)).r);
 if(fade<.002)discard;
 vec2 p=vec2((screenUV.x-layoutX.x)/layoutX.y,(screenUV.y-region.x)/region.y);
 if(layoutX.y<1.){
   fade*=ramp((layoutX.x>0.?p.x:1.-p.x)/.235);
   p.x=clamp(p.x,0.,1.);
 }
 // Both sides of a join evaluate the same polynomial in page coordinates.
 float seam=.5+.095*sin(screenUV.x*5.8-.94)+.038*sin(screenUV.x*13.3);
 float weight=1.;
 if(region.z>0.)weight*=ramp(.5+(p.y/region.z-seam)/.72);
 if(region.w>0.)weight*=1.-ramp(.5+(1.-(1.-p.y)/region.w-seam)/.72);
 if(weight*fade<.001)discard;
 vec2 q=fit.xy+p*fit.zw;
 if(portrait)q.x=(1.-fit.z)*mix(.755,.225,smoothstep(.26,.68,p.y))+p.x*fit.z;
 vec2 uv=tile.xy+tile.zw*q;
 vec4 d=textureLod(stone,uv,0.);
 float raw=(d.r*255.+d.b-120.)*.25;
 float rise=smoothstep(.0,1.,fade+clamp(raw*.012,-.15,.14)*fade*(1.-fade)*2.5);
 float z=raw*depthScale*mix(rise,fade,.18);
 float ink=mix(fade,rise,.25)*(tile.z<.9?.74:1.);
 float detail=(d.g-.874)*.60+(d.g-d.a)*.18+min(d.a-.84,0.)*.24;
 field=vec4(max(0.,z)/64.,max(0.,-z)/64.,(.52+detail)*ink,ink)*weight;
}
`);
   const project=`// Perspective projection from a moving eye in paper coordinates. The sheet
// z=0 stays registered to the layout for every camera and light position.
uniform vec2 size;
uniform sampler2D reliefField;
float elevation(vec2 uv){
 vec2 z=textureLod(reliefField,uv,0.).rg;
 return (z.x-z.y)*64.;
}
vec4 projectPoint(vec3 world,vec3 eye){
 float z=world.z/eye.z;
 vec2 pos=(world.xy-vec2(.5)*size)-z*(eye.xy-vec2(.5)*size);
 return vec4(pos*vec2(2.,-2.)/size,-world.z/120.,1.-z);
}
`;
   const grid='precision highp float;\n'+project+`layout(location=0) in vec2 vertex;
layout(location=1) in vec2 origin;
uniform vec3 eye;
uniform float pitch;
out vec3 world;
void main(){
 vec2 xy=origin+vertex*pitch;
 vec2 uv=vec2(xy.x/size.x,1.-xy.y/size.y);
 vec2 px=1./vec2(textureSize(reliefField,0));
 // A small footprint on the mesh removes very thin needle-like peaks.
 float z=elevation(uv)*.5;
 vec2 r=px*min(1.65,pitch*.57);
 z+=.125*(elevation(uv+r)+elevation(uv-r)+
           elevation(uv+vec2(r.x,-r.y))+elevation(uv+vec2(-r.x,r.y)));
 world=vec3(xy,z);
 gl_Position=projectPoint(world,eye);
}
`;
   const cast=makeProgram('precision highp float; void main(){}',grid);
   const paper=makeProgram('precision highp float;\n'+project+`precision highp sampler2DShadow;
uniform highp sampler2DShadow shadowMap;
uniform vec3 light,eye;
uniform bool dark;
in vec3 world;
out vec4 color;
float visibility(vec3 pos,vec3 n,vec3 L){
 // Test the surface against the depth of the actual relief seen from the lamp.
 // A receiver-plane bias avoids self-shadowing on broad sloping surfaces.
 vec4 proj=projectPoint(pos+n*.68,light);
 vec3 uvz=proj.xyz/proj.w*.5+.5;
 if(any(lessThan(uvz.xy,vec2(0.)))||any(greaterThan(uvz.xy,vec2(1.))))return 1.;
 float facing=clamp(dot(n,L),0.,1.);
 uvz.z-=(.48+1.32*(1.-facing))/240.;
 vec2 px=1./vec2(textureSize(shadowMap,0));
 vec2 dx=dFdx(uvz.xy),dy=dFdy(uvz.xy);
 vec2 dz=vec2(dFdx(uvz.z),dFdy(uvz.z));
 float det=dx.x*dy.y-dx.y*dy.x;
 vec2 grad=vec2(dy.y*dz.x-dx.y*dz.y,dx.x*dz.y-dy.x*dz.x);
 grad=clamp(grad/(abs(det)<1.e-9?1.e-9:det),-3.,3.);
 float sum=0.;
 const vec2 taps[9]=vec2[9](vec2(0),vec2(.53,.18),vec2(-.21,.58),vec2(-.61,-.12),vec2(.17,-.55),
    vec2(.51,.81),vec2(-.82,.49),vec2(-.47,-.81),vec2(.88,-.41));
 for(int i=0;i<9;i++){
   vec2 delta=taps[i]*px*2.45;
   sum+=texture(shadowMap,uvz+vec3(delta,dot(grad,delta)));
 }
 return sum/9.;
}
void main(){
 vec2 uv=vec2(world.x/size.x,1.-world.y/size.y);
 vec4 mat=textureLod(reliefField,uv,0.);
 // Shading normals follow the displaced vertices, with finer ridges sampled
 // from the same continuous height field in between neighbouring vertices.
 vec2 dx=vec2(1.15/size.x,0.),dy=vec2(0.,-1.15/size.y);
 vec4 h=vec4(elevation(uv+dx),elevation(uv-dx),elevation(uv+dy),elevation(uv-dy));
 float z=(mat.r-mat.g)*64.;
 vec3 detail=normalize(vec3(h.y-h.x,h.w-h.z,2.30));
 vec3 face=normalize(cross(dFdy(world),dFdx(world)));
 if(face.z<0.)face=-face;
 vec3 normal=normalize(mix(detail,face,.14));
 vec3 L=normalize(light-world);
 vec3 V=normalize(eye-world);
 vec3 H=normalize(L+V);
 float shade=1.-visibility(world,normal,L);
 if(mat.a<.002)discard;
 float amount=mat.a;
 float textureTone=(mat.b/max(amount,.008)-.52);
 float cavity=clamp((dot(h,vec4(.25))-z)*.075,0.,.065);
 vec4 ring=vec4(elevation(uv+dx*6.),elevation(uv-dx*6.),elevation(uv+dy*6.),elevation(uv-dy*6.));
 cavity+=clamp((dot(ring,vec4(.25))-z)*.021,0.,.106);
 float diffuse=max(-.08,dot(normal,L))-L.z;
 float sheen=pow(max(0.,dot(normal,H)),18.)-pow(max(0.,H.z),18.);
 vec3 bounce=normalize(vec3(.46,-.67,.83));
 float fill=dot(normal,bounce)-bounce.z;
 float lit=diffuse*.302+fill*.073+sheen*.051-shade*.188-cavity;
 float tone=textureTone+lit-.034*(1.-normal.z);
 float ivory=.906+min(.0,tone)+.09*(1.-exp(-max(tone,0.)*9.4));
 float value=dark?clamp(.103+.52*tone,.02,.47):clamp(ivory,.29,.997);
 vec3 surface=vec3(value+.003,value+.002,value-.006);
 color=vec4(surface*amount,amount);
}
`,grid);
   function uniforms(p,keys){
     return Object.fromEntries(keys.split(' ').map(k=>[k,gl.getUniformLocation(p,k)]));
   }
   const loc=uniforms(program,'stone brush fit tile layoutX region portrait depthScale');
   const lamp=uniforms(cast,'size eye pitch reliefField');
   const camera=uniforms(paper,'size eye pitch reliefField light shadowMap dark');
   gl.useProgram(program);
   gl.disable(gl.DITHER);
   gl.blendFunc(gl.ONE,gl.ONE);
   gl.uniform1i(loc.stone,0);gl.uniform1i(loc.brush,1);
   const create=unit=>{
     gl.activeTexture(unit);
     const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
     return texture;
   };
   const ink=create(gl.TEXTURE1),textures=[];
   const heights=reliefHeights.map(data=>{const img=new Image();img.src=data;return img});
   gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
   function upload(i){
     if(textures[i]||!images[i].naturalWidth)return;
     if(gl.isContextLost())return;
     // Bake each independent sheet once. No synchronous readback, and no
     // full-screen lighting pass is necessary on unmarked paper.
     const {naturalWidth:w,naturalHeight:h}=images[i];
     const src=create(gl.TEXTURE0);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,images[i]);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
     gl.generateMipmap(gl.TEXTURE_2D);
     const dest=create(gl.TEXTURE0),fb=gl.createFramebuffer();
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
     gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
     gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,dest,0);
     gl.disable(gl.BLEND);gl.disable(gl.SCISSOR_TEST);
     gl.viewport(0,0,w,h);
     gl.useProgram(bake);gl.bindTexture(gl.TEXTURE_2D,src);
     gl.uniform1i(gl.getUniformLocation(bake,'source'),0);
     gl.uniform1i(gl.getUniformLocation(bake,'atlas'),i!==0);
     const field=heights[i-3];
     const measured=!!field&&field.complete&&field.naturalWidth===w;
     let model;
     if(measured){
       model=create(gl.TEXTURE2);
       gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,field);
     }
     gl.uniform1i(gl.getUniformLocation(bake,'hasHeight'),measured);
     gl.uniform1i(gl.getUniformLocation(bake,'physical'),measured?2:0);
     gl.drawArrays(gl.TRIANGLES,0,3);
     gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(fb);
     if(model)gl.deleteTexture(model);
     gl.activeTexture(gl.TEXTURE0);
     gl.deleteTexture(src);gl.bindTexture(gl.TEXTURE_2D,dest);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
     gl.generateMipmap(gl.TEXTURE_2D);textures[i]=dest;
     gl.useProgram(program);gl.viewport(0,0,surface.width,surface.height);
     gl.enable(gl.BLEND);gl.enable(gl.SCISSOR_TEST);
   }
   heights.forEach((im,k)=>im.decode().then(()=>{
     // Refresh the texture if navigation reached this panel while its
     // height map was still decoding.
     if(textures[k+3]&&!gl.isContextLost()){
       gl.deleteTexture(textures[k+3]);textures[k+3]=null;
     }
   }).catch(()=>{}));
   // Prepare the next themes before they reach the viewport. Idle pages
   // do not pay for distant panels.
   const pending=new Set();
   function warm(){
     if(stage.classList.contains("inking")||document.hidden||gl.isContextLost())return;
     const y=scrollY;
     for(const p of panels){
       if(p.a>y+height*2.2||p.b<y-height)continue;
       const i=Math.ceil(p.id/4);
       if(i>0&&!textures[i]&&!pending.has(i)){
         pending.add(i);
         (window.requestIdleCallback||setTimeout)(()=>{pending.delete(i);upload(i)});
       }
     }
   }
   addEventListener('scroll',warm,{passive:true});
   // One indexed patch is instanced across the active part of the paper.
   // Equal spacing on adjoining patches gives shared edges, including at
   // theme boundaries and where the brush is flattening back into the page.
   const cells=32,vertices=[],indices=[];
   for(let j=0;j<=cells;j++)for(let i=0;i<=cells;i++){
     vertices.push(i,j);
     if(i===cells||j===cells)continue;
     const n=j*(cells+1)+i,below=n+cells+1;
     indices.push(n,below,n+1,n+1,below,below+1);
   }
   const mesh=gl.createVertexArray();
   gl.bindVertexArray(mesh);
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
   gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
   const instance=gl.createBuffer();
   gl.bindBuffer(gl.ARRAY_BUFFER,instance);
   gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,0,0);
   gl.vertexAttribDivisor(1,1);
   gl.bindVertexArray(null);
   const field=create(gl.TEXTURE2),depth=create(gl.TEXTURE3);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
   const castSurface=create(gl.TEXTURE4),reliefFB=gl.createFramebuffer(),zbuf=gl.createRenderbuffer();
   const fibres=gl.createTexture();
   gl.activeTexture(gl.TEXTURE12);gl.bindTexture(gl.TEXTURE_2D,fibres);
   const specks=new Uint8Array(256*256);
   let seed=711;
   for(let i=0;i<specks.length;i++){
     seed=(Math.imul(1664525,seed)+1013904223)>>>0;specks[i]=seed>>>24;
   }
   gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,specks);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   const finish=makeProgram(`precision highp float;
precision highp sampler2D;
uniform sampler2D castSurface;
uniform float density,depthSpan;
uniform bool black;
out vec4 color;
uniform sampler2D fibre;
uniform vec2 sheet;
uniform float radius;
float noiseAt(vec2 p){
  vec2 i=floor(p), f=fract(p);
  return texture(fibre,(i+.5+f*f*(3.-2.*f))/256.).r-.5;
}
// A capillary front with a diffuse wash ahead of the pigment. The paper
// coordinates are fixed so the edge remembers its path when it reverses.
float soak(vec2 uv){
  vec2 d=(1.-uv)*sheet;
  float dist=length(d);
  float w=clamp(radius*.33,23.,122.);
  float gap=radius-dist;
  if(gap>2.*w)return 1.;
  if(gap< -2.*w)return 0.;
  vec2 p=d/(w*1.18);
  p+=.58*vec2(noiseAt(p*1.64+6.),noiseAt(p*1.89+77.));
  mat2 rot=mat2(1.67,1.24,-1.24,1.67);
  float f=0.,a=1.12;
  for(int j=0;j<6;j++){
    f+=a*noiseAt(p);
    p=rot*p+vec2(4.1,8.9);
    a*=.56;
  }
  float t=gap/w+f;
  return .16*smoothstep(-.58,.06,t)+.53*smoothstep(-.24,.14,t)+.31*smoothstep(-.09,.63,t);
}

// Shade the fine crevice where the rising cast meets its paper backing.
// Channels are radiance, height, cast ID and coverage, all from the same eye.
void main(){
 vec2 px=1./vec2(textureSize(castSurface,0)),uv=gl_FragCoord.xy*px;
 vec4 c=texture(castSurface,uv);
 if(black){
   float opacity=soak(uv);
   if(opacity<.001)discard;
   vec2 s=px*1.74*density;
   float slope=texture(castSurface,uv+s).g+texture(castSurface,uv-s).g-2.*c.g;
   float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
   float l=c.a>.5?c.r:.076;
   float v=clamp(.052+.59*(l-.095)+.94*pow(max(l-.112,0.),1.35)-.58*depthSpan/96.*max(0.,slope)+grain*.017,.012,.36);
   color=vec4(vec3(v,v,v+.004)*opacity,opacity);
   return;
 }
 if(c.a<.004)discard;
 vec2 d=px*clamp(.78*density,.85,1.6);
 vec4 e=texture(castSurface,uv+vec2(d.x,0.)),w=texture(castSurface,uv-vec2(d.x,0.));
 vec4 n=texture(castSurface,uv+vec2(0.,d.y)),s=texture(castSurface,uv-vec2(0.,d.y));
 vec4 diff=(vec4(e.g,w.g,n.g,s.g)-c.g)*depthSpan;
 float close=dot(smoothstep(vec4(.84),vec4(5.6),diff),vec4(.25));
 float shadow=0.;
 const vec2 rays[8]=vec2[8](vec2(.32,.13),vec2(-.38,.21),vec2(-.12,-.41),vec2(.16,.52),
   vec2(.62,-.26),vec2(-.67,-.39),vec2(.49,.73),vec2(-.47,.88));
 for(int i=0;i<8;i++){
    vec4 tap=texture(castSurface,uv+px*(9.*density)*rays[i]);
    float height=(tap.g-c.g)*depthSpan;
    shadow+=smoothstep(1.6,11.,height)*tap.a;
 }
 float ao=.093*close+.019*shadow;
 // Subpixel edge smoothing, leaving the broad planes of plaster untouched.
 vec4 a=vec4(e.a,w.a,n.a,s.a);
 float avg=dot(vec4(e.r,w.r,n.r,s.r),a)/max(.001,dot(a,vec4(1.)));
 float edge=smoothstep(.025,.21,max(max(abs(e.r-w.r),abs(n.r-s.r)),abs(avg-c.r)));
 float luminance=mix(c.r,avg,.34*edge)-ao*c.a*(black?.55:1.);
 float dust=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
 luminance+=dust*(black?.009:.017)*c.a;
 color=vec4((vec3(luminance)+vec3(.004,.002,-.008))*c.a,c.a);
}
`);
   const finishLoc=uniforms(finish,'castSurface density depthSpan black fibre sheet radius');
   function allocateCast(){
     gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,castSurface);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,surface.width,surface.height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
     gl.bindRenderbuffer(gl.RENDERBUFFER,zbuf);
     gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,surface.width,surface.height);
     gl.bindFramebuffer(gl.FRAMEBUFFER,reliefFB);
     gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,castSurface,0);
     gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,zbuf);
     if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Cast buffer incomplete');
     gl.bindFramebuffer(gl.FRAMEBUFFER,null);
   }
   function finishCast(){
     gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
     gl.disable(gl.DEPTH_TEST);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
     gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,castSurface);
     gl.useProgram(finish);gl.uniform1i(finishLoc.castSurface,4);
     gl.uniform1f(finishLoc.density,ratio);
     gl.uniform1f(finishLoc.depthSpan,148*landing.items[0][2]/.978);gl.uniform1i(finishLoc.black,night);
     gl.uniform1i(finishLoc.fibre,12);
     gl.uniform2f(finishLoc.sheet,width,height);
     gl.uniform1f(finishLoc.radius,inkRadius);
     const box=night?(inkRadius+2*Math.min(122,Math.max(23,inkRadius*.33))+4)*ratio:Infinity;
     const x0=Math.max(0,Math.floor(minX/mw*surface.width)-42,Math.floor(surface.width-box));
     const y0=Math.max(0,Math.floor((1-maxY/mh)*surface.height)-42,Math.floor(surface.height-box));
     const x1=Math.min(surface.width,Math.ceil(maxX/mw*surface.width)+42);
     const y1=Math.min(surface.height,Math.ceil((1-minY/mh)*surface.height)+42);
     gl.enable(gl.SCISSOR_TEST);gl.scissor(x0,y0,x1-x0,y1-y0);
     gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.SCISSOR_TEST);
     gl.enable(gl.DEPTH_TEST);
   }
   const modelFB=gl.createFramebuffer(),lightFB=gl.createFramebuffer();
   const half=!!gl.getExtension('EXT_color_buffer_float');
   let sw,sh,step,origins,night,hasPaper;
   function target(fb,tex,kind){
     gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
     gl.framebufferTexture2D(gl.FRAMEBUFFER,kind,gl.TEXTURE_2D,tex,0);
     if(kind===gl.DEPTH_ATTACHMENT){
       gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
     }
     if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)
       throw Error('Unable to allocate the relief render target');
     gl.bindFramebuffer(gl.FRAMEBUFFER,null);
   }
   function patches(){
     // The lattice moves with the paper. Resampling a viewport-fixed grid
     // on every scroll would make narrow ridges crawl between vertices.
     const span=step*cells,offset=night?0:scrollY%span;
     const x0=Math.floor(minX/mw*width/span),x1=Math.ceil(maxX/mw*width/span);
     const y0=Math.floor((minY/mh*height+offset)/span),y1=Math.ceil((maxY/mh*height+offset)/span);
     let count=0;
     for(let j=y0;j<y1;j++){
       const y=j*span-offset;
       const v0=Math.max(0,Math.floor(y/height*mh)-1),v1=Math.min(mh,Math.ceil((y+span)/height*mh)+1);
       for(let i=x0;i<x1;i++){
         const x=i*span;
         const u0=Math.max(0,Math.floor(x/width*mw)-1),u1=Math.min(mw,Math.ceil((x+span)/width*mw)+1);
         let touched=false;
         for(let v=v0;v<v1&&!touched;v++){
           for(let k=v*mw+u0;k<v*mw+u1;k++)if(mask[k]){touched=true;break}
         }
         if(touched){origins[2*count]=x;origins[2*count+1]=y;count++}
       }
     }
     gl.bindBuffer(gl.ARRAY_BUFFER,instance);
     if(count)gl.bufferSubData(gl.ARRAY_BUFFER,0,origins,0,count*2);
     return count;
   }
   function scene(p,uniform,eye){
     gl.useProgram(p);
     gl.uniform1i(uniform.reliefField,2);
     gl.uniform2f(uniform.size,width,height);
     gl.uniform3fv(uniform.eye,eye);
     gl.uniform1f(uniform.pitch,step);
   }
   function renderMesh(){
     const count=hasPaper?patches():0,unit=Math.min(height,width);
     // Follow the moving hand with a high, broad key. Offset it from the
     // advancing edge so relief is visible even directly under a fingertip.
     // A large softbox slightly ahead of the hand. Grazing light
     // crosses the cast as the pointer changes direction.
     const ax=night?0:clamp((last.x-lightX)/unit,-.22,.22),ay=night?0:clamp((last.y-lightY)/unit,-.22,.22);
     const source=[lightX+unit*(ax*.24-.223),lightY+unit*(ay*.21-.268),landing?Math.max(unit*.24+65,landing.items[0][2]*239):unit*.205+62];
     const focus=[width*.5+(lightX-width*.5)*.58,height*.5+(lightY-height*.5)*.51,Math.max(width,height)*2.6];
     const sculpt=landing&&{...landing,rangeZ:Math.max(195,landing.items[0][2]*395),wind:[sandX,sandY],size:[width,height],light:source,view:focus,dark:night};
     gl.disable(gl.BLEND);gl.disable(gl.SCISSOR_TEST);
     gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LESS);
     gl.bindVertexArray(mesh);
     // Depth-only light pass. The shadow caster and the visible relief use
     // the very same positions and indices each frame.
     gl.bindFramebuffer(gl.FRAMEBUFFER,lightFB);
     gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,field);
     gl.viewport(0,0,sw,sh);gl.clear(gl.DEPTH_BUFFER_BIT);
     scene(cast,lamp,source);
     if(count&&!sculpt)gl.drawElementsInstanced(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0,count);
     if(sculpt)carvings.draw(true,sculpt);
     gl.bindVertexArray(mesh);
     // Render the relief through a second perspective camera.
     gl.bindFramebuffer(gl.FRAMEBUFFER,sculpt?reliefFB:null);
     gl.viewport(0,0,surface.width,surface.height);
     gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);

     gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,depth);
     if(sculpt){carvings.draw(false,sculpt);finishCast()}
     if(!count){gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);return}
     // Keep self-occlusion within each material, then feather the incoming
     // paper over the solid dune. Never compare two unrelated depth fields.
     if(sculpt){
       // A separate shadow pass prevents the disappearing desert from
       // throwing a hard-edged shadow across the incoming skyline.
       gl.bindFramebuffer(gl.FRAMEBUFFER,lightFB);
       gl.viewport(0,0,sw,sh);gl.clear(gl.DEPTH_BUFFER_BIT);
       gl.bindVertexArray(mesh);scene(cast,lamp,source);
       gl.drawElementsInstanced(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0,count);
       gl.bindFramebuffer(gl.FRAMEBUFFER,null);
       gl.viewport(0,0,surface.width,surface.height);
       gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.BLEND);
       gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
     }
     gl.bindVertexArray(mesh);scene(paper,camera,focus);
     gl.uniform1i(camera.shadowMap,3);gl.uniform1i(camera.dark,night);
     gl.uniform3fv(camera.light,source);
     if(count)gl.drawElementsInstanced(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0,count);
     gl.disable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
     gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);
   }
   return {
     resize(){
       // Preserve detail on small screens and cap the cost on 4K displays.
       const scale=Math.min(1.4,Math.sqrt((touchScreen.matches?820000:2250000)/(width*height)));
       sw=Math.round(width*scale);sh=Math.round(height*scale);
       step=Math.max(2,Math.ceil(Math.sqrt(width*height/430000)*2)*.5);
       const span=cells*step;
       origins=new Float32Array(2*(Math.ceil(width/span)+2)*(Math.ceil(height/span)+2));
       gl.bindBuffer(gl.ARRAY_BUFFER,instance);
       gl.bufferData(gl.ARRAY_BUFFER,origins.byteLength,gl.DYNAMIC_DRAW);
       gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,ink);
       gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,mw,mh,0,gl.RED,gl.UNSIGNED_BYTE,null);
       gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,field);
       gl.texImage2D(gl.TEXTURE_2D,0,half?gl.RGBA16F:gl.RGBA8,surface.width,surface.height,0,gl.RGBA,half?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);
       target(modelFB,field,gl.COLOR_ATTACHMENT0);
       gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,depth);
       gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,sw,sh,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
       target(lightFB,depth,gl.DEPTH_ATTACHMENT);allocateCast();
     },
     begin(dark){
       night=dark;landing=null;hasPaper=false;
       gl.useProgram(program);gl.bindFramebuffer(gl.FRAMEBUFFER,modelFB);
       gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);
       gl.disable(gl.SCISSOR_TEST);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.SCISSOR_TEST);
       gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,ink);
       gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,mw,mh,gl.RED,gl.UNSIGNED_BYTE,mask);
     },
     panel({sheet,tile,uv,y0,y1,span,portrait,left,fraction,top,bottom}){
       if(sheet===0){
         landing=place({y0,span,bottom});
         return;
       }
       hasPaper=true;upload(sheet);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,textures[sheet]);
       gl.bindFramebuffer(gl.FRAMEBUFFER,modelFB);
       gl.uniform2f(loc.layoutX,left,fraction);
       gl.uniform4fv(loc.tile,tile);gl.uniform4fv(loc.fit,uv);
       gl.uniform4f(loc.region,y0/height,span/height,top,bottom);
       const worldScale=span/(uv[3]*images[sheet].naturalHeight*tile[3]);
       gl.uniform1f(loc.depthScale,clamp(worldScale,.47,1.72)*(sheet?1.15:1.72));
       gl.uniform1i(loc.portrait,portrait);
       const x0=Math.floor(minX/mw*surface.width),x1=Math.ceil(maxX/mw*surface.width);
       const t=Math.floor(Math.max(minY/mh,y0/height)*surface.height);
       const b=Math.ceil(Math.min(maxY/mh,y1/height)*surface.height);
       gl.scissor(x0,surface.height-b,x1-x0,b-t);gl.drawArrays(gl.TRIANGLES,0,3);
     },
     soak:finishCast,
     end:renderMesh
   };
 }
 // The same path, time envelope and section boundaries also work without WebGL.
 function cpu(){
   const ctx=surface.getContext('2d'),alpha=document.createElement('canvas');
   const ac=alpha.getContext('2d'),layer=document.createElement('canvas');
   const lc=layer.getContext('2d');let pixels,dark;
   return {
     resize(){
       alpha.width=mw;alpha.height=mh;pixels=ac.createImageData(mw,mh);
       layer.width=surface.width;layer.height=surface.height;
       lc.setTransform(surface.width/width,0,0,surface.height/height,0,0);
     },
     begin(night){
       dark=night;
       ctx.clearRect(0,0,surface.width,surface.height);
       ctx.globalCompositeOperation='lighter';
     },
     panel({image,tile,uv,y0,span,portrait,left,fraction,top,bottom}){
       const w=image.naturalWidth,h=image.naturalHeight;
       const x=tile[0]*w,y=tile[1]*h;
       const tw=tile[2]*w,th=tile[3]*h;
       lc.globalCompositeOperation='source-over';
       lc.clearRect(0,0,width,height);
       lc.filter=dark?'grayscale(1) brightness(.18)':'grayscale(1) brightness(1.035)';
       if(!portrait){
         lc.drawImage(image,x+tw*uv[0],y+th*uv[1],tw*uv[2],th*uv[3],left*width,y0,width*fraction,span);
       }else{
         for(let j=0;j<2;j++)lc.drawImage(image,x+tw*(1-uv[2])*(j?.225:.755),y+th*j*.5,tw*uv[2],th*.5,0,y0+span*j*.5,width,span*.5);
       }
       lc.filter='none';
       const glow=lc.createRadialGradient(lightX,lightY,0,lightX,lightY,height*.44);
       glow.addColorStop(0,'rgba(255,255,255,.29)');glow.addColorStop(1,'rgba(255,255,255,0)');
       lc.globalCompositeOperation='soft-light';lc.fillStyle=glow;lc.fillRect(0,0,width,height);
       pixels.data.fill(0);
       for(let col=minX;col<maxX;col++){
         const f=(col+.5)/mw,u=(f-left)/fraction;
         const mid=.5+.095*Math.sin(f*5.8-.94)+.038*Math.sin(f*13.3);
         const side=fraction<1?ease((left?u:1-u)/.235):1;
         for(let j=minY;j<maxY;j++){
           const k=j*mw+col;
           if(!mask[k])continue;
           const p=((j+.5)*height/mh-y0)/span;
           if(p<=0||p>=1)continue;
           const enter=top?ease((p/top-mid+.36)/.72):1;
           const exit=bottom?ease(((1-p)/bottom+mid-.64)/.72):1;
           const gain=side*enter*exit*(portrait?ease(Math.abs(p-.5)/.075):1);
           pixels.data[k*4+3]=mask[k]*gain*(tile[2]<.9?.71:1);
         }
       }
       ac.putImageData(pixels,0,0);
       lc.globalCompositeOperation='destination-in';lc.drawImage(alpha,0,0,width,height);
       ctx.drawImage(layer,0,0);
     },end(){}
   };
 }
 // Menu and paper share the same shadow map. Between changes of light we
 // only composite the cached cast, even while the ink is spreading.
 const button=document.querySelector('#menu');
 let inkFrame=0,inkRadius=0,inkStart=0,origin=0,destination=0,travel=0;
 let menuOpen=false,preview=false,dirty=true,aimX=.43,aimY=.17;
 let lampX=.43,lampY=.17,prior=0;
 const wakeInk=()=>{if(!inkFrame&&!document.hidden)inkFrame=requestAnimationFrame(flow)};
 function retarget(){
   const diag=Math.hypot(width,height);
   const corner=Math.max(183,Math.min(340,diag*.179));
   const goal=menuOpen?diag+210:preview?corner:0;
   if(goal===destination&&inkRadius===goal&&!dirty)return;
   if(goal&&!stage.classList.contains('inking')){
     clear();dirty=true;stage.classList.add('inking');
     lampX=aimX=.43;lampY=aimY=.17;prior=0;
   }
   origin=inkRadius;destination=goal;inkStart=performance.now();
   travel=(goal>corner||origin>corner?725:520)*Math.min(1,.48+Math.abs(goal-origin)/Math.max(1,goal,origin));
   wakeInk();
 }
 function flow(time){
   inkFrame=0;
   const dt=travel?clamp((time-inkStart)/travel):1;
   const u=destination>origin?1-Math.pow(1-dt,2.35):ease(dt);
   inkRadius=dt===1?destination:origin+(destination-origin)*u;
   if(!inkRadius&&!destination){
     stage.classList.remove('inking','substitute');
     stage.style.removeProperty('--reach');stage.style.visibility='hidden';
     clear();return;
   }
   if(document.hidden)return;
   if(loaded&&renderer?.soak){
     stage.classList.remove('substitute');
     const follow=1-Math.exp(-Math.min(100,Math.max(12,time-prior))/114);
     prior=time;
     if(menuOpen&&dt===1&&Math.abs(lampX-aimX)+Math.abs(lampY-aimY)>.004){
       lampX+=follow*(aimX-lampX);lampY+=follow*(aimY-lampY);dirty=true;wakeInk();
     }
     if(dirty){
       lightX=width*lampX;lightY=height*lampY;
       mask.fill(255);minX=minY=0;maxX=mw;maxY=mh;
       renderer.begin(true);
       renderer.panel({sheet:0,y0:0,span:height,bottom:0});
       renderer.end();dirty=false;
     }else renderer.soak();
   }else{
     stage.classList.add('substitute');
     stage.style.setProperty('--reach',inkRadius+'px');
   }
   stage.style.visibility='visible';
   if(dt<1)wakeInk();
 }
 function refreshInk(){
   if(!menuOpen&&!preview&&!inkRadius)return;
   dirty=true;retarget();
 }
 window.menuInk=open=>{
   menuOpen=open;preview=false;quiet();
   retarget();
 };
 function previewInk(e){
   if(!e.isPrimary||menuOpen)return;
   pausePass();preview=true;retarget();
 }
 button.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')previewInk(e)});
 button.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')previewInk(e)},{passive:true});
 function closePreview(){
   if(!preview)return;
   preview=false;retarget();quiet();
 }
 button.addEventListener('pointerleave',closePreview);
 button.addEventListener('pointercancel',closePreview);
 function moveLamp(e){
   if(!e.isPrimary||!menuOpen||inkRadius!==destination)return;
   aimX=.20+.58*e.clientX/width;aimY=.08+.56*e.clientY/height;
   wakeInk();
 }
 addEventListener('pointermove',moveLamp,{passive:true});
 addEventListener('pointerdown',moveLamp,{passive:true});
 document.addEventListener('visibilitychange',()=>{
   if(!document.hidden)refreshInk();
   else if(inkFrame){cancelAnimationFrame(inkFrame);inkFrame=0}
 });

 window.plasterReady.then(()=>{if(menuOpen||preview)refreshInk()});

 // An occasional stroke follows one cut in the plaster. Use page coordinates
 // and the same depth envelope as a hand gesture, never a synthetic pointer.
 let timer=0,pass=0,previous=-1,penultimate=-1,held=false;
 const between=(lo,hi)=>lo+(hi-lo)*Math.random();
 // The work index moves a full spread for every line. Keep the side
 // impressions in visual row coordinates so the plaster never flashes
 // through several motifs in one flick. They don't write to the pen mask.
 const margins=[0,1].map(side=>{
   const canvas=document.createElement('canvas');
   canvas.setAttribute('aria-hidden','true');
   canvas.className='work-impression';
   canvas.style.cssText='position:fixed;pointer-events:none;z-index:-2;opacity:0;'+
     (side?'right':'left')+':0;mask-size:100% 400%;mask-repeat:no-repeat;'+
     'mask-image:linear-gradient(transparent 10%,black 38%,black 62%,transparent 90%)';
   stage.before(canvas);
   return {canvas,side,start:0};
 });
 let marginFrame=0,marginGain=0,marginRow=0,marginId,marginNext=0,marginSide=0;
 function stopMargins(){
   cancelAnimationFrame(marginFrame);
   marginFrame=marginGain=marginNext=0;
   for(const a of margins){a.start=0;a.canvas.style.opacity='0'}
 }
 function impression(a,now){
   const id=symbols[marginId],im=images[Math.ceil(id/4)];
   if(!id||!im?.naturalWidth)return;
   const {canvas,side}=a,phone=width<=700;
   const w=Math.min(width*(phone ? .195 : .247),height*.46);
   const h=Math.min(height*.66,w*between(phone?2.35:1.45,phone?3.4:2.25));
   const density=Math.min(1.55,devicePixelRatio,544/h);
   const W=canvas.width=Math.ceil(w*density),H=canvas.height=Math.ceil(h*density);
   const c=canvas.getContext('2d');
   // Paint a curved split brush just once. Reuse the resulting small
   // matte through both the wet edge and the trailing evaporation.
   const phase=between(0,6.28),slope=between(-.53,.53),arc=between(-.24,.24);
   const centre=between(.39,.61),weight=between(.3,.49);
   for(let i=0;i<=54;i++){
     const t=i/54,pressure=Math.sin(t*Math.PI);
     const x=W*(centre+(t-.5)*slope+pressure*arc+.032*Math.sin(8*t+phase));
     const y=H*(.105+.79*t);
     const r=W*weight*(.12+.88*pressure**.66)*(1+.065*Math.sin(21*t+phase));
     const wash=c.createRadialGradient(x,y,0,x,y,r);
     wash.addColorStop(0,'rgba(0,0,0,.32)');wash.addColorStop(.56,'rgba(0,0,0,.083)');
     wash.addColorStop(1,'transparent');c.fillStyle=wash;c.fillRect(x-r,y-r,r*2,r*2);
     c.fillStyle='rgba(0,0,0,.12)';
     for(let k=0;k<4;k++){
       c.beginPath();c.ellipse(x+(k%2?1:-1)*r*(.66+.075*k),y,r*.041,r*.18,0,0,Math.PI*2);c.fill();
     }
   }
   c.globalCompositeOperation='destination-in';
   const feather=c.createLinearGradient(0,0,W,0);
   feather.addColorStop(0,'transparent');feather.addColorStop(.27,'black');
   feather.addColorStop(.73,'black');feather.addColorStop(1,'transparent');
   c.fillStyle=feather;c.fillRect(0,0,W,H);
   const tips=c.createLinearGradient(0,0,0,H);
   tips.addColorStop(0,'transparent');tips.addColorStop(.16,'black');
   tips.addColorStop(.84,'black');tips.addColorStop(1,'transparent');
   c.fillStyle=tips;c.fillRect(0,0,W,H);
   const [u,v,tw,th]=reliefTiles[id-1];
   const sw=tw*im.naturalWidth,sh=th*im.naturalHeight;
   const crop=between(.62,.96)*Math.min(sh,sw*H/W),cw=crop*W/H;
   c.globalCompositeOperation='source-in';
   c.drawImage(im,u*im.naturalWidth+(sw-cw)*between(.04,.96),v*im.naturalHeight+
     (sh-crop)*Math.random(),cw,crop,0,0,W,H);
   canvas.style.width=w+'px';canvas.style.height=h+'px';
   canvas.style.top=((height-h)*between(.09,.91))+'px';
   a.start=now;a.row=marginRow;a.duration=between(2850,3620);
   a.direction=Math.random()<.5?1:-1;
   a.gain=between(.7,.94)*(phone ? .73 : 1);
 }
 function breathe(now){
   marginFrame=0;
   if(!marginGain||document.hidden)return;
   if(now>=marginNext){
     const a=margins[marginSide];
     if(!a.start||now-a.start>=a.duration)impression(a,now);
     marginSide=1-marginSide;
     marginNext=Math.max(now+between(1610,2290),margins[marginSide].start?(margins[marginSide].start+margins[marginSide].duration):0);
   }
   const hidden=menuOpen||preview||stage.classList.contains('inking')||document.body.matches('.open,.modal,.in-cinema');
   for(const a of margins){
     if(!a.start)continue;
     const t=clamp((now-a.start)/a.duration);
     const {style}=a.canvas;
     const opacity=ease(t/.31)*(1-ease((t-.54)/.46));
     style.opacity=hidden?'0':(marginGain*a.gain*opacity).toFixed(3);
     const progress=.38*t+.62*ease(t);
     style.maskPosition='50% '+(50+a.direction*(.5-progress)*96).toFixed(2)+'%';
     const travel=height*(.044*Math.tanh((a.row-marginRow)*.36)+.022*a.direction*(t-.5));
     style.transform='translate3d(0,'+travel.toFixed(2)+'px,0)';
     if(t===1)a.start=0;
   }
   marginFrame=requestAnimationFrame(breathe);
 }
 window.workMargins=(id,row,gain)=>{
   if(gain<=0){if(marginGain){stopMargins();quiet()}return}
   if(!marginGain){
     pausePass();marginSide=Math.random()<.5?1:0;
     marginNext=performance.now()+between(45,230);
   }
   if(id)marginId=id;
   marginGain=clamp(gain);marginRow=row;
   if(!marginFrame)marginFrame=requestAnimationFrame(breathe);
 };
 function pausePass(){
   clearTimeout(timer);timer=0;
   if(pass)cancelAnimationFrame(pass);
   pass=0;
   // Let the trace evaporate without joining it to a real gesture.
   if(last?.ambient){
     last.t=-Infinity;
     const now=performance.now();
     for(const s of samples)if(s.ambient&&!s.release)s.release=now;
   }
 }
 function planPass(ms){
   pausePass();
   if(!document.hidden&&!held)timer=setTimeout(startPass,ms);
 }
 // Uniform pauses between the end of a stroke and the next downstroke.
 const gap=()=>between(2250,4750);
 const detailMaps=new Map();
 function reliefDetail(id,{image,tile}){
   if(detailMaps.has(id))return detailMaps.get(id);
   // Cache only a thumbnail of each actual plaster relief. Prefer a crease
   // or ridge over smooth paper, without reading back the WebGL framebuffer.
   const n=48,c=document.createElement('canvas');c.width=c.height=n;
   const ctx=c.getContext('2d');
   ctx.drawImage(image,tile[0]*image.naturalWidth,tile[1]*image.naturalHeight,
     tile[2]*image.naturalWidth,tile[3]*image.naturalHeight,0,0,n,n);
   let score=()=>1;
   try{
     const pixels=ctx.getImageData(0,0,n,n).data;
     score=(u,v)=>{
       const i=4*(clamp(Math.floor(v*n),1,n-2)*n+clamp(Math.floor(u*n),1,n-2))+1;
       return 1+Math.min(5,(Math.abs(pixels[i-4]-pixels[i+4])+
         Math.abs(pixels[i-n*4]-pixels[i+n*4]))*.16);
     };
   }catch{} // A local file preview may disallow canvas readback.
   detailMaps.set(id,score);return score;
 }
 let lastPaper=null;
 function paperPath(){
   const pad=Math.min(height*.11,88);
   let best=null;
   for(const panel of panels){
     const {a,b,id,inset=0,outset=0}=panel;
     const top=Math.max(pad,a-scrollY),bottom=Math.min(height-pad,b-scrollY);
     if(bottom-top<height*.13)continue;
     const span=b-a+inset+outset,fit=fitPanel(panel,span);
     if(!fit)continue;
     const {left,fraction,uv}=fit;
     const score=id?reliefDetail(id,fit):()=>1;
     const start=width*(left+fraction*(panel.side>0?.38:.07));
     const end=width*(left+fraction*(panel.side<0?.62:.93));
     // Only sample on a new stroke, never on scroll or during the sweep.
     for(let i=0;i<24;i++){
       const x=start+(end-start)*(i%6+Math.random())/6;
       const y=top+(bottom-top)*(Math.floor(i/6)+Math.random())/4;
       const hit=document.elementFromPoint(x,y);
       if(!hit||hit.closest('img,video,canvas,.film-card,.peek,.cover,.montage,.lead button,.gallery button,.film-transport'))continue;
       const u=(x/width-left)/fraction,v=(y+scrollY-a+inset)/span;
       const ridge=score(uv[0]+u*uv[2],uv[1]+v*uv[3]);
       const spacing=lastPaper?clamp(Math.hypot(x-lastPaper.x,y+scrollY-lastPaper.y)/Math.min(width,height)*2.8,.12,1):1;
       const rank=ridge*spacing*between(.32,1)*Math.sqrt(bottom-top);
       if(!best||rank>best.rank)best={rank,x,y,start,end,top,bottom};
     }
   }
   if(!best)return null;
   const {x,y,start,end,top,bottom}=best;
   lastPaper={x,y:y+scrollY};
   const length=Math.min(width,height)*between(.17,.31);
   const angle=between(0,Math.PI*2),curve=length*between(-.62,.62);
   const co=Math.cos(angle),si=Math.sin(angle);
   return [-1,-.36,.36,1].map((t,i)=>{
     const offset=i===1?curve:i===2?-curve*.84:0;
     return [clamp(x+t*length*co-offset*si,start,end),
             clamp(y+t*length*si+offset*co,top,bottom)];
   });
 }
 function castPath(panel){
   const h=panel.b-panel.a,portrait=width/h<.92;
   // Cubic paths in the local coordinates of the actual cast.
   const {items}=placement(h);
   const paths=[
     [1,[-118,-20],[46,-33],[83,-197],[234,-242]],
     [0,[-188,-70],[-253,-240],[-66,-323],[19,-185]],
     [1,[-285,266],[-204,213],[-90,164],[-35,19]],
     [0,[-205,-106],[-162,29],[13,-8],[83,175]],
     [2,[-241,226],[-79,176],[100,70],[353,159]],
     [1,[-39,72],[35,42],[131,-126],[127,-216]],
     [0,[-146,-244],[-34,-305],[54,-115],[-78,-39]],
     [2,[-430,205],[-350,163],[-174,278],[-14,173]]
   ];
   // Keep the opening stroke on a figure and skip wide dune sweeps on phones.
   const options=paths.map((_,i)=>i).filter(i=>i!==previous&&i!==penultimate&&
     (paths[i][0]!==2||(!portrait&&previous>=0)));
   const pick=options[Math.floor(Math.random()*options.length)];
   penultimate=previous;previous=pick;
   const [part,...points]=paths[pick], [ox,oy,s]=items[part];
   if(Math.random()<.5)points.reverse();
   return points.map(([x,y],i)=>{
     const spread=i===1||i===2?58:26;
     return [ox+s*(x+between(-spread,spread)),oy+s*(y+between(-spread,spread))-scrollY];
   });
 }
 function blocked(){
   return document.hidden||held||menuOpen||preview||document.body.matches('.open,.modal');
 }
 function startPass(){
   timer=0;
   if(blocked()||marginGain)return;
   if(!loaded||stage.classList.contains('inking')||document.getElementById('load')){
     planPass(700);return;
   }
   const panel=panels[0],hero=panel?.hero&&scrollY<height*.16;
   const pts=hero?castPath(panel):paperPath();
   if(!pts){planPass(gap());return}
   const s=hero?placement(panel.b-panel.a).items[0][2]:Math.min(width,height)/800;
   const angle=Math.atan2(pts[3][1]-pts[0][1],pts[3][0]-pts[0][0]);
   const phase=between(0,2*Math.PI),pressure=hero?between(.79,1):between(.72,.92);
   const from=between(0,.13),to=between(.86,1),tempo=between(.38,.82);
   const taper=between(.65,1.48),bias=between(-.26,.26),bend=s*between(4,13);
   // A new, slightly split, tapered brush for each pass. Keep it fixed
   // through the stroke so its dry edges cannot shimmer from frame to frame.
   const stamp=Math.ceil(brushes[0].stamp*(hero?between(.85,1.23):between(.75,1.02))),stride=2*stamp+1;
   const aspect=between(1.18,1.59),grain=between(.65,1.42);
   const kernel=new Uint8Array(stride*stride),co=Math.cos(angle),si=Math.sin(angle);
   for(let j=-stamp;j<=stamp;j++)for(let i=-stamp;i<=stamp;i++){
     const u=(i*co+j*si)/stamp,v=(j*co-i*si)/stamp;
     const t=v+.042*Math.sin(5.1*u+phase)+.027*Math.sin(9*u+19*v);
     const dry=.058*Math.sin(26*t+phase+1.5*u)+.022*Math.sin(74*t-3*u);
     const r=Math.hypot(u,aspect*t)*(1.+grain*dry+.063*Math.sin(7*v-8*u+phase));
     kernel[(j+stamp)*stride+i+stamp]=Math.round(255*(1-press((r-.088)/.851)));
   }
   const brush=brushes[3]={stamp,stride,kernel};
   const duration=between(1010,1850),start=performance.now();
   function sweep(now){
     if(brushes[3]!==brush||blocked())return quiet();
     const u=clamp((now-start)/duration);
     const t=from+(to-from)*(u+tempo*(ease(u)-u)),r=1-t;
     const at=i=>r*r*r*pts[0][i]+3*r*r*t*pts[1][i]+3*r*t*t*pts[2][i]+t*t*t*pts[3][i];
     // Sample the same continuous curve at any frame rate.
     const envelope=Math.sin(Math.PI*(u+bias*u*(1-u)))**taper;
     const drift=bend*envelope*(Math.sin(8*t+phase)+.23*Math.sin(17*t+phase));
     const amplitude=pressure*(.29+.71*envelope)*(.96+.04*Math.sin(13*u+phase));
     record(at(0)-si*drift,at(1)+co*drift,3,amplitude);
     if(u<1)pass=requestAnimationFrame(sweep);
     else{pass=0;timer=setTimeout(startPass,gap())}
   }
   pass=requestAnimationFrame(sweep);
 }
 function quiet(){
   if(blocked()||marginGain)pausePass();
   else planPass(gap());
 }
 addEventListener('pointerdown',()=>{held=true;pausePass()},{passive:true,capture:true});
 for(const type of ['pointerup','pointercancel','blur'])addEventListener(type,()=>{held=false;quiet()},{passive:true});
 for(const type of ['pointermove','scroll','keydown','wheel'])addEventListener(type,quiet,{passive:true});
 document.addEventListener('visibilitychange',()=>{held=false;quiet();if(!document.hidden&&marginGain&&!marginFrame)marginFrame=requestAnimationFrame(breathe)});
 // The viewer removes body.modal in its own close handler. A microtask
 // from the capture phase can still run before that handler in Safari/Chrome.
 document.getElementById('viewer').addEventListener('close',()=>requestAnimationFrame(quiet));
 addEventListener('pageshow',e=>{if(e.persisted)quiet()});


 function fallback(){
   loaded=true;const replacement=document.createElement('canvas');surface.replaceWith(replacement);
   surface=replacement;renderer=cpu();stage.dataset.render='canvas';resize();
 }
 try{
   const gl=surface.getContext('webgl2',{alpha:true,antialias:false,depth:true,powerPreference:'low-power'});
   renderer=gl?gpu(gl):cpu();
   stage.dataset.render=gl?'sculpture':'canvas';
   if(gl)surface.addEventListener('webglcontextlost',fallback,{once:true});
 }catch(error){console.warn('Using canvas relief',error);fallback()}
 window.castsReady.then(ok=>{
   if(!ok&&stage.dataset.render==='sculpture')fallback();
   loaded=true;
   stage.dataset.quality=typeof sculptures==='undefined'?'fallback':sculptures[0][1]<600?'light':'full';
 });
 resize();
 new ResizeObserver(scheduleLayout).observe(page);
 // On mechanical wheels, render only after this frame's scroll integrator.
 window.syncReliefFrame=()=>{if(raf){cancelAnimationFrame(raf);raf=requestAnimationFrame(draw)}};
 window.reliefPageChanged=()=>{stopMargins();gesture=null;lastPaper=null;planPass(between(1750,2710));if(!stage.classList.contains('inking'))clear();scheduleLayout()};
 let resizeTimer;
 addEventListener('resize',()=>{
   quiet();clearTimeout(resizeTimer);
   // Mobile browser bars slide in and out during a swipe. Keep the gesture
   // intact and avoid repeatedly reallocating the drawing buffer.
   if(width===innerWidth&&Math.abs(innerHeight-height)<150&&matchMedia('(pointer:coarse)').matches){
     resizeTimer=setTimeout(()=>{if(height!==innerHeight)resize()},280);
   }else resize();
 },{passive:true});
 const clearPress=()=>{gesture=null};
 const paper=e=>e.target instanceof Element&&e.target.closest('.hero')&&
   !e.target.closest('a,button,input,dialog')&&!document.body.matches('.open,.modal');
 addEventListener('pointermove',e=>{
   if(gesture?.id===e.pointerId&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>9)gesture.moved=true;
   // One stream for the pen, mouse and fingertip. The browser cancels it
   // when a vertical pan or pinch takes over.
   if(e.pointerType==='touch'&&gesture?.id!==e.pointerId)return;

   const pressed=gesture&&!gesture.touch&&e.buttons===1&&paper(e);
   record(e.clientX,e.clientY,pressed?1:0);
 },{passive:true});
 addEventListener('pointerdown',e=>{
   clearPress();
   if(!e.isPrimary||e.button!==0||e.target.closest('input,dialog,#menu,#films-link,#all,#back,#sound,.down,.mark'))return;
   const touch=e.pointerType==='touch';
   if(touch||paper(e)){
     gesture={x:e.clientX,y:e.clientY,id:e.pointerId,time:performance.now(),offset:scrollY,touch};
     record(e.clientX,e.clientY);
   }
 },{passive:true});
 addEventListener('pointerup',e=>{
   const g=gesture;clearPress();
   if(!g||g.id!==e.pointerId||g.moved||!paper(e)||Math.abs(scrollY-g.offset)>6||
      Math.hypot(e.clientX-g.x,e.clientY-g.y)>9||performance.now()-g.time>480)return;
   record(g.x,g.y,2);
 },{passive:true});
 for(const ev of ['pointercancel','blur','pagehide'])addEventListener(ev,clearPress);
 document.addEventListener('visibilitychange',()=>{if(!menuOpen)clear()});

})();
