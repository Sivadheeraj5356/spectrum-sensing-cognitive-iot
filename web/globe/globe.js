(function(){
const $=id=>document.getElementById(id);
const cv=$('g'),ctx=cv.getContext('2d'),box=$('gs');
const mc=$('m'),mx=mc.getContext('2d');
const ACC='#f0a63a',INK='#e8e6e1',MUT='#7d8087',TEAL='#5fb3c4',PALE='#cfd0d3';
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const rad=Math.PI/180,TAU=Math.PI*2;
const L={orbits:true,isl:true,trails:true,labels:true,night:true,spin:!reduce};
let W=0,H=0,dpr=1;
function size(){dpr=Math.min(devicePixelRatio||1,2);W=box.clientWidth;H=box.clientHeight;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
 const mw=mc.clientWidth;mc.width=mw*dpr;mc.height=mw/2*dpr;mx.setTransform(dpr,0,0,dpr,0,0);buildMapLand();}
// ---- camera
let yaw=60*rad,tilt=20*rad,zoom=1,zoomT=1,yawT=null,tiltT=null,touring=false,tourI=0,tourT=0;
const ZMIN=0.45,ZMAX=6;
function zToSlider(z){return Math.round(Math.log(z/ZMIN)/Math.log(ZMAX/ZMIN)*100);}
function sliderToZ(v){return ZMIN*Math.pow(ZMAX/ZMIN,v/100);}
let cy_,sy_,ct_,st_;
function ll(lat,lon){const a=lat*rad,o=lon*rad;return[Math.cos(a)*Math.sin(o),Math.sin(a),Math.cos(a)*Math.cos(o)];}
function rot(v){const x=v[0]*cy_-v[2]*sy_,z=v[0]*sy_+v[2]*cy_,y=v[1];return[x,y*ct_-z*st_,y*st_+z*ct_];}
function R(){return Math.min(W,H)*0.36*zoom;}
let Rn=100;
function pr(v){const r=rot(v);return{x:W/2+r[0]*Rn,y:H/2-r[1]*Rn,z:r[2]};}
function behind(p){return p.z<0&&Math.hypot(p.x-W/2,p.y-H/2)<Rn;}
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
function norm(v){const l=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/l,v[1]/l,v[2]/l];}
function lerp3(a,b,t){return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];}
function ease(x){return x<0?0:x>1?1:x;}
// ---- data
const land=window.LAND.map(p=>ll(p[0],p[1]));
const CN=[['Hyderabad',17.4,78.5],['Europe',48.8,9.5],['North America',39,-98],['South America',-14,-52],['Africa',-1,22],['Japan',35.5,138],['Sydney',-33.9,151.2]];
const offs=[[2.6,-3.2],[-3.4,2.2],[3.8,3.6],[-2.2,-4]];
const clusters=CN.map((c,i)=>({name:c[0],lat:c[1],lon:c[2],hub:ll(c[1],c[2]),nodes:offs.map(o=>ll(c[1]+o[0],c[2]+o[1])),votes:[0,0,0,0],active:false,fused:0,sat:-1}));
const GS=clusters[0];
// satellites
const sats=[];
function addShell(kind,planes,per,inc,rr,sp,col,tag){
 for(let p=0;p<planes;p++)for(let k=0;k<per;k++){
  sats.push({id:tag+'-'+String(sats.length+1).padStart(3,'0'),kind,inc:inc*rad,node:p/planes*Math.PI*(kind==='LEO'?1.6:2)+0.3,ph:k/per*TAU+p*0.55,sp,rr,col});}}
