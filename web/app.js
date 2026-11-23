(function(){
const R=window.RESULTS, N=R.config.n_samples, PFA=R.config.pfa_target;
const C={bg:'#17181b',line:'#26282c',text:'#e8e6e1',muted:'#8d8f95',dim:'#5d5f65',acc:'#f0a63a',g1:'#7d8087',g3:'#cfd0d3'};
const MONO='12px ui-monospace,"SF Mono",Menlo,Consolas,monospace';
const TOFF=+(new URLSearchParams(location.search).get('t')||0);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
// math
function erfc(x){const z=Math.abs(x),t=1/(1+.5*z);const r=t*Math.exp(-z*z-1.26551223+t*(1.00002368+t*(.37409196+t*(.09678418+t*(-.18628806+t*(.27886807+t*(-1.13520398+t*(1.48851587+t*(-.82215223+t*.17087277)))))))));return x>=0?r:2-r}
const Q=x=>.5*erfc(x/Math.SQRT2);
function Qinv(p){let lo=-8,hi=8;for(let i=0;i<60;i++){const m=(lo+hi)/2;Q(m)>p?lo=m:hi=m}return(lo+hi)/2}
const lin=db=>Math.pow(10,db/10);
const thr=1+Math.sqrt(2/N)*Qinv(PFA); // threshold in units of sigma^2
const h0=()=>({m:1,s:Math.sqrt(2/N)});
const h1=db=>{const s=lin(db);return{m:1+s,s:Math.sqrt((2+4*s)/N)}};
const pdTheory=db=>{const d=h1(db);return Q((thr-d.m)/d.s)};
const coop=(p,k)=>1-Math.pow(1-p,k);
const pdf=(x,m,s)=>Math.exp(-.5*((x-m)/s)**2)/(s*Math.sqrt(2*Math.PI));
let seed=7;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const gauss=()=>{let u=0,v=0;while(!u)u=rnd();v=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
const ease=t=>t<0?0:t>1?1:1-Math.pow(1-t,3);
// canvas
function setup(cv){const dpr=Math.min(devicePixelRatio||1,2);const w=cv.clientWidth,h=+cv.getAttribute('height');cv.width=w*dpr;cv.height=h*dpr;const x=cv.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);return{cv,x,w,h}}
function txt(x,s,px,py,col,al,font){x.fillStyle=col||C.muted;x.font=font||MONO;x.textAlign=al||'left';x.fillText(s,px,py)}
function pill(x,s,px,py,col,fill){x.font=MONO;const w=x.measureText(s).width+18;x.fillStyle=fill||'#1f2024';x.strokeStyle=col;x.lineWidth=1;rr(x,px,py-12,w,24,12);x.fill();x.stroke();txt(x,s,px+9,py+4,col)}
function rr(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()}
// data for scenes
const SN=1000,bpsk=[],n0=[],n1=[];for(let i=0;i<SN;i++){bpsk.push(rnd()<.5?-1:1);n0.push(gauss());n1.push(gauss())}
// run-time statistic data at -10 dB, normalized by sigma
const s10=Math.sqrt(lin(-10)); const run0=[],run1=[];{let a=0,b=0;for(let i=0;i<SN;i++){const x0=n0[i],x1=s10*bpsk[i]+n1[i];a+=x0*x0;b+=x1*x1;run0.push(a/(i+1));run1.push(b/(i+1))}}
// HERO
function hero(S,t){const{x,w,h}=S;x.clearRect(0,0,w,h);const chs=8,pad=28,cw=(w-pad*2)/chs,base=h-62,top=44;
const slot=Math.floor(t/3.2),ph=(t%3.2)/3.2;
const busy=i=>{const r=Math.sin((i+1)*12.9898+(slot+ (i%3==0?0:Math.floor(slot/2)))*78.233)*43758.5453;return (r-Math.floor(r))>.55};
for(let i=0;i<chs;i++){const x0=pad+i*cw;x.strokeStyle=C.line;x.lineWidth=1;x.beginPath();x.moveTo(x0,top);x.lineTo(x0,base);x.stroke();
const b=busy(i);const lvl=b?1:0;
// spectrum trace
x.beginPath();const steps=40;for(let k=0;k<=steps;k++){const u=k/steps,px=x0+u*cw;const nz=(Math.sin(k*1.7+t*3+i)*.5+Math.sin(k*3.1-t*5+i*2)*.5)*5;const lobe=lvl*Math.exp(-Math.pow((u-.5)/.22,2))*(h-top-110)*(0.88+.06*Math.sin(t*4+i));
const py=base-14-nz-lobe;k?x.lineTo(px,py):x.moveTo(px,py)}
x.strokeStyle=b?C.acc:C.g1;x.lineWidth=b?1.8:1.2;x.stroke();
if(b){x.lineTo(x0+cw,base);x.lineTo(x0,base);x.fillStyle='rgba(240,166,58,.10)';x.fill()}
txt(x,'CH '+(i+1),x0+cw/2,base+20,b?C.acc:C.dim,'center')}
x.strokeStyle=C.line;x.beginPath();x.moveTo(pad,base);x.lineTo(w-pad,base);x.stroke();
// node hops to nearest idle channel
let tgt=0;for(let i=0;i<chs;i++){if(!busy(i)){tgt=i;break}}let prev=tgt;
const nx=pad+(tgt+.5)*cw;const hop=ease(Math.min(ph*3,1));
const px0=(hero.px===undefined?nx:hero.px);const cur=px0+(nx-px0)*hop;if(ph>.95)hero.px=nx;
x.fillStyle=C.g3;x.beginPath();x.arc(cur,top-14,5,0,7);x.fill();
x.strokeStyle='rgba(207,208,211,.25)';x.beginPath();x.arc(cur,top-14,9+4*Math.sin(t*4),0,7);x.stroke();
txt(x,'IoT node: sensing, then transmitting on the first idle channel',pad,22,C.muted);
txt(x,'amber = licensed user active',w-pad,22,C.acc,'right')}
// STEP SCENES
function sceneProblem(S,t){const{x,w,h}=S;x.clearRect(0,0,w,h);const pad=28,rowY=130,rh=54;
txt(x,'Licensed band, occupancy over time',pad,34,C.muted);
const W=w-pad*2,seg=[0,.14,.30,.34,.52,.66,.72,.90,1],on=[0,1,0,1,0,1,0,1];
const sc=(t*.04)%1;x.save();x.beginPath();x.rect(pad,rowY,W,rh);x.clip();
for(let rep=-1;rep<2;rep++)for(let i=0;i<8;i++){if(!on[i])continue;const a=pad+(seg[i]+rep-sc)*W,b=pad+(seg[i+1]+rep-sc)*W;x.fillStyle='rgba(240,166,58,.16)';x.fillRect(a,rowY,b-a,rh);x.strokeStyle=C.acc;x.lineWidth=1;x.strokeRect(a+.5,rowY+.5,b-a-1,rh-1)}
x.restore();x.strokeStyle=C.line;x.strokeRect(pad+.5,rowY+.5,W-1,rh-1);
const nowX=pad+W*.5;x.strokeStyle=C.g3;x.lineWidth=1.5;x.beginPath();x.moveTo(nowX,rowY-16);x.lineTo(nowX,rowY+rh+16);x.stroke();txt(x,'now',nowX,rowY-24,C.g3,'center');
// is busy at now
const p=((.5+sc)%1);let busy=false;for(let i=0;i<8;i++){if(on[i]&&p>=seg[i]&&p<seg[i+1])busy=true}
txt(x,'Owner is '+(busy?'ACTIVE':'IDLE')+' right now',nowX,rowY+rh+42,busy?C.acc:C.g3,'center');
txt(x,'The node cannot see this directly. It must infer it from received energy.',pad,rowY+rh+78,C.dim);
pill(x,'Missed detection: node transmits over the owner',pad,h-92,C.acc);
pill(x,'False alarm: node stays quiet in an idle band',pad,h-52,C.g1)}
function wave(x,arr,x0,y0,w,hh,off,col,lw,dash){x.beginPath();const pts=170;for(let k=0;k<pts;k++){const i=(Math.floor(off)+k)%SN;const px=x0+k/(pts-1)*w;const py=y0-arr(i)*hh;k?x.lineTo(px,py):x.moveTo(px,py)}x.strokeStyle=col;x.lineWidth=lw;x.setLineDash(dash||[]);x.stroke();x.setLineDash([])}
function sceneSamples(S,t){const{x,w,h}=S;x.clearRect(0,0,w,h);const pad=28,W=w-pad*2,off=t*30,sn=Math.sqrt(lin(-3));
txt(x,'H0  primary absent: noise only',pad,34,C.g3);
x.strokeStyle=C.line;x.beginPath();x.moveTo(pad,110);x.lineTo(w-pad,110);x.stroke();
wave(x,i=>n0[i]*.42,pad,110,W,34,off,C.g1,1.3);
txt(x,'H1  primary present: BPSK + noise',pad,h/2+14,C.acc);
x.strokeStyle=C.line;x.beginPath();x.moveTo(pad,h/2+90);x.lineTo(w-pad,h/2+90);x.stroke();
wave(x,i=>(sn*bpsk[i]+n1[i])*.42,pad,h/2+90,W,34,off,C.acc,1.3);
wave(x,i=>sn*bpsk[i]*.42,pad,h/2+90,W,34,off,'rgba(232,230,225,.35)',1,[4,4]);
txt(x,'dashed: hidden BPSK symbols',w-pad,h/2+14,C.dim,'right');
txt(x,'drawn at \u22123 dB so the signal is visible. At \u221210 dB it is buried.',pad,h-24,C.dim);
S.capR='N = '+N+' samples'}
function sceneEnergy(S,t){const{x,w,h}=S;x.clearRect(0,0,w,h);const L=56,Rr=w-28,T0=44,B=h-62;const cyc=7,u=(t%cyc)/cyc,k=Math.max(2,Math.floor(ease(Math.min(u/.78,1))*(SN-1))+1);
const ymin=.8,ymax=1.4;const X=i=>L+(Math.log10(i)-Math.log10(40))/(Math.log10(SN)-Math.log10(40))*(Rr-L),Y=v=>B-(v-ymin)/(ymax-ymin)*(B-T0);
x.strokeStyle=C.line;x.lineWidth=1;for(const v of[1,1.1,1.2]){x.beginPath();x.moveTo(L,Y(v));x.lineTo(Rr,Y(v));x.stroke();txt(x,v.toFixed(1),L-8,Y(v)+4,C.dim,'right')}
for(const i of[40,100,300,1000]){txt(x,String(i),X(i),B+20,C.dim,'center')}
txt(x,'samples averaged so far',(L+Rr)/2,B+44,C.dim,'center');
x.setLineDash([5,5]);x.strokeStyle=C.g3;x.beginPath();x.moveTo(L,Y(thr));x.lineTo(Rr,Y(thr));x.stroke();x.setLineDash([]);txt(x,'threshold \u03b3',L+6,Y(thr)-8,C.g3,'left');
function tr(arr,col){x.beginPath();for(let i=40;i<=k;i++){const px=X(i),py=Math.max(T0,Math.min(B,Y(arr[i-1])));i>40?x.lineTo(px,py):x.moveTo(px,py)}x.strokeStyle=col;x.lineWidth=1.8;x.stroke()}
tr(run0,C.g1);tr(run1,C.acc);
txt(x,'owner absent',Rr-120,30,C.g1,'right');txt(x,'owner present',Rr,30,C.acc,'right');x.fillStyle=C.g1;x.fillRect(Rr-224,26,12,2);x.fillStyle=C.acc;x.fillRect(Rr-108,26,12,2);
txt(x,'Running energy average, \u221210 dB',L,30,C.muted);S.capR='n = '+k}
function distPaths(db,x,L,Rr,T0,B,xmin,xmax){const a=h0(),b=h1(db);let pk=Math.max(pdf(a.m,a.m,a.s),pdf(b.m,b.m,b.s));return{X:v=>L+(v-xmin)/(xmax-xmin)*(Rr-L),Y:p=>B-p/pk*(B-T0)*.9,a,b}}
function drawDist(S,db,prog,showTicks){const{x,w,h}=S;x.clearRect(0,0,w,h);const L=24,Rr=w-24,T0=40,B=h-50;const b=h1(db);const xmin=.8,xmax=Math.max(1.3,b.m+.18);
const{X,Y,a}=distPaths(db,x,L,Rr,T0,B,xmin,xmax);
const tx=X(thr);
function area(m,s,from,col){x.beginPath();x.moveTo(X(from),B);for(let v=from;v<=xmax;v+=(xmax-xmin)/200)x.lineTo(X(v),Y(pdf(v,m,s)));x.lineTo(X(xmax),B);x.closePath();x.fillStyle=col;x.fill()}
const sw=Math.min(1,prog);
x.save();x.beginPath();x.rect(L,0,(Rr-L)*sw+1,h);x.clip();
area(b.m,b.s,thr,'rgba(240,166,58,.20)');area(a.m,a.s,thr,'rgba(125,128,135,.32)');
function curve(m,s,col){x.beginPath();for(let v=xmin;v<=xmax;v+=(xmax-xmin)/300){const px=X(v),py=Y(pdf(v,m,s));v>xmin?x.lineTo(px,py):x.moveTo(px,py)}x.strokeStyle=col;x.lineWidth=1.8;x.stroke()}
curve(a.m,a.s,C.g1);curve(b.m,b.s,C.acc);x.restore();
x.strokeStyle=C.line;x.beginPath();x.moveTo(L,B);x.lineTo(Rr,B);x.stroke();
for(let v=.8;v<=xmax+.001;v+=.1){txt(x,v.toFixed(1),X(v),B+18,C.dim,'center')}
if(prog>.6){const a2=Math.min(1,(prog-.6)/.4);x.globalAlpha=a2;x.setLineDash([5,5]);x.strokeStyle=C.g3;x.beginPath();x.moveTo(tx,T0-4);x.lineTo(tx,B);x.stroke();x.setLineDash([]);txt(x,'\u03b3',tx,T0-10,C.g3,'center');
const pd=pdTheory(db);const lblX=Math.min(Rr-6,tx+14);
txt(x,'Pd = '+pd.toFixed(2),Math.min(Rr,Math.max(tx+10,w*.62)),T0+22,C.acc,'left');
txt(x,'Pfa = '+PFA.toFixed(2),Math.max(L,tx-10),B-14-0,C.g1,'right');x.globalAlpha=1}
txt(x,'noise only (H0)',X(a.m),T0+8+(db>-6?0:0),C.g1,'center');txt(x,'signal present (H1)',X(b.m)+(b.m-a.m<.12?58:0),T0+(b.m-a.m<.12?-2:8),C.acc,'center')}
let distS=0;function sceneDist(S,t){const u=(t%8)/8;const prog=Math.min(1,u/.5);drawDist(S,-10,reduce?1:prog,true);S.capR='SNR \u221210 dB, N = '+N}
// cooperation
function sceneCoop(S,t){const{x,w,h}=S;x.clearRect(0,0,w,h);const cyc=5,ci=Math.floor(t/cyc),u=(t%cyc)/cyc;
const K=5,fx=w-120,fy=h/2,nodes=[];for(let i=0;i<K;i++)nodes.push({x:110,y:70+i*((h-170)/(K-1))});
// outcomes: each cycle, deterministic
const det=nodes.map((n,i)=>{const r=Math.sin((ci+1)*91.7+i*17.3)*43758.5453;return(r-Math.floor(r))<.8});
if(ci%4===0)det[0]=false; // show a miss
const sense=ease(u/.25),rep=ease((u-.25)/.3),fuse=ease((u-.58)/.15);
// primary tower
x.strokeStyle=C.acc;x.lineWidth=1.6;x.beginPath();x.moveTo(34,h/2-20);x.lineTo(34,h/2+22);x.moveTo(24,h/2-12);x.lineTo(34,h/2-22);x.lineTo(44,h/2-12);x.stroke();txt(x,'owner',34,h/2+44,C.acc,'center');
let cnt=0;
nodes.forEach((n,i)=>{
 x.strokeStyle='rgba(240,166,58,'+(.35*(1-sense)*(u<.3?1:0)+.0)+')';x.beginPath();x.moveTo(44,h/2);x.lineTo(n.x-14,n.y);x.stroke();
 const d=det[i]&&u>.2;if(d)cnt++;
 x.fillStyle=C.bg;x.strokeStyle=d?C.acc:C.g1;x.lineWidth=1.4;x.beginPath();x.arc(n.x,n.y,13,0,7);x.fill();x.stroke();
 txt(x,'N'+(i+1),n.x,n.y+4,d?C.acc:C.g1,'center');
 txt(x,u>.2?(det[i]?'busy':'idle'):'sensing',n.x+22,n.y+4,u>.2?(det[i]?C.acc:C.g1):C.dim);
 // pulse to fusion
 x.strokeStyle=C.line;x.lineWidth=1;x.beginPath();x.moveTo(n.x+70,n.y);x.lineTo(fx-46,fy+(i-2)*8);x.stroke();
 if(det[i]&&rep>0&&rep<1){const px=n.x+70+(fx-46-n.x-70)*rep,py=n.y+(fy+(i-2)*8-n.y)*rep;x.fillStyle=C.acc;x.beginPath();x.arc(px,py,3.5,0,7);x.fill()}
 if(det[i]&&rep>=1){x.strokeStyle='rgba(240,166,58,.7)';x.beginPath();x.moveTo(n.x+70,n.y);x.lineTo(fx-46,fy+(i-2)*8);x.stroke()}
});
// fusion
x.fillStyle=C.bg;x.strokeStyle=fuse>0&&cnt>0?C.acc:C.g1;x.lineWidth=1.6;rr(x,fx-46,fy-44,92,88,10);x.fill();x.stroke();
txt(x,'FUSION',fx,fy-14,C.muted,'center');txt(x,'OR rule',fx,fy+2,C.dim,'center');
const res=cnt>0?'BUSY':'IDLE';txt(x,fuse>0.5?res:'...',fx,fy+28,fuse>.5&&cnt>0?C.acc:C.g3,'center','600 14px ui-monospace,Menlo,monospace');
const kk=det.filter(Boolean).length;
txt(x,'Cycle '+(ci+1)+': owner is transmitting. '+kk+' of 5 nodes detected it.',28,28,C.muted);
txt(x,(kk===0?'All five missed (rare).':'Band declared busy: owner protected.')+(det[0]?'':' N1 missed, the others covered.'),28,h-24,C.dim);
S.capR='Pd at \u221210 dB: 0.80 \u2192 0.995 \u2192 1.00'}
const scenes=[sceneProblem,sceneSamples,sceneEnergy,sceneDist,sceneCoop],caps=['The problem','The measurement','The statistic','The threshold','Cooperation'];
// loop management
const items=[];let vis=new Map();
function reg(cv,fn){const S=setup(cv);S.fn=fn;S.t0=performance.now();items.push(S);const io=new IntersectionObserver(e=>{vis.set(S,e[0].isIntersecting)},{threshold:0});io.observe(cv);return S}
const heroS=reg(document.getElementById('hero'),hero);
const sceneS=reg(document.getElementById('scene'),(S,t)=>scenes[cur](S,t));
const distS2=reg(document.getElementById('dist'),(S,t)=>{drawDist(S,+snrEl.value,1,true)});
let cur=+(new URLSearchParams(location.search).get('step')||0);const capL=document.getElementById('capL'),capR=document.getElementById('capR');
function frame(now){for(const S of items){if(!vis.get(S))continue;const t=(now-S.t0)/1000+TOFF;S.fn(S,reduce?(S.fn===hero?2:3):t);if(S===sceneS){capL.textContent='Step '+(cur+1)+' of 5: '+caps[cur];capR.textContent=S.capR||''}}requestAnimationFrame(frame)}
requestAnimationFrame(frame);
addEventListener('resize',()=>{items.forEach(S=>{const n=setup(S.cv);S.x=n.x;S.w=n.w;S.h=n.h})});
// steps observer
const stepEls=[...document.querySelectorAll('.step')];
const so=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){stepEls.forEach(s=>s.classList.remove('on'));e.target.classList.add('on');const n=+e.target.dataset.s;if(n!==cur){cur=n;sceneS.t0=performance.now()}}})},{rootMargin:'-40% 0px -40% 0px'});
stepEls.forEach(s=>so.observe(s));
// explorer
const snrEl=document.getElementById('snr');let K=3;
function upd(){const db=+snrEl.value,p=pdTheory(db),i=db+20;const pd=coop(p,K);const sim=R.cooperative.pd_sim[K][i];const pf=coop(PFA,K);
document.getElementById('snrV').textContent=(db<0?'\u2212'+Math.abs(db):'+'+db)+' dB';
document.getElementById('pdV').textContent=pd.toFixed(3);document.getElementById('pdS').textContent=sim.toFixed(3);document.getElementById('pfV').textContent=pf.toFixed(2);
document.getElementById('pdB').style.width=pd*100+'%';document.getElementById('pdSB').style.width=sim*100+'%';document.getElementById('pfB').style.width=pf*100+'%';
document.getElementById('distR').textContent='single node: Pd '+p.toFixed(2)+', Pfa 0.10';
document.getElementById('exNote').textContent=K===1?'One node: detection depends entirely on its own measurement. Weak signals are missed often.':'With '+K+' nodes on the OR rule, a miss needs every node to miss. Detection rises, and so does the false-alarm rate because any single false alarm blocks the band.'}
snrEl.addEventListener('input',upd);
document.querySelectorAll('#seg button').forEach(b=>{b.onclick=()=>{K=+b.dataset.k;document.querySelectorAll('#seg button').forEach(x=>x.classList.toggle('on',x===b));upd()};if(+b.dataset.k===K)b.classList.add('on')});upd();
// charts
const NS='http://www.w3.org/2000/svg';function el(n,a,p){const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
const colK={1:C.g1,3:C.g3,5:C.acc};
function chart(id,xmin,xmax,xt,yt,xl,fmtx){const s=document.getElementById(id),L=44,Rr=500,T=14,B=290;const X=v=>L+(v-xmin)/(xmax-xmin)*(Rr-L),Y=v=>B-v*(B-T);
for(const v of yt){el('line',{x1:L,x2:Rr,y1:Y(v),y2:Y(v),stroke:C.line},s);const t=el('text',{x:L-8,y:Y(v)+4,fill:C.dim,'font-size':11,'text-anchor':'end','font-family':'ui-monospace,Menlo,monospace'},s);t.textContent=v.toFixed(1)}
for(const v of xt){const t=el('text',{x:X(v),y:B+20,fill:C.dim,'font-size':11,'text-anchor':'middle','font-family':'ui-monospace,Menlo,monospace'},s);t.textContent=fmtx(v)}
const t=el('text',{x:(L+Rr)/2,y:B+42,fill:C.muted,'font-size':11,'text-anchor':'middle','font-family':'ui-monospace,Menlo,monospace'},s);t.textContent=xl;return{s,X,Y}}
function path(c,xs,ys,col,w){const d=xs.map((v,i)=>(i?'L':'M')+c.X(v).toFixed(1)+' '+c.Y(ys[i]).toFixed(1)).join('');return el('path',{d,fill:'none',stroke:col,'stroke-width':w||1.8,pathLength:1,'stroke-dasharray':1,'stroke-dashoffset':reduce?0:1,'class':'draw'},c.s)}
const snrs=R.config.snr_db,c1=chart('c1',-20,5,[-20,-15,-10,-5,0,5],[0,.2,.4,.6,.8,1],'SNR (dB)',v=>v);
[1,3,5].forEach(k=>{path(c1,snrs,R.cooperative.pd_theory[k],colK[k]);snrs.forEach((v,i)=>el('circle',{cx:c1.X(v),cy:c1.Y(R.cooperative.pd_sim[k][i]),r:2.4,fill:colK[k],opacity:.9},c1.s))});
const m10=el('line',{x1:c1.X(-10),x2:c1.X(-10),y1:14,y2:290,stroke:C.dim,'stroke-dasharray':'3 4'},c1.s);
const lg=(id,txtv)=>{document.getElementById(id).innerHTML=[1,3,5].map(k=>'<span><i style="background:'+colK[k]+'"></i>'+k+(k===1?' node':' nodes')+'</span>').join('')+(txtv||'')};
lg('lg1','<span style="color:#5d5f65">dashed: &minus;10 dB</span>');
const c2=chart('c2',0,1,[0,.2,.4,.6,.8,1],[0,.2,.4,.6,.8,1],'False-alarm probability',v=>v.toFixed(1));
[1,3,5].forEach(k=>path(c2,R.roc_at_minus10db[k].pfa,R.roc_at_minus10db[k].pd,colK[k],2));lg('lg2');
const tb=document.getElementById('tb');[1,3,5].forEach(k=>{const i=10,pdt=coop(pdTheory(-10),k);const tr=document.createElement('tr');tr.innerHTML='<td class="n">'+k+'</td><td class="n">'+R.cooperative.pd_sim[k][i].toFixed(3)+'</td><td class="n">'+pdt.toFixed(3)+'</td><td class="n">'+R.cooperative.pfa_sim[k].toFixed(3)+'</td><td class="n">'+coop(PFA,k).toFixed(3)+'</td>';tb.appendChild(tr)});
// reveal + draw
const rio=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');e.target.querySelectorAll('.draw').forEach((p,i)=>{p.style.transition='stroke-dashoffset 1.6s cubic-bezier(.3,.7,.2,1) '+i*.15+'s';p.style.strokeDashoffset=0});rio.unobserve(e.target)}}),{threshold:.2});
document.querySelectorAll('.card,.item,.stat,.explore>*,table').forEach(e=>{e.classList.add('reveal');rio.observe(e)});
})();
