const $=s=>document.querySelector(s);
const canvas=$('#universe'), ctx=canvas.getContext('2d',{alpha:true});
const themes={gold:{name:'鎏金星河',accent:'#f6cc82',colors:['#fee8bb','#ffd68a','#e2a65a','#9ca7f8','#726acc']},blue:{name:'冰蓝星云',accent:'#82cbff',colors:['#f2fbff','#a9dfff','#65afff','#8078ec','#4669aa']},rose:{name:'玫瑰星尘',accent:'#ff9db4',colors:['#ffebe4','#ffadc5','#e977a3','#d8a8ff','#8363cb']},violet:{name:'紫罗兰星海',accent:'#b2a0ff',colors:['#ede5ff','#c5b3ff','#8e73ef','#e6b1e9','#6653b3']}};
const validHex=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);
function mixColor(hex,to,amount){const a=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));return '#'+a.map(v=>Math.round(v+(to-v)*amount).toString(16).padStart(2,'0')).join('')}
function customTheme(hex){return {name:'自定义星光',accent:mixColor(hex,255,.24),colors:[mixColor(hex,255,.8),mixColor(hex,255,.35),hex,mixColor(hex,255,.18),mixColor(hex,0,.26)]}}
let prefs={recipient:'',wish:'愿新的一年，心中有光，所行皆坦途。',theme:'gold',customColor:'#f6cc82'};
try{const saved=JSON.parse(localStorage.getItem('starbirth2027-settings')||'null'); if(saved) prefs={...prefs,...saved}}catch{}
if(!validHex(prefs.customColor))prefs.customColor='#f6cc82';
themes.custom=customTheme(prefs.customColor);
if(!themes[prefs.theme])prefs.theme='gold';
let theme=themes[prefs.theme], W=1,H=1,dpr=1,scale=1,cx=0,cy=0,mode='gather',photoIndex=0,photos=[],angleX=0,angleY=0,goalX=0,goalY=0,lastT=0,drag=null,fireworks=[],fireAt=0;
let immersive=false;
let reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand=(a,b)=>a+(b-a)*Math.random();
const N=matchMedia('(max-width:720px)').matches?4300:6900;
const particles=[], stars=[];
const shapeC=document.createElement('canvas');shapeC.width=1000;shapeC.height=340;const sc=shapeC.getContext('2d',{willReadFrequently:true});
function makeText(text='2027'){
  sc.clearRect(0,0,1000,340);sc.fillStyle='#fff';sc.font='900 310px Arial, sans-serif';sc.textAlign='center';sc.textBaseline='middle';sc.fillText(text,500,170);
  const data=sc.getImageData(0,0,1000,340).data, arr=[];
  for(let y=0;y<340;y+=3)for(let x=0;x<1000;x+=3) if(data[(y*1000+x)*4+3]>140)arr.push([(x-500)*.87,(y-170)*.87,rand(-28,28)]);
  return arr.length?arr:[[0,0,0]];
}
const textPoints=makeText();
for(let i=0;i<N;i++){
 const T=textPoints[Math.floor(rand(0,textPoints.length))], r=Math.pow(Math.random(),.65)*540+20,a=rand(0,Math.PI*2),arm=(i%3)*Math.PI*2/3;
 const angle=a*.16+arm+r*.010;const galaxy=[Math.cos(angle)*r+rand(-30,30),Math.sin(angle)*r*.52+rand(-20,20),rand(-125,125)+Math.sin(angle)*60];
 particles.push({x:rand(-550,550),y:rand(-300,350),z:rand(-400,400),tx:T[0],ty:T[1],tz:T[2],gx:galaxy[0],gy:galaxy[1],gz:galaxy[2],c:i%5,s:rand(.55,2.1),f:rand(0,6.28)});
}
for(let i=0;i<360;i++)stars.push({x:Math.random(),y:Math.random(),r:rand(.35,1.6),a:rand(.15,.9),f:rand(0,6.28)});
function resize(){
 W=Math.max(1,innerWidth);H=Math.max(1,innerHeight);dpr=Math.min(devicePixelRatio||1,1.7);canvas.width=Math.floor(W*dpr);canvas.height=Math.floor(H*dpr);
 ctx.setTransform(dpr,0,0,dpr,0,0);cx=W/2;cy=H*(W<720?.39:.41);
 scale=Math.min(W/900,Math.max(.34,(H-190)/640)); if(H<500)scale*=.75;
}
addEventListener('resize',resize);resize();
function proj(x,y,z,t){
 const ay=angleY+Math.sin(t*.28)*.055,ax=angleX+.035;
 const sy=Math.sin(ay),co=Math.cos(ay),sx=Math.sin(ax),cc=Math.cos(ax);
 const X=x*co+z*sy,Z=-x*sy+z*co,Y=y*cc-Z*sx,ZZ=y*sx+Z*cc;
 const p=950/(950+ZZ);return [cx+X*scale*p,cy+Y*scale*p,p,ZZ];
}
function drawBackdrop(t){
 ctx.clearRect(0,0,W,H);
 const neb=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.min(W,H)*.64);neb.addColorStop(0,theme.colors[3]+'22');neb.addColorStop(.48,theme.colors[4]+'14');neb.addColorStop(1,'#08081900');ctx.fillStyle=neb;ctx.fillRect(0,0,W,H);
 for(const s of stars){ctx.globalAlpha=s.a*(.84+.16*Math.sin(t*.8+s.f));ctx.fillStyle=s.r>1.1?'#dae2ff':'#9ca9eb';ctx.beginPath();ctx.arc(s.x*W,s.y*H,s.r,0,7);ctx.fill()}
 ctx.globalAlpha=1;
 ctx.save();ctx.translate(cx,cy);ctx.rotate(-.22);ctx.strokeStyle=theme.colors[3]+'18';ctx.lineWidth=.7;for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(0,0,410*scale+i*26*scale,183*scale+i*9*scale,0,0,6.283);ctx.stroke()}ctx.restore();
}
function drawPlanets(t){
 if(!photos.length)return;
 for(let j=0;j<photos.length;j++){
   const idx=(photoIndex+j)%photos.length, a=j/Math.max(photos.length,1)*6.283+t*.09+1.2;
   const q=proj(Math.cos(a)*450,Math.sin(a)*182,Math.sin(a)*210,t);
   let r=(mode==='photos'&&j===0?0:Math.max(14,Math.min(55,44*scale*q[2])));
   if(r<=0)continue;
   const img=photos[idx].img;if(!img?.complete||!img.naturalWidth)continue;
   ctx.save();ctx.globalAlpha=mode==='photos'?.32:.78;ctx.shadowColor=theme.accent;ctx.shadowBlur=15;
   ctx.fillStyle=theme.colors[1];ctx.beginPath();ctx.arc(q[0],q[1],r+1.2,0,6.283);ctx.fill();ctx.shadowBlur=0;
   ctx.beginPath();ctx.arc(q[0],q[1],r,0,6.283);ctx.clip();const sz=Math.min(img.naturalWidth,img.naturalHeight);
   ctx.drawImage(img,(img.naturalWidth-sz)/2,(img.naturalHeight-sz)/2,sz,sz,q[0]-r,q[1]-r,r*2,r*2);
   ctx.restore();
 }
}
function drawPhoto(){
 const p=photos[photoIndex];if(mode!=='photos'||!p?.img?.complete||!p.img.naturalWidth)return;
 const img=p.img;const maxW=Math.min(W*.62,400), maxH=Math.min(H*.38,370), ratio=img.naturalWidth/img.naturalHeight;
 let dw=Math.min(maxW,maxH*ratio),dh=dw/ratio;const x=cx-dw/2,y=cy-dh/2;
 ctx.save();ctx.shadowBlur=25;ctx.shadowColor=theme.accent+'88';ctx.fillStyle='#d4cfff82';ctx.beginPath();ctx.roundRect(x-3,y-3,dw+6,dh+6,12);ctx.fill();ctx.shadowBlur=0;ctx.beginPath();ctx.roundRect(x,y,dw,dh,9);ctx.clip();ctx.drawImage(img,x,y,dw,dh);ctx.restore();
}
function spawn(x=rand(.18,.82)*W,y=rand(.12,.49)*H){
 const colors=theme.colors;
 for(let i=0;i<85;i++){const a=rand(0,6.283),v=rand(1.1,5.5)*Math.min(W/700,1.3);fireworks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,c:colors[i%colors.length],life:rand(45,100),max:100,s:rand(.8,2.1),lx:x,ly:y})}
}
function drawFire(dt,t){
 if(mode==='bless'&&!reduced&&t-fireAt>1.0&&fireworks.length<500){spawn();if(Math.random()>.6)spawn();fireAt=t}
 ctx.save();ctx.globalCompositeOperation='lighter';
 for(let i=fireworks.length-1;i>=0;i--){
   const f=fireworks[i];f.life-=dt;if(f.life<=0){fireworks.splice(i,1);continue}
   let oldX=f.x,oldY=f.y;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=.045*dt;f.vx*=Math.pow(.99,dt);f.vy*=Math.pow(.99,dt);
   ctx.globalAlpha=Math.min(1,f.life/35);ctx.strokeStyle=f.c;ctx.fillStyle=f.c;ctx.lineWidth=f.s;ctx.beginPath();ctx.moveTo(oldX,oldY);ctx.lineTo(f.x,f.y);ctx.stroke();ctx.fillRect(f.x,f.y,1.5,1.5);
 }ctx.restore();
}
function frame(ms){
 const t=ms/1000,dt=Math.min(2,(ms-(lastT||ms))/16.667);lastT=ms;const speed=reduced?.16:.055;angleX+=(goalX-angleX)*.08;angleY+=(goalY-angleY)*.08;
 drawBackdrop(t);drawPlanets(t);
 const cos=Math.cos(t*.16),sin=Math.sin(t*.16);
 ctx.save();ctx.globalCompositeOperation='lighter';
 // Group by palette to limit canvas state changes. True perspective is calculated per point.
 for(let c=0;c<5;c++){ctx.fillStyle=theme.colors[c];ctx.globalAlpha=c<2?.8:.66;
  for(let i=c;i<N;i+=5){const p=particles[i];let x,y,z;
   if(mode==='gather'){x=p.tx;y=p.ty;z=p.tz}
   else {x=p.gx*cos+p.gz*sin*.65;y=p.gy;z=-p.gx*sin*.21+p.gz*cos;if(mode==='photos'){x*=1.22;y*=1.48}if(mode==='bless'){x*=1.1;y*=1.08;z+=Math.sin(t+p.f)*40}}
   const a=Math.min(.85,speed*dt);p.x+=(x-p.x)*a;p.y+=(y-p.y)*a;p.z+=(z-p.z)*a;
   const wobble=reduced?0:Math.sin(t*1.2+p.f)*1.8;
   const q=proj(p.x,p.y+wobble,p.z,t),sz=Math.max(.55,p.s*Math.max(.57,scale)*q[2]*(1+.13*Math.sin(t*1.5+p.f)));
   if(q[0]<-8||q[0]>W+8||q[1]<-8||q[1]>H+8)continue;
   if(i%8===0){ctx.beginPath();ctx.arc(q[0],q[1],sz*.72,0,6.283);ctx.fill();ctx.globalAlpha=.16;ctx.fillRect(q[0]-sz*2,q[1]-sz*2,sz*4,sz*4);ctx.globalAlpha=c<2?.8:.66}
   else ctx.fillRect(q[0]-sz*.5,q[1]-sz*.5,sz,sz);
  }
 }ctx.restore();drawPhoto();drawFire(dt,t);requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
function setMode(next,byGesture=false){
 mode=next;['gather','scatter','photos','bless'].forEach(m=>{$('#'+m).classList.toggle('active',m===mode);$('#'+m).setAttribute('aria-pressed',String(m===mode))});
 $('#photoControls').hidden=next!=='photos';$('#modeCaption').textContent={gather:'让万千星光，汇成新年的第一束光。',scatter:'此刻，星河在你的掌心展开。',photos:photos.length?'每张照片，都是值得收藏的一颗星。':'添加喜欢的照片，把回忆放进星河。',bless:'把所有心愿，交给闪耀的夜空。'}[next];
 if(next==='gather'){goalX=0;goalY=0;fireworks=[]}
 if(next==='bless'&&!reduced){spawn(cx,cy*.8);spawn(W*.27,H*.29);spawn(W*.73,H*.24);fireAt=performance.now()/1000}
 if(next==='photos'&&!photos.length&&!byGesture)openEditor();
 refreshPhotoCount();
}
['gather','scatter','photos','bless'].forEach(m=>$('#'+m).onclick=()=>setMode(m));
canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,ax:goalX,ay:goalY};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(drag){goalY=Math.max(-.65,Math.min(.65,drag.ay+(e.clientX-drag.x)*.003));goalX=Math.max(-.4,Math.min(.4,drag.ax+(e.clientY-drag.y)*.003));}});
canvas.addEventListener('pointerup',e=>{const wasTap=drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8;drag=null;if(immersive&&wasTap)setImmersive(false)});canvas.addEventListener('pointercancel',()=>drag=null);
function nextPhoto(delta){if(!photos.length)return;photoIndex=(photoIndex+delta+photos.length)%photos.length;refreshPhotoCount();setMode('photos',true)}
function refreshPhotoCount(){$('#photoCount').textContent=photos.length?(photoIndex+1)+' / '+photos.length:'星球相册 · 暂无照片'}
$('#prevPhoto').onclick=()=>nextPhoto(-1);$('#nextPhoto').onclick=()=>nextPhoto(1);
document.addEventListener('keydown',e=>{if(e.target.matches('input,textarea')||$('#guide').open)return;if(e.key==='Escape'){if(immersive){setImmersive(false);return}closeEditor();return}if(e.key.toLowerCase()==='h'){setImmersive(!immersive);return}if(['1','2','3','4'].includes(e.key))setMode(['gather','scatter','photos','bless'][Number(e.key)-1]);if(e.key==='ArrowLeft')nextPhoto(-1);if(e.key==='ArrowRight')nextPhoto(1)});
function applyPrefs(){themes.custom=customTheme(prefs.customColor);theme=themes[prefs.theme];document.documentElement.style.setProperty('--accent',theme.accent);$('#recipientDisplay').textContent=prefs.recipient?'致 · '+prefs.recipient:'';$('#wishDisplay').textContent=prefs.wish||'愿新的一年，心中有光，所行皆坦途。';$('#recipient').value=prefs.recipient;$('#wish').value=prefs.wish;$('#themeName').textContent=theme.name;document.querySelectorAll('.swatch').forEach(s=>s.classList.toggle('active',s.dataset.theme===prefs.theme));$('#particleColor').value=prefs.customColor;$('#hexColor').value=prefs.customColor.toUpperCase();$('#customColorArea').classList.toggle('selected',prefs.theme==='custom')}
function savePrefs(){try{localStorage.setItem('starbirth2027-settings',JSON.stringify(prefs))}catch{$('#storageInfo').textContent='浏览器存储不可用，本次祝福仍可使用。'}}
function openEditor(){$('#editor').hidden=false;$('#shade').hidden=false;$('#recipient').focus()}
function closeEditor(){$('#editor').hidden=true;$('#shade').hidden=true}
$('#openEditor').onclick=openEditor;$('#closeEditor').onclick=closeEditor;$('#shade').onclick=closeEditor;
$('#recipient').oninput=e=>{prefs.recipient=e.target.value;$('#recipientDisplay').textContent=prefs.recipient?'致 · '+prefs.recipient:'';savePrefs()}
$('#wish').oninput=e=>{prefs.wish=e.target.value;$('#wishDisplay').textContent=prefs.wish||'愿新的一年，心中有光，所行皆坦途。';savePrefs()}
document.querySelectorAll('.swatch').forEach(b=>b.onclick=()=>{prefs.theme=b.dataset.theme;applyPrefs();savePrefs()});
function useCustomColor(value){if(!validHex(value)){toast('请输入正确的 HEX 色号，例如 #E96AFF');return}prefs.customColor=value.toLowerCase();prefs.theme='custom';applyPrefs();savePrefs();}
$('#particleColor').addEventListener('input',e=>useCustomColor(e.target.value));
$('#applyColor').onclick=()=>useCustomColor($('#hexColor').value.trim());
$('#hexColor').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();useCustomColor(e.target.value.trim())}});
$('#saveClose').onclick=()=>{savePrefs();closeEditor();setMode('bless');toast('新年的星光，已为你点亮')};
applyPrefs();
let toastTimer;function toast(t){clearTimeout(toastTimer);$('#toast').textContent=t;$('#toast').hidden=false;toastTimer=setTimeout(()=>$('#toast').hidden=true,4200)}
function setImmersive(on){immersive=Boolean(on);$('#experience').classList.toggle('immersive',immersive);$('#immersive').setAttribute('aria-pressed',String(immersive));if(immersive){closeEditor();toast('控制中心已隐藏 · 轻点星空或按 Esc 恢复')}else{$('#toast').hidden=true;}}
$('#immersive').onclick=()=>setImmersive(true);
$('#help').onclick=()=>$('#guide').showModal();$('#closeGuide').onclick=()=>$('#guide').close();
$('#fullscreen').onclick=async()=>{try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen()}catch{toast('当前浏览器不支持全屏，请使用系统全屏功能。')}};
function getDB(){return new Promise((resolve,reject)=>{const q=indexedDB.open('starbirth2027',1);q.onupgradeneeded=()=>q.result.createObjectStore('photos',{keyPath:'id'});q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)})}
async function dbSet(p){const db=await getDB();await new Promise((res,rej)=>{const tx=db.transaction('photos','readwrite');tx.objectStore('photos').put({id:p.id,data:p.data});tx.oncomplete=res;tx.onerror=()=>rej(tx.error)});db.close()}
async function dbDelete(id){const db=await getDB();await new Promise((res,rej)=>{const tx=db.transaction('photos','readwrite');tx.objectStore('photos').delete(id);tx.oncomplete=res;tx.onerror=()=>rej(tx.error)});db.close()}
async function dbLoad(){try{const db=await getDB();let entries=await new Promise((res,rej)=>{const q=db.transaction('photos').objectStore('photos').getAll();q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});db.close();photos=entries.slice(0,12).map(p=>makePhoto(p.id,p.data));renderThumbs();refreshPhotoCount()}catch{$('#storageInfo').textContent='照片存储不可用，本次仍可添加照片。'}}
function makePhoto(id,data){const img=new Image();img.src=data;return {id,data,img}}
function readPhoto(file){return new Promise((res,rej)=>{const url=URL.createObjectURL(file),im=new Image();im.onload=()=>{let s=Math.min(1,760/Math.max(im.naturalWidth,im.naturalHeight));let c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*s);c.height=Math.round(im.naturalHeight*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(url);res(c.toDataURL('image/jpeg',.86))};im.onerror=()=>{URL.revokeObjectURL(url);rej(Error('图片格式不支持'))};im.src=url})}
function renderThumbs(){const target=$('#thumbs');target.replaceChildren();$('#uploadCount').textContent=photos.length+' / 12';for(let j=0;j<photos.length;j++){const p=photos[j],d=document.createElement('div');d.className='thumb';const im=document.createElement('img');im.src=p.data;im.alt='照片 '+(j+1);im.onclick=()=>{photoIndex=j;closeEditor();setMode('photos',true)};const b=document.createElement('button');b.textContent='×';b.setAttribute('aria-label','移除照片 '+(j+1));b.onclick=async()=>{photos=photos.filter(q=>q.id!==p.id);photoIndex=Math.min(photoIndex,Math.max(0,photos.length-1));try{await dbDelete(p.id)}catch{$('#storageInfo').textContent='无法更新浏览器存储。'}renderThumbs();refreshPhotoCount()};d.append(im,b);target.append(d)}}
$('#fileInput').onchange=async e=>{const files=[...e.target.files].slice(0,12-photos.length);if(!files.length){toast('最多添加12张照片');return}for(const f of files){try{const data=await readPhoto(f);const p=makePhoto(Date.now()+'-'+Math.random().toString(36).slice(2,9),data);photos.push(p);try{await dbSet(p)}catch{$('#storageInfo').textContent='照片已添加，但浏览器未能保存到下次使用。'}}catch{toast('有一张照片无法读取，请使用常见图片格式。')}}renderThumbs();refreshPhotoCount();e.target.value='';toast('照片已化作你的星球')};
dbLoad();
$('#snapshot').onclick=()=>{
 const out=document.createElement('canvas');out.width=canvas.width;out.height=canvas.height;const oc=out.getContext('2d');const bg=oc.createRadialGradient(0.5*out.width,.4*out.height,0,.5*out.width,.4*out.height,out.width*.72);bg.addColorStop(0,'#1c1642');bg.addColorStop(1,'#04040a');oc.fillStyle=bg;oc.fillRect(0,0,out.width,out.height);oc.drawImage(canvas,0,0);oc.textAlign='center';oc.fillStyle=theme.accent;oc.font='600 '+Math.round(20*dpr)+'px sans-serif';oc.fillText((prefs.recipient?'致 · '+prefs.recipient+'  ·  ':'')+'星启 2027',out.width/2,out.height*.81);oc.fillStyle='#fff';oc.font='500 '+Math.round(Math.min(30,W*.042)*dpr)+'px sans-serif';let s=prefs.wish||'愿新的一年，心中有光，所行皆坦途。',line='',lines=[];for(const char of s){if(oc.measureText(line+char).width>out.width*.85){lines.push(line);line=char}else line+=char}if(line)lines.push(line);lines.slice(0,5).forEach((line,i)=>oc.fillText(line,out.width/2,out.height*.85+i*Math.round(34*dpr)));out.toBlob(b=>{if(!b)return;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='星启2027.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast('星空已保存')},'image/png');
};
// Gesture inference is loaded only when the user explicitly enables the camera. All frames remain in this tab.
let stream=null,landmarker=null,camOn=false,camLoading=false,gestureRAF=0,prevVideoTime=-1,lastInfer=0,lastGesture='',gestureFrames=0,lastAction=0,palmHistory=[],pinchOrigin=null;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
function fingerUp(h,tip,pip,mcp){return dist(h[tip],h[0])>dist(h[pip],h[0])*1.12&&dist(h[tip],h[mcp])>dist(h[pip],h[mcp])*1.22}
function classify(h){let palm=Math.max(.035,dist(h[0],h[9])),f=[fingerUp(h,8,6,5),fingerUp(h,12,10,9),fingerUp(h,16,14,13),fingerUp(h,20,18,17)],n=f.filter(Boolean).length,pinch=dist(h[4],h[8])/palm<.32;return {palm,n,pinch,center:h[9]}}
function isVictory(h){const palm=Math.max(.035,dist(h[0],h[9]));return fingerUp(h,8,6,5)&&fingerUp(h,12,10,9)&&!fingerUp(h,16,14,13)&&!fingerUp(h,20,18,17)&&Math.hypot(h[8].x-h[12].x,h[8].y-h[12].y)>palm*.16}
const connections=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[0,17],[17,18],[18,19],[19,20]];
function drawHands(hands){let c=$('#handCanvas');let v=$('#video');c.width=v.videoWidth;c.height=v.videoHeight;let hc=c.getContext('2d');hc.clearRect(0,0,c.width,c.height);hc.strokeStyle=theme.accent;hc.lineWidth=2;hc.fillStyle='#fff';for(const h of hands){for(const [a,b] of connections){hc.beginPath();hc.moveTo(h[a].x*c.width,h[a].y*c.height);hc.lineTo(h[b].x*c.width,h[b].y*c.height);hc.stroke()}for(const p of h){hc.beginPath();hc.arc(p.x*c.width,p.y*c.height,2.5,0,6.283);hc.fill()}}}
function handleHands(hands,now){
 if(!hands.length){$('#gestureLabel').textContent='请将手掌放入画面';gestureFrames=0;lastGesture='';pinchOrigin=null;palmHistory=[];return}
 let g='none',h=hands[0],s=classify(h);
 if(hands.some(isVictory))g='victory';
 else if(s.pinch&&(s.n>=1||dist(h[8],h[9])>s.palm*.68))g='pinch';
 else if(s.n===0)g='fist';
 else if(s.n===4)g='palm';
 else if(s.n>=2)g='track';
 if(g===lastGesture)gestureFrames++;else{lastGesture=g;gestureFrames=1;pinchOrigin=null}
 let label={none:'识别中',victory:'比耶 · 点亮祝福',pinch:'捏合拖动',fist:'握拳 · 聚合',palm:'张掌 · 银河',track:'识别手势'}[g];
 if(g==='pinch'){const pos={x:1-s.center.x,y:s.center.y};if(!pinchOrigin)pinchOrigin={...pos,ax:goalX,ay:goalY};goalY=Math.max(-.7,Math.min(.7,pinchOrigin.ay+(pos.x-pinchOrigin.x)*2.3));goalX=Math.max(-.45,Math.min(.45,pinchOrigin.ax+(pos.y-pinchOrigin.y)*2.0))}
 if(g==='palm'||g==='track'){palmHistory.push({x:s.center.x,t:now});palmHistory=palmHistory.filter(p=>now-p.t<450);let delta=s.center.x-(palmHistory[0]?.x??s.center.x);if(photos.length&&Math.abs(delta)>.18&&now-lastAction>1100){nextPhoto(delta>0?-1:1);lastAction=now;palmHistory=[];label='挥手 · 切换照片'}}
 else palmHistory=[];
 if(gestureFrames>=5&&now-lastAction>950){if(g==='victory'&&mode!=='bless'){setMode('bless',true);lastAction=now}else if(g==='fist'&&mode!=='gather'){setMode('gather',true);lastAction=now}else if(g==='palm'&&mode!=='scatter'&&(mode!=='photos'||now-lastAction>2200)){setMode('scatter',true);lastAction=now}}
 $('#gestureLabel').textContent=label;
}
function infer(now){if(!camOn)return;gestureRAF=requestAnimationFrame(infer);const video=$('#video');if(video.readyState<2||video.currentTime===prevVideoTime||now-lastInfer<85)return;prevVideoTime=video.currentTime;lastInfer=now;try{const r=landmarker.detectForVideo(video,now),h=r.landmarks||[];drawHands(h);handleHands(h,now)}catch{$('#gestureLabel').textContent='识别暂时中断';}}
function stopCam(){camOn=false;if(gestureRAF)cancelAnimationFrame(gestureRAF);if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;$('#video').srcObject=null;$('#camera').hidden=true;$('#camBadge').classList.remove('live');$('#camBadge').innerHTML='<span></span> 手势未开启';$('#toggleCamera').disabled=false;$('#toggleCamera').innerHTML='<span class="camera-icon"></span> 开启手势';}
async function startCam(){
 if(camOn){stopCam();return}if(camLoading)return;camLoading=true;$('#toggleCamera').disabled=true;$('#toggleCamera').textContent='正在加载手势…';
 try{if(!navigator.mediaDevices?.getUserMedia)throw Error('请使用支持摄像头的 HTTPS 页面或本地主机');
   stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false});
   const v=$('#video');v.srcObject=stream;await v.play();$('#camera').hidden=false;$('#gestureLabel').textContent='加载本地识别模型…';
   if(!landmarker){const {FilesetResolver,HandLandmarker}=await import('./assets/mediapipe/vision_bundle.mjs');const fileset=await FilesetResolver.forVisionTasks('./assets/mediapipe/wasm');landmarker=await HandLandmarker.createFromOptions(fileset,{baseOptions:{modelAssetPath:'./assets/mediapipe/hand_landmarker.task',delegate:'CPU'},runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.55,minHandPresenceConfidence:.5,minTrackingConfidence:.5});}
   camOn=true;prevVideoTime=-1;$('#camBadge').classList.add('live');$('#camBadge').innerHTML='<span></span> 手势已开启';$('#toggleCamera').textContent='关闭手势';$('#gestureLabel').textContent='请将手掌放入画面';gestureRAF=requestAnimationFrame(infer);toast('手势已开启，摄像头图像仅在本机处理。');
 }catch(err){stopCam();toast(err?.name==='NotAllowedError'?'摄像头未授权，仍可使用鼠标和按钮。':'暂时无法开启手势：'+(err?.message||'摄像头或识别模型不可用'))}
 finally{camLoading=false;$('#toggleCamera').disabled=false}
}
$('#toggleCamera').onclick=startCam;addEventListener('pagehide',stopCam);
