(function(){
const cv=document.getElementById('g'),ctx=cv.getContext('2d'),box=document.getElementById('gs');
const ACC='#f0a63a',INK='#e8e6e1',DIM='#3a3c41',MUT='#7d8087';
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let W=0,H=0,dpr=1;
function size(){dpr=Math.min(devicePixelRatio||1,2);W=box.clientWidth;H=box.clientHeight;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);}
addEventListener('resize',size);size();
const rad=Math.PI/180;
let yaw=-70*rad,tilt=18*rad,drag=null,auto=!reduce;
function ll(lat,lon){const a=lat*rad,o=lon*rad;return[Math.cos(a)*Math.sin(o),Math.sin(a),Math.cos(a)*Math.cos(o)];}
function rot(v){ // yaw about y, tilt about x
 let x=v[0]*Math.cos(yaw)-v[2]*Math.sin(yaw),z=v[0]*Math.sin(yaw)+v[2]*Math.cos(yaw),y=v[1];
 let y2=y*Math.cos(tilt)-z*Math.sin(tilt),z2=y*Math.sin(tilt)+z*Math.cos(tilt);return[x,y2,z2];}
function R(){return Math.min(W,H)*0.37;}
function pr(v){const r=rot(v),s=R();return{x:W/2+r[0]*s,y:H/2-r[1]*s,z:r[2],r:r};}
// land dots
const land=window.LAND.map(p=>ll(p[0],p[1]));
// clusters: hub lat/lon, node offsets
const CL=[[17.4,78.5],[21.2,72.8,1],[48.8,9.5],[39,-98],[-14,-52],[-1,22],[35.5,138]].filter((c,i)=>i!==1);
const clusters=CL.map((c,i)=>{const off=[[2.6,-3.2],[-3.4,2.2],[3.8,3.6],[-2.2,-4]];
 return{hub:ll(c[0],c[1]),nodes:off.map(o=>ll(c[0]+o[0],c[1]+o[1])),votes:[0,0,0,0],active:false,fused:0};});
// satellites
const sats=[0,1,2,3,4].map(i=>({inc:[55,70,40,85,25][i]*rad,node:[0,1.3,2.6,3.9,5.1][i],ph:i*1.27,sp:[0.16,0.13,0.2,0.11,0.18][i],rr:1.28+i*0.02}));
function satPos(s,t){const a=s.ph+t*s.sp;const x=Math.cos(a),z=Math.sin(a);
 // orbit plane: inclination about x axis then rotate about y by node
 let y=z*Math.sin(s.inc);let zz=z*Math.cos(s.inc);
 let X=x*Math.cos(s.node)-zz*Math.sin(s.node),Z=x*Math.sin(s.node)+zz*Math.cos(s.node);
 return[X*s.rr,y*s.rr,Z*s.rr];}
function orbitPts(s){const out=[];for(let k=0;k<=120;k++){const a=k/120*Math.PI*2;const x=Math.cos(a),z=Math.sin(a);
 let y=z*Math.sin(s.inc),zz=z*Math.cos(s.inc);
 out.push([(x*Math.cos(s.node)-zz*Math.sin(s.node))*s.rr,y*s.rr,(x*Math.sin(s.node)+zz*Math.cos(s.node))*s.rr]);}return out;}
sats.forEach(s=>s.orb=orbitPts(s));
function behind(p){return p.z<0&&Math.hypot(p.x-W/2,p.y-H/2)<R();}
// cycle
const T=10;let cyc=-1;
const PH=[document.getElementById('p0'),document.getElementById('p1'),document.getElementById('p2'),document.getElementById('p3')];
const logEl=document.getElementById('log');
function newCycle(){cyc++;clusters.forEach(c=>{c.active=Math.random()<0.6;
 c.votes=c.nodes.map(()=>Math.random()<(c.active?0.80:0.10)?1:0);c.fused=c.votes.some(v=>v)?1:0;});
 const c=clusters[0];
 logEl.innerHTML='Primary user: <b>'+(c.active?'<span class="a">ACTIVE</span>':'idle')+'</b><br>Votes: <b>'+c.votes.join(' ')+'</b><br>OR result: <b>'+(c.fused?'<span class="a">BUSY, do not transmit</span>':'FREE, may transmit')+'</b>';}
function greatArc(a,b,n,lift){const out=[];const d=Math.acos(Math.max(-1,Math.min(1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2])));
 for(let i=0;i<=n;i++){const t=i/n;const s1=Math.sin((1-t)*d)/Math.sin(d||1),s2=Math.sin(t*d)/Math.sin(d||1);
 const k=1+lift*Math.sin(Math.PI*t);out.push([(a[0]*s1+b[0]*s2)*k,(a[1]*s1+b[1]*s2)*k,(a[2]*s1+b[2]*s2)*k]);}return out;}