addShell('LEO',6,8,53,1.14,0.17,'#9a9ca2','L');
addShell('Polar',3,4,87,1.2,0.15,TEAL,'P');
addShell('MEO',3,4,55,1.62,0.07,TEAL,'M');
[0,90,180,-90].forEach((lon,i)=>sats.push({id:'G-0'+(i+1),kind:'GEO',inc:0,node:0,ph:Math.PI/2-lon*rad,sp:0,rr:2.2,col:PALE}));
sats.forEach(s=>{const o=[];for(let k=0;k<=140;k++){o.push(satAt(s,k/140*TAU,true));}s.orb=o;});
function satAt(s,a,raw){const x=Math.cos(a),z=Math.sin(a);const y=z*Math.sin(s.inc),zz=z*Math.cos(s.inc);
 return[(x*Math.cos(s.node)-zz*Math.sin(s.node))*s.rr,y*s.rr,(x*Math.sin(s.node)+zz*Math.cos(s.node))*s.rr];}
function satPos(s,t){return satAt(s,s.ph+t*s.sp);}
document.getElementById('sSats').textContent=sats.length;
// stars
const stars=[];for(let i=0;i<260;i++)stars.push({x:Math.random(),y:Math.random(),r:Math.random()*1.2+.3,p:Math.random()*TAU,s:.5+Math.random()*2});
// ---- cycle
const T=10;let cyc=-1,busyCount=0,simT=+(new URLSearchParams(location.search).get('t')||0);
const PH=[0,1,2,3].map(i=>$('p'+i));
const logEl=$('log'),logT=$('logT');
let focus=0;
function newCycle(){cyc++;clusters.forEach(c=>{c.active=Math.random()<0.6;
 c.votes=c.nodes.map(()=>Math.random()<(c.active?0.80:0.10)?1:0);c.fused=c.votes.some(v=>v)?1:0;if(c.fused)busyCount++;});
 $('sCyc').textContent=cyc+1;$('sBusy').textContent=busyCount;showLog();}
function showLog(){const c=clusters[focus];logT.textContent=c.name+', this cycle';
 logEl.innerHTML='Primary user: <b>'+(c.active?'<span class="a">ACTIVE</span>':'idle')+'</b><br>Votes: <b>'+c.votes.join(' ')+'</b><br>OR result: <b>'+(c.fused?'<span class="a">BUSY, do not transmit</span>':'FREE, may transmit')+'</b>';}
function pickSat(hub,t){let best=-1,bd=0;sats.forEach((s,i)=>{if(s.rr>1.3)return;const q=norm(satPos(s,t));const d=dot(q,hub);if(d*s.rr>1.03&&d>bd){bd=d;best=i;}});return best;}
// ---- ui: cluster list
const cl=$('clist');
clusters.forEach((c,i)=>{const b=document.createElement('button');b.innerHTML=c.name+'<span>fly to</span>';b.onclick=()=>{touring=false;$('tour').classList.remove('on');fly(i,2.4);};cl.appendChild(b);c.btn=b;});
function fly(i,z){focus=i;yawT=clusters[i].lon*rad;tiltT=Math.max(-1.1,Math.min(1.1,clusters[i].lat*rad));zoomT=z;clusters.forEach((c,k)=>c.btn.classList.toggle('on',k===i));showLog();}
// layers
document.querySelectorAll('#layers input').forEach(i=>i.onchange=()=>{L[i.dataset.l]=i.checked;});
if(reduce){const sp=document.querySelector('[data-l=spin]');sp.checked=false;}
// zoom controls
const zr=$('zr');
function setZ(z){zoomT=Math.max(ZMIN,Math.min(ZMAX,z));}
$('zin').onclick=()=>setZ(zoomT*1.35);$('zout').onclick=()=>setZ(zoomT/1.35);
zr.oninput=()=>{yawT=tiltT=null;setZ(sliderToZ(+zr.value));};
$('zreset').onclick=()=>{touring=false;$('tour').classList.remove('on');selected=-1;gsel.hidden=true;yawT=null;tiltT=null;zoomT=1;};
$('tour').onclick=()=>{touring=!touring;$('tour').classList.toggle('on',touring);if(touring){tourT=0;tourI=0;fly(0,2.3);}else{zoomT=1;yawT=tiltT=null;}};
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if(e.key==='+'||e.key==='=')setZ(zoomT*1.25);if(e.key==='-')setZ(zoomT/1.25);});
// ---- pointer
const ptrs=new Map();let drag=null,pinch0=null,moved=0,selected=-1;
const gsel=$('gsel');
box.addEventListener('pointerdown',e=>{if(e.target.closest('.gtoolbar,.glayers,.gsel'))return;box.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=0;
 if(ptrs.size===1){drag={x:e.clientX,y:e.clientY,yaw,tilt};}
 if(ptrs.size===2){const [a,b]=[...ptrs.values()];pinch0={d:Math.hypot(a.x-b.x,a.y-b.y),z:zoomT};drag=null;}
 box.classList.add('dragging');});
