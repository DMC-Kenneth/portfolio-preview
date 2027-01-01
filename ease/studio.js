(()=>{
const $=s=>document.querySelector(s),canvas=$('canvas'),gl=canvas.getContext('webgl2',{alpha:true,depth:true,antialias:true});
if(!gl){$('#msg').hidden=false;return}
const art=createCarvings(gl),fb=gl.createFramebuffer(),shadow=gl.createTexture();
gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,shadow);
for(const [p,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,p,v);
const res=Math.min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE));
gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,res,res,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shadow,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
gl.activeTexture(gl.TEXTURE1);
const blank=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,blank);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,1,1,0,gl.RED,gl.UNSIGNED_BYTE,new Uint8Array([255]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
let index=0,w,h,yaw,pitch,zoom,lx,ly,lighting=false,frame=0;
const points=new Map(),clamp=x=>Math.max(.5,Math.min(3.4,x));
function paint(){
 frame=0;
 const a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(pitch),d=Math.sin(pitch);
 const orientation=[a,b*d,-b*c,0,c,d,b,-d*a,c*a];
 const size=Math.min(w*.86,h*(w<700?.58:.70)),scale=Math.min(size/[608,680,1050][index],w*.88/[630,703,1560][index])*zoom;
 const length=Math.max(w,h);
 const offset=[[0,0,-6],[0,0,-6],[0,0,0]][index];
 const center=[w/2,h*(w<700?.45:.48),0].map((v,i)=>v+scale*(offset[0]*orientation[i]+offset[1]*orientation[3+i]+offset[2]*orientation[6+i]));
 const cfg={size:[w,h],light:[w*.5+lx*size,h*.5+ly*size,size*1.06*Math.max(1,zoom)],view:[w*.5,h*.5,length*3],items:[[index,center,scale,scale,orientation]],studio:true,rangeZ:length*4};
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,res,res);gl.clear(gl.DEPTH_BUFFER_BIT);art.draw(true,cfg);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,shadow);art.draw(false,cfg)
}
function update(){if(!frame)frame=requestAnimationFrame(paint)}
function reset(){if(lighting)$("#lamp").click();yaw=[.20,-.17,.19][index];pitch=[.31,.26,.74][index];lx=-1.1;ly=-1.37;zoom=1;update()}
function resize(){w=innerWidth;h=innerHeight;const r=Math.min(Math.max(devicePixelRatio,1.42),2,Math.sqrt(3900000/(w*h)));canvas.width=Math.round(w*r);canvas.height=Math.round(h*r);update()}
function choose(i){
 index=i;document.querySelectorAll('[data-index]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.index)===index));
 $('h1').textContent=sculptures[i][0];reset()
}
document.querySelectorAll('[data-index]').forEach(b=>b.onclick=()=>{
  choose(+b.dataset.index);
  if(/^https?:$/.test(location.protocol))history.replaceState(null,'','#'+sculptures[index][0].toLowerCase());
});
$('#reset').onclick=reset;
$('#lamp').onclick=()=>{lighting=!lighting;$('#lamp').setAttribute('aria-pressed',lighting);$('#help').textContent=lighting?'Drag to move the light　 /　 Scroll or pinch to zoom':'Drag to rotate　 /　 Scroll or pinch to zoom'};
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,[e.clientX,e.clientY])};
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>points.delete(e.pointerId);
canvas.onpointermove=e=>{
 if(!points.has(e.pointerId))return;
 const [x,y]=points.get(e.pointerId),dx=e.clientX-x,dy=e.clientY-y;
 points.set(e.pointerId,[e.clientX,e.clientY]);
 if(points.size>1){
  const [u,v]=[...points].find(([i])=>i!==e.pointerId)[1];
  zoom=clamp(zoom*Math.hypot(e.clientX-u,e.clientY-v)/Math.max(1,Math.hypot(x-u,y-v)));
 }else if(lighting){lx=(e.clientX/w-.5)*3;ly=(e.clientY/h-.5)*3}
 else{yaw+=dx*.009;pitch-=dy*.009}
 update()
};
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-.0018*e.deltaY));update()},{passive:false});
canvas.ondblclick=reset;
addEventListener('keydown',e=>{
 if(e.key==='ArrowLeft')yaw-=.13;else if(e.key==='ArrowRight')yaw+=.13;else if(e.key==='ArrowUp')pitch+=.13;else if(e.key==='ArrowDown')pitch-=.13;
 else if(e.key==='+'||e.key==='=')zoom=clamp(zoom*1.1);else if(e.key==='-')zoom=clamp(zoom/1.1);else if(e.key==='0')reset();else return;
 e.preventDefault();update()
});
addEventListener('resize',resize);resize();
function selectFromURL(){
 const id=['#scorpion','#raven','#desert'].indexOf(location.hash.toLowerCase());
 choose(Math.max(0,id));
 if(index<2&&new URLSearchParams(location.search).get('view')==='side'){
   yaw=index===1?-.16:.09;
   pitch=index===1?1.47:1.29;
   zoom=Math.min(w<700?1.09:1.46,w/h*1.38+.48);
   lx=-.59;ly=-.72;update();
 }
}
addEventListener('hashchange',selectFromURL);
selectFromURL()
})();
