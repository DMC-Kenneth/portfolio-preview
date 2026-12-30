// Each sample belongs to a point on the page, independent of the viewport.
// The paper itself is CSS. The drawing surface is transparent at rest.
(() => {
 const stage=document.querySelector('#relief'), page=document.querySelector('#page');
 let surface=stage.querySelector('canvas');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const symbols={
   home:0,maserati:1,oops:2,piaget:3,zentral:4,amoeba:5,durex:6,'jab-m':7,
   run2gather:8,evolution:9,wynn:10,ankh:11,barcode:12,thisisda:13,archive:14,
   camera:15,hongkong:16,about:15,approach:14,services:15,awards:8,
   clients:16,projects:14,contact:16
 };
 const images=reliefSheets.map(url=>{const im=new Image();im.src=url;return im});
 const land=new Image();
 land.src=duneMap;
 const ground=land.decode().then(()=>true,()=>false);
 window.plasterReady=Promise.all([images[0].decode().catch(()=>{}),ground]);
 const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
 function ease(t){t=clamp(t);return t*t*(3-2*t)}
 const charcoal=document.documentElement.dataset.theme==='black';
 const coarse=matchMedia('(pointer:coarse)');
 const ttl=3220;
 let pressed=false,lightVelocityX=0,lightVelocityY=0;
 let lightX=0,lightY=0,frameTime=0;
 let panels=[],samples=[],last=null,raf=0,measureFrame=0,cleared=true;
 let width,height,ratio,mw,mh,mask,stamp,kernel,renderer;
 let minX,minY,maxX,maxY;
 // Project sections are measured on navigation, font load and layout changes,
 // never once per scroll event. A long gallery has its own sequence of panels.
 function layout(){
   measureFrame=0;
   const sections=Array.from(page.children);
   const entries=sections.flatMap(el=>{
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
     a.outset=b.inset=Math.min(height*.231,(a.b-a.a)*.264,(b.b-b.a)*.264);
   }
 }
 function scheduleLayout(){if(!measureFrame)measureFrame=requestAnimationFrame(layout)}
 function clear(){
   samples=[];last=null;frameTime=0;lightVelocityX=lightVelocityY=0;
   if(raf)cancelAnimationFrame(raf);
   raf=0;cleared=true;
   stage.style.visibility='hidden';
 }
 function resize(preserve=false){
   if(!preserve)clear();
   width=innerWidth;height=innerHeight;
   ratio=Math.min(1.65,devicePixelRatio,Math.sqrt(2350000/(width*height)));
   surface.width=Math.round(width*ratio);surface.height=Math.round(height*ratio);
   const cell=Math.max(3.5,width/430);
   mw=Math.ceil(width/cell);mh=Math.ceil(height/cell);
   mask=new Uint8Array(mw*mh);
   const radius=clamp(Math.min(height,width)*(coarse.matches?.41:.292),140,336);
   stamp=Math.ceil(radius/cell);
   const side=stamp*2+1;
   kernel=new Uint8Array(side*side);
   for(let y=-stamp;y<=stamp;y++)for(let x=-stamp;x<=stamp;x++){
     const r=Math.hypot(x,y)/stamp;
     kernel[(y+stamp)*side+x+stamp]=Math.round(255*(1-ease((r-.275)/.725)));
   }
   try{renderer?.resize()}catch(error){
     console.warn('Unable to start WebGL mesh',error);fallback();return
   }
   scheduleLayout();
   if(preserve&&samples.length&&!raf)raf=requestAnimationFrame(draw);
   restMenu();
 }
 function restMenu(){
   if(!document.body.classList.contains('open')||document.hidden||reduced.matches)return;
   const x=width*.42,y=height*.21;
   lightX=x;lightY=y;last={x,y,t:performance.now()-300,offset:scrollY};
   if(!raf)raf=requestAnimationFrame(draw);
 }
 function record(x,y,weight=1){
   if(reduced.matches||document.hidden||document.body.classList.contains('modal'))return;
   const t=performance.now(),offset=scrollY;
   const gap=last?Math.hypot(x-last.x,y-last.y):Infinity;
   if(!last){lightX=x;lightY=y}
   if(gap<2&&last&&t-last.t<52)return;
   const start=last&&t-last.t<115&&gap<width*.83&&Math.abs(offset-last.offset)<height*.23?last:null;
   const length=start?Math.hypot(x-start.x,y+offset-start.y-start.offset):0;
   const steps=start?clamp(Math.ceil(length/12),1,66):1;
   const from=start||{x,y,t,offset};
   for(let i=1;i<=steps;i++){
     const f=i/steps;
     const px=from.x+f*(x-from.x),py=from.y+from.offset+f*(y+offset-from.y-from.offset);
     const prev=samples.at(-1);
     if(!prev||Math.abs(px-prev.x)+Math.abs(py-prev.y)>5||t-prev.t>40)
       samples.push({x:px,y:py,pressure:pressed?1:0,weight,t:from.t+f*(t-from.t)});
   }
   last={x,y,t,offset};
   // Decimate the old part of fast, high-frequency strokes without cutting
   // off their fading tail when the display runs at 120 Hz.
   if(samples.length>330)samples=samples.filter((p,i)=>i>=170||i%2===0);
   if(!raf)raf=requestAnimationFrame(draw);
 }
 // Maximum coverage rather than accumulating opacity: moving slowly and moving
 // quickly have the same depth, with a separate time envelope along the path.
 function paint(now,offset){
   mask.fill(0);minX=mw;maxX=0;minY=mh;maxY=0;
   const stride=stamp*2+1;
   let priorX=-1e5,priorY=-1e5,priorGain=-1;
   for(const p of samples){
     const age=now-p.t;
     // The centre lifts before the skirt. The skirt subsides first.
     const gain=ease(age/(coarse.matches?169:247))*(1-ease((age-590-p.pressure*205)/(ttl-590-p.pressure*205)));
     const edge=ease((age-26)/(coarse.matches?286:384))*(1-ease((age-554-p.pressure*232)/(ttl-753-p.pressure*232)));
     if(gain<.002)continue;
     const cx=Math.round(mw*p.x/width);
     const fy=mh*(p.y-offset)/height,cy=Math.floor(fy),frac=fy-cy;
     if(cy+stamp<0||cy-stamp>=mh)continue;
     if(Math.abs(cx-priorX)+Math.abs(cy-priorY)<4&&Math.abs(gain-priorGain)<.065)continue;
     priorX=cx;priorY=cy;priorGain=gain;
     const left=Math.max(0,cx-stamp),right=Math.min(mw,cx+stamp+1);
     const top=Math.max(0,cy-stamp),bottom=Math.min(mh,cy+stamp+2);
     minX=Math.min(minX,left);minY=Math.min(minY,top);maxX=Math.max(maxX,right);maxY=Math.max(maxY,bottom);
     for(let v=top;v<bottom;v++){
       const row=v-cy+stamp;
       let s=row*stride+left-cx+stamp;
       let k=v*mw+left;
       for(let u=left;u<right;u++,s++,k++){
         const k0=(row<stride?kernel[s]*(1-frac):0)+(row>0?kernel[s-stride]*frac:0);
         const alpha=p.weight*k0*(edge+(gain-edge)*(k0/255))*(1+p.pressure*.19*(1-k0/255));
         if(mask[k]<alpha)mask[k]=alpha;
       }
     }
   }
 }
 function draw(now){
   raf=0;
   while(samples.length&&now-samples[0].t>=ttl)samples.shift();
   const dark=document.body.classList.contains('open');
   if((!samples.length&&!dark)||!last||document.hidden||reduced.matches){clear();return}
   const offset=scrollY;
   // A damped lamp keeps its velocity as the pointer changes direction.
   const dt=Math.min(78,Math.max(1,frameTime?now-frameTime:16));
   const omega=1/62,attenuation=Math.exp(-dt*omega);
   const ax=lightX-last.x,ay=lightY-last.y;
   const bx=lightVelocityX+omega*ax,by=lightVelocityY+omega*ay;
   lightX=last.x+(ax+bx*dt)*attenuation;
   lightY=last.y+(ay+by*dt)*attenuation;
   lightVelocityX=(lightVelocityX-bx*omega*dt)*attenuation;
   lightVelocityY=(lightVelocityY-by*omega*dt)*attenuation;
   frameTime=now;
   paint(now,offset);
   if(dark){
     minX=minY=0;maxX=mw;maxY=mh;
     for(let i=0;i<mask.length;i++)mask[i]=220+mask[i]*.137;
   }
   const layers=dark?[{a:offset,b:offset+height,id:0,hero:true,variant:0}]:panels;
   if(maxX>minX&&maxY>minY){
     renderer.begin(dark);
     for(const panel of layers){
       const {a,b,id,hero,variant,side}=panel;
       const above=panel.inset||0,below=panel.outset||0;
       const y0=a-offset-above,y1=b-offset+below,span=y1-y0;
       if(y1<minY*height/mh||y0>maxY*height/mh)continue;
       const sheet=id===0?0:Math.ceil(id/4);
       const image=images[sheet];
       if(!image?.naturalWidth||(sheet===0&&!land.naturalWidth))continue;
       const tile=id===0?[0,0,1,1]:reliefTiles[id-1];
       const imgRatio=image.naturalWidth*tile[2]/(image.naturalHeight*tile[3]);
       // Centre the subject on exposed paper alongside the alternating photographs.
       const fraction=side?.84:1;
       const panelRatio=width*fraction/span;
       // Two fixed, aspect-correct crops meet on the blank band behind
       // the name. Sliding a crop horizontally with y would shear the shell.
       if(hero&&panelRatio<.92){
         const heroHeight=span-below;
         const birdEnd=y0+heroHeight*.465,tailStart=y0+heroHeight*.302;
         const panelCrop=(start,end,x,y,h,top,bottom)=>{
           if(end<minY*height/mh||start>maxY*height/mh)return;
           const span=end-start,w=width*h/(imgRatio*span);
           const uv=[clamp(x-w/2,0,1-w),y,w,h];
           renderer.panel({sheet,image,tile,uv,y0:start,y1:end,span,left:0,fraction:1,
             top:top/span,bottom:bottom/span});
         };
         const overlap=birdEnd-tailStart;
         // Leave room for the beak and the curved tail on tall screens.
         panelCrop(y0,birdEnd,.702,0,.664,0,overlap);
         panelCrop(tailStart,y1,.255,.126,.874,overlap,2*below);
         continue;
       }
       const sx=Math.min(1,panelRatio/imgRatio),sy=Math.min(1,imgRatio/panelRatio);
       const focus=variant===0?.5:variant===1?.28:.72;
       const focusX=id===16&&width<801?.69:focus;
       const uv=[(1-sx)*focusX,(1-sy)*focus,sx,sy];
       const left=side>0?1-fraction:0;
       renderer.panel({sheet,image,tile,uv,y0,y1,span,left,fraction,top:2*above/span,bottom:2*below/span});
     }
     renderer.end();stage.style.visibility='visible';cleared=false;
   }else if(!cleared){stage.style.visibility='hidden';cleared=true}
   if(!dark||samples.length||Math.hypot(lightX-last.x,lightY-last.y)>.35)
     raf=requestAnimationFrame(draw);
   else frameTime=0;
 }

 function gpu(gl){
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
// Broad forms in the desert panel sit above the fine detail recovered
// from the image. Ellipse axes are expressed in the artwork's own units.
float shell(vec2 p,vec2 centre,vec2 radii,vec2 axis){
 vec2 d=p-centre;
 vec2 a=vec2(dot(d,axis),dot(d,vec2(-axis.y,axis.x)))/radii;
 float f=max(0.,1.-dot(a,a));
 return f*f*(2.-f);
}
float form(vec2 p){
 if(p.x<348.){
   vec2 a=vec2(.854,.52);
   float body=16.2*shell(p,vec2(144.,246.),vec2(85.,38.),a);
   body+=10.4*shell(p,vec2(197.,277.),vec2(40.,26.),a);
   body+=8.*shell(p,vec2(206.,329.),vec2(36.,21.),vec2(.807,.59));
   body+=7.*shell(p,vec2(303.,282.),vec2(33.,14.),vec2(.74,.67));
   body+=6.*shell(p,vec2(63.,180.),vec2(36.,14.),vec2(.51,.86));
   body+=7.4*shell(p,vec2(84.,205.),vec2(31.,18.),a);
   body+=7.*shell(p,vec2(56.,158.),vec2(17.,10.),vec2(.15,.989));
   body+=7.*shell(p,vec2(65.,137.),vec2(18.,12.),vec2(.675,-.738));
   body+=6.7*shell(p,vec2(85.,123.),vec2(18.,11.),vec2(.948,-.32));
   body+=5.8*shell(p,vec2(116.,125.),vec2(18.,11.),vec2(.89,.455));
   body+=4.4*shell(p,vec2(129.,144.),vec2(14.,9.),vec2(.17,.984));
   for(int i=0;i<6;i++){
     float j=float(i);
     body+=4.65*shell(p,vec2(105.+j*14.,219.+j*8.35),vec2(10.,29.-abs(j-2.8)*2.2),a);
   }
   return body;
 }
 float head=12.*shell(p,vec2(398.,84.),vec2(38.,25.),vec2(.985,.17));
 float chest=11.*shell(p,vec2(452.,109.),vec2(75.,36.),vec2(.93,.367));
 float wing=12.*shell(p,vec2(460.,138.),vec2(110.,34.),vec2(.86,-.51));
 float back=8.*shell(p,vec2(527.,89.),vec2(65.,28.),vec2(.835,-.55));
 float tail=5.*shell(p,vec2(576.,150.),vec2(61.,25.),vec2(.913,.407));
 return head+chest+wing+back+tail+7.*shell(p,vec2(565.,64.),vec2(100.,27.),vec2(.84,-.543));
}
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
 if(!atlas){
   vec2 point=uv*vec2(670.,419.);
   h+=form(point);
   // The hand-shaped beak and primary flight feathers.
   h+=4.*shell(point,vec2(369.,76.),vec2(18.,7.),vec2(.995,-.098));
   for(int i=0;i<8;i++){
     float k=float(i);
     h+=4.8*shell(point,vec2(369.+k*15.,168.+6.*sin(k*.65)-k*2.7),
         vec2(50.-k*2.,7.5),normalize(vec2(.96-k*.064,-1.)));
   }
 }
 // Roll the figure into the sand using its silhouette. The outer
 // corners depend only on the modelled dunes, never the old terrain.
 if(!atlas){
   vec3 sand=textureLod(physical,uv,0.).rgb;
   // A round bevel at the foot of the casting. Preserve the soft
   // transition to sand outside it, even at grazing incidence.
   float shellWeight=smoothstep(.018,.955,sand.r);
   float bevel=smoothstep(.15,.82,sand.r);
   float crown=1.-(1.-bevel)*(1.-bevel);
   float dunes=(sand.g*255./6.25-10.);
   h=dunes*(1.-.36*shellWeight)*.65+h*shellWeight+4.15*crown;
   // Leave headroom in the packed height for the crest of each wing.
   h-=max(h-23.,0.)*.42;
   float sandTone=.874+.36*(sand.b-.502);
   raw=mix(sandTone,raw,shellWeight);
   base=mix(sandTone,base,shellWeight);
 }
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
out vec4 field;
float ramp(float x){x=clamp(x,0.,1.);return x*x*x*(10.+x*(6.*x-15.));}
void main(){
 vec2 spread=1.52/vec2(textureSize(brush,0));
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
 float seam=.5+.112*sin(screenUV.x*5.8-.94)+.035*sin(screenUV.x*13.3);
 float weight=1.;
 if(region.z>0.)weight*=ramp(.5+(p.y/region.z-seam)/.84);
 if(region.w>0.)weight*=1.-ramp(.5+(1.-(1.-p.y)/region.w-seam)/.84);
 if(weight*fade<.001)discard;
 vec2 q=fit.xy+p*fit.zw;
 vec2 uv=tile.xy+tile.zw*q;
 // The plaster stays registered to the paper. Only elevation changes:
 // a solid crown holds the relief, with a softer taper at the brush edge.
 vec2 px=1./vec2(textureSize(stone,0));
 vec2 inset=px*(tile.z<.9?12.:.5);
 vec2 pos=clamp(uv,tile.xy+inset,tile.xy+tile.zw-inset);
 float home=step(.9,tile.z);
 float crest=smoothstep(.08,.82,fade);
 float lod=.68+.36*home+.69*(1.-crest);
 // Sample around the same centre at every pressure. This rounds the tops
 // of the feathers and armour without dragging their edges down the page.
 vec2 dx=vec2(1.08,.51)*px*(.72+.68*home);
 vec2 dy=vec2(-dx.y,dx.x);
 vec4 mid=textureLod(stone,pos,lod)*.28+.18*(
    textureLod(stone,pos+dx,lod)+textureLod(stone,pos-dx,lod)+
    textureLod(stone,pos+dy,lod)+textureLod(stone,pos-dy,lod));
 vec4 wide=textureLod(stone,pos,lod+2.15);
 float formHeight=(mid.r*255.+mid.b-120.)*.25;
 float mass=(wide.r*255.+wide.b-120.)*.25;
 // Retain the larger convex forms when the lamplight moves. Gently
 // accent the intermediate ridges without amplifying the finest grain.
 float ridge=formHeight-mass;
 float separation=smoothstep(.05,1.6,abs(ridge));
 float slope=mass+ridge*(.38+crest*(.38+.31*separation));
 if(home>.5){
   // Accentuate the middle scale of the silhouette without sharpening
   // the high-frequency texture of individual barbs or shell pores.
   vec4 broad=textureLod(stone,pos,lod+3.55);
   float shoulder=mass-(broad.r*255.+broad.b-120.)*.25;
   slope+=crest*(1.32*tanh(shoulder*.22)-.055*ridge);
 }
 float rise=mix(fade,ramp(fade),.32);
 float z=slope*depthScale*rise;
 float ink=mix(fade,crest,.53)*(tile.z<.9?.84:1.);
 float detail=((mid.g-.874)*.143+(mid.g-mid.a)*.041+min(mid.a-.84,0.)*.063)*(.26+.74*rise);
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
   vec2 delta=taps[i]*px*3.55;
   sum+=texture(shadowMap,uvz+vec3(delta,dot(grad,delta)));
 }
 return sum/9.;
}
void main(){
 vec2 uv=vec2(world.x/size.x,1.-world.y/size.y);
 vec4 mat=textureLod(reliefField,uv,0.);
 // Shading normals follow the displaced vertices, with finer ridges sampled
 // from the same continuous height field in between neighbouring vertices.
 vec2 dx=vec2(1.38/size.x,0.),dy=vec2(0.,-1.38/size.y);
 vec4 h=vec4(elevation(uv+dx),elevation(uv-dx),elevation(uv+dy),elevation(uv-dy));
 float z=(mat.r-mat.g)*64.;
 vec3 detail=normalize(vec3(h.y-h.x,h.w-h.z,2.76));
 vec3 face=normalize(cross(dFdy(world),dFdx(world)));
 if(face.z<0.)face=-face;
 vec3 normal=normalize(mix(detail,face,.085));
 vec3 L=normalize(light-world);
 vec3 V=normalize(eye-world);
 vec3 H=normalize(L+V);
 float shade=1.-visibility(world,normal,L);
 if(mat.a<.002)discard;
 float amount=mat.a;
 float textureTone=(mat.b/max(amount,.008)-.52);
 float cavity=clamp((dot(h,vec4(.25))-z)*.055,0.,.048);
 vec4 ring=vec4(elevation(uv+dx*6.),elevation(uv-dx*6.),elevation(uv+dy*6.),elevation(uv-dy*6.));
 cavity+=clamp((dot(ring,vec4(.25))-z)*.016,0.,.087);
 // Soft ambient occlusion at the foot of a raised lip. Opposing
 // samples cancel a flat slope, even on the long diagonal dunes.
 vec4 foot=vec4(elevation(uv+dx*13.),elevation(uv-dx*13.),elevation(uv+dy*13.),elevation(uv-dy*13.));
 cavity+=clamp((dot(foot,vec4(.25))-z)*.008,0.,.061);
 // Wrap the key slightly around the shoulder. A cool reflected
 // edge on the opposite side separates the underside from its shadow.
 float diffuse=max(-.055,dot(normal,L))-L.z;
 vec3 rim=normalize(vec3(-L.xy,.47));
 float edge=max(0.,dot(normal,rim)-rim.z);
 float sheen=pow(max(0.,dot(normal,H)),18.)-pow(max(0.,H.z),18.);
 vec3 bounce=normalize(vec3(.46,-.67,.83));
 float fill=dot(normal,bounce)-bounce.z;
 // Matte gypsum, lit relative to the same flat unmarked wall.
 float lit=diffuse*.395+fill*.055+sheen*.029+edge*.092
          -shade*(.132+.055*normal.z)-cavity*.87;
 // Ease into the exact CSS paper colour instead of painting an opaque
 // disc. A soft shoulder keeps the illuminated side chalky, even at grazing angles.
 float tone=textureTone+lit-.016*(1.-normal.z);
 float ivory=.94117647-.54*(1.-exp(min(0.,tone)*2.27))+.058*(1.-exp(-max(tone,0.)*13.));
 // Charcoal has its own exposure curve. Highlights remain on the
 // lamp-facing edge of the same geometry in both editions.
 float bounceLight=.071*smoothstep(.65,19.,z);
 float chalk=.07843+.41*(1.-exp(-max(0.,tone+edge*.14+bounceLight)*3.72))
                    -.066*(1.-exp(min(0.,tone)*5.6));
 float value=dark?chalk:clamp(ivory,.398,.999);
 vec3 surface=vec3(value)+(dark?vec3(0.):vec3(1.,0.,-3.)/255.);
 color=vec4(surface*amount,amount);
}
`,grid);
   function uniforms(p,keys){
     return Object.fromEntries(keys.split(' ').map(k=>[k,gl.getUniformLocation(p,k)]));
   }
   const loc=uniforms(program,'stone brush fit tile layoutX region depthScale');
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
     if(textures[i]||!images[i].naturalWidth||(!i&&!land.naturalWidth))return;
     if(gl.isContextLost())return;
     // Bake each independent sheet once. No synchronous readback, and no
     // full-screen lighting pass is necessary on unmarked paper.
     const {naturalWidth:w,naturalHeight:h}=images[i];
     const src=create(gl.TEXTURE0);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,images[i]);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
     gl.generateMipmap(gl.TEXTURE_2D);
     const dest=create(gl.TEXTURE0),fb=gl.createFramebuffer();
     // Keep the sub-pixel heights of the dunes when the GPU downsamples
     // the packed relief channels. Other panels retain the compact atlas.
     const fine=i===0&&half;
     gl.texImage2D(gl.TEXTURE_2D,0,fine?gl.RGBA16F:gl.RGBA8,w,h,0,gl.RGBA,fine?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);
     gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
     gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,dest,0);
     gl.disable(gl.BLEND);gl.disable(gl.SCISSOR_TEST);
     gl.viewport(0,0,w,h);
     gl.useProgram(bake);gl.bindTexture(gl.TEXTURE_2D,src);
     gl.uniform1i(gl.getUniformLocation(bake,'source'),0);
     gl.uniform1i(gl.getUniformLocation(bake,'atlas'),i!==0);
     const field=i===0?land:heights[i-3];
     const measured=!!field&&field.complete&&field.naturalWidth>0;
     let model;
     if(measured){
       model=create(gl.TEXTURE2);
       gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,field);
     }
     gl.uniform1i(gl.getUniformLocation(bake,'hasHeight'),measured&&i!==0);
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
   images.forEach((im,i)=>im.decode().then(()=>{
     if(i===0&&!reduced.matches)ground.then(ok=>{if(ok)upload(i)});
   }).catch(()=>{}));
   // Prepare the next themes before they reach the viewport. Idle pages
   // and reduced-motion visitors do not pay for distant panels.
   const pending=new Set();
   function warm(){
     if(reduced.matches||document.hidden||gl.isContextLost())return;
     const y=scrollY;
     for(const p of panels){
       if(p.a>y+height*2.2||p.b<y-height)continue;
       const i=Math.ceil(p.id/4);
       if(!textures[i]&&!pending.has(i)){
         pending.add(i);
         (window.requestIdleCallback||setTimeout)(()=>{pending.delete(i);if(!reduced.matches)upload(i)});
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
   const modelFB=gl.createFramebuffer(),lightFB=gl.createFramebuffer();
   const half=!!gl.getExtension('EXT_color_buffer_float');
   let sw,sh,step,origins,night;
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
     const count=patches(),unit=Math.min(height,width);
     // The lamp travels along a shallow arc as it follows the stroke.
     // Damping applies to altitude as well as the point of incidence.
     const velocity=Math.hypot(lightVelocityX,lightVelocityY);
     const source=[lightX*.935+width*.0325-unit*.219,lightY*.935+height*.0325-unit*.289,
       unit*(.286+.053*Math.tanh(velocity*.68))+32];
     const focus=[width*.5+(lightX-width*.5)*.33,height*.5+(lightY-height*.5)*.30,Math.max(width,height)*2.6];
     gl.disable(gl.BLEND);gl.disable(gl.SCISSOR_TEST);
     gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LESS);
     gl.bindVertexArray(mesh);
     // Depth-only light pass. The shadow caster and the visible relief use
     // the very same positions and indices each frame.
     gl.bindFramebuffer(gl.FRAMEBUFFER,lightFB);
     gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,field);
     gl.viewport(0,0,sw,sh);gl.clear(gl.DEPTH_BUFFER_BIT);
     scene(cast,lamp,source);
     gl.drawElementsInstanced(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0,count);
     // Render the relief through a second perspective camera.
     gl.bindFramebuffer(gl.FRAMEBUFFER,null);
     gl.viewport(0,0,surface.width,surface.height);
     gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
     scene(paper,camera,focus);
     gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,depth);
     gl.uniform1i(camera.shadowMap,3);gl.uniform1i(camera.dark,night!==charcoal);
     gl.uniform3fv(camera.light,source);
     gl.drawElementsInstanced(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0,count);
     gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);
   }
   return {
     resize(){
       // Preserve detail on small screens and cap the cost on 4K displays.
       const scale=Math.min(1.4,Math.sqrt(2250000/(width*height)));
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
       target(lightFB,depth,gl.DEPTH_ATTACHMENT);
     },
     begin(dark){
       night=dark;
       gl.useProgram(program);gl.bindFramebuffer(gl.FRAMEBUFFER,modelFB);
       gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);
       gl.disable(gl.SCISSOR_TEST);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.SCISSOR_TEST);
       gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,ink);
       gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,mw,mh,gl.RED,gl.UNSIGNED_BYTE,mask);
     },
     panel({sheet,tile,uv,y0,y1,span,left,fraction,top,bottom}){
       upload(sheet);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,textures[sheet]);
       gl.bindFramebuffer(gl.FRAMEBUFFER,modelFB);
       gl.uniform2f(loc.layoutX,left,fraction);
       gl.uniform4fv(loc.tile,tile);gl.uniform4fv(loc.fit,uv);
       gl.uniform4f(loc.region,y0/height,span/height,top,bottom);
       const worldScale=span/(uv[3]*images[sheet].naturalHeight*tile[3]);
       gl.uniform1f(loc.depthScale,clamp(worldScale,.47,1.54)*(night?.91:sheet?1.19:1.91));
       const x0=Math.floor(minX/mw*surface.width),x1=Math.ceil(maxX/mw*surface.width);
       const t=Math.floor(Math.max(minY/mh,y0/height)*surface.height);
       const b=Math.ceil(Math.min(maxY/mh,y1/height)*surface.height);
       gl.scissor(x0,surface.height-b,x1-x0,b-t);gl.drawArrays(gl.TRIANGLES,0,3);
     },
     end:renderMesh
   };
 }
 // The same path, time envelope and section boundaries also work without WebGL.
 function cpu(){
   const ctx=surface.getContext('2d'),alpha=document.createElement('canvas');
   let backdrop;
   // On browsers without Canvas filters, bake the low-key palette once.
   // Keep only the last sheet to limit memory on small devices.
   let negative,original;
   function lowKey(image){
     if(original===image)return negative;
     const tile=negative||(negative=document.createElement('canvas'));
     tile.width=image.naturalWidth||image.width;tile.height=image.naturalHeight||image.height;
     const g=tile.getContext('2d',{willReadFrequently:true});
     g.drawImage(image,0,0);
     const frame=g.getImageData(0,0,tile.width,tile.height),data=frame.data;
     for(let j=0;j<data.length;j+=4){
       const tone=data[j+1]-(image===backdrop?230:223);
       data[j]=data[j+1]=data[j+2]=Math.max(3,20+tone*(tone>0?2.25:.26));
     }
     g.putImageData(frame,0,0);original=image;
     return tile;
   }
   function makeBackdrop(image){
     // Render the same height-mask and sand slopes for Canvas-only devices.
     const panel=document.createElement('canvas');
     const w=panel.width=image.naturalWidth,h=panel.height=image.naturalHeight;
     const g=panel.getContext('2d',{willReadFrequently:true});
     g.drawImage(land,0,0,w,h);const map=g.getImageData(0,0,w,h).data;
     g.drawImage(image,0,0);const result=g.getImageData(0,0,w,h);
     for(let k=0;k<map.length;k+=4){
       const f=map[k]/255;
       const shade=(result.data[k+1]-223)*1.19*f+(map[k+2]-128)*.32*(1-f);
       result.data[k]=result.data[k+1]=result.data[k+2]=230+shade;
     }
     g.putImageData(result,0,0);
     return panel;
   }
   const ac=alpha.getContext('2d'),layer=document.createElement('canvas');
   const lc=layer.getContext('2d');let pixels,dark;
   return {
     resize(){
       alpha.width=mw;alpha.height=mh;pixels=ac.createImageData(mw,mh);
       layer.width=surface.width;layer.height=surface.height;
       lc.setTransform(surface.width/width,0,0,surface.height/height,0,0);
     },
     begin(night){
       dark=night!==charcoal;
       ctx.clearRect(0,0,surface.width,surface.height);
       ctx.globalCompositeOperation='lighter';
     },
     panel({image,tile,uv,y0,span,left,fraction,top,bottom}){
       const w=image.naturalWidth,h=image.naturalHeight;
       if(image===images[0])image=backdrop||(backdrop=makeBackdrop(image));
       const x=tile[0]*w,y=tile[1]*h;
       const tw=tile[2]*w,th=tile[3]*h;
       lc.globalCompositeOperation='source-over';
       lc.clearRect(0,0,width,height);
       lc.filter=(dark?'grayscale(1)':'grayscale(1) brightness(1.044)')+
         (image===backdrop?' blur(1.05px)':'');
       lc.drawImage(dark?lowKey(image):image,x+tw*uv[0],y+th*uv[1],tw*uv[2],th*uv[3],left*width,y0,width*fraction,span);
       lc.filter='none';
       const glow=lc.createRadialGradient(lightX,lightY,0,lightX,lightY,height*.44);
       glow.addColorStop(0,'rgba(255,255,255,.29)');glow.addColorStop(1,'rgba(255,255,255,0)');
       lc.globalCompositeOperation='soft-light';lc.fillStyle=glow;lc.fillRect(0,0,width,height);
       pixels.data.fill(0);
       for(let col=minX;col<maxX;col++){
         const f=(col+.5)/mw,u=(f-left)/fraction;
         const mid=.5+.112*Math.sin(f*5.8-.94)+.035*Math.sin(f*13.3);
         const side=fraction<1?ease((left?u:1-u)/.235):1;
         for(let j=minY;j<maxY;j++){
           const k=j*mw+col;
           if(!mask[k])continue;
           const p=((j+.5)*height/mh-y0)/span;
           if(p<=0||p>=1)continue;
           const enter=top?ease((p/top-mid+.42)/.84):1;
           const exit=bottom?ease(((1-p)/bottom+mid-.58)/.84):1;
           const gain=side*enter*exit;
           pixels.data[k*4+3]=mask[k]*gain*(tile[2]<.9?.71:.976);
         }
       }
       ac.putImageData(pixels,0,0);
       lc.globalCompositeOperation='destination-in';lc.drawImage(alpha,0,0,width,height);
       ctx.drawImage(layer,0,0);
     },end(){}
   };
 }
 function fallback(){
   const replacement=document.createElement('canvas');surface.replaceWith(replacement);
   surface=replacement;renderer=cpu();resize();
 }
 try{
   const gl=surface.getContext('webgl2',{alpha:true,antialias:false,depth:true,powerPreference:'low-power'});
   renderer=gl?gpu(gl):cpu();
   if(gl)surface.addEventListener('webglcontextlost',fallback,{once:true});
 }catch(error){console.warn('Using canvas relief',error);fallback()}
 resize();
 new ResizeObserver(scheduleLayout).observe(page);
 // A dry brush passes through the same mesh as a real gesture.
 // Follow the wing or the curl of the tail, with new pressure and arc
 // on each pass. The brush never creates a cursor or activates links.
 let idleTimer=0,strokeFrame=0,bird=Math.random()<.5;
 function pauseBrush(){
   clearTimeout(idleTimer);
   if(strokeFrame){
     cancelAnimationFrame(strokeFrame);strokeFrame=0;
     if(last)last.t=-Infinity; // never join the next real input to this path
   }
 }
 function planBrush(delay){
   pauseBrush();
   if(document.hidden||reduced.matches)return;
   idleTimer=setTimeout(sweep,delay);
 }
 function trace(x,y){
   planBrush(6800+Math.random()*3100);
   record(x,y);
 }
 function sweep(){
   if(document.hidden||reduced.matches)return;
   if(document.body.matches('.open,.menu-lock'))return;
   if(document.body.matches('.modal')||document.getElementById('load')||pressed){
     planBrush(1200);return;
   }
   const hero=page.querySelector('.hero'),first=hero&&scrollY<height*.14;
   const tall=first&&width/(hero.offsetHeight+(panels[0]?.outset||0))<.92;
   const rand=(a,b)=>a+(b-a)*Math.random();
   bird=!bird;
   let path;
   if(!first){
     const target=panels.find(p=>p.a<=scrollY+height*.5&&p.b>scrollY+height*.5);
     const mid=target?.side?(.5+.28*target.side):rand(.28,.72);
     path=[[mid-.16,.64],[mid-.06,.42],[mid+.13,.32]];
   }else if(tall){
     path=bird?[[.10,.144],[.43,.252],[.91,.083]]:[[.18,.535],[.25,.77],[.84,.805]];
   }else{
     path=bird?[[.54,.207],[.68,.275],[.88,.092]]:[[.108,.37],[.065,.68],[.362,.77]];
   }
   if(Math.random()<.5)path.reverse();
   const points=path.map(([x,y])=>[width*(x+rand(-.036,.036)),height*(y+rand(-.032,.032))-(first?scrollY:0)]);
   const duration=rand(990,1460),start=performance.now(),strength=rand(.87,1);
   const [a,b,c]=points;
   function stroke(now){
     const u=clamp((now-start)/duration),t=.42*u+.58*ease(u),r=1-t;
     const at=k=>a[k]*r*r+2*b[k]*r*t+c[k]*t*t;
     record(at(0),at(1),strength*(.54+.46*Math.sin(Math.PI*u)));
     if(u<1)strokeFrame=requestAnimationFrame(stroke);
     else{strokeFrame=0;planBrush(rand(5100,9400))}
   }
   strokeFrame=requestAnimationFrame(stroke);
 }
 addEventListener('scroll',()=>planBrush(coarse.matches?1550:5300),{passive:true});
 addEventListener('pointerdown',()=>planBrush(7300),{passive:true});
 window.reliefPageChanged=()=>{clear();scheduleLayout();restMenu();planBrush(1350)};
 let resizeTimer;
 addEventListener('resize',()=>{
   clearTimeout(resizeTimer);
   // Mobile browser bars slide in and out during a swipe. Keep the gesture
   // intact and avoid repeatedly reallocating the drawing buffer.
   if(width===innerWidth&&Math.abs(innerHeight-height)<150&&matchMedia('(pointer:coarse)').matches){
     resizeTimer=setTimeout(()=>{if(height!==innerHeight)resize(true)},280);
   }else resize();
 },{passive:true});
 addEventListener('pointerdown',e=>{pressed=e.pointerType==='mouse'&&e.button===0},{passive:true});
 for(const name of ['pointerup','pointercancel','blur'])addEventListener(name,()=>{pressed=false},{passive:true});
 addEventListener('pointermove',e=>{
   if(e.pointerType!=='touch')trace(e.clientX,e.clientY);
 },{passive:true});
 addEventListener('touchmove',e=>{
   const t=e.touches[0];
   if(t&&e.touches.length===1)trace(t.clientX,t.clientY);
 },{passive:true});
 addEventListener('pointerdown',e=>{
   if(e.pointerType==='touch'&&!e.target.closest('a,button'))trace(e.clientX,e.clientY);
 },{passive:true});
 document.addEventListener('visibilitychange',window.reliefPageChanged);
 reduced.addEventListener('change',window.reliefPageChanged);
})();