box.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(ptrs.size===2&&pinch0){const [a,b]=[...ptrs.values()];setZ(pinch0.z*Math.hypot(a.x-b.x,a.y-b.y)/pinch0.d);moved=99;return;}
 if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;moved=Math.max(moved,Math.hypot(dx,dy));
 if(moved>4){yawT=tiltT=null;if(touring){touring=false;$('tour').classList.remove('on');}
  const k=0.006/Math.max(.6,zoom*0.8);yaw=drag.yaw+dx*k;tilt=Math.max(-1.1,Math.min(1.1,drag.tilt+dy*k*0.85));}});
function up(e){if(!ptrs.has(e.pointerId))return;ptrs.delete(e.pointerId);
 if(ptrs.size===0){box.classList.remove('dragging');if(moved<=4&&drag){const r=box.getBoundingClientRect();pick(e.clientX-r.left,e.clientY-r.top);}drag=null;pinch0=null;}
 else if(ptrs.size===1){const p=[...ptrs.values()][0];drag={x:p.x,y:p.y,yaw,tilt};pinch0=null;}}
box.addEventListener('pointerup',up);box.addEventListener('pointercancel',up);
box.addEventListener('wheel',e=>{e.preventDefault();setZ(zoomT*Math.exp(-e.deltaY*0.0016));},{passive:false});
let screenSats=[];
function pick(x,y){let bi=-1,bd=16;screenSats.forEach(s=>{const d=Math.hypot(s.x-x,s.y-y);if(d<bd){bd=d;bi=s.i;}});
 selected=bi;if(bi<0){gsel.hidden=true;}}
function selInfo(t){if(selected<0)return;const s=sats[selected];const q=norm(satPos(s,t));
 const lat=Math.asin(q[1])/rad,lon=Math.atan2(q[0],q[2])/rad;
 const alt={LEO:'about 550 km',Polar:'about 800 km',MEO:'about 8,000 km',GEO:'about 35,786 km'}[s.kind];
 const per=s.sp?Math.round(TAU/s.sp):'fixed';
 const rel=clusters.filter(c=>c.sat===selected&&c.fused).map(c=>c.name);
 gsel.hidden=false;gsel.innerHTML='<button aria-label="Close" onclick="this.parentNode.hidden=true">&times;</button><h4>'+s.id+'</h4>Shell <b>'+s.kind+'</b><br>Altitude <b>'+alt+'</b> (illustrative)<br>Inclination <b>'+Math.round(s.inc/rad)+'&deg;</b><br>Over <b>'+lat.toFixed(1)+'&deg;, '+lon.toFixed(1)+'&deg;</b><br>Status <b>'+(rel.length?'<span class="a">relaying '+rel.join(', ')+'</span>':'idle')+'</b>';}
// ---- map
let mapLand=null;
function buildMapLand(){const w=mc.clientWidth,h=w/2;mapLand=document.createElement('canvas');mapLand.width=w*dpr;mapLand.height=h*dpr;const c=mapLand.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle='#3d4046';
 window.LAND.forEach(p=>{c.fillRect((p[1]+180)/360*w-1,(90-p[0])/180*h-1,2,2);});}