function lerp3(a,b,t){return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];}
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
function norm(v){const l=Math.hypot(v[0],v[1],v[2]);return[v[0]/l,v[1]/l,v[2]/l];}
function dotc(p,col,r,a){ctx.globalAlpha=a==null?1:a;ctx.fillStyle=col;ctx.beginPath();ctx.arc(p.x,p.y,r,0,7);ctx.fill();ctx.globalAlpha=1;}
function ring(p,col,r,a){ctx.globalAlpha=a;ctx.strokeStyle=col;ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(p.x,p.y,r,0,7);ctx.stroke();ctx.globalAlpha=1;}
function ease(x){return x<0?0:x>1?1:x;}
let t0=performance.now(),last=t0,simT=+(new URLSearchParams(location.search).get("t")||0);
function frame(now){
 const dt=Math.min((now-last)/1000,0.05);last=now;if(!drag&&auto)yaw+=dt*0.12;simT+=dt;
 const c=Math.floor(simT/T);if(c!==cyc)newCycle();
 const ph=(simT%T);
 const phase=ph<2.5?0:ph<5?1:ph<6.5?2:ph<9?3:-1;
 PH.forEach((e,i)=>e.classList.toggle('on',i===phase));
 ctx.clearRect(0,0,W,H);
 const s=R(),cx=W/2,cy=H/2;
 // globe disc
 ctx.fillStyle='#131417';ctx.strokeStyle='#2e3035';ctx.lineWidth=1;ctx.beginPath();ctx.arc(cx,cy,s,0,7);ctx.fill();ctx.stroke();
 // graticule
 ctx.strokeStyle='#202226';ctx.lineWidth=1;
 for(let lat=-60;lat<=60;lat+=30){seg(k=>ll(lat,k*3.6-180),100);}
 for(let lon=-180;lon<180;lon+=30){seg(k=>ll(k*1.8-90,lon),100);}
 function seg(f,n){let on=false;ctx.beginPath();for(let k=0;k<=n;k++){const p=pr(f(k));if(p.z>0){on?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);on=true}else on=false}ctx.stroke();}
 // orbits behind
 drawOrbits(false);
 drawSats(false);
 // land dots
 ctx.fillStyle='#4a4d54';
 for(let i=0;i<land.length;i++){const p=pr(land[i]);if(p.z>0.02){const a=0.35+0.65*p.z;ctx.globalAlpha=a;ctx.fillRect(p.x-1,p.y-1,2,2);}}
 ctx.globalAlpha=1;
 // clusters
 clusters.forEach((cl,ci)=>{
  const hp=pr(cl.hub);
  cl.nodes.forEach((nv,ni)=>{const np=pr(nv);if(np.z<=0)return;
   // links
   const arc=greatArc(cl.hub,nv,10,0.0);
   ctx.strokeStyle=MUT;ctx.globalAlpha=0.35;ctx.lineWidth=1;ctx.beginPath();arc.forEach((q,k)=>{const p=pr(q);k?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y)});ctx.stroke();ctx.globalAlpha=1;
   // sensing ring in phase 0
   const voted=cl.votes[ni];
   if(phase===0){const u=(ph/2.5);ring(np,voted?ACC:MUT,3+u*14,1-u);}
   // vote pulse
   if(phase===1){const u=ease((ph-2.5)/1.8);const q=lerp3(nv,cl.hub,u);const p=pr(q);if(p.z>0)dotc(p,voted?ACC:MUT,2.2);}
   dotc(np,(phase>=0&&ph>1.4&&ph<9&&voted)?ACC:'#9a9ca2',3);
   if(voted&&ph>1.4&&ph<9)ring(np,ACC,6,0.5);
  });
  if(hp.z>0){dotc(hp,INK,4.2);
   if(phase===2){const u=(ph-5)/1.5;ring(hp,cl.fused?ACC:INK,5+u*16,1-u);}
   if(ph>6.2&&ph<9&&cl.fused){ring(hp,ACC,7,0.9);}
  }
  // uplink
  if(phase===3&&cl.fused){
   let best=-1,bd=0.0,sp=null;
   sats.forEach((sa,si)=>{const q=satPos(sa,simT);const d=dot(norm(q),cl.hub);if(d*sa.rr>1.02&&d>bd){bd=d;best=si;sp=q;}});
   if(best>=0){const hp3=cl.hub;const u=ease((ph-6.5)/2.2);
    ctx.strokeStyle=ACC;ctx.lineWidth=1.2;ctx.setLineDash([4,4]);ctx.globalAlpha=0.9;
    const a=pr(hp3),b=pr(sp);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;
    const p=pr(lerp3(hp3,sp,u));dotc(p,ACC,2.6);
    cl._beam=best;}
  }
 });
 drawOrbits(true);
 drawSats(true);
 function drawOrbits(front){ctx.lineWidth=1;ctx.strokeStyle=front?'#585b62':'#33353a';ctx.globalAlpha=front?0.7:0.6;ctx.setLineDash([2,5]);
  sats.forEach(sa=>{let on=false;ctx.beginPath();sa.orb.forEach((q,k)=>{const p=pr(q);const fr=p.z>=0||!behind(p);const show=front?(p.z>=0):(p.z<0&&behind(p));
   if(show){on?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);on=true}else on=false});ctx.stroke();});ctx.setLineDash([]);ctx.globalAlpha=1;}
 function drawSats(front){sats.forEach(sa=>{const p=pr(satPos(sa,simT));const vis=p.z>=0||!behind(p);
  if(front!==(p.z>=0))return;if(!vis)return;
  ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle=MUT;ctx.strokeStyle=INK;ctx.lineWidth=1;
  ctx.fillRect(-2.5,-2.5,5,5);ctx.fillStyle=INK;ctx.fillRect(-9,-1,5,2);ctx.fillRect(4,-1,5,2);ctx.restore();});}
 requestAnimationFrame(frame);
}
// interaction
box.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,yaw,tilt};box.setPointerCapture(e.pointerId);});
box.addEventListener('pointermove',e=>{if(!drag)return;yaw=drag.yaw+(e.clientX-drag.x)*0.006;tilt=Math.max(-1.1,Math.min(1.1,drag.tilt+(e.clientY-drag.y)*0.005));});
box.addEventListener('pointerup',()=>{drag=null;});
newCycle();requestAnimationFrame(frame);
})();