function mpos(v,w,h){const q=norm(v);return[(Math.atan2(q[0],q[2])/rad+180)/360*w,(90-Math.asin(q[1])/rad)/180*h];}
function drawMap(t){const w=mc.clientWidth,h=w/2;mx.clearRect(0,0,w,h);
 mx.strokeStyle='#22242a';mx.lineWidth=1;for(let i=1;i<12;i++){mx.beginPath();mx.moveTo(i*w/12,0);mx.lineTo(i*w/12,h);mx.stroke();}for(let i=1;i<6;i++){mx.beginPath();mx.moveTo(0,i*h/6);mx.lineTo(w,i*h/6);mx.stroke();}
 if(mapLand)mx.drawImage(mapLand,0,0,w,h);
 if(selected>=0){const s=sats[selected],q=norm(satPos(s,t));const ang=Math.acos(1/s.rr);const [px,py]=mpos(q,w,h);
  mx.strokeStyle=ACC;mx.globalAlpha=.5;mx.lineWidth=1;mx.setLineDash([3,4]);
  for(let sh=-1;sh<=1;sh++){mx.beginPath();for(let k=0;k<=72;k++){const b=k/72*TAU;
   // point at angular distance ang from q along bearing b
   const up=Math.abs(q[1])>.99?[1,0,0]:[0,1,0];const e1=norm(cross(up,q)),e2=cross(q,e1);
   const v=[q[0]*Math.cos(ang)+(e1[0]*Math.cos(b)+e2[0]*Math.sin(b))*Math.sin(ang),q[1]*Math.cos(ang)+(e1[1]*Math.cos(b)+e2[1]*Math.sin(b))*Math.sin(ang),q[2]*Math.cos(ang)+(e1[2]*Math.cos(b)+e2[2]*Math.sin(b))*Math.sin(ang)];
   const [x,y]=mpos(v,w,h);k?(Math.abs(x-lx)>w/2?mx.moveTo(x,y):mx.lineTo(x,y)):mx.moveTo(x,y);var lx=x;}mx.stroke();break;}
  mx.setLineDash([]);mx.globalAlpha=1;}
 sats.forEach((s,i)=>{const [x,y]=mpos(satPos(s,t),w,h);mx.fillStyle=i===selected?ACC:s.col;mx.globalAlpha=i===selected?1:.85;mx.beginPath();mx.arc(x,y,i===selected?4:s.kind==='GEO'?3:2,0,TAU);mx.fill();});mx.globalAlpha=1;
 clusters.forEach(c=>{const [x,y]=mpos(c.hub,w,h);mx.strokeStyle=c.fused?ACC:INK;mx.lineWidth=1.3;mx.beginPath();mx.arc(x,y,5+2*Math.sin(t*3),0,TAU);mx.stroke();
  mx.fillStyle='#8d8f95';mx.font='11px ui-monospace,Menlo,monospace';mx.fillText(c.name,x+9,y+4);});}
function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
// ---- drawing helpers
function dotc(p,col,r,a){ctx.globalAlpha=a==null?1:a;ctx.fillStyle=col;ctx.beginPath();ctx.arc(p.x,p.y,r,0,7);ctx.fill();ctx.globalAlpha=1;}
function ring(p,col,r,a){ctx.globalAlpha=Math.max(0,a);ctx.strokeStyle=col;ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(p.x,p.y,r,0,7);ctx.stroke();ctx.globalAlpha=1;}
function greatArc(a,b,n,lift){const out=[];const d=Math.acos(Math.max(-1,Math.min(1,dot(a,b))));
 for(let i=0;i<=n;i++){const t=i/n;const s1=Math.sin((1-t)*d)/Math.sin(d||1),s2=Math.sin(t*d)/Math.sin(d||1);
 const k=1+lift*Math.sin(Math.PI*t);out.push([(a[0]*s1+b[0]*s2)*k,(a[1]*s1+b[1]*s2)*k,(a[2]*s1+b[2]*s2)*k]);}return out;}
function line3(a,b,col,al,dash){const pa=pr(a),pb=pr(b);if(behind(pa)&&behind(pb))return;ctx.strokeStyle=col;ctx.globalAlpha=al;ctx.lineWidth=1.1;if(dash)ctx.setLineDash(dash);ctx.beginPath();ctx.moveTo(pa.x,pa.y);ctx.lineTo(pb.x,pb.y);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;}
function seg(f,n){let on=false;ctx.beginPath();for(let k=0;k<=n;k++){const p=pr(f(k));if(p.z>0){on?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);on=true}else on=false}ctx.stroke();}
function drawSat(s,i,t,front){const q=satPos(s,t),p=pr(q);const fr=p.z>=0;if(fr!==front)return;if(!fr&&behind(p))return;
 const sc=Math.min(1.8,.75+zoom*.35)*(s.kind==='GEO'?1.3:1);
 if(L.trails&&s.sp){ctx.strokeStyle=s.col;ctx.lineWidth=1;ctx.beginPath();let on=false;for(let k=7;k>=0;k--){const pq=pr(satAt(s,s.ph+(t-k*0.22)*s.sp));if(pq.z<0&&behind(pq)){on=false;continue;}ctx.globalAlpha=(8-k)/8*0.4;on?ctx.lineTo(pq.x,pq.y):ctx.moveTo(pq.x,pq.y);on=true;}ctx.stroke();ctx.globalAlpha=1;}
 ctx.save();ctx.translate(p.x,p.y);ctx.globalAlpha=fr?1:.55;
 if(s.kind==='GEO'){ctx.fillStyle=s.col;ctx.fillRect(-3*sc,-3*sc,6*sc,6*sc);ctx.fillRect(-11*sc,-1,6*sc,2);ctx.fillRect(5*sc,-1,6*sc,2);}
 else{ctx.fillStyle=s.col;ctx.fillRect(-2*sc,-2*sc,4*sc,4*sc);ctx.fillStyle=INK;ctx.fillRect(-7*sc,-.8,4*sc,1.6);ctx.fillRect(3*sc,-.8,4*sc,1.6);}
 if(i===selected){ctx.globalAlpha=1;ctx.strokeStyle=ACC;ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(0,0,10+2*Math.sin(t*5),0,7);ctx.stroke();}
 ctx.restore();
 if(fr)screenSats.push({i,x:p.x,y:p.y});}
// ---- frame
let last=performance.now(),mapAcc=0,viewAcc=1,lastSel=-2;
function frame(now){
 const dt=Math.min((now-last)/1000,0.05);last=now;
 // camera easing
 zoom+=(zoomT-zoom)*Math.min(1,dt*7);
 if(yawT!==null){let d=((yawT-yaw+Math.PI)%TAU+TAU)%TAU-Math.PI;yaw+=d*Math.min(1,dt*3.2);tilt+=(tiltT-tilt)*Math.min(1,dt*3.2);if(Math.abs(d)<.004&&Math.abs(tiltT-tilt)<.004)yawT=tiltT=null;}
 else if(!drag&&L.spin&&!touring&&true)yaw+=dt*0.1/Math.max(1,zoom*.6);
 if(touring&&yawT===null){tourT+=dt;if(tourT>5.5){tourT=0;tourI=(tourI+1)%clusters.length;fly(tourI,2.3);}}
 if(!zr.matches(':active'))zr.value=zToSlider(zoom);
 simT+=dt;const c0=Math.floor(simT/T);if(c0!==cyc)newCycle();
 const ph=simT%T;
 const phase=ph<2.5?0:ph<5?1:ph<6.5?2:ph<9?3:-1;
 PH.forEach((e,i)=>e.classList.toggle('on',i===phase));
 cy_=Math.cos(yaw);sy_=Math.sin(yaw);ct_=Math.cos(tilt);st_=Math.sin(tilt);Rn=R();
 screenSats=[];
 ctx.clearRect(0,0,W,H);
 const s=Rn,cx=W/2,cy=H/2;
 // stars
 for(const st of stars){const a=.35+.45*Math.sin(simT*st.s+st.p);ctx.globalAlpha=Math.max(.05,a)*.8;ctx.fillStyle=INK;const px=((st.x*W-yaw*14*st.r)%W+W)%W;ctx.fillRect(px,st.y*H,st.r,st.r);}
 ctx.globalAlpha=1;
 // atmosphere
 const gr=ctx.createRadialGradient(cx,cy,s*.97,cx,cy,s*1.13);gr.addColorStop(0,'rgba(95,179,196,.30)');gr.addColorStop(.35,'rgba(95,179,196,.08)');gr.addColorStop(1,'rgba(95,179,196,0)');
 ctx.fillStyle=gr;ctx.beginPath();ctx.arc(cx,cy,s*1.13,0,7);ctx.fill();
 ctx.fillStyle='#121317';ctx.strokeStyle='#33363c';ctx.lineWidth=1;ctx.beginPath();ctx.arc(cx,cy,s,0,7);ctx.fill();ctx.stroke();
 // graticule
 ctx.strokeStyle='#1e2024';
 for(let lat=-60;lat<=60;lat+=30)seg(k=>ll(lat,k*3.6-180),100);
 for(let lon=-180;lon<180;lon+=30)seg(k=>ll(k*1.8-90,lon),100);
 // only draw unique orbit per plane
 if(!sats._u){sats._u=true;const seen={};sats.forEach(sa=>{const k=sa.kind+sa.node.toFixed(3);sa._dup=!!seen[k];seen[k]=1;});}
 const allS=sats;
 drawOrbitsU(false);
 function drawOrbitsU(front){if(!L.orbits)return;ctx.lineWidth=1;ctx.setLineDash([2,5]);
  allS.forEach(sa=>{if(sa._dup||sa.kind==='GEO')return;ctx.strokeStyle=front?'#585b62':'#33353a';ctx.globalAlpha=front?(sa.kind==='LEO'?.3:.55):.4;
   let on=false;ctx.beginPath();sa.orb.forEach(q=>{const p=pr(q);const show=front?(p.z>=0):(p.z<0&&!behind(p));if(show){on?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);on=true}else on=false});ctx.stroke();});
  ctx.setLineDash([]);ctx.globalAlpha=1;}
 sats.forEach((sa,i)=>drawSat(sa,i,simT,false));
 // land with day/night
 const sunLon=(40-simT*1.5)*rad,sun=[Math.sin(sunLon)*.93,.36,Math.cos(sunLon)*.93];
 const ds=Math.max(1.2,1.1*Math.pow(zoom,.75));
 ctx.fillStyle='#8d9199';
 for(let i=0;i<land.length;i++){const v=land[i];const r=rot(v);if(r[2]>0.02){const day=L.night?Math.min(1,Math.max(0,(dot(v,sun)+.12)/.4)):1;ctx.globalAlpha=(.42+.58*day)*(.5+.5*r[2]);ctx.fillRect(Rn*r[0]+cx-ds/2,cy-Rn*r[1]-ds/2,ds,ds);}}
 ctx.globalAlpha=1;
 // clusters
 clusters.forEach((c,ci)=>{
  const hp=pr(c.hub);
  c.nodes.forEach((nv,ni)=>{const np=pr(nv);if(np.z<=0)return;
   const arc=greatArc(c.hub,nv,8,0);ctx.strokeStyle=MUT;ctx.globalAlpha=0.35;ctx.lineWidth=1;ctx.beginPath();arc.forEach((q,k)=>{const p=pr(q);k?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y)});ctx.stroke();ctx.globalAlpha=1;
   const voted=c.votes[ni];
   if(phase===0){const u=(ph/2.5);ring(np,voted?ACC:MUT,3+u*14*Math.min(2,zoom),1-u);}
   if(phase===1){const u=ease((ph-2.5)/1.8);const p=pr(lerp3(nv,c.hub,u));if(p.z>0)dotc(p,voted?ACC:MUT,2.2);}
   const nr=Math.min(5,2.6+zoom*.4);
   dotc(np,(ph>1.4&&ph<9&&voted)?ACC:'#9a9ca2',nr);
   if(voted&&ph>1.4&&ph<9)ring(np,ACC,nr+3,0.5);
  });
  if(hp.z>0){dotc(hp,INK,Math.min(6.5,3.8+zoom*.5));
   if(ci===0){ctx.strokeStyle=TEAL;ctx.lineWidth=1.2;ctx.strokeRect(hp.x-7,hp.y-7,14,14);}
   if(phase===2){const u=(ph-5)/1.5;ring(hp,c.fused?ACC:INK,5+u*16,1-u);}
   if(ph>6.2&&ph<9&&c.fused)ring(hp,ACC,8,0.9);
   if(L.labels&&zoom>1.15){ctx.fillStyle=INK;ctx.globalAlpha=Math.min(1,(zoom-1.15)*2);ctx.font='12px ui-monospace,Menlo,monospace';ctx.fillText(c.name,hp.x+10,hp.y-9);ctx.globalAlpha=1;}
  }
  if(phase!==3)c.sat=-1;
 });
 // relay: uplink -> ISL -> downlink
 if(phase===3){
  const gsat=pickSat(GS.hub,simT);
  clusters.forEach(c=>{if(!c.fused)return;const si=pickSat(c.hub,simT);c.sat=si;if(si<0)return;
   const a=satPos(sats[si],simT);const u1=ease((ph-6.5)/.9);
   line3(c.hub,a,ACC,.85,[4,4]);
   if(u1<1){const p=pr(lerp3(c.hub,a,u1));dotc(p,ACC,2.6);}
   let cur=a;
   if(gsat>=0&&gsat!==si&&c!==GS){const b=satPos(sats[gsat],simT);const u2=ease((ph-7.4)/.8);
    if(ph>7.4){line3(a,b,TEAL,.9,[2,3]);const p=pr(lerp3(a,b,u2));dotc(p,TEAL,2.6);}cur=b;}
   if(gsat>=0&&ph>8.2){const u3=ease((ph-8.2)/.8);const b=satPos(sats[gsat],simT);line3(b,GS.hub,TEAL,.9,[4,4]);const p=pr(lerp3(b,GS.hub,u3));dotc(p,TEAL,2.6);}
  });
  if(gsat>=0)clusters[0].gsat=gsat;
 }
 // satellite mesh links (arcs between neighbours in a LEO plane)
 if(L.isl){ctx.strokeStyle=TEAL;ctx.lineWidth=1;ctx.globalAlpha=.3;for(let i=0;i<sats.length;i++){const a=sats[i];if(a.kind!=='LEO')continue;const b=sats[i+1];if(!b||b.kind!=='LEO'||Math.abs(b.node-a.node)>1e-6)continue;
  const A=satPos(a,simT),B=satPos(b,simT);const arc=greatArc(norm(A),norm(B),6,a.rr-1);let on=false;ctx.beginPath();arc.forEach(q=>{const p=pr(q);if(p.z<0&&behind(p)){on=false;return;}on?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);on=true;});ctx.stroke();}ctx.globalAlpha=1;}
 drawOrbitsU(true);
 sats.forEach((sa,i)=>{if(sats[i]) drawSat(sa,i,simT,true);});
 // selection panel
 viewAcc+=dt;if(viewAcc>.4||selected!==lastSel){lastSel=selected;viewAcc=0;let n=0;sats.forEach(sa=>{if(dot(norm(satPos(sa,simT)),GS.hub)*sa.rr>1.0)n++;});$('sView').textContent=n;selInfo(simT);}
 $('gtag2').textContent='zoom '+zoom.toFixed(1)+'x';
 mapAcc+=dt;if(mapAcc>.05){mapAcc=0;drawMap(simT);}
 requestAnimationFrame(frame);
}
addEventListener('resize',size);size();
zr.value=zToSlider(1);
newCycle();fly(0,1);yawT=null;tiltT=null;zoomT=1;
requestAnimationFrame(frame);
window.__g={fly,setZ,select:i=>{selected=i;},sats,clusters};
})();
