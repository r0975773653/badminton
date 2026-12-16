/* 羽球雙打：你控制 1 人，隊友與對手 2 人為電腦 */
(function(){
const CW=6.1,CL=13.4,NET=6.7,SHORT=1.98;
const STATS=[['spd','移動'],['reach','接球範圍'],['pow','球速'],['width','落點寬度'],['depth','擊球深度'],['ctrl','穩定度'],['pos','跑位']];
function seed(str){let h=2166136261;for(const c of str){h^=c.codePointAt(0);h=Math.imul(h,16777619)}return()=>{h^=h<<13;h^=h>>>17;h^=h<<5;return((h>>>0)%10000)/10000}}
function baseStats(name){const r=seed('bd:'+name),o={};for(const[k]of STATS)o[k]=3+Math.floor(r()*6);return o}
const GRADE_ST=[[1,1,1,1,1,1,1],[1,2,1,1,2,2,1],[2,2,2,2,3,3,2],[3,3,3,2,4,3,2],[4,3,3,3,4,4,3],[4,4,4,4,5,4,3],[5,5,5,4,5,5,4],[5,5,5,5,6,5,5],[6,6,6,6,6,6,5],[7,6,6,6,7,7,7],[7,7,7,7,7,7,7],[8,7,7,8,8,8,8],[8,8,8,8,8,8,8],[9,8,9,8,9,8,8],[9,9,9,9,9,9,9],[10,9,10,9,9,9,9],[10,10,10,10,10,9,10],[10,10,10,10,10,10,10]];
function gradeStats(g){const r=GRADE_ST[(g|0)-1];if(!r)return null;const o={};STATS.forEach(([k],i)=>o[k]=r[i]);return o}
const sumSt=o=>STATS.reduce((a,[k])=>a+(+o[k]||0),0);
function statsFor(name,lv=1,custom,grade){const gs=gradeStats(grade);if(gs){const c=custom&&Object.keys(custom).length?custom:null;if(c&&sumSt(c)<=sumSt(gs)){const o={};for(const[k]of STATS)o[k]=Math.max(1,Math.min(10,+c[k]||1));return o}return gs}const b=custom&&Object.keys(custom).length?custom:baseStats(name),bonus=Math.floor((lv-1)/3),o={};for(const[k]of STATS)o[k]=Math.min(10,(+b[k]||1)+bonus);return o}
const LOOK={skin:['#f6d7b8','#e8b58f','#c68a5e','#8d5a3b'],hairc:['#1b1b1f','#5a3a22','#b07a3a','#d9d2c5','#c0392b'],
  shirt:['#0a5cff','#e6261f','#ffb400','#00a05a','#14181f','#ffffff','#8e44ad','#ff7ab6'],
  hair:['短髮','平頭','長髮','馬尾','刺蝟頭','光頭'],acc:['無','頭帶','眼鏡','帽子'],hand:['右手','左手']};
function defaultLook(name){const r=seed('look:'+name),pick=a=>Math.floor(r()*a.length);
  return{skin:pick(LOOK.skin),hairc:pick(LOOK.hairc),shirt:pick(LOOK.shirt),hair:pick(LOOK.hair.slice(0,5)),acc:r()<.5?0:1+pick([1,2,3]),hand:r()<.15?1:0}}
// 真人立繪（Gemini 生成、已去背）：lk.full＝全身、lk.img＝頭像；圖載好前先用向量小人
const IMG={};function pimg(u){if(!u)return null;let i=IMG[u];if(!i){i=IMG[u]=new Image();i.onload=()=>dispatchEvent(new Event('bd-img'));i.src=u}return i.complete&&i.naturalWidth?i:null}
// 全身骨架動畫（彈簧物理）：髖部帶動、腳踩地反推腿角、上身分段彎曲、頭部延遲、手臂慣性甩拍
// 圖層：軀幹 lk.tor、左右腿 lk.lgL/lgR（lk.lg=[胯下y,左腿x,右腿x]）、持拍手臂 lk.arm 繞 lk.pv
// o：sp 速度、dir 螢幕移動方向、ht 擊球後秒數、hk n/s/w、ready、hop、unst、cel、st 每位球員的動畫狀態（跨幀保存）
const RIG_H=4.8;
const ez=x=>x<0?0:x>1?1:x*x*(3-2*x),lerp=(a,b,k)=>a+(b-a)*k;
// [剛度, 阻尼比]：阻尼比 <1 會過衝回彈＝慣性感
const SPR={hx:[90,.7],dy:[150,.65],bd:[110,.55],ar:[520,.42],fL:[200,.8],fR:[200,.8],lL:[320,.85],lR:[320,.85],sx:[160,.5],jp:[240,.8],hd:[45,.45],tw:[120,.6]};
function rigTarget(lk,o,st,t){
  const[a1,a2]=lk.sw||[-0.55,1.6],fl=o.flip?-1:1,dir=(o.dir||0)*fl,run=Math.min(1,(o.sp||0)/2.2),ph=st.ph||0,br=Math.sin(t*2.2+(o.seed||0));
  const T={hx:0,dy:0.02+br*0.012,bd:br*0.015,ar:br*0.05,fL:0,fR:0,lL:0,lR:0,sx:1,jp:0,tw:0};
  if(o.ready){T.dy+=0.17;T.fL-=0.28;T.fR+=0.28;T.bd+=0.08;T.ar=a1*0.4;T.hx+=Math.sin(t*5)*0.04}
  if(o.hop>0&&o.hop<1){T.jp+=Math.sin(o.hop*Math.PI)*0.3}
  if(run>0.05){const s=Math.sin(ph),c=Math.cos(ph);
    T.fL+=(s*0.5-dir*0.08)*run;T.fR+=(-s*0.5-dir*0.08)*run;T.lL+=Math.max(0,c)*0.22*run;T.lR+=Math.max(0,-c)*0.22*run;
    T.hx+=(dir*0.1+s*0.05)*run;T.dy+=(0.08+Math.abs(c)*0.07)*run;T.jp+=Math.abs(s)*0.06*run;T.bd+=dir*0.32*run+Math.abs(c)*0.04*run;T.ar+=-s*0.45*run;T.tw+=s*0.06*run}
  if(o.unst>0){const u=Math.min(1,o.unst/0.32);T.hx+=Math.sin(t*16)*0.12*u;T.bd+=Math.sin(t*16+1)*0.18*u;T.ar+=Math.sin(t*13)*0.4*u;T.fL-=0.2*u;T.fR+=0.2*u}
  if(o.cel){const k=Math.abs(o.cel),f=1-ez((k-0.6)/0.4);if(o.cel>0){T.jp+=Math.abs(Math.sin(k*Math.PI*2.2))*0.5*f;T.ar=lerp(T.ar,a1*1.3,f);T.bd-=0.12*f;T.fL-=0.12*f;T.fR+=0.12*f}else{T.dy+=0.1*f;T.bd+=0.22*f;T.ar=lerp(T.ar,0.35,f)}}
  const ht=o.ht;if(ht!=null&&ht>=0){
    if(o.hk==='s'&&ht<0.72){const k=ht/0.72;
      if(k<0.14){T.dy=0.3;T.bd=0.12;T.ar=a1*1.3;T.fL=-0.25;T.fR=0.25;T.sx=0.96}
      else if(k<0.8){const u=(k-0.14)/0.66;T.jp=Math.sin(u*Math.PI)*1.25;T.lL=0.35;T.lR=0.2;T.fL=-0.35;T.fR=-0.15;T.dy=0;
        if(u<0.42){T.bd=-0.38;T.ar=a1*1.5;T.sx=0.9;T.tw=-0.08}else if(u<0.62){T.bd=0.42;T.ar=a2*1.15;T.sx=1.07;T.tw=0.1}else{T.bd=0.15;T.ar=a2*0.6}}
      else{T.dy=0.32;T.fL=-0.35;T.fR=0.35;T.bd=0.22;T.ar=0.3}}
    else if(o.hk==='w'&&ht<0.8){const k=ht/0.8,d=dir||fl;if(k<0.6){T.hx=d*0.75;T.dy=0.5;T.bd=d*0.62;T.fL=d>0?-0.3:-1.2;T.fR=d>0?1.2:0.3;T.ar=a2*1.05;T.lL=T.lR=0;T.sx=1.04}}
    else if(ht<0.5){const k=ht/0.5;
      if(k<0.2){T.ar=a1*1.25;T.bd=-0.28;T.hx=-0.16;T.sx=0.93;T.fL=-0.3;T.fR=0.1;T.dy=0.1;T.tw=-0.06}
      else if(k<0.45){T.ar=a2*1.05;T.bd=0.38;T.hx=0.2;T.sx=1.05;T.fL=-0.3;T.fR=0.16;T.dy=0.14;T.tw=0.07}
      else{T.bd=0.08;T.hx=0.04;T.dy=0.08}}}
  st.trail=ht!=null&&ht>=0&&((o.hk==='s'&&ht>0.36&&ht<0.52)||(o.hk==='w'&&ht<0.22)||(o.hk!=='s'&&o.hk!=='w'&&ht>0.08&&ht<0.24))?1:0;
  st.sweat=o.hk==='w'&&ht!=null&&ht<0.8?1-ht/0.8:0;
  return T}
function rigStep(lk,o,st,t){
  const dt=Math.min(0.05,Math.max(0.001,t-(st.t||t-0.016)));st.t=t;
  const run=Math.min(1,(o.sp||0)/2.2);st.ph=(st.ph||0)+dt*(8+(o.sp||0)*2.2)*(run>0.05?1:0);
  const T=rigTarget(lk,o,st,t);if(!st.v){st.v={};st.w={};for(const k in SPR){st.v[k]=T[k]!=null?T[k]:0;st.w[k]=0}}
  for(const k in SPR){const[kk,z]=SPR[k],tg=k==='hd'?st.v.bd:T[k],x=st.v[k],w=st.w[k],a=kk*(tg-x)-2*z*Math.sqrt(kk)*w;st.w[k]=w+a*dt;st.v[k]=x+st.w[k]*dt}
  st.arV=st.w.ar;return st.v}
function paintRig(c,lk,tor,cx,cy,R,o){
  const L=pimg(lk.lgL),Rr=pimg(lk.lgR),am=lk.arm&&pimg(lk.arm);if(!L||!Rr)return false;
  const t=performance.now()/1000,st=o.st||(paintRig._s[lk.tor]||(paintRig._s[lk.tor]={})),V=rigStep(lk,o,st,t),fl=o.flip?-1:1;
  const h=R*RIG_H,w=h*tor.naturalWidth/tor.naturalHeight,lg=lk.lg,X0=-w/2,hipY=-h+lg[0]*h,legLen=h-lg[0]*h;
  const dyP=V.dy*R,jp=Math.max(0,V.jp)*R,hx=V.hx*R;
  if(o.sp>1.2||(o.ht!=null&&o.ht<0.8&&(o.hk==='w'||(o.hk==='s'&&o.ht>0.55)))){c.save();const pw=Math.min(1,(o.sp||0)/3)+(o.hk==='w'||o.hk==='s'?0.7:0);for(let i=0;i<4;i++){const f=((t*2.4+i/4+(o.seed||0))%1);c.globalAlpha=(1-f)*0.28*Math.min(1,pw);c.fillStyle='#e9f3ea';c.beginPath();c.ellipse(cx-(o.dir||0)*f*R*1.1+(i-1.5)*R*0.22,cy+R*0.96-f*R*0.3,R*(0.1+f*0.2),R*(0.07+f*0.12),0,0,7);c.fill()}c.restore()}
  c.save();c.translate(cx,cy+R-jp);c.scale(fl,1);
  // 腿：以髖為端點，伸向腳的位置（腳踩地不滑）
  const leg=(img,px,fo,lift)=>{const hx0=X0+px*w+hx,hy0=hipY+dyP,fx=X0+px*w+fo*R,fy=-lift*R,dx=fx-hx0,dyy=fy-hy0,len=Math.hypot(dx,dyy),a=Math.atan2(-dx,dyy);
    c.save();c.translate(hx0,hy0);c.rotate(a);c.scale(1,Math.max(0.5,Math.min(1.15,len/legLen)));c.translate(-(X0+px*w),-hipY);c.drawImage(img,X0,-h,w,h);c.restore()};
  leg(L,lg[1],V.fL,Math.max(0,V.lL));leg(Rr,lg[2],V.fR,Math.max(0,V.lR));
  // 上身：橫切 18 段，越往上偏移越多＝彎腰；頭部再加延遲
  const bodyTop=-h,hipLen=hipY-bodyTop,cxH=X0+w*(lg[1]+lg[2])/2;
  const off=y=>{const u=Math.max(0,Math.min(1,(hipY-y)/hipLen));return V.bd*hipLen*0.3*Math.pow(u,1.6)+(V.hd-V.bd)*hipLen*0.35*Math.pow(u,3)};
  c.save();c.translate(hx,dyP);c.translate(cxH,hipY);c.rotate(V.bd*0.45);c.scale(V.sx,1);c.rotate(V.tw);c.translate(-cxH,-hipY);
  const iw=tor.naturalWidth,ih=tor.naturalHeight,N=18,botY=-h+Math.min(1,lg[0]+0.03)*h;
  const drawTorso=()=>{c.drawImage(tor,0,(botY+h)/h*ih,iw,ih-(botY+h)/h*ih,X0,botY,w,-botY);for(let i=0;i<N;i++){const y0=-h+(botY+h)*i/N,y1=-h+(botY+h)*(i+1)/N+0.6,sy0=(y0+h)/h*ih,sy1=(y1+h)/h*ih;c.drawImage(tor,0,sy0,iw,sy1-sy0,X0+off((y0+y1)/2),y0,w,y1-y0)}};
  const pv=lk.pv||[0.31,0.42],ax=X0+pv[0]*w,ay=-h+pv[1]*h,sOff=off(ay),sAng=V.bd*0.5;
  const armAt=(ang,al)=>{c.save();if(al<1)c.globalAlpha=al;c.translate(ax+sOff,ay);c.rotate(ang+sAng);c.translate(-ax,-ay);const sf=lk.shaft;if(sf){c.strokeStyle='#323743';c.lineWidth=w*0.014;c.lineCap='round';c.beginPath();c.moveTo(X0+sf[0]*w,-h+sf[1]*h);c.lineTo(X0+sf[2]*w,-h+sf[3]*h);c.stroke()}c.drawImage(am,X0,-h,w,h);c.restore()};
  const fast=Math.abs(st.arV||0)>6,front=(lk.sw||[0,1])[1]>0&&V.ar>0.35;
  const ghosts=()=>{if(fast){const d=Math.sign(st.arV);armAt(V.ar-d*0.42,0.16);armAt(V.ar-d*0.2,0.3)}};
  if(am&&st.trail){const hd=lk.hd||[0.18,0.12],dx=(hd[0]-pv[0])*w,dy=(hd[1]-pv[1])*h,a0=Math.atan2(dy,dx),rr=Math.hypot(dx,dy),d=Math.sign(st.arV||1),e=a0+V.ar+sAng,s=e-1.3*d;
    c.save();c.translate(sOff,0);c.lineCap='round';c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=R*0.45;c.beginPath();c.arc(ax,ay,rr,Math.min(s,e),Math.max(s,e));c.stroke();c.strokeStyle=o.hk==='s'?'rgba(255,80,60,.6)':'rgba(255,236,140,.55)';c.lineWidth=R*0.16;c.stroke();c.restore()}
  if(am&&!front){ghosts();armAt(V.ar,1)}
  drawTorso();
  if(am&&front){ghosts();armAt(V.ar,1)}
  if(st.sweat>0.2){c.globalAlpha=st.sweat;c.font=`${Math.round(R*0.6)}px sans-serif`;c.textAlign='center';c.textBaseline='middle';c.save();c.translate(off(-h*0.85)+w*0.3,-h*0.88);c.scale(fl,1);c.fillText('💦',0,0);c.restore();c.globalAlpha=1}
  c.restore();c.restore();return true}
paintRig._s={};
// 立繪動畫：身體（跑步彈跳、呼吸、傾身、跳殺）＋手臂圖層繞肩膀揮拍（lk.arm、lk.pv＝肩膀位置比例）
function paintImg(c,lk,im,cx,cy,R,o){const am=lk.arm&&pimg(lk.arm),h=R*3,w=h*im.naturalWidth/im.naturalHeight,t=performance.now()/1000,sd=o.seed||0;
  const run=Math.min(1,(o.sp||0)/2.5),ph=t*11+sd,br=Math.sin(t*2.4+sd),sw=o.sw||0;
  const bob=run>0.05?Math.abs(Math.sin(ph))*R*0.22*run:0,jump=o.smash&&sw>0?Math.sin(sw*Math.PI)*R*0.8:0;
  const lean=(o.lean||0)*0.14*run+(sw>0?Math.sin(sw*Math.PI)*0.12*(o.flip?-1:1):0);
  const sq=sw>0&&sw<0.25?0.06*(sw/0.25):0,sy=1+br*0.015-sq+(run>0.05?Math.sin(ph*2)*0.02*run:0),sx=1-br*0.008+sq*0.6;
  let ang=br*0.05+run*Math.sin(ph)*0.18;const[a1,a2]=lk.sw||[-0.55,1.6];if(sw>0)ang=sw<0.25?a1*(sw/0.25):sw<0.55?a1+(a2-a1)*((sw-0.25)/0.3):a2*(1-(sw-0.55)/0.45);
  c.save();c.translate(cx,cy+R-bob-jump);c.rotate(lean);c.scale((o.flip?-1:1)*sx,sy);const L=-w/2,T=-h;
  if(!am){c.drawImage(im,L,T,w,h);c.restore();return}
  const pv=lk.pv||[0.31,0.42],px=L+pv[0]*w,py=T+pv[1]*h;
  const arm=()=>{c.save();c.translate(px,py);c.rotate(ang);c.translate(-px,-py);const sf=lk.shaft;if(sf){c.strokeStyle='#323743';c.lineWidth=w*0.014;c.lineCap='round';c.beginPath();c.moveTo(L+sf[0]*w,T+sf[1]*h);c.lineTo(L+sf[2]*w,T+sf[3]*h);c.stroke()}c.drawImage(am,L,T,w,h);c.restore()};
  if(sw>0.3&&sw<0.7){const hd=lk.hd||[0.18,0.12],dx=(hd[0]-pv[0])*w,dy=(hd[1]-pv[1])*h,a0=Math.atan2(dy,dx),rr=Math.hypot(dx,dy),dir=Math.sign((lk.sw||[0,1])[1])||1;c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=R*0.35;c.lineCap='round';c.beginPath();c.arc(px,py,rr,Math.min(a0+ang-0.9*dir,a0+ang),Math.max(a0+ang-0.9*dir,a0+ang));c.stroke()}
  if(ang>0.35){c.drawImage(im,L,T,w,h);arm()}else{arm();c.drawImage(im,L,T,w,h)}
  c.restore()}
function paint(c,lk,cx,cy,R,o={}){
  {if(lk&&lk.tor&&o.rig){const tr=pimg(lk.tor);pimg(lk.lgL);pimg(lk.lgR);if(lk.arm)pimg(lk.arm);if(tr&&paintRig(c,lk,tr,cx,cy,R,o))return}const im=lk&&pimg(lk.full);if(lk&&lk.arm)pimg(lk.arm);if(im){paintImg(c,lk,im,cx,cy,R,o);return}}
  lk=lk||{};const sk=LOOK.skin[lk.skin|0],hc=LOOK.hairc[lk.hairc|0],sh=LOOK.shirt[lk.shirt|0],hair=lk.hair|0,acc=lk.acc|0,side=(lk.hand|0)?-1:1;
  const hx=cx,hy=cy-R*0.18,hr=R*0.56;
  // racket
  if(o.racket!==false){const ang=(o.swing?-0.9:-0.35)*side,bx=cx+side*R*0.8,by=cy+R*0.45;
    c.save();c.translate(bx,by);c.rotate(ang+(side<0?Math.PI*0:0));c.strokeStyle='#14181f';c.lineWidth=Math.max(1.2,R*0.09);
    c.beginPath();c.moveTo(0,0);c.lineTo(side*R*0.15,-R*0.65);c.stroke();
    c.beginPath();c.ellipse(side*R*0.24,-R*0.95,R*0.22,R*0.3,side*0.25,0,7);c.fillStyle='rgba(255,255,255,.85)';c.fill();c.stroke();c.restore()}
  // body
  c.fillStyle=sh;c.beginPath();c.ellipse(cx,cy+R*0.72,R*0.82,R*0.5,0,Math.PI,0);c.lineTo(cx+R*0.82,cy+R*0.95);c.lineTo(cx-R*0.82,cy+R*0.95);c.closePath();c.fill();
  c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=Math.max(1,R*0.05);c.stroke();
  // long hair back
  c.fillStyle=hc;
  if(hair===2){c.beginPath();c.moveTo(hx-hr*1.02,hy);c.lineTo(hx-hr*0.95,hy+hr*1.25);c.lineTo(hx+hr*0.95,hy+hr*1.25);c.lineTo(hx+hr*1.02,hy);c.arc(hx,hy,hr*1.02,0,Math.PI,true);c.fill()}
  if(hair===3){c.beginPath();c.arc(hx+side*-hr*0.95,hy-hr*0.2,hr*0.38,0,7);c.fill()}
  // head
  c.fillStyle=sk;c.beginPath();c.arc(hx,hy,hr,0,7);c.fill();c.strokeStyle='rgba(0,0,0,.2)';c.stroke();
  // hair top
  c.fillStyle=hc;
  if(hair===0||hair===2||hair===3){c.beginPath();c.arc(hx,hy,hr*1.02,Math.PI*1.05,Math.PI*1.95);c.quadraticCurveTo(hx,hy-hr*0.35,hx-hr*0.98,hy-hr*0.18);c.fill()}
  if(hair===1){c.beginPath();c.arc(hx,hy,hr*1.0,Math.PI*1.12,Math.PI*1.88);c.closePath();c.fill()}
  if(hair===4){c.beginPath();const n=7;for(let i=0;i<=n;i++){const a=Math.PI*(1.05+0.9*i/n),rr=i%2?hr*1.0:hr*1.32;c.lineTo(hx+Math.cos(a)*rr,hy+Math.sin(a)*rr)}c.closePath();c.fill()}
  // eyes
  c.fillStyle='#14181f';c.beginPath();c.arc(hx-hr*0.35,hy+hr*0.1,hr*0.09,0,7);c.arc(hx+hr*0.35,hy+hr*0.1,hr*0.09,0,7);c.fill();
  c.strokeStyle='#14181f';c.lineWidth=Math.max(1,hr*0.07);c.beginPath();c.arc(hx,hy+hr*0.3,hr*0.22,0.2*Math.PI,0.8*Math.PI);c.stroke();
  // accessories
  if(acc===1){c.fillStyle='#e6261f';c.fillRect(hx-hr*0.98,hy-hr*0.42,hr*1.96,hr*0.24)}
  if(acc===2){c.strokeStyle='#14181f';c.lineWidth=Math.max(1,hr*0.08);c.beginPath();c.arc(hx-hr*0.35,hy+hr*0.1,hr*0.24,0,7);c.moveTo(hx+hr*0.59,hy+hr*0.1);c.arc(hx+hr*0.35,hy+hr*0.1,hr*0.24,0,7);c.moveTo(hx-hr*0.11,hy+hr*0.1);c.lineTo(hx+hr*0.11,hy+hr*0.1);c.stroke()}
  if(acc===3){c.fillStyle=sh==='#ffffff'?'#0a5cff':sh;c.beginPath();c.arc(hx,hy-hr*0.1,hr*1.04,Math.PI,0);c.closePath();c.fill();c.fillRect(hx-hr*0.2*side-(side<0?hr*0.9:0),hy-hr*0.2,hr*1.1,hr*0.16);c.strokeStyle='rgba(0,0,0,.25)';c.stroke()}
}
const _cache={};
function avatarURL(lk,size=96){if(lk&&lk.img)return lk.img;const k=JSON.stringify(lk)+size;if(_cache[k])return _cache[k];
  const c=document.createElement('canvas');c.width=c.height=size;paint(c.getContext('2d'),lk,size/2,size*0.5,size*0.42,{});return _cache[k]=c.toDataURL('image/png')}
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

let ov,cv,ctx,raf,S,keys={},joy={x:0,y:0},ROT=false;
// 技能池
const SKILLS={
  warp:{n:'變速球',s:'變速',d:'下一球在空中忽快忽慢',c:'#a66bff',cd:7,k:'shot'},
  fake:{n:'分身球',s:'分身',d:'下一球多 2 顆假球',c:'#2ad1ff',cd:11,k:'shot'},
  dash:{n:'衝刺',s:'衝刺',d:'2.5 秒跑更快、接球圈變大',c:'#3ccf8e',cd:9,k:'self'},
  smash:{n:'重殺',s:'重殺',d:'下一球速度快 40%',c:'#ff5a4f',cd:8,k:'shot'},
  drop:{n:'網前吊',s:'吊球',d:'下一球輕吊網前',c:'#ffd166',cd:7,k:'shot'},
  magnet:{n:'磁力拍',s:'磁力',d:'3 秒接球範圍加大 80%',c:'#ff7ab6',cd:12,k:'self'},
  invis:{n:'隱形球',s:'隱形',d:'下一球飛到中段會消失',c:'#c9d6e3',cd:12,k:'shot'},
  curve:{n:'迴旋球',s:'迴旋',d:'下一球走弧線',c:'#5be7c4',cd:8,k:'shot'},
  slow:{n:'時間減速',s:'減速',d:'對手 2.5 秒移動減半',c:'#7aa7ff',cd:13,k:'field'},
  shield:{n:'守護網',s:'守護',d:'下一次漏接自動救回',c:'#ffb400',cd:15,k:'field'}};
const ULTS={
  storm:{n:'幻影風暴',c:'#a66bff',d:'凍住對手 1.2 秒，下一球分出 4 顆假球再加變速'},
  thunder:{n:'雷霆重殺',c:'#ffe14d',d:'下一球超高速，對手接球範圍縮小 2 秒'},
  freeze:{n:'時空凍結',c:'#7fe3ff',d:'對手全員凍結 2.5 秒'},
  guard:{n:'千手守護',c:'#ffb400',d:'對手下一球變成慢速球，全隊衝刺 3 秒'},
  meteor:{n:'流星雨',c:'#ff7a3c',d:'下一球化成 7 顆流星，只有一顆是真的'},
  tornado:{n:'龍捲風',c:'#5be7c4',d:'把對手捲到底線角落，下一球走弧線'},
  blackhole:{n:'黑洞',c:'#5a3dff',d:'把對手吸到網前中央並定住 1 秒'},
  giant:{n:'巨人降臨',c:'#ff9f1c',d:'全隊 6 秒接球範圍加大'},
  sleep:{n:'催眠曲',c:'#ff9ad5',d:'對手睡著 1.8 秒，醒來還會慢吞吞'},
  quake:{n:'震天踏',c:'#c2884a',d:'地震！對手 3 秒變慢、接球範圍縮小'},
  shadow:{n:'影分身',c:'#9aa7b8',d:'下一球隱形，再加 2 顆假球'},
  wind:{n:'疾風',c:'#3ddc84',d:'全隊 4 秒衝刺，體力回滿'},
  fire:{n:'火焰迴旋',c:'#ff4d2e',d:'下一球著火，又快又會轉彎'}};
const ULT_IC={storm:'🌀',thunder:'⚡',freeze:'❄️',guard:'🛡️',meteor:'☄️',tornado:'🌪️',blackhole:'🕳️',giant:'🗿',sleep:'💤',quake:'🌋',shadow:'👤',wind:'💨',fire:'🔥'};
const ULT_OF={'全':'thunder','詹':'meteor','白':'freeze','芽':'storm','畢':'tornado','翁':'guard','丹':'blackhole','胖':'giant','璇':'sleep','綸':'quake','童':'shadow','鳩':'wind','謝':'fire'};
const SKID=Object.keys(SKILLS),ULID=Object.keys(ULTS);
const TAUNTS=['這球你接得到算我輸','網前是我的地盤','今天手感燙到不行','就這？','別眨眼，下一球更快','你的步伐在請假嗎','我還沒認真喔','這球送你當紀念','來啊，殺過來','季租的實力懂嗎','臨打也能打爆你','今晚球錢你出','等等看誰哭','球拍會說話','下一球讓你蹲下','先熱身而已',
'你是來散步的嗎','這拍叫做教學','底線很遠吼','網子都替你緊張','我閉眼也能接','要不要我讓你兩分','這球有寫你的名字','腳步再快一點啦','你的殺球好溫柔','球速表都睡著了','看好了，只示範一次','這不是運氣是實力','你左邊空了喔','右邊也空了耶','站位像在排隊','這球你只能目送','打完記得去拉筋','不要眨眼，會錯過','我的球會轉彎你知道嗎','今天狀態百分百','你是不是在等公車','再來十球也一樣','亞獅龍都同情你','請收下這記吊球','我的隊友比你帥','比分會說明一切','一球定生死','這就是週一的實力','你剛剛是假動作嗎','騙不到我的啦','手感來了擋不住','記得幫我撿球','誰說我年紀大','輸的人買飲料'];
const SADS=['啊…我的球','剛剛那球不算啦','腳抽筋了','拍線好像斷了','燈太亮看不到','下一球一定接到','我只是在讓你','等等我認真了','嗚嗚球錢白繳','今天狀態不在','手滑了啦','是風！是冷氣！','怎麼可能…','算你運氣好'];
function sadsFor(name,custom){if(custom&&custom.length)return custom.slice(0,6);const r=seed('sd:'+name),pool=SADS.slice(),o=[];for(let i=0;i<4;i++)o.push(pool.splice(Math.floor(r()*pool.length),1)[0]);return o}
function tauntsFor(name,custom){if(custom&&custom.length)return custom.slice(0,6);const r=seed('tt:'+name),pool=TAUNTS.slice(),o=[];for(let i=0;i<4;i++)o.push(pool.splice(Math.floor(r()*pool.length),1)[0]);return o}
function kitFor(name,custom){
  if(custom&&custom.sk&&custom.sk.length===3&&ULTS[custom.ult])return{sk:custom.sk.slice(),ult:ULT_OF[name]||custom.ult};
  const r=seed('kit:'+name),pool=SKID.slice(),sk=[];
  for(let i=0;i<3;i++)sk.push(pool.splice(Math.floor(r()*pool.length),1)[0]);
  const ru=ULID[Math.floor(r()*ULID.length)];return{sk,ult:ULT_OF[name]||ru}}

function css(){if(document.getElementById('dbl-css'))return;const st=document.createElement('style');st.id='dbl-css';st.textContent=`
#dbl{position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:100;background:#0b1a2c;color:#fff;font-family:Figtree,"PingFang TC","Noto Sans TC",system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;overscroll-behavior:none;overflow:hidden}
html:has(#dbl),body:has(#dbl){overscroll-behavior:none;overflow:hidden}
#dbl.rot{width:100vh;height:100vw;transform-origin:top left;transform:rotate(90deg) translateY(-100%)}
#dbl canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#dbl .hud{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;justify-content:center;gap:14px;padding:6px 12px;pointer-events:none;z-index:3}
#dbl .sc{font-size:26px;font-weight:800;letter-spacing:2px;background:rgba(0,0,0,.35);border-radius:10px;padding:0 14px}
#dbl .tm{font-size:13px;font-weight:700;opacity:.95;min-width:0;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#dbl .q{position:absolute;left:max(10px,env(safe-area-inset-left));top:max(8px,env(safe-area-inset-top));touch-action:manipulation;background:rgba(0,0,0,.35);color:#fff;border:0;border-radius:8px;padding:6px 10px;font-weight:700;font-size:13px;z-index:4;font-family:inherit}
#dbl .joyz{position:absolute;left:0;bottom:0;width:42%;height:70%;z-index:2}
#dbl .jb{position:absolute;width:116px;height:116px;margin:-58px 0 0 -58px;border-radius:50%;background:rgba(255,255,255,.1);border:2px solid rgba(255,255,255,.4);pointer-events:none;opacity:.55;transition:opacity .15s}
#dbl .jb.on{opacity:1;background:rgba(255,255,255,.16);border-color:#fff}
#dbl .joyz{background:radial-gradient(circle at 84px calc(100% - 84px),rgba(255,255,255,.10),rgba(255,255,255,.03) 150px,rgba(255,255,255,0) 152px)}
#dbl .jz{position:absolute;left:62px;bottom:178px;font-size:11px;font-weight:700;opacity:.6;pointer-events:none;letter-spacing:1px}
#dbl .tut{position:absolute;left:50%;top:52px;transform:translateX(-50%);background:#ffd166;color:#14181f;font-weight:800;font-size:22px;padding:8px 16px;border-radius:12px;z-index:4;max-width:80%;text-align:center;box-shadow:0 4px 14px rgba(0,0,0,.35);pointer-events:none}
#dbl .nett{position:absolute;left:calc(max(10px,env(safe-area-inset-left)) + 200px);top:14px;font-size:11px;background:rgba(60,207,142,.85);color:#06281b;border-radius:6px;padding:3px 7px;font-weight:800;z-index:4}
#dbl .jk{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;background:rgba(255,255,255,.85);box-shadow:0 2px 8px rgba(0,0,0,.35)}
#dbl .jh{position:absolute;left:22px;bottom:20px;font-size:12px;opacity:.75;pointer-events:none}
#dbl .sks{position:absolute;right:0;bottom:0;width:230px;height:200px;z-index:3;pointer-events:none}
#dbl .sk{position:absolute;pointer-events:auto;border-radius:50%;border:3px solid var(--c);background:rgba(8,16,40,.6);color:#fff;font-weight:800;font-size:13px;display:grid;place-items:center;padding:0;touch-action:none;font-family:inherit}
#dbl .sk::after{content:"";position:absolute;inset:-3px;border-radius:50%;background:conic-gradient(rgba(0,0,0,.7) calc(var(--p,0)*1turn),transparent 0)}
#dbl .sk em{position:absolute;font-style:normal;z-index:1;line-height:1.1;text-align:center}
#dbl .sk.rdy{box-shadow:0 0 12px var(--c)}
#dbl .sk.arm{background:var(--c);color:#14181f}
#dbl .ult{width:64px;height:64px;right:12px;bottom:172px;font-size:12px}
#dbl .pad{position:absolute;left:50%;right:0;top:44px;bottom:0;z-index:2;touch-action:none}
#dbl .pb{position:absolute;width:132px;height:132px;margin:-66px 0 0 -66px;border-radius:50%;border:3px solid rgba(255,255,255,.45);background:conic-gradient(#3ccf8e calc(var(--c,0)*1turn),rgba(255,255,255,.08) 0);opacity:.6;pointer-events:none;-webkit-mask:radial-gradient(circle,transparent 52px,#000 53px);mask:radial-gradient(circle,transparent 52px,#000 53px)}
#dbl .pb.on{opacity:1;border-color:#fff}#dbl .pb.sm{border-color:#ff5a4f;box-shadow:0 0 0 6px rgba(255,90,79,.55),0 0 24px #ff5a4f;opacity:1}#dbl .pb.go{box-shadow:0 0 0 6px rgba(60,207,142,.6)}
#dbl .pk{position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(255,255,255,.85)}
#dbl .ph{position:absolute;right:12px;bottom:8px;font-size:11px;opacity:.7;pointer-events:none;text-align:right;max-width:260px}
#dbl .smb{position:absolute;left:50%;bottom:16px;width:74px;height:74px;margin-left:-37px;border-radius:50%;border:3px solid #ff5a4f;background:rgba(8,16,40,.6);color:#fff;font-weight:900;font-size:15px;z-index:3;touch-action:none;padding:0;font-family:inherit}
#dbl .ulb{position:absolute;right:max(16px,calc(env(safe-area-inset-right) + 8px));bottom:max(22px,calc(env(safe-area-inset-bottom) + 12px));width:78px;height:78px;border-radius:50%;border:3px solid #a66bff;background:radial-gradient(circle,#3a1d6e,#120a26);color:#fff;font-weight:900;font-size:30px;z-index:5;touch-action:none;padding:0;font-family:inherit;overflow:hidden}#dbl .ulb::after{content:"";position:absolute;inset:0;border-radius:50%;background:conic-gradient(transparent calc(var(--p,0)*1turn),rgba(0,0,0,.72) 0)}#dbl .ulb.rdy{border-color:#fff;animation:ulp .5s infinite alternate,ulr 1s infinite}#dbl .ulb.rdy::before{content:"";position:absolute;inset:-30%;background:linear-gradient(115deg,transparent 40%,rgba(255,255,255,.85) 50%,transparent 60%);animation:uls 1.1s infinite;pointer-events:none;z-index:2}@keyframes ulp{from{transform:scale(1);filter:brightness(1)}to{transform:scale(1.12);filter:brightness(1.6)}}@keyframes ulr{0%{box-shadow:0 0 0 0 rgba(255,230,120,.9),0 0 18px var(--uc,#ffb400),0 0 8px #fff}70%{box-shadow:0 0 0 22px rgba(255,230,120,0),0 0 34px var(--uc,#ffb400),0 0 14px #fff}100%{box-shadow:0 0 0 0 rgba(255,230,120,0),0 0 18px var(--uc,#ffb400),0 0 8px #fff}}@keyframes uls{from{transform:translateX(-70%)}to{transform:translateX(70%)}}
#dbl .smb::after{content:"";position:absolute;inset:-3px;border-radius:50%;background:conic-gradient(rgba(0,0,0,.7) calc(var(--p,0)*1turn),transparent 0)}
#dbl .smb em{position:relative;z-index:1;font-style:normal;font-size:13px;line-height:1.1}#dbl .smb.rdy{box-shadow:0 0 0 6px rgba(255,90,79,.5),0 0 22px #ff5a4f;animation:smp .5s infinite alternate}#dbl .smb.off{opacity:.35}@keyframes smp{to{transform:scale(1.08)}}#dbl .smb.arm{background:#ff5a4f;color:#14181f}
#dbl .swb{position:absolute;right:14px;bottom:14px;width:100px;height:100px;border-radius:50%;border:4px solid #fff;background:rgba(255,255,255,.18);color:#fff;font:900 20px inherit;font-family:inherit;z-index:3;touch-action:none;padding:0;box-shadow:0 0 0 0 rgba(255,255,255,.6)}
#dbl .swb.on{background:#fff;color:#14181f;transform:scale(.94)}
#dbl .swb.go{box-shadow:0 0 0 8px rgba(60,207,142,.55);border-color:#3ccf8e}
#dbl .ult::after{background:conic-gradient(transparent calc(var(--e,0)*1turn),rgba(0,0,0,.7) 0)}
#dbl .s0,#dbl .s1,#dbl .s2{width:56px;height:56px}
#dbl .s0{right:126px;bottom:8px}#dbl .s1{right:118px;bottom:74px}#dbl .s2{right:80px;bottom:126px}
#dbl .tt{position:absolute;right:10px;top:6px;width:50px;height:50px;border-radius:50%;border:2px dashed rgba(255,255,255,.7);background:rgba(8,16,40,.55);color:#fff;font:800 13px inherit;z-index:3;padding:0;font-family:inherit}
#dbl .end{position:absolute;inset:0;display:none;place-items:center;background:rgba(0,0,0,.55);z-index:5}
#dbl .end div{background:#fff;color:#14181f;border-radius:16px;padding:22px;text-align:center;width:min(320px,80%)}
#dbl .tm{font-family:'Yuji Boku',sans-serif;font-weight:400;font-size:16px}#dbl .end b{display:block;font-size:34px;margin:6px 0}#dbl #dbl-r{display:block;font-size:56px;line-height:1.1}
#dbl .end button{background:#0a5cff;color:#fff;border:0;border-radius:10px;min-height:44px;padding:6px 16px;font-weight:700;margin:12px 4px 0;font-family:inherit}`;document.head.append(st)}

function mk(o,team,human,home,seat){const name=o.n,st=o.st||statsFor(name,o.lv),look=o.look||defaultLook(name),kit=kitFor(name,o.kit),taunts=tauntsFor(name,o.taunts),sads=sadsFor(name,o.sads);
  return{eq:o.eq||{},name,look,kit,taunts,sads,bub:null,team,human,st,x:home.x,y:home.y,home,tx:home.x,ty:home.y,deb:0,flash:0,dash:0,frz:0,slow:0,mag:0,weak:0,taker:false,chase:-1,cd:[0,0,0],en:0,aiT:rnd(2,5),seat,inp:{x:0,y:0},actN:0,ttN:0,plan:null,hold:false,holdT:0,al:0,react:0,sta:100,pre:null,vx:0,vy:0,unst:0,rec:0,smArm:false,rel:0,relN:0,whiff:0,pf:0,zt:0,zCur:null,zOld:null,readDone:false}}
function eff(p){const d=p.deb>0;let spd=(2.6+0.32*p.st.spd)*(d?0.6:1),reach=(0.62+0.07*p.st.reach)*(d?0.7:1);
  if(p.dash>0){spd*=1.7;reach*=1.3}if(p.slow>0)spd*=0.5;if(p.mag>0)reach*=1.8;if(p.weak>0)reach*=0.6;if(p.frz>0)spd=0;
  if(!p.human)spd*=[0.86,1,1.1][DIFF];
  const fa=(p.sta??100)/100;spd*=0.72+0.28*fa;reach*=0.9+0.1*fa;
  return{spd,reach,q:d?0.7:1}}

let MODE='solo',NET_=null,FLIP=false,ME=0,DIFF=1;
const AU={ctx:null,on:(()=>{try{return localStorage.getItem('bd-snd')!=='0'}catch{return true}})()};
function snd(k){if(!AU.on)return;try{const A=AU.ctx||(AU.ctx=new (window.AudioContext||window.webkitAudioContext)());if(A.state==='suspended')A.resume();const t=A.currentTime;
  const noise=(dur,f,q,g)=>{const b=A.createBuffer(1,Math.floor(A.sampleRate*dur),A.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length)**2;
    const src=A.createBufferSource();src.buffer=b;const fl=A.createBiquadFilter();fl.type='bandpass';fl.frequency.value=f;fl.Q.value=q;const gn=A.createGain();gn.gain.value=g;src.connect(fl).connect(gn).connect(A.destination);src.start(t)};
  const tone=(f0,f1,dur,g,type='sine')=>{const o=A.createOscillator(),gn=A.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);gn.gain.setValueAtTime(g,t);gn.gain.exponentialRampToValueAtTime(0.001,t+dur);o.connect(gn).connect(A.destination);o.start(t);o.stop(t+dur)};
  if(k==='hit'){noise(0.05,2600,1.2,0.5);tone(900,500,0.05,0.12,'triangle')}
  if(k==='perfect'){noise(0.05,3200,1.5,0.5);tone(1400,1900,0.12,0.18)}
  if(k==='smash'){noise(0.12,1200,0.7,0.9);tone(160,50,0.22,0.5)}
  if(k==='land'){tone(180,90,0.12,0.25)}
  if(k==='rise'){const o=A.createOscillator(),g=A.createGain();o.type='sawtooth';o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(900,t+1.6);g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.12,t+1.4);g.gain.exponentialRampToValueAtTime(0.001,t+1.7);o.connect(g).connect(A.destination);o.start(t);o.stop(t+1.75)}
  if(k==='ult'){noise(0.5,600,0.5,1.2);tone(220,40,0.6,0.6);tone(880,1760,0.25,0.15,'triangle')}
  if(k==='win'){tone(660,990,0.18,0.15);setTimeout(()=>snd('hit'),0)}
}catch{}}
function ultSnd(u,ph){if(!AU.on)return;try{const A=AU.ctx||(AU.ctx=new (window.AudioContext||window.webkitAudioContext)());if(A.state==='suspended')A.resume();const T0=A.currentTime,out=A.destination;
  const tone=(f0,f1,dur,g,type='sine',d=0)=>{const t=T0+d,o=A.createOscillator(),gn=A.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);gn.gain.setValueAtTime(0.0001,t);gn.gain.exponentialRampToValueAtTime(g,t+Math.min(0.03,dur/4));gn.gain.exponentialRampToValueAtTime(0.0008,t+dur);o.connect(gn).connect(out);o.start(t);o.stop(t+dur+0.05)};
  const noise=(dur,f0,f1,q,g,d=0,type='bandpass')=>{const t=T0+d,b=A.createBuffer(1,Math.floor(A.sampleRate*dur),A.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1;const s=A.createBufferSource();s.buffer=b;const fl=A.createBiquadFilter();fl.type=type;fl.Q.value=q;fl.frequency.setValueAtTime(f0,t);fl.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+dur);const gn=A.createGain();gn.gain.setValueAtTime(0.0001,t);gn.gain.exponentialRampToValueAtTime(g,t+0.02);gn.gain.exponentialRampToValueAtTime(0.0008,t+dur);s.connect(fl).connect(gn).connect(out);s.start(t);s.stop(t+dur)};
  if(ph==='c'){({thunder:()=>{for(let i=0;i<6;i++)noise(0.06,5000,3000,2,0.5,i*0.2+Math.random()*0.1);tone(60,180,1.5,0.25,'sawtooth')},
    meteor:()=>{tone(3000,1200,1.5,0.08,'sine');for(let i=0;i<8;i++)tone(2600-i*150,2400-i*150,0.12,0.06,'triangle',i*0.17)},
    freeze:()=>{for(let i=0;i<10;i++)tone(2000+i*180,2000+i*180,0.15,0.07,'triangle',i*0.14);noise(1.5,7000,9000,2,0.15)},
    storm:()=>{for(let i=0;i<4;i++){tone(500,900,0.25,0.07,'square',i*0.35);tone(900,500,0.25,0.07,'square',i*0.35+0.17)}},
    tornado:()=>{noise(1.6,200,1800,5,0.8);tone(80,300,1.5,0.12,'sawtooth')},
    guard:()=>{tone(262,262,1.5,0.12,'sine');tone(392,392,1.5,0.08,'sine',0.3);tone(523,523,1.2,0.08,'triangle',0.6)},
    blackhole:()=>{tone(60,30,1.6,0.4,'sine');noise(1.6,200,3000,4,0.5,0,'bandpass')},
    giant:()=>{for(let i=0;i<3;i++){tone(55,40,0.3,0.7,'sine',i*0.5);noise(0.25,250,80,0.8,0.8,i*0.5,'lowpass')}},
    sleep:()=>{[523,659,784,659,523,392].forEach((f,i)=>tone(f,f,0.3,0.1,'sine',i*0.25))},
    quake:()=>{noise(1.6,90,60,0.5,1.0,0,'lowpass');tone(35,50,1.5,0.5,'sine')},
    shadow:()=>{tone(330,330,1.4,0.1,'sine');tone(336,336,1.4,0.1,'sine');noise(1.4,2000,500,6,0.25,0.1)},
    wind:()=>{noise(1.6,500,3000,2,0.7);tone(300,900,1.4,0.04,'triangle')},
    fire:()=>{noise(1.6,300,1200,0.6,0.7,0,'lowpass');for(let i=0;i<14;i++)noise(0.03,2500+Math.random()*3000,2000,2,0.5,i*0.11)}
  }[u]||(()=>tone(120,900,1.5,0.12,'sawtooth')))();return}
  ({thunder:()=>{noise(0.18,4000,2000,0.8,1.4);noise(0.12,3000,1500,0.8,1.0,0.22);noise(1.4,200,60,0.7,1.2,0.05,'lowpass');tone(90,30,1.2,0.5,'sawtooth',0.05)},
    meteor:()=>{for(let i=0;i<4;i++){tone(2400,300,0.45,0.12,'sine',i*0.14);noise(0.4,500,80,0.6,0.9,0.4+i*0.14,'lowpass')}},
    freeze:()=>{[1760,2093,2637,3136,2637,3520].forEach((f,i)=>tone(f,f*1.01,0.6,0.12,'triangle',i*0.07));noise(0.9,9000,6000,1,0.25)},
    storm:()=>{for(let i=0;i<5;i++)tone(300+i*90,700+i*120,0.35,0.1,'square',i*0.09);noise(0.8,800,2400,2,0.5,0.1)},
    tornado:()=>{noise(1.3,250,2500,3,1.0);noise(1.3,400,3500,4,0.6,0.15);tone(110,220,1.2,0.15,'sawtooth')},
    guard:()=>{[523,659,784,1047].forEach((f,i)=>tone(f,f,1.4,0.16,'triangle',i*0.05));tone(262,262,1.4,0.18,'sine')},
    blackhole:()=>{tone(400,25,1.4,0.6,'sine');tone(800,40,1.2,0.2,'sawtooth',0.05);noise(1.2,3000,80,1,0.7,0,'lowpass')},
    giant:()=>{tone(70,35,0.5,0.9,'sine');noise(0.4,300,80,0.8,1.2,0,'lowpass');tone(70,35,0.5,0.9,'sine',0.45);noise(0.4,300,80,0.8,1.2,0.45,'lowpass')},
    sleep:()=>{[784,659,523,659,392].forEach((f,i)=>tone(f,f,0.45,0.14,'sine',i*0.22));tone(196,196,1.4,0.08,'triangle')},
    quake:()=>{noise(1.6,120,40,0.5,1.5,0,'lowpass');tone(45,28,1.5,0.7,'sine');for(let i=0;i<5;i++)noise(0.12,600,200,1,0.6,0.1+i*0.25)},
    shadow:()=>{tone(440,330,1.0,0.15,'sine');tone(466,349,1.0,0.15,'sine');noise(0.5,1200,4000,3,0.5,0.25);noise(0.5,4000,1200,3,0.5,0.6)},
    wind:()=>{noise(0.9,800,4000,1.5,0.9);noise(0.7,1500,6000,2,0.6,0.25);tone(600,1400,0.5,0.06,'triangle',0.2)},
    fire:()=>{noise(1.2,500,150,0.5,1.0,0,'lowpass');tone(120,60,1.1,0.35,'sawtooth');for(let i=0;i<10;i++)noise(0.04,3000+Math.random()*3000,2000,2,0.8,0.05+i*0.09)}
  }[u]||(()=>{noise(0.5,600,200,0.5,1.2);tone(220,40,0.6,0.6)}))()}catch{}}
function ultSay(u){if(!AU.on)return;try{const nm=(ULTS[u]||{}).n;const ss=window.speechSynthesis;if(!nm||!ss)return;ss.cancel();const m=new SpeechSynthesisUtterance(nm+'！');m.lang='zh-TW';m.rate=1.15;m.pitch=0.7;m.volume=1;const v=ss.getVoices().find(v=>/zh[-_](TW|HK|CN)/i.test(v.lang));if(v)m.voice=v;setTimeout(()=>ss.speak(m),250)}catch{}}
const vib=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch{}};
function start(cfg){
  css();cancelAnimationFrame(raf);keys={};joy={x:0,y:0};
  MODE=cfg.tutorial?'solo':(cfg.mode||'solo');NET_=cfg.net||null;ME=cfg.me||0;DIFF=[0,1,2].includes(cfg.diff)?cfg.diff:1;
  ov=document.createElement('div');ov.id='dbl';
  const P=cfg.players,homes=[{x:CW*0.3,y:NET+3.6},{x:CW*0.7,y:NET+3.6},{x:CW*0.3,y:NET-3.6},{x:CW*0.7,y:NET-3.6}];
  S={ms:[0,1,2,3].map(()=>({perf:0,feint:0,pts:0,smPt:0,maxR:0})),maxDef:0,pts:[0,0],target:cfg.target||11,serve:0,pl:P.map((o,i)=>mk(o,i<2?0:1,MODE==='solo'?i===0:!!o.human,homes[i],i)),
    sh:null,fakes:[],fx:[],wait:1.2,msg:'',msgT:0,over:false,cfg,rally:0,arm:[{},{}],shield:[0,0],pause:null,flash:0,shake:0,tut:cfg.tutorial?{i:0}:null,hitstop:0,hist:[[],[]],pred:[null,null],seq:0};
  const H=S.pl[ME];FLIP=H.team===1;
  const L=S.pl.filter(p=>p.team===H.team),Rr=S.pl.filter(p=>p.team!==H.team);
  ov.innerHTML=`<canvas></canvas><div class="hud"><div class="tm" style="text-align:right">${esc(L[0].name)} ＋ ${esc(L[1].name)}</div><div class="sc" id="dbl-s">0 : 0</div><div class="tm">${esc(Rr[0].name)} ＋ ${esc(Rr[1].name)}</div></div>
  <button class="q" id="dbl-q" aria-label="回大廳" style="background:#ff2d2d;font-size:15px;padding:8px 12px">← 大廳</button><button class="q" id="dbl-snd" style="left:calc(max(10px,env(safe-area-inset-left)) + 94px)" aria-label="音效">${AU.on?'🔊':'🔇'}</button><button class="q" id="dbl-fs" style="left:calc(max(10px,env(safe-area-inset-left)) + 146px)" aria-label="全螢幕">⛶</button>${MODE!=='solo'?'<div class="nett" id="dbl-net">連線對戰</div>':''}${cfg.tutorial?'<div class="tut" id="dbl-tut"></div>':''}
  <div class="joyz"><div class="jb"><div class="jk"></div></div>${cfg.tutorial?'<div class="jh" style="font-size:22px">👆 移動</div>':''}</div>
  <div class="pad">${cfg.tutorial?'<div class="ph" style="font-size:22px;opacity:.85">👆 點對面打球</div>':''}</div>
  <button class="tt" id="dbl-tt" aria-label="嗆聲" hidden>嗆聲</button>${cfg.tutorial?'':'<button class="ulb" id="dbl-ult" aria-label="大絕">💥</button>'}
  <div class="end"><div><span id="dbl-r"></span><b id="dbl-f"></b><span id="dbl-n" style="font-size:14px;color:#5b6472"></span><span id="dbl-sq" style="font-size:15px;color:#14181f;font-weight:700"></span><br>${MODE==='solo'?'<button id="dbl-again" style="font-size:20px">▶ 再一場</button>':''}<button id="dbl-x" style="background:#5b6472">← 回大廳</button></div></div>`;
  try{if(matchMedia('(pointer:coarse)').matches){const de=document.documentElement;
    if(de.requestFullscreen&&!document.fullscreenElement){de.requestFullscreen({navigationUI:'hide'}).then(()=>{if(screen.orientation&&screen.orientation.lock)return screen.orientation.lock('landscape')}).catch(()=>{}).finally(()=>setTimeout(()=>{try{fit()}catch{}},300))}
    if(navigator.wakeLock)navigator.wakeLock.request('screen').then(w=>{WL=w}).catch(()=>{})}}catch(e){}
  ['contextmenu','selectstart','dblclick','gesturestart'].forEach(t=>ov.addEventListener(t,e=>e.preventDefault()));
  document.body.append(ov);cv=ov.querySelector('canvas');ctx=cv.getContext('2d');const pad=ov.querySelector('.pad');
  const act=i=>{if(MODE==='client'){H.actN++;sendInput({act:[H.actN,i]})}else cast(H,i)};
  const tt=()=>{if(MODE==='client'){H.ttN++;sendInput({tt:H.ttN})}else taunt(H,true)};
  const tap=(x,y)=>{H.tgt={x,y};if(MODE!=='client'){H.pre={x,y};H.readDone=false}H.relN++;S.tapMk={x,y,t:0.6};if(MODE==='client')sendInput({tap:[H.relN,+x.toFixed(2),+y.toFixed(2)]});else H.rel=0.25};
  const sm=()=>{if(MODE==='client'){H.actN++;sendInput({act:[H.actN,0]})}else smashArm(H)};
  const kd=e=>{const k=e.key.toLowerCase();keys[k]=1;if(k==='t')tt();if(k.startsWith('arrow'))e.preventDefault()},ku=e=>{const k=e.key.toLowerCase();keys[k]=0;};
  let quitD=0;const quit=()=>{if(quitD)return;quitD=1;try{WL&&WL.release();WL=null;if(document.fullscreenElement&&document.exitFullscreen)document.exitFullscreen().catch(()=>{})}catch{}cancelAnimationFrame(raf);removeEventListener('resize',fit);removeEventListener('keydown',kd);removeEventListener('keyup',ku);ov.remove();S.over=true;try{cfg.onQuit&&cfg.onQuit()}catch{}};
  addEventListener('keydown',kd);addEventListener('keyup',ku);
  {const fb=ov.querySelector('#dbl-fs'),de=document.documentElement,rq=de.requestFullscreen||de.webkitRequestFullscreen,fsEl=()=>document.fullscreenElement||document.webkitFullscreenElement,
    sync=()=>{fb.textContent=fsEl()?'✕⛶':'⛶'};
    if(!rq||matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches||navigator.standalone)fb.hidden=true;
    fb.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation()});
    fb.addEventListener('pointerup',e=>{e.preventDefault();e.stopPropagation();
      if(fsEl()){(document.exitFullscreen||document.webkitExitFullscreen).call(document)}
      else{try{const r=rq.call(de,{navigationUI:'hide'});if(r&&r.then)r.then(()=>{if(screen.orientation&&screen.orientation.lock)return screen.orientation.lock('landscape')}).catch(()=>say('這裡不能全螢幕，請用網站版',1.5)).finally(()=>setTimeout(()=>{try{fit()}catch{}},300))}catch{say('這裡不能全螢幕，請用網站版',1.5)}}});
    document.addEventListener('fullscreenchange',sync);document.addEventListener('webkitfullscreenchange',sync)}
  {const qb=ov.querySelector('#dbl-q');qb.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation()});qb.addEventListener('pointerup',e=>{e.preventDefault();e.stopPropagation();quit()});qb.onclick=quit}
  {const ub=ov.querySelector('#dbl-ult');if(ub)ub.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();act(3)})}
  ov.querySelector('#dbl-snd').onclick=e=>{AU.on=!AU.on;try{localStorage.setItem('bd-snd',AU.on?'1':'0')}catch{}e.target.textContent=AU.on?'🔊':'🔇';if(AU.on)snd('hit')};ov.querySelector('#dbl-x').onclick=quit;
  const ag=ov.querySelector('#dbl-again');if(ag)ag.onclick=()=>{quit();start(cfg.tutorial?{...cfg,tutorial:false}:cfg)};
  // 搖桿：常駐顯示，按下時移到手指位置
  const loc=e=>ROT?{x:e.clientY,y:(G.vw||innerWidth)-e.clientX}:{x:e.clientX,y:e.clientY};
  const z=ov.querySelector('.joyz'),jb=ov.querySelector('.jb'),jk=ov.querySelector('.jk');let jid=null,c0=null;
  const home=()=>{jb.style.left='84px';jb.style.top=(z.clientHeight-84)+'px';jb.classList.remove('on')};
  z.addEventListener('pointerdown',e=>{jid=e.pointerId;z.setPointerCapture(jid);c0=loc(e);jb.style.left=(c0.x-z.offsetLeft)+'px';jb.style.top=(c0.y-z.offsetTop)+'px';jb.classList.add('on');jk.style.transform=''});
  z.addEventListener('pointermove',e=>{if(e.pointerId!==jid)return;const l=loc(e);let dx=l.x-c0.x,dy=l.y-c0.y;const d=Math.hypot(dx,dy),R=48;if(d>R){dx*=R/d;dy*=R/d}jk.style.transform=`translate(${dx}px,${dy}px)`;joy.x=dx/R;joy.y=dy/R});
  const up=e=>{if(e.pointerId!==jid)return;jid=null;joy={x:0,y:0};jk.style.transform='';home()};
  z.addEventListener('pointerup',up);z.addEventListener('pointercancel',up);
  ov.querySelector('#dbl-tt').addEventListener('pointerdown',e=>{e.preventDefault();tt()});
  const phome=()=>{};
  pad.addEventListener('pointerdown',e=>{e.preventDefault();if(AU.on&&!AU.ctx)snd('hit');const l=loc(e),px=l.x*G.dpr,py=l.y*G.dpr;
    const y=FLIP?(px-G.ox)/G.s:CL-(px-G.ox)/G.s,x=FLIP?CW-(py-G.oy)/G.s:(py-G.oy)/G.s;
    const own=H.team===0?y>NET:y<NET;if(own)return;tap(clamp(x,-1,CW+1),clamp(y,-1,CL+1))});

  addEventListener('resize',()=>{fit();home();phome()});if(window.visualViewport)visualViewport.addEventListener('resize',()=>{if(ov&&ov.isConnected){fit();home()}});fit();home();phome();resetPoint();
  let last=performance.now(),netT=0;
  const loop=t=>{const dt=Math.max(0,Math.min(0.05,(t-last)/1000));last=t;
    if(MODE==='client'){clientTick(dt)}else{if(MODE==='host')hostInputs();step(dt);if(MODE==='host'&&(netT-=dt)<=0){netT=1/25;hostSend()}}
    draw(t);raf=requestAnimationFrame(loop)};
  raf=requestAnimationFrame(loop);
}
function localVec(){let jx=joy.x,jy=joy.y;
  if(keys.arrowleft||keys.a)jx=-1;if(keys.arrowright||keys.d)jx=1;if(keys.arrowup||keys.w)jy=-1;if(keys.arrowdown||keys.s)jy=1;
  return FLIP?{x:-jy,y:jx}:{x:jy,y:-jx}}
// ---------- 連線 ----------
let lastIn=0;
function sendInput(extra){const v=localVec(),H=S.pl[ME];try{NET_.room.presence({inp:[+v.x.toFixed(2),+v.y.toFixed(2)],pos:[r2(H.x),r2(H.y),H.tp|0],...(extra||{})}).catch(()=>{})}catch{}}
function hostInputs(){
  const peers=NET_.room.peers();
  for(const p of S.pl){if(!p.human||p.seat===ME)continue;const pr=peers.find(q=>q.peer===NET_.peers[p.seat]);if(!pr){p.inp={x:0,y:0};continue}
    const P=pr.presence||{};if(Array.isArray(P.inp))p.inp={x:clamp(+P.inp[0]||0,-1,1),y:clamp(+P.inp[1]||0,-1,1)};
    if(Array.isArray(P.pos)&&(+P.pos[2]|0)===(p.tp|0)){const x=clamp(+P.pos[0],-0.5,CW+0.5),y=p.team===0?clamp(+P.pos[1],NET+0.05,CL+0.8):clamp(+P.pos[1],-0.8,NET-0.05);if(isFinite(x)&&isFinite(y))p._rp={x,y}}else p._rp=null;
    if(Array.isArray(P.act)&&+P.act[0]>p.actN){p.actN=+P.act[0];cast(p,clamp(+P.act[1]|0,0,3))}
    if(+P.tt>p.ttN){p.ttN=+P.tt;taunt(p,false)}
    if(Array.isArray(P.tap)&&+P.tap[0]>p.relN){p.relN=+P.tap[0];p.tgt={x:clamp(+P.tap[1]||CW/2,-1,CW+1),y:clamp(+P.tap[2]||NET,-1,CL+1)};p.pre={...p.tgt};p.readDone=false;p.rel=0.25}}
}
const r2=v=>Math.round(v*100)/100;
function hostSend(){
  const sh=S.sh,P=S.pause;
  const st={ep:NET_.ep,q:++S.seq,pts:S.pts,ov:S.over?1:0,mst:S.over?S.ms:undefined,md:S.over?S.maxDef:undefined,ms:S.msgT>0?S.msg:'',mt:r2(S.msgT),fl:r2(S.flash),sk:r2(S.shake),ra:S.rally,sd:S.shield,
    ar:[Object.keys(S.arm[0]),Object.keys(S.arm[1])],
    p:S.pl.map(p=>[r2(p.x),r2(p.y),Math.round(p.en),r2(p.deb),r2(p.frz),r2(p.slow),r2(p.dash),r2(p.mag),r2(p.flash),r2(p.cd[0]),r2(p.cd[1]),r2(p.cd[2]),p.bub?p.bub.text:'',p.bub?r2(p.bub.t):0,p.plan&&p.plan.vis?[r2(p.plan.sx),r2(p.plan.sy)]:0,p.pre?[r2(p.pre.x),r2(p.pre.y)]:0,r2(p.whiff),p.smArm?1:0,r2(p.holdT),r2(p.unst),r2(p.rec),Math.round(p.sta),p.tp|0]),
    s:sh?[r2(sh.x),r2(sh.y),r2(sh.z),r2(sh.p),r2(sh.tx),r2(sh.ty),sh.recv,sh.warp?1:0,sh.invis?1:0,sh.col||'',sh.kind||'',r2(sh.kindT),r2(sh.x0),r2(sh.y0),sh.chance?1:0,sh.net?1:0,r2(sh.T),r2(sh.t),r2(sh.peak),r2(sh.curve||0)]:0,
    f:S.fakes.filter(f=>!f.gone).map(f=>[r2(f.x),r2(f.y),r2(f.z),r2(f.tx),r2(f.ty),f.warp?1:0]),
    x:S.fx.slice(-10).map(f=>({...f,t:r2(f.t),x:r2(f.x),y:r2(f.y),parts:undefined})),
    pa:P?[r2(P.t),P.dur,P.p.seat,P.u]:0};
  while(JSON.stringify(st).length>3300&&st.x.length)st.x.shift();
  try{NET_.room.presence({st}).catch(()=>{})}catch{}
}
function clientTick(dt){
  {const H=S.pl[ME];H.inp=localVec();if(H.hold)H.holdT+=dt;else H.holdT=0}
  sendInput();
  const peers=NET_.room.peers(),hp=peers.find(q=>q.peer===NET_.host),st=hp&&hp.presence&&hp.presence.st;
  const el=ov.querySelector('#dbl-net');if(el)el.textContent=hp?'連線對戰':'等待房主…';
  for(const p of S.pl)if(p.nx!=null&&p.seat!==ME){const k=Math.min(1,dt*13);p.x+=(p.nx-p.x)*k;p.y+=(p.ny-p.y)*k}
  {const H=S.pl[ME];if(!S.pause&&!S.over&&H.st){const e=eff(H),vx=H.inp.x,vy=H.inp.y,m=Math.min(1,Math.hypot(vx,vy));let dx=0,dy=0;if(m>0.12){const n=Math.hypot(vx,vy);dx=vx/n*m*e.spd;dy=vy/n*m*e.spd}H.vx=H.vx||0;H.vy=H.vy||0;move(H,e,dx,dy,dt)}}
  if(S.sh&&S.sh.T){const sh=S.sh;sh.t=Math.min(sh.T,sh.t+dt);Object.assign(sh,posOf(sh));sh.trail.push([sh.x,sh.y,sh.z]);if(sh.trail.length>(String(sh.kind).includes('殺')?18:10))sh.trail.shift();if(sh.kindT>0)sh.kindT-=dt}
  if(!st||st.ep!==NET_.ep){return}
  if(st.q===S.seq){for(const f of S.fx)f.t+=dt;return}S.seq=st.q;
  S.pts=st.pts;S.msg=st.ms;S.msgT=st.mt;S.flash=st.fl;S.shake=st.sk;S.rally=st.ra;S.shield=st.sd;
  S.arm=[Object.fromEntries(st.ar[0].map(k=>[k,1])),Object.fromEntries(st.ar[1].map(k=>[k,1]))];
  st.p.forEach((a,i)=>{const p=S.pl[i];if(i===ME){if((a[22]|0)!==(p.tp|0)){p.tp=a[22]|0;p.x=a[0];p.y=a[1];p.vx=p.vy=0}else if(Math.hypot(a[0]-p.x,a[1]-p.y)>2.5){p.x=a[0];p.y=a[1]}}[p.nx,p.ny,p.en,p.deb,p.frz,p.slow,p.dash,p.mag,p.flash]=a;p.cd=[a[9],a[10],a[11]];p.bub=a[12]?{text:String(a[12]).slice(0,24),t:a[13]}:null;p.plan=a[14]?{vis:1,sx:a[14][0],sy:a[14][1]}:null;if(i!==ME){p.hold=!!a[15];p.aimN=a[15]||null}p.whiff=a[16]||0;p.smArm=!!a[17];if(i!==ME)p.holdT=a[18]||0;p.unst=a[19]||0;p.rec=a[20]||0;p.sta=a[21]??100});
  if(st.s){const a=st.s,old=S.sh,same=old&&old.x0===a[12]&&old.y0===a[13]&&old.tx===a[4]&&old.ty===a[5];
    if(same){if(Math.abs(old.t-a[17])>0.12)old.t=a[17];old.recv=a[6];old.chance=!!a[14];old.kind=a[10]}
    else{const sh={x:a[0],y:a[1],z:a[2],p:a[3],tx:a[4],ty:a[5],recv:a[6],warp:!!a[7],invis:!!a[8],col:a[9]||undefined,kind:a[10],kindT:a[11],x0:a[12],y0:a[13],chance:!!a[14],net:!!a[15],T:a[16]||0,t:a[17]||0,peak:a[18]||3,curve:a[19]||0,trail:[]};S.sh=sh}}else S.sh=null;
  S.fakes=st.f.map(a=>({x:a[0],y:a[1],z:a[2],tx:a[3],ty:a[4],warp:!!a[5],p:0.5,trail:[],gone:false}));
  S.fx=Array.isArray(st.x)?st.x.map(f=>({...f,parts:f.type==='spark'||f.type==='snow'?sparks(f.sd):undefined})):[];
  S.pause=st.pa?{t:st.pa[0],dur:st.pa[1],p:S.pl[st.pa[2]],u:st.pa[3]}:null;
  if(st.ov&&!S.over){if(st.mst)S.ms=st.mst;if(st.md!=null)S.maxDef=st.md;endGame()}
}
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let G={s:1,ox:0,oy:0,dpr:1,W:0,H:0};
function fit(){const vv=window.visualViewport,IW=Math.round(vv?vv.width:innerWidth),IH=Math.round(vv?vv.height:innerHeight);ROT=IH>IW;ov.classList.toggle('rot',ROT);
  ov.style.width=(ROT?IH:IW)+'px';ov.style.height=(ROT?IW:IH)+'px';
  const W=ROT?IH:IW,H=ROT?IW:IH,d=devicePixelRatio||1;cv.width=W*d;cv.height=H*d;
  const top=40,mx=0.9,my=0.55,s=Math.min(W/(CL+2*mx),(H-top)/(CW+2*my));
  G={s:s*d,ox:(W-CL*s)/2*d,oy:(top+(H-top-CW*s)/2)*d,dpr:d,W:W*d,H:H*d,vw:IW}}
// 內部座標：x 橫跨場寬，y 沿場長（y 大＝我方）。畫面：我方在左
const X=(x,y)=>FLIP?G.ox+y*G.s:G.ox+(CL-y)*G.s,Y=(x,y)=>FLIP?G.oy+(CW-x)*G.s:G.oy+x*G.s;

function say(t,d=1.2){S.msg=t;S.msgT=d}
let tauntCd=0;
// 自動嗆聲：得分、多拍時由球員自己喊（不需手點）
const pick=a=>a[Math.floor(Math.random()*a.length)];
function emo(p,e,d){const t=performance.now()/1000;p._emo={e,t0:t,until:t+d}}
function autoTaunt(p,sad){const L=p&&(sad?p.sads:p.taunts);if(!L||!L.length||S.over||S.tut)return;if(!sad&&S.pl.some(q=>q.bub&&q.bub.t>1.2))return;p.bub={text:L[Math.floor(Math.random()*L.length)],t:2.2}}
function taunt(p,reply){if(S.over)return;if(p.seat===ME){if(performance.now()<tauntCd)return;tauntCd=performance.now()+1200}
  p.bub={text:p.taunts[Math.floor(Math.random()*p.taunts.length)],t:2.2};
  if(reply&&Math.random()<0.6){const f=foes(p)[Math.floor(Math.random()*2)];setTimeout(()=>{if(S&&!S.over)taunt(f,false)},900)}}
function fx(type,x,y,o={}){S.fx.push({type,x,y,t:0,dur:o.dur||0.6,col:o.col||'#fff',...o})}
const foes=p=>S.pl.filter(q=>q.team!==p.team),mates=p=>S.pl.filter(q=>q.team===p.team);
const ULT_CD=30; // 大絕冷卻秒數
const NOSK=true; // 技能暫停：只留殺球
function smashArm(p){if(S.over||p.smArm)return;if(!(S.sh&&S.sh.chance&&S.sh.recv===p.team)){if(p.seat===ME)say('等 🔴',0.6);return}p.smArm=true;fx('ring',p.x,p.y,{col:'#ff5a4f'});if(p.seat===ME)say('🔴',0.5)}
function cast(p,i){
  if(i!==3&&NOSK){if(p.human)smashArm(p);return false}
  if(S.over||S.pause||S.tut)return false;
  if(i===3){if(p.en<100){if(p.seat===ME)say('⏳',0.5);return false}
    p.en=0;const u=p.kit.ult,A0=S.arm[p.team];if(['storm','thunder','meteor','shadow','fire'].includes(u))A0.ult=u;if(u==='tornado')A0.curve=1;S.pause={t:1.7,dur:1.7,p,u};return true}
  if(p.cd[i]>0)return false;const id=p.kit.sk[i],k=SKILLS[id];p.cd[i]=k.cd;
  const A=S.arm[p.team];
  if(k.k==='shot')A[id]=1;
  if(id==='dash')p.dash=2.5;if(id==='magnet')p.mag=3;
  if(id==='slow')for(const f of foes(p)){f.slow=2.5;fx('ring',f.x,f.y,{col:k.c})}
  if(id==='shield'){S.shield[p.team]++;fx('dome',p.x,p.y,{col:k.c,team:p.team,dur:0.9})}
  fx('ring',p.x,p.y,{col:k.c});
  say(`${p.name}：${k.n}`,0.9);return true;
}
let SD=1;
function sparks(sd,col){const r=seed('sp'+sd),a=[];for(let i=0;i<36;i++)a.push({a:r()*6.283,v:1.5+r()*4.5,z:r()*2});return a}
function boom(x,y,col,n=1){const sd=SD++;S.fx.push({type:'spark',x,y,t:0,dur:1.1,col,sd,parts:sparks(sd,col)});fx('shock',x,y,{col,dur:0.9});S.shake=Math.max(S.shake,0.45*n)}
function runUlt(p,u){
  const c=ULTS[u].c,A=S.arm[p.team],ft=1-p.team,half=y=>p.team===0?y:CL-y;
  boom(p.x,p.y,c,1);
  if(u==='storm'){for(const f of foes(p)){f.frz=1.2;fx('swirl',f.x,f.y,{col:c,dur:1.4})}fx('vortex',CW/2,half(NET/2),{col:c,dur:1.4});for(let i=0;i<5;i++)fx('ghost',rnd(0.5,CW-0.5),half(rnd(1,NET-1)),{col:c,dur:1,delay:i*0.12})}
  if(u==='thunder'){for(const f of foes(p)){f.weak=2;fx('bolt',f.x,f.y,{col:c,dur:0.8});boom(f.x,f.y,c)}for(let i=0;i<6;i++)fx('bolt',rnd(0.4,CW-0.4),half(rnd(0.5,NET-0.5)),{col:c,dur:0.7,delay:0.1+i*0.09});S.flash=0.35;S.shake=0.8}
  if(u==='freeze'){for(const f of foes(p)){f.frz=2.5;fx('ice',f.x,f.y,{col:c,dur:2.5})}fx('frost',0,0,{team:1-p.team,dur:2.4,col:c});fx('snow',CW/2,half(NET/2),{col:'#fff',dur:2.4,sd:SD++});for(const f of foes(p))boom(f.x,f.y,c,0.6)}
  if(u==='guard'){S.arm[ft].slowball=1;for(const m of mates(p))m.dash=3;fx('dome',p.x,p.y,{col:c,team:p.team,dur:1.6});for(const m of mates(p))fx('pillar',m.x,m.y,{col:c,dur:1.4})}
  if(u==='meteor'){for(let i=0;i<12;i++){const mx=rnd(0.5,CW-0.5),my=half(rnd(1,NET-1));fx('meteor',mx,my,{col:c,dur:0.9,delay:i*0.07});fx('shock',mx,my,{col:c,dur:0.6,delay:0.9+i*0.07,small:1})}S.shake=1.1}
  if(u==='tornado'){for(const f of foes(p)){const tx=Math.random()<.5?0.6:CW-0.6,ty=f.team===1?0.8:CL-0.8;f.x=tx;f.y=ty;f.tx=tx;f.ty=ty;f.frz=0.6;f.tp=(f.tp|0)+1}
    fx('twister',CW/2,half(NET/2),{col:c,dur:1.6});for(const f of foes(p))boom(f.x,f.y,c,0.7)}
  if(u==='blackhole'){const fy=p.team===0?NET-1.2:NET+1.2;fx('vortex',CW/2,fy,{col:c,dur:1.6});foes(p).forEach((f,i)=>{f.x=f.tx=CW/2+(i?0.5:-0.5);f.y=f.ty=fy;f.vx=f.vy=0;f.frz=1;f.tp=(f.tp|0)+1;fx('swirl',f.x,f.y,{col:c,dur:1.2})});S.shake=0.7}
  if(u==='giant'){for(const m of mates(p)){m.mag=6;fx('pillar',m.x,m.y,{col:c,dur:1.4});boom(m.x,m.y,c,0.8)}S.shake=1}
  if(u==='sleep'){for(const f of foes(p)){f.frz=1.8;f.slow=3.5;fx('swirl',f.x,f.y,{col:c,dur:1.8})}for(let i=0;i<6;i++)fx('ghost',rnd(0.5,CW-0.5),half(rnd(1,NET-1)),{col:c,dur:1.2,delay:i*0.15})}
  if(u==='quake'){for(const f of foes(p)){f.slow=3;f.weak=2.5;f.unst=0.6}for(let i=0;i<8;i++)fx('shock',rnd(0.4,CW-0.4),half(rnd(0.6,NET-0.6)),{col:c,dur:0.8,delay:i*0.08});S.shake=1.4}
  if(u==='wind'){for(const m of mates(p)){m.dash=4;m.sta=100;fx('twister',m.x,m.y,{col:c,dur:1.1})}}
}
function resetPoint(){
  for(const p of S.pl){p.tp=(p.tp|0)+1;p.x=p.home.x;p.y=p.home.y;p.vx=p.vy=0;p.rec=0;p.unst=0;p.sta=Math.min(100,(p.sta??100)+35);p.pre=null;p.readDone=false;p.tx=p.x;p.ty=p.y;p.taker=false;p.chase=-1}
  const tm=S.serve,even=S.pts[tm]%2===0,srv=mates({team:tm})[even?0:1];
  srv.y=tm===0?NET+SHORT+0.6:NET-SHORT-0.6;srv.ty=srv.y;S.server=srv;
  {const dir=tm===0?-1:1,rv=mates({team:1-tm}).sort((a,b)=>Math.abs(b.x-srv.x)-Math.abs(a.x-srv.x))[0],pt=mates({team:1-tm}).find(q=>q!==rv);S.rcv=rv;
   if(!rv.human){const g=Math.random();rv.x=rv.tx=srv.x<CW/2?CW*0.7:CW*0.3;rv.y=rv.ty=NET+dir*(g<0.4?SHORT+0.9:g<0.8?3.4:4.6)}
   if(!pt.human){pt.x=pt.tx=srv.x<CW/2?CW*0.3:CW*0.7;pt.y=pt.ty=NET+dir*3.4}}S.sh=null;S.fakes=[];S.wait=srv.human?1.0:1.3;S.rally=0;
}
const prog=sh=>{const u=Math.min(1,sh.t/sh.T);return sh.warp?u+0.075*Math.sin(4*Math.PI*u):u};
function posOf(sh){const p=prog(sh);let x=sh.x0+(sh.tx-sh.x0)*p,y=sh.y0+(sh.ty-sh.y0)*p;
  if(sh.curve){const dx=sh.tx-sh.x0,dy=sh.ty-sh.y0,n=Math.hypot(dx,dy)||1,o=sh.curve*Math.sin(Math.PI*p);x+=-dy/n*o;y+=dx/n*o}
  return{x,y,z:1.0*(1-p)+Math.sin(Math.PI*p)*sh.peak,p}}
function goFor(p,L,recv,isTaker){
  p.react=[0.28,0.14,0.05][DIFF];
  if(isTaker){p.taker=true;p.tx=L.x+rnd(-0.15,0.15);p.ty=L.y+(recv===0?0.25:-0.25);return}
  p.taker=false;const noise=(10-p.st.pos)*0.06,dir=recv===0?1:-1,dd=Math.abs(L.y-NET),atk=S.sh&&(S.sh.peak>=3||S.sh.chance);
  if(atk){ // 進攻：一前一後
    p.tx=clamp(CW/2+rnd(-noise,noise),0.9,CW-0.9);p.ty=NET+dir*(dd>3.4?2.0:4.6)+rnd(-noise,noise)}
  else{ // 防守：左右並排
    p.tx=clamp((L.x<CW/2?CW*0.73:CW*0.27)+rnd(-noise,noise),0.9,CW-0.9);p.ty=NET+dir*3.6+rnd(-noise,noise)}
}
function decide(p,recv){
  const tm=mates({team:recv}),mate=p===tm[0]?tm[1]:tm[0];
  const live=S.fakes.map((f,i)=>[f,i]).filter(([f])=>!f.gone);
  let L={x:S.sh.tx,y:S.sh.ty};p.chase=-1;
  if(live.length&&Math.random()>0.4+0.055*p.st.pos){const [f,i]=live[Math.floor(Math.random()*live.length)];L={x:f.tx,y:f.ty};p.chase=i}
  let take=mate.human?dist(p,L)<dist(mate,L)*0.8:dist(p,L)<=dist(mate,L);
  if(Math.random()<[0.22,0.1,0.03][DIFF]*(1.3-0.06*p.st.pos))take=!take;
  goFor(p,L,recv,take);
}
function launch(h,o,tx,ty,T,opt){
  const recv=1-h.team;S.sh={x0:o.x,y0:o.y,tx,ty,T,t:0,from:h.team,recv,peak:opt.peak||3,kind:opt.kind,kindT:0.8,by:h,warp:!!opt.warp,curve:opt.curve?rnd(1,1.8)*(Math.random()<.5?-1:1):0,invis:!!opt.invis,trail:[],decided:!opt.invis,col:opt.col,chance:!!opt.chance,net:!!opt.net,feint:!!opt.feint,q:0};
  if(opt.feint)for(const p of mates({team:recv}))if(!p.human)p.react=0.35;
  if(String(opt.kind||'').startsWith('發'))for(const p of mates({team:recv}))if(!p.human)p.react+=[0.2,0.12,0.05][DIFF];
  for(const p of S.pl)if(p.team===recv||!opt.chance)p.smArm=false;
  S.fakes=[];
  for(let i=0;i<(opt.fakes||0);i++){const fx_=rnd(0.4,CW-0.4),fy=recv===0?rnd(NET+1,CL-0.6):rnd(0.6,NET-1);
    S.fakes.push({x0:o.x,y0:o.y,tx:fx_,ty:fy,T:T*rnd(0.85,1.15),t:0,peak:rnd(1.6,5.5),warp:!!opt.warp,curve:0,gone:false,trail:[],col:opt.col})}
  S.rally++;if(S.rally>=6&&S.rally%4===2)autoTaunt(S.pl[Math.floor(Math.random()*4)]);
  const L={x:tx,y:ty},tm=mates({team:recv});
  S.sh.correct=dist(tm[0],L)<=dist(tm[1],L)?tm[0]:tm[1];
  for(const p of tm){if(p.human){p.taker=false;continue}
    if(opt.invis){p.taker=false;p.tx=CW/2+(p===tm[0]?-1:1);p.ty=recv===0?NET+3.3:NET-3.3;continue}
    decide(p,recv)}
  if(String(opt.kind||'').startsWith('發')&&S.rcv){const L2={x:tx,y:ty};for(const p of tm)if(!p.human)goFor(p,L2,recv,p===S.rcv);S.sh.correct=S.rcv}
  S.pred[recv]=null;
  const hum=tm.some(p=>p.human),z=hum?predictZone(recv):null,ais=mates(h).filter(p=>!p.human);
  {const ht=mates(h),dir=h.team===0?1:-1,lift=(opt.peak||3)>=3&&!opt.smash;
    for(const p of ais){p.taker=false;p.chase=-1;p.react=[0.2,0.1,0.03][DIFF];const o2=ht[0]===p?ht[1]:ht[0];
      if(lift){p.tx=(p.x<o2.x||(p.x===o2.x&&p===ht[0])?CW*0.27:CW*0.73)+rnd(-0.2,0.2);p.ty=NET+dir*3.6} // 挑高後防守：左右
      else{const front=Math.abs(p.y-NET)<Math.abs(o2.y-NET);p.tx=CW/2+rnd(-0.4,0.4);p.ty=NET+dir*(front?2.0:4.6)}}} // 壓下去後進攻：前後
  if(z&&ais.length&&Math.random()<0.35+0.05*ais[0].st.pos){S.pred[recv]=z;const pt=zonePt(z,recv),g=ais.sort((a,b)=>dist(a,pt)-dist(b,pt))[0];g.tx=pt.x;g.ty=pt.y+(h.team===0?0.3:-0.3)}
}
function aiSkills(p){ // 電腦在擊球時隨機放技能
  if(p.human)return;
  if(p.en>=100&&Math.random()<[0.15,0.3,0.5][DIFF]){cast(p,3);return}
  if(NOSK)return;
  if(Math.random()<0.3){const i=Math.floor(Math.random()*3);cast(p,i)}
}
function srvCorners(h){const dir=h.team===0?-1:1,R=h.x<CW/2,xs=R?[CW/2+0.35,CW-0.8]:[CW/2-0.35,0.8],ds=[SHORT+0.35,NET-0.76-0.35];
  return[[0,0],[1,0],[0,1],[1,1]].map(([a,b])=>({x:xs[a],y:NET+dir*ds[b],long:b===1}))}
const isSrv=sh=>!!(sh&&sh.kind&&String(sh.kind).startsWith('發'));
const smashOn=(sh,p)=>!!(sh&&sh.recv===p.team&&(sh.chance||(isSrv(sh)&&Math.hypot(p.x-sh.tx,p.y-sh.ty)<0.6)));
function pickTarget(h,q,A,serve,o){const opp=foes(h),dir=h.team===0?-1:1;let tx,ty;
  if(serve){const cs=srvCorners(o);let c;
    if(h.human&&h.tgt)c=cs.slice().sort((a,b)=>Math.hypot(a.x-h.tgt.x,a.y-h.tgt.y)-Math.hypot(b.x-h.tgt.x,b.y-h.tgt.y))[0];
    else{const rc=opp.slice().sort((a,b)=>Math.abs(a.x-cs[0].x)-Math.abs(b.x-cs[0].x))[0];c=Math.random()<[0.3,0.55,0.8][DIFF]?cs.slice().sort((a,b)=>dist(rc,b)-dist(rc,a))[0]:cs[Math.floor(Math.random()*4)]}
    tx=c.x+rnd(-0.12,0.12);ty=c.y+rnd(-0.12,0.12);S.srvLong=c.long}
  else if(A.drop){tx=clamp(CW/2+rnd(-2.4,2.4),0.4,CW-0.4);ty=NET+dir*rnd(0.7,1.6)}
  else{const wr=0.8+0.22*h.st.width;let best=-1;
    for(let i=0;i<[3,7,14][DIFF];i++){const cx=clamp(CW/2+rnd(-wr,wr),0.25,CW-0.25);
      const dd=clamp(rnd(0.9,4.4+0.3*h.st.depth*(0.6+0.4*q)),0.8,6.4);const cy=NET+dir*dd;
      const sc=Math.min(...opp.map(f=>Math.hypot(f.x-cx,f.y-cy)))+rnd(0,0.6);if(sc>best){best=sc;tx=cx;ty=cy}}}
  return{tx,ty}}
function predictZone(team){const h=S.hist[team];if(h.length<3)return null;const c={};for(const z of h.slice(-6))c[z]=(c[z]||0)+1;
  const [z,n]=Object.entries(c).sort((a,b)=>b[1]-a[1])[0];return n>=2?z:null}
function zonePt(z,team){const dir=team===0?-1:1;return{x:z[0]==='L'?1:z[0]==='R'?CW-1:CW/2,y:NET+dir*(z[1]==='D'?5.6:z[1]==='S'?1.4:3.5)}}
const CHG=1.2,MAXL=13.5;
function aimPt(h){const dir=h.team===0?-1:1,c=clamp(h.holdT/CHG,0,1),a=clamp(+h.al||0,-1,1)*(h.team===1?-1:1);
  const sm=S.sh&&S.sh.chance&&S.sh.recv===h.team;
  return{tx:CW/2+a*(CW/2-0.45),ty:sm?NET+dir*3.4:h.y+dir*MAXL*c,c,sm}}
const zoneOf=(tx,ty)=>(tx<CW/3?'L':tx>CW*2/3?'R':'C')+(Math.abs(ty-NET)>4.6?'D':Math.abs(ty-NET)<2.2?'S':'M');
function shoot(h,q,serve,origin){
  const o=origin||h,opp=foes(h),dir=h.team===0?-1:1;
  if(!serve)aiSkills(h);
  const chIn=!serve&&smashOn(S.sh,h)&&(S.sh.chance||Math.hypot(h.x-S.sh.tx,h.y-S.sh.ty)<0.75),smIn=!serve&&S.sh&&S.sh.kind==='殺球'&&S.sh.recv===h.team;
  const inK=!serve&&S.sh&&S.sh.recv===h.team?S.sh.kind:'';
  if(!serve){if(inK==='搓球')q*=0.78;if(inK==='勾對角')q*=0.88;if(S.sh&&S.sh.feint&&S.sh.recv===h.team)q*=0.85;q*=0.85+0.15*h.sta/100;h.sta=Math.max(0,h.sta-1.5);if(h.unst>0)q*=0.8;if(h.team===0?h.vy>0.6:h.vy<-0.6)q*=0.9;q=clamp(q,0.25,1)}
  let chance=false;
  const A=S.arm[h.team];let {tx,ty}=pickTarget(h,q,A,serve,o),aimed=false;
  if(!serve&&h.plan){tx=h.plan.tx;ty=h.plan.ty;if(h.plan.fake)say('😜 假動作',0.8)}
  let hk=null,hm=1,hp=null,bonusOut=0,turn=false,feint=false;const g=!serve&&h.human?h.hitG:null;
  let net=false;
  if(g){const tg=h.tgt||{x:CW/2,y:NET+dir*3.5},hi=g.z>=1.6,ns=g.q>=1?0.15:g.q>=0.8?0.45:0.85;aimed=true;
    const cp=g.q>=1?1:g.q>=0.8?0.78:0.5,cx0=CW/2,cy0=NET+dir*3.4;g.cp=cp; // 完成度：越近越接近你點的位置
    tx=clamp(cx0+(tg.x-cx0)*cp+rnd(-0.1,0.1),0.25,CW-0.25);ty=NET+dir*clamp(dir*(cy0+(tg.y-cy0)*cp-NET),0.7,6.45);
    if(chIn){hk='殺球';hm=0.58;hp=1.25;bonusOut=0}
    else{const dd=dir*(ty-NET),atNet=Math.abs(h.y-NET)<2.0;
      if(atNet&&dd<2.2&&g.z<1.6){hk='搓球';hm=0.95;hp=1.15;ty=NET+dir*clamp(dd,0.6,1.1)}
      else if(atNet&&dd<3.4&&Math.abs(tx-h.x)>2.4){hk='勾對角';hm=0.72;hp=1.3}
      else if(dd>4.6){if(hi){hk='平高球';hm=1.1;hp=3}else{hk='高遠球';hm=1.45;hp=rnd(4.8,6)}}
      else if(dd>2.2){if(hi){hk='平抽';hm=0.95;hp=1.75}else{hk='挑球';hm=1.3;hp=rnd(3.2,3.8)}}
      else{if(hi){hk='吊球';hm=0.8;hp=1.6}else{hk='放網';hm=0.9;hp=1.35}}}
    const zone=zoneOf(tx,ty);
    turn=g.hold>0.35&&h.zOld&&h.zOld[0]!==zone[0];if(turn)bonusOut+=0.06;
    const pr=S.pred[h.team];
    if(net)0;
    else if(turn){say('↪️ 變線',0.8)}
    else if(pr&&pr===zone)say('👀 被看穿',0.8);
    else if(pr&&h.pre){say('😜 騙到了',0.9);feint=true}
    else if(h.seat===ME)say(g.grade==='完美'?'⭐ 完美':g.grade==='好球'?'👍':'😅',0.6);
    h.pre=null;{const m=S.ms&&S.ms[h.seat];if(m){if(g&&g.grade==='完美')m.perf++;if(feint)m.feint++}}
    S.hist[h.team].push(zone);if(S.hist[h.team].length>8)S.hist[h.team].shift()}
  h.plan=null;
  if(!serve&&!net&&q<0.5&&hk!=='殺球'&&!(chIn&&!h.human)){chance=true;say(h.team===S.pl[ME].team?'😵 糟糕':'🔴 殺！',0.9);tx=clamp(CW/2+rnd(-0.9,0.9),0.5,CW-0.5);ty=NET+dir*rnd(2.6,4)}
  const outP=0; // 不出界、不掛網：以調動為主
  if(Math.random()<outP){if(Math.random()<0.5)tx=tx<CW/2?rnd(-0.8,-0.1):rnd(CW+0.1,CW+0.8);else ty=dir<0?rnd(-0.8,-0.1):rnd(CL+0.1,CL+0.8)}
  const d=Math.hypot(tx-o.x,ty-o.y);
  const T0=(serve?0.55:0.35)+d/(4.2+0.85*h.st.pow*(0.6+0.4*q));let T=T0;
  const opt={};if(feint)opt.feint=1;
  // 球路與高度：一般球放慢，技能球維持原速
  {const dd=Math.abs(ty-NET),r=Math.random();let k,pk,mul;
    if(serve){if(S.srvLong){k='發長球';pk=4.2;mul=1.2}else{k='發短球';pk=1.45;mul=0.95}}
    else if(dd>4.6){if(r<0.65){k='高遠球';pk=rnd(4.8,6);mul=1.45}else{k='平抽';pk=rnd(1.7,2.1);mul=1.05}}
    else if(dd>2.2){if(r<0.5){k='平抽';pk=rnd(1.6,2);mul=1.05}else{k='挑球';pk=rnd(3.2,4);mul=1.3}}
    else{k=Math.random()<0.5?'吊球':'放網';pk=rnd(1.35,1.6);mul=0.85}
    if(hk){k=hk;pk=hp;mul=hm;if(hk==='殺球'){opt.smash=1;opt.col='#ff5a4f'}if(net)opt.net=1}
    if(!h.human&&!serve&&Math.abs(o.y-NET)<2.0&&Math.random()<[0.25,0.45,0.65][DIFF]){if(Math.random()<0.5){k='搓球';pk=1.15;mul=0.95;ty=NET+dir*rnd(0.6,1.1);tx=clamp(tx,0.5,CW-0.5)}else{k='勾對角';pk=1.3;mul=0.72;tx=o.x<CW/2?rnd(CW-1.2,CW-0.4):rnd(0.4,1.2);ty=NET+dir*rnd(1.2,2.6)}}
    if(chIn&&!h.human&&Math.random()<[0.5,0.75,0.95][DIFF]){k='殺球';pk=1.25;mul=0.6;opt.smash=1;opt.col='#ff5a4f';if(Math.abs(ty-NET)<2.4)ty=NET+dir*rnd(2.6,4.2)}
    if(chance){k='機會球';pk=rnd(3,3.8);mul=1.35;opt.chance=1}
    else if(smIn&&q>=0.75&&k!=='殺球'){mul*=0.58;pk=Math.min(pk,1.5);k='借力'+k;opt.col='#2ad1ff';say('💪 反擊',0.8)} // 接殺球的反作用力
    T=T0*mul;opt.kind=k;opt.peak=pk}
  if(!serve){
    if(A.warp)opt.warp=1;if(A.fake)opt.fakes=2;if(A.invis)opt.invis=1;if(A.curve)opt.curve=1;
    if(A.smash){T=T0*0.6;opt.smash=1;opt.col='#ff5a4f';opt.kind='殺球';opt.peak=1.3}if(A.drop){T=T0*1.3;opt.kind='吊球';opt.peak=2}
    if(A.ult==='storm'){opt.warp=1;opt.fakes=4;T=T0*1.1;opt.col='#a66bff'}
    if(A.ult==='thunder'){T=T0*0.45;opt.smash=1;opt.col='#ffe14d';opt.kind='雷霆重殺';opt.peak=1.2}
    if(A.ult==='meteor'){opt.fakes=6;opt.col='#ff7a3c'}
    if(A.slowball){T=T0*1.6;opt.col='#ffb400';opt.kind='守護慢球'}
    if(A.ult==='shadow'){opt.invis=1;opt.fakes=2;opt.col='#9aa7b8'}
    if(A.ult==='fire'){T=T0*0.6;opt.curve=1;opt.smash=1;opt.col='#ff4d2e';opt.kind='火焰迴旋';opt.peak=1.6}
    if(Object.keys(A).length)fx('ring',o.x,o.y,{col:opt.col||'#fff'});
    S.arm[h.team]={};
  }
  {if(opt.smash)h.sta=Math.max(0,h.sta-3);const qq=g?g.q:q;h.rec=serve?0.1:0.18+(qq<0.6?0.3:qq<0.85?0.1:0)+(opt.smash?0.22:0);if(!serve&&qq<0.6)h.vx=h.vy=0}
  if(!serve&&((g&&g.q>=1)||opt.smash)){S.hitstop=opt.smash?0.1:0.06;if(opt.smash)S.shake=Math.max(S.shake,0.25)}
  S.perf=g&&g.q>=1?h.seat:-1;
  if(S.tut&&h.seat===ME)S.tutLast={k:opt.kind,dd:Math.abs(ty-NET),serve};
  h.flash=0.25;launch(h,o,tx,ty,T,opt);
  if(g){if(g.q>=1){h.pf++;if(h.pf>=3){h.pf=0;say('⭐⭐⭐',1)}}else h.pf=0}
  h.hitG=null;
}
// 移動物理：慣性、急轉重心不穩、後退較慢、擊球後硬直
function move(p,e,dx,dy,dt){
  if(!(dt>0))return;
  if(p.rec>0){p.rec-=dt;dx=0;dy=0}
  if(e.spd<=0){p.vx=p.vy=0;return}
  const back=p.team===0?dy>0:dy<0;if(back)dy*=0.7;
  const sp=Math.hypot(p.vx,p.vy),dn=Math.hypot(dx,dy);
  const rev=sp>1.2&&dn>0.5&&(p.vx*dx+p.vy*dy)/(sp*dn)<-0.2;
  if(rev&&p.unst<=0)p.unst=0.32;if(p.unst>0)p.unst-=dt;
  const acc=(p.unst>0?6:11+0.5*p.st.spd)*dt;
  let ax=dx-p.vx,ay=dy-p.vy;const an=Math.hypot(ax,ay);if(an>acc){ax*=acc/an;ay*=acc/an}
  p.vx+=ax;p.vy+=ay;
  if(S.sh)p.sta=Math.max(0,p.sta-Math.hypot(p.vx,p.vy)*dt*1.3);
  p.x=clamp(p.x+p.vx*dt,-0.8,CW+0.8);
  p.y=p.team===0?clamp(p.y+p.vy*dt,NET+0.25,CL+0.8):clamp(p.y+p.vy*dt,-0.8,NET-0.25)}
function step(dt){
  if(S.over)return;
  if(S.hitstop>0){S.hitstop-=dt;return}
  if(S.tut)tutTick(dt);
  if(S.pause){S.pause.t-=dt;if(S.pause.t<=0){const{p,u}=S.pause;S.pause=null;runUlt(p,u)}return}
  if(S.msgT>0)S.msgT-=dt;if(S.flash>0)S.flash-=dt;if(S.shake>0)S.shake-=dt;
  S.fx=S.fx.filter(f=>(f.t+=dt)<f.dur+(f.delay||0));
  S.pl[ME].inp=localVec();
  for(const p of S.pl){
    for(const k of['deb','flash','dash','frz','slow','mag','weak'])if(p[k]>0)p[k]-=dt;if(p.bub&&(p.bub.t-=dt)<=0)p.bub=null;
    for(let i=0;i<3;i++)if(p.cd[i]>0)p.cd[i]-=dt;p.en=Math.min(100,p.en+100/ULT_CD*dt);
    if(!NOSK&&!p.human&&S.sh&&(p.aiT-=dt)<0){p.aiT=rnd(3,6);const i=Math.floor(Math.random()*3),id=p.kit.sk[i];if(SKILLS[id].k!=='shot'&&Math.random()<0.5)cast(p,i)}
    const e=eff(p);
    if(p.human){if(p.whiff>0)p.whiff-=dt;if(p.hold){p.holdT+=dt;if((p.zt+=dt)>0.2){p.zt=0;p.zOld=p.zCur;p.zCur=(a=>zoneOf(a.tx,a.ty))(aimPt(p))}}else{p.zt=0;p.readDone=false;if(p.rel<=0){p.zOld=p.zCur=null}}
      if(p.rel>0&&S.sh&&!(S.sh.recv===p.team&&S.sh.p>=0.3)){p.rel-=dt;if(p.rel<=0&&p.seat===ME&&S.sh&&S.sh.recv===p.team)0}else if(p.rel>0&&!S.sh&&p!==S.server)p.rel=0;
      const vx=p.inp.x,vy=p.inp.y,m=Math.min(1,Math.hypot(vx,vy));let dx=0,dy=0;if(m>0.12){const n=Math.hypot(vx,vy);dx=vx/n*m*e.spd;dy=vy/n*m*e.spd}move(p,e,dx,dy,dt);if(p._rp&&p.seat!==ME&&MODE==='host'){p.x=p._rp.x;p.y=p._rp.y}continue}
    {if(p.react>0){p.react-=dt;move(p,e,p.vx*0.9,p.vy*0.9,dt);continue}
     let dx=p.tx-p.x,dy=p.ty-p.y;const d=Math.hypot(dx,dy),sp=Math.min(e.spd,d*5);let vx=d>0.01?dx/d*sp:0,vy=d>0.01?dy/d*sp:0;
     const m2=mates(p).find(q=>q!==p),md=Math.hypot(p.x-m2.x,p.y-m2.y);if(md<1.1&&!p.taker){const k=(1.1-md)/1.1*e.spd;vx+=(p.x-m2.x)/(md||1)*k;vy+=(p.y-m2.y)/(md||1)*k}
     move(p,e,vx,vy,dt)}
  }
  for(const t of [0,1]){const[a,b]=mates({team:t});
    if(S.sh&&S.sh.recv===t&&dist(a,b)<0.5&&!S.sh.bump){
      const right=S.sh.correct,wrong=right===a?b:a;
      S.sh.bump=true;right.deb=4;
      const dx=b.x-a.x||0.1,dy=b.y-a.y||0.1,n=Math.hypot(dx,dy);a.x-=dx/n*0.2;a.y-=dy/n*0.2;b.x+=dx/n*0.2;b.y+=dy/n*0.2;
      fx('ring',right.x,right.y,{col:'#ff6b63'});say('💥 撞到隊友',1.2)}}
  if(!S.sh&&S.tut){S.wait-=dt;const me=S.pl[ME];if(S.tut.i>=1&&S.tut.i<=3&&S.wait<=0)tutFeed();else if(S.tut.i===4){if(S.server!==me){S.server=me;me.y=me.team===0?NET+SHORT+0.6:NET-SHORT-0.6}if(me.rel>0){me.rel=0;shoot(me,1,true)}}return}
  if(!S.sh){S.wait-=dt;const sv=S.server;
    if(sv.human){if(S.wait<=0&&S.wait>-0.05)say(sv.seat===ME&&S.tut?'👆 點黃圈發球':'',sv.seat===ME&&S.tut?1.4:0);if(S.wait<=0&&(sv.rel>0||S.wait<-5)){sv.rel=0;sv.holdT=0;shoot(sv,1,true)}else if(sv.rel>0)sv.rel-=dt}
    else if(S.wait<=0)shoot(sv,1,true);return}
  for(const [i,f] of S.fakes.entries()){if(f.gone)continue;f.t+=dt;Object.assign(f,posOf(f));f.trail.push([f.x,f.y,f.z]);if(f.trail.length>8)f.trail.shift();
    if(f.t/f.T>=0.8){f.gone=true;fx('poof',f.x,f.y,{col:'#2ad1ff'});
      for(const pl of S.pl)if(!pl.human&&pl.team===S.sh.recv&&pl.chase===i){pl.chase=-1;goFor(pl,{x:S.sh.tx,y:S.sh.ty},S.sh.recv,true)}}}
  const s=S.sh;s.t+=dt;Object.assign(s,posOf(s));const u=s.t/s.T;s.trail.push([s.x,s.y,s.z]);if(s.trail.length>(String(s.kind).includes('殺')?18:10))s.trail.shift();
  if(!s.decided&&s.p>=0.55){s.decided=true;for(const pl of mates({team:s.recv}))if(!pl.human)decide(pl,s.recv)}
  if(s.kindT>0)s.kindT-=dt;
  for(const pl of mates({team:s.recv}))if(!pl.human&&pl.taker&&!pl.plan&&s.p>0.35&&Math.hypot(pl.x-s.x,pl.y-s.y)<eff(pl).reach+1.4){ // 架拍：顯示意圖，可能是假動作
    const t=pickTarget(pl,0.85,S.arm[pl.team],false,pl),fake=Math.random()<0.12+0.035*pl.st.ctrl;
    pl.plan={tx:t.tx,ty:t.ty,fake,vis:1,sx:fake?CW-t.tx:t.tx,sy:fake?NET+(t.ty-NET)*(Math.abs(t.ty-NET)>3.5?0.35:1.8):t.ty};pl.plan.sy=pl.team===0?clamp(pl.plan.sy,0.5,NET-0.5):clamp(pl.plan.sy,NET+0.5,CL-0.5)}
  for(const h of mates({team:s.recv}))if(h.human&&h.pre&&h.rel<=0&&!h.readDone){h.readDone=true; // 電腦看你架拍的方向
    const ais=foes(h).filter(p=>!p.human);if(ais.length&&Math.random()<[0.4,0.6,0.8][DIFF]){S.pred[h.team]=zoneOf(h.pre.x,h.pre.y);const pt={x:h.pre.x,y:h.pre.y},a=ais.sort((x,y)=>dist(x,pt)-dist(y,pt))[0];a.tx=pt.x;a.ty=pt.y;a.taker=false}}
  if(s.p>=0.3&&u<1&&!s.net){
    for(const pl of mates({team:s.recv}))if(pl.human&&pl.rel>0){const e=eff(pl),d=Math.hypot(pl.x-s.x,pl.y-s.y),hh=2.2+0.07*pl.st.reach+(pl.mag>0?0.5:0);
      if(s.z<=hh&&d<=e.reach&&pl.whiff<=0&&(s.peak<3||s.p>=0.62)){if(isSrv(s)&&pl!==S.rcv){faultSrv(pl);return}const r=d/e.reach,gq=r<0.35?1:r<0.7?0.8:0.48;pl.rel=0;pl.hitG={grade:gq>=1?'完美':gq>=0.8?'好球':'勉強',q:gq,z:s.z,hold:pl.holdT};pl.holdT=0;shoot(pl,clamp(gq*e.q,0.3,1),false);return}
      pl.rel-=dt;if(pl.rel<=0&&pl.seat===ME)0}
    for(const pl of mates({team:s.recv})){if(pl.human||(isSrv(s)&&pl!==S.rcv)||S.tut)continue;
      const e=eff(pl),d=Math.hypot(pl.x-s.x,pl.y-s.y),hh=2.2+0.07*pl.st.reach+(pl.mag>0?0.5:0);
      if(s.z<=hh&&d<=e.reach&&(s.peak<3||s.p>=0.62)&&(pl.taker||d<e.reach*0.6)&&(d<e.reach*0.5||u>0.8)){
        const q=clamp((1-0.45*d/e.reach)*e.q,0.3,1);shoot(pl,q,false);return}
    }
  }
  if(u>=1&&S.tut){S.sh=null;S.fakes=[];S.wait=1.0;snd('land');return}
  if(u>=1){
    const inB=s.tx>=0&&s.tx<=CW&&s.ty>=0&&s.ty<=CL;
    if(inB&&!s.net&&S.shield[s.recv]>0){S.shield[s.recv]--;const tm=mates({team:s.recv}),c=dist(tm[0],s)<dist(tm[1],s)?tm[0]:tm[1];
      fx('dome',s.tx,s.ty,{col:'#ffb400',team:s.recv,dur:0.6,small:1});say('守護網救回！',0.9);shoot(c,0.6,false,{x:s.tx,y:s.ty});return}
    const win=s.net?s.recv:inB?s.from:s.recv;S.pts[win]++;if(S.ms){for(const m of S.ms)m.maxR=Math.max(m.maxR,S.rally);if(inB&&!s.net&&s.by&&S.ms[s.by.seat]){const m=S.ms[s.by.seat];m.pts++;if(String(s.kind).includes('殺'))m.smPt++}const my_=S.pl[ME].team;S.maxDef=Math.max(S.maxDef,S.pts[1-my_]-S.pts[my_])}S.serve=win;
    if(Math.random()<0.7){const sc=s.by&&s.by.team===win&&!s.net&&inB?s.by:mates({team:win})[Math.floor(Math.random()*2)];autoTaunt(sc)}
    if(Math.random()<0.5){const lz=mates({team:1-win})[Math.floor(Math.random()*2)];setTimeout(()=>{if(S&&!S.over&&!S.tut)autoTaunt(lz,true)},900)}
    {const my=S.pl[ME].team;say(win===my?'🎉 +1':'😢',1.1)}
    fx('ring',s.tx,s.ty,{col:inB?'#fff':'#ff6b63',big:1});
    S.sh=null;S.fakes=[];
    const [a,b]=S.pts,T=S.target;
    if((a>=T||b>=T)&&(Math.abs(a-b)>=2||a>=T+4||b>=T+4)){endGame();return}
    S.wait=99;setTimeout(()=>{if(!S.over){resetPoint()}},900);
  }
}
const TUT=['👆 走到黃圈','👆 圈圈變色時，點網子旁邊','👆 點最後面','🔴 紅了！點下去殺球','👆 點黃圈發球','🎉 你會了！'];
function tutTick(dt){const T_=S.tut,me=S.pl[ME],el=ov.querySelector('#dbl-tut');{const tx=T_.i<5?`${'●'.repeat(T_.i+1)}${'○'.repeat(4-T_.i)}　${TUT[T_.i]}`:TUT[5];if(el&&el.textContent!==tx)el.textContent=tx}
  const L=S.tutLast;S.tutLast=null;
  if(T_.i===0){const g=T_.goal||(T_.goal={x:CW*0.72,y:me.team===0?NET+4.3:NET-4.3});if(dist(me,g)<0.55){T_.i=1;S.wait=0.8;snd('win')}}
  else if(T_.i===1&&L&&!L.serve){if(L.dd<2.3){T_.i=2;snd('win')}else say('👆 點網子旁邊',1)}
  else if(T_.i===2&&L&&!L.serve){if(L.dd>4.5){T_.i=3;snd('win')}else say('👆 點最後面',1)}
  else if(T_.i===3&&L&&!L.serve){if(String(L.k).includes('殺')){T_.i=4;snd('win');T_.srv=1}else say('等 🔴 再點',1)}
  else if(T_.i===4&&L&&L.serve){T_.i=5;snd('win');setTimeout(()=>{if(!S.over){S.over=true;const e=ov.querySelector('.end');e.style.display='grid';ov.querySelector('#dbl-r').textContent='🎉';ov.querySelector('#dbl-f').textContent='你會了！';ov.querySelector('#dbl-n').textContent='';try{S.cfg.onTut&&S.cfg.onTut()}catch{}{const ag=ov.querySelector('#dbl-again'),x=ov.querySelector('#dbl-x');if(ag){ag.textContent='▶ 開始';ag.style.cssText='font-size:22px;min-width:180px;min-height:56px'}if(x)x.style.display='none'}}},1600)}
}
function tutFeed(){const me=S.pl[ME],f=foes(me)[0],dir=me.team===0?1:-1;
  launch(f,f,clamp(me.x+rnd(-0.5,0.5),0.6,CW-0.6),NET+dir*clamp(Math.abs(me.y-NET),2.6,4.6),1.4,{peak:3.2,kind:S.tut.i===3?'機會球':'餵球',chance:S.tut.i===3?1:0})}
function faultSrv(pl){ // 非接發者搶接：違例，發球方得分
  const win=1-pl.team;S.pts[win]++;S.serve=win;say('🚫 不是你接',1.4);fx('ring',pl.x,pl.y,{col:'#ff6b63',big:1});
  S.sh=null;S.fakes=[];const [a,b]=S.pts,T=S.target;if((a>=T||b>=T)&&(Math.abs(a-b)>=2||a>=T+4||b>=T+4)){endGame();return}
  S.wait=99;setTimeout(()=>{if(!S.over)resetPoint()},1200)}
function endGame(){if(MODE==='host'){S.over=true;hostSend()}S.over=true;const my=S.pl[ME].team,win=S.pts[my]>S.pts[1-my];
  const e=ov.querySelector('.end');e.style.display='grid';
  ov.querySelector('#dbl-r').textContent=win?'🏆':'😢';ov.querySelector('#dbl-f').textContent=`${S.pts[my]} : ${S.pts[1-my]}`;
  ov.querySelector('#dbl-n').textContent=win?'贏了！':'再一場！';
  {const lz=S.pl.filter(p=>p.team!==(win?my:1-my)),q=ov.querySelector('#dbl-sq');if(q&&lz.length){const p=win?lz.find(x=>!x.human)||lz[0]:S.pl[ME],L=p.sads||[];q.textContent=L.length?`💬 ${p.name}：「${L[Math.floor(Math.random()*L.length)]}」`:''}}
  try{S.cfg.onEnd&&S.cfg.onEnd({win,pts:[S.pts[my],S.pts[1-my]],me:(S.ms&&S.ms[ME])||{},comeback:win&&S.maxDef>=4})}catch{}}

// ---------- 繪圖 ----------
let courtCache=null;
function drawCourt(){
  const k=G.W+'x'+G.H+'@'+G.s+FLIP;
  if(courtCache&&courtCache.k===k){ctx.drawImage(courtCache.c,0,0);return}
  const c=document.createElement('canvas');c.width=G.W;c.height=G.H;const g=c.getContext('2d'),s=G.s;
  // 場館地板
  let gr=g.createRadialGradient(G.W/2,G.H*0.45,10,G.W/2,G.H/2,Math.max(G.W,G.H)*0.75);gr.addColorStop(0,'#1d3550');gr.addColorStop(1,'#08121f');g.fillStyle=gr;g.fillRect(0,0,G.W,G.H);
  // 出界區場墊
  const L=G.ox-0.7*s,T=G.oy-0.45*s,W=CL*s+1.4*s,H=CW*s+0.9*s;
  g.fillStyle='#0e5440';g.beginPath();if(g.roundRect)g.roundRect(L,T,W,H,0.15*s);else g.rect(L,T,W,H);g.fill();
  // 場地
  const x0=G.ox,y0=G.oy,cw=CL*s,ch=CW*s;
  gr=g.createLinearGradient(x0,y0,x0,y0+ch);gr.addColorStop(0,'#17875f');gr.addColorStop(0.5,'#1a9467');gr.addColorStop(1,'#15805a');g.fillStyle=gr;g.fillRect(x0,y0,cw,ch);
  g.globalAlpha=0.05;g.fillStyle='#fff';for(let i=0;i<CL;i+=0.4)g.fillRect(x0+i*s,y0,0.2*s,ch);g.globalAlpha=1;
  // 燈光
  gr=g.createRadialGradient(G.W/2,y0+ch/2,0,G.W/2,y0+ch/2,cw*0.6);gr.addColorStop(0,'rgba(255,255,255,.10)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(x0,y0,cw,ch);
  // 線
  g.strokeStyle='rgba(255,255,255,.95)';g.lineWidth=Math.max(1.5,0.04*s);g.shadowColor='rgba(255,255,255,.35)';g.shadowBlur=3;
  const ln=(xa,ya,xb,yb)=>{g.beginPath();g.moveTo(X(xa,ya),Y(xa,ya));g.lineTo(X(xb,yb),Y(xb,yb));g.stroke()};
  g.strokeRect(x0,y0,cw,ch);ln(0.46,0,0.46,CL);ln(CW-0.46,0,CW-0.46,CL);
  ln(0,NET-SHORT,CW,NET-SHORT);ln(0,NET+SHORT,CW,NET+SHORT);ln(0,0.76,CW,0.76);ln(0,CL-0.76,CW,CL-0.76);
  ln(CW/2,0,CW/2,NET-SHORT);ln(CW/2,NET+SHORT,CW/2,CL);g.shadowBlur=0;
  // 球網：影子、網面、白帶、網柱
  const nx=X(0,NET),ny0=G.oy-0.3*s,ny1=G.oy+(CW+0.3)*s;
  g.fillStyle='rgba(0,0,0,.28)';g.fillRect(nx+0.06*s,ny0,0.22*s,ny1-ny0);
  g.fillStyle='rgba(20,24,31,.55)';g.fillRect(nx-0.06*s,ny0,0.12*s,ny1-ny0);
  g.strokeStyle='rgba(255,255,255,.25)';g.lineWidth=1;for(let yy=ny0;yy<ny1;yy+=0.08*s){g.beginPath();g.moveTo(nx-0.06*s,yy);g.lineTo(nx+0.06*s,yy+0.04*s);g.stroke()}
  g.fillStyle='#fff';g.fillRect(nx-0.035*s,ny0,0.07*s,ny1-ny0);
  for(const py of[ny0,ny1]){g.fillStyle='#2b3440';g.beginPath();g.arc(nx,py,0.1*s,0,7);g.fill();g.fillStyle='#8a96a8';g.beginPath();g.arc(nx-0.03*s,py-0.03*s,0.04*s,0,7);g.fill()}
  courtCache={k,c};ctx.drawImage(c,0,0);
}
function drawShuttle(sh){const s=G.s,col=sh.col;
  if(String(sh.kind||'').includes('殺')&&sh.trail.length>2){ctx.save();ctx.lineCap='round';for(let i=1;i<sh.trail.length;i++){const[a,b,c]=sh.trail[i-1],[d,e,f]=sh.trail[i];ctx.strokeStyle=col||'#ff5a4f';ctx.globalAlpha=0.08+0.5*i/sh.trail.length;ctx.lineWidth=(0.04+0.14*i/sh.trail.length)*s;ctx.beginPath();ctx.moveTo(X(a,b),Y(a,b)-c*s*0.45);ctx.lineTo(X(d,e),Y(d,e)-f*s*0.45);ctx.stroke()}ctx.restore()}
  if(sh.invis&&sh.p>0.25&&sh.p<0.78)return;
  for(const [i,[x,y,z]] of sh.trail.entries()){ctx.fillStyle=col||'rgba(255,255,255,1)';ctx.globalAlpha=0.06+0.04*i;ctx.beginPath();ctx.arc(X(x,y),Y(x,y)-z*s*0.45,0.05*s,0,7);ctx.fill()}ctx.globalAlpha=1;
  ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(X(sh.x,sh.y),Y(sh.x,sh.y),0.1*s,0.06*s,0,0,7);ctx.fill();
  const sx=X(sh.x,sh.y),sy=Y(sh.x,sh.y)-sh.z*s*0.45,k=0.12*s*(1+sh.z*0.06);
  if(sh.z>0.6){ctx.strokeStyle='rgba(255,255,255,.25)';ctx.lineWidth=1*G.dpr;ctx.setLineDash([3*G.dpr,3*G.dpr]);ctx.beginPath();ctx.moveTo(sx,Y(sh.x,sh.y));ctx.lineTo(sx,sy);ctx.stroke();ctx.setLineDash([])}
  if(sh.kind&&sh.kindT>0){ctx.fillStyle=col||'#fff';ctx.globalAlpha=Math.min(1,sh.kindT*2);ctx.font=`800 ${Math.round(0.3*s)}px Figtree,"PingFang TC",sans-serif`;ctx.textAlign='center';ctx.fillText(sh.kind,X(sh.x0,sh.y0),Y(sh.x0,sh.y0)-0.9*s);ctx.globalAlpha=1}
  if(sh.warp){ctx.strokeStyle='rgba(166,107,255,.8)';ctx.lineWidth=2*G.dpr;ctx.beginPath();ctx.arc(sx,sy-k*0.6,k*1.6,0,7);ctx.stroke()}
  if(col){ctx.shadowColor=col;ctx.shadowBlur=12*G.dpr}
  ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(sx-k,sy-k*1.6);ctx.lineTo(sx+k,sy-k*1.6);ctx.lineTo(sx+k*0.35,sy);ctx.lineTo(sx-k*0.35,sy);ctx.fill();
  ctx.fillStyle='#e6261f';ctx.beginPath();ctx.arc(sx,sy+k*0.2,k*0.45,0,7);ctx.fill();ctx.shadowBlur=0}
function cross(x,y){const r=0.16*G.s,cx=X(x,y),cy=Y(x,y);ctx.beginPath();ctx.moveTo(cx-r,cy-r);ctx.lineTo(cx+r,cy+r);ctx.moveTo(cx+r,cy-r);ctx.lineTo(cx-r,cy+r);ctx.stroke()}
function drawFx(f){
  const t=f.t-(f.delay||0);if(t<0)return;const k=Math.min(1,t/f.dur),s=G.s,cx=X(f.x,f.y),cy=Y(f.x,f.y);
  ctx.save();ctx.strokeStyle=f.col;ctx.fillStyle=f.col;ctx.lineWidth=3*G.dpr;
  if(f.type==='ring'||f.type==='poof'){ctx.globalAlpha=1-k;ctx.beginPath();ctx.arc(cx,cy,(f.big?1.4:0.7)*s*k+4,0,7);ctx.stroke();
    if(f.type==='poof')for(let i=0;i<6;i++){const a=i*1.047;ctx.beginPath();ctx.arc(cx+Math.cos(a)*s*0.5*k,cy+Math.sin(a)*s*0.5*k,3*G.dpr,0,7);ctx.fill()}}
  if(f.type==='swirl'){ctx.globalAlpha=1-k*0.8;for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(cx,cy,s*(0.4+0.25*i),t*8+i,t*8+i+4);ctx.stroke()}}
  if(f.type==='bolt'){ctx.globalAlpha=1-k;ctx.lineWidth=4*G.dpr;ctx.shadowColor=f.col;ctx.shadowBlur=16*G.dpr;ctx.beginPath();let yy=cy-3*s,xx=cx;ctx.moveTo(xx,yy);while(yy<cy){yy+=0.45*s;xx=cx+rnd(-0.35,0.35)*s;ctx.lineTo(xx,Math.min(yy,cy))}ctx.stroke()}
  if(f.type==='ice'){ctx.globalAlpha=0.8*(1-k*k);for(let i=0;i<6;i++){const a=i*Math.PI/3;ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(a)*s*0.6,cy+Math.sin(a)*s*0.6);ctx.stroke()}ctx.beginPath();ctx.arc(cx,cy,s*0.45,0,7);ctx.globalAlpha*=0.35;ctx.fill()}
  if(f.type==='frost'){const xa=f.team===0?X(0,CL):X(0,NET),xb=f.team===0?X(0,NET):X(0,0);ctx.globalAlpha=0.35*(1-k);ctx.fillRect(xa,Y(0,0),xb-xa,CW*s)}
  if(f.type==='dome'){const r=(f.small?0.8:2.4)*s*Math.min(1,k*2);ctx.globalAlpha=0.9*(1-k);ctx.beginPath();ctx.arc(cx,cy,r,0,7);ctx.stroke();ctx.globalAlpha*=0.25;ctx.fill()}
  if(f.type==='meteor'){const sx=cx+2*s*(1-k),sy=cy-4*s*(1-k);ctx.globalAlpha=1;ctx.lineWidth=5*G.dpr;ctx.shadowColor=f.col;ctx.shadowBlur=14*G.dpr;ctx.beginPath();ctx.moveTo(sx+0.8*s,sy-1.6*s);ctx.lineTo(sx,sy);ctx.stroke();ctx.beginPath();ctx.arc(sx,sy,0.14*s,0,7);ctx.fill();if(k>0.95){ctx.beginPath();ctx.arc(cx,cy,0.5*s,0,7);ctx.stroke()}}
  if(f.type==='twister'){ctx.globalAlpha=1-k;for(let i=0;i<5;i++){ctx.beginPath();ctx.ellipse(cx,cy-i*0.35*s,(0.5+i*0.3)*s,(0.15+i*0.06)*s,0,t*10+i,t*10+i+5);ctx.stroke()}}
  if(f.type==='spark'){const g=f.parts||(f.parts=sparks(f.sd));ctx.globalAlpha=1-k;ctx.shadowColor=f.col;ctx.shadowBlur=10*G.dpr;
    for(const q of g){const d=q.v*k*(1.6-k*0.6)*0.35*s,zz=(q.z*Math.sin(Math.PI*k))*0.45*s;ctx.beginPath();ctx.arc(cx+Math.cos(q.a)*d,cy+Math.sin(q.a)*d*0.6-zz,(1-k)*3.2*G.dpr+1,0,7);ctx.fill()}
    ctx.globalAlpha=(1-k)*0.6;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(cx,cy,s*0.5*(1-k),0,7);ctx.fill()}
  if(f.type==='shock'){const R=(f.small?0.9:2.6)*s*k;ctx.globalAlpha=1-k;ctx.lineWidth=(f.small?3:6)*G.dpr*(1-k)+1;ctx.beginPath();ctx.ellipse(cx,cy,R,R*0.55,0,0,7);ctx.stroke();
    ctx.globalAlpha=(1-k)*0.25;ctx.beginPath();ctx.ellipse(cx,cy,R*0.8,R*0.44,0,0,7);ctx.fill()}
  if(f.type==='vortex'){ctx.globalAlpha=Math.min(1,(1-k)*1.6);ctx.lineWidth=4*G.dpr;ctx.shadowColor=f.col;ctx.shadowBlur=14*G.dpr;
    for(let i=0;i<4;i++){ctx.beginPath();for(let a=0;a<9;a+=0.2){const r=(0.15+a*0.22)*s*(0.6+k*0.6);const aa=a+t*9+i*1.57;ctx.lineTo(cx+Math.cos(aa)*r,cy+Math.sin(aa)*r*0.6)}ctx.stroke()}}
  if(f.type==='ghost'){ctx.globalAlpha=0.6*Math.sin(Math.PI*k);const r=0.4*s,yy=cy-k*0.8*s;ctx.beginPath();ctx.arc(cx,yy,r,Math.PI,0);ctx.lineTo(cx+r,yy+r);for(let i=0;i<4;i++)ctx.lineTo(cx+r-(i+0.5)*r/2,yy+r*(i%2?1:0.7));ctx.lineTo(cx-r,yy+r);ctx.fill();
    ctx.fillStyle='#14181f';ctx.beginPath();ctx.arc(cx-r*0.35,yy,r*0.13,0,7);ctx.arc(cx+r*0.35,yy,r*0.13,0,7);ctx.fill()}
  if(f.type==='snow'){const g=f.parts||(f.parts=sparks(f.sd));ctx.globalAlpha=0.9*(1-k*k);const xa=f.team===0?X(0,CL):X(0,NET);
    for(const q of g){const px=G.ox+((q.a/6.283)*CL*s+t*12*G.dpr*q.v)%(CL*s),py=G.oy+((q.v/6)*CW*s+t*q.v*0.9*s)%(CW*s);ctx.beginPath();ctx.arc(px,py,(1.5+q.z)*G.dpr,0,7);ctx.fill()}}
  if(f.type==='pillar'){const h=4*s*Math.min(1,k*3),w=0.5*s;ctx.globalAlpha=0.7*(1-k);const gr=ctx.createLinearGradient(0,cy-h,0,cy);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(1,f.col);ctx.fillStyle=gr;ctx.fillRect(cx-w/2,cy-h,w,h);
    ctx.strokeStyle=f.col;ctx.beginPath();ctx.ellipse(cx,cy,w,w*0.4,0,0,7);ctx.stroke()}
  ctx.restore();
}
let LFX=[],WL=null;
function juice(x,y,kind,n,now,emo){const col=kind==='perf'?'#ffd84d':kind==='smash'?'#ff4d3d':kind==='pt'?'#ffd84d':'#ffffff',ps=[];
  for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=(kind==='pt'?5:3)+Math.random()*(kind==='smash'?7:4);ps.push({a,v,r:0.6+Math.random()*0.8})}
  LFX.push({emo,x,y,kind,col,ps,t0:now,dur:kind==='pt'?1.1:0.55});if(LFX.length>24)LFX.shift()}
function star(cx,cy,r){ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*0.45:r;ctx.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr)}ctx.closePath();ctx.fill()}
function drawJuice(now,s){LFX=LFX.filter(f=>(now-f.t0)/1000<f.dur);for(const f of LFX){const k=(now-f.t0)/1000/f.dur,cx=X(f.x,f.y),cy=Y(f.x,f.y);ctx.save();
  if(f.kind!=='pt'){ctx.globalAlpha=1-k;ctx.strokeStyle=f.col;ctx.lineWidth=(f.kind==='smash'?8:5)*G.dpr*(1-k);ctx.beginPath();ctx.arc(cx,cy,(0.2+k*(f.kind==='smash'?1.6:0.9))*s,0,7);ctx.stroke()}
  ctx.fillStyle=f.col;if(f.emo){ctx.textAlign='center';ctx.textBaseline='middle'}for(const p of f.ps){const d=p.v*k*(1-k*0.4)*s*0.35;ctx.globalAlpha=1-k;const px=cx+Math.cos(p.a)*d,py=cy+Math.sin(p.a)*d;if(f.emo){ctx.font=`${Math.round(0.3*s*p.r*(1-k*0.4))}px sans-serif`;ctx.fillText(f.emo,px,py)}else star(px,py,0.13*s*p.r*(1-k*0.5))}
  if(f.kind==='pt'){ctx.globalAlpha=k<0.8?1:(1-k)*5;const sc=k<0.15?k/0.15*1.3:1.3-Math.min(0.3,(k-0.15));ctx.font=`900 ${Math.round(0.9*s*sc)}px Figtree,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=6*G.dpr;ctx.strokeStyle='#14181f';ctx.strokeText('+1',cx,cy-k*0.8*s);ctx.fillStyle='#ffd84d';ctx.fillText('+1',cx,cy-k*0.8*s)}
  ctx.restore()}}
function draw(now){
  const W=G.W,H=G.H,s=G.s,ME_=S.pl[ME];ctx.clearRect(0,0,W,H);ctx.save();
  {const ub=S._ub||(S._ub=ov.querySelector('#dbl-ult'));if(ub){if(!S._ubn){S._ubn=1;const U=ULTS[ME_.kit&&ME_.kit.ult];if(U){ub.style.borderColor=U.c;ub.style.background=`radial-gradient(circle,${U.c}aa,#120a26 72%)`;ub.style.setProperty('--uc',U.c)}if(U)ub.innerHTML=`<span style="position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;line-height:1">${ULT_IC[ME_.kit.ult]||'💥'}<small style="font-size:11px;margin-top:3px;font-weight:800">${U.n}</small></span>`}const e=Math.max(0,Math.min(100,ME_.en||0))/100;if(S._ue!==e){S._ue=e;ub.style.setProperty('--p',e.toFixed(3));ub.classList.toggle('rdy',e>=1)}}}
  {const sh0=S.sh,key=sh0?sh0.x0+','+sh0.y0+','+sh0.tx+','+sh0.ty:null;if(key!==S._sk){
    if(key){const sm=String(sh0.kind).includes('殺'),mine=sh0.recv!==ME_.team;snd(sm?'smash':S.perf===ME?'perfect':'hit');if(S._sk!=null&&!String(sh0.kind).startsWith('發')){const pf=S.perf>=0&&S.pl[S.perf]&&S.pl[S.perf].team===ME_.team;let hb=null,bd=1e9;for(const q of S.pl){const dd=Math.hypot(q.x-sh0.x0,q.y-sh0.y0);if(dd<bd){bd=dd;hb=q}}juice(sh0.x0,sh0.y0,sm?'smash':pf?'perf':'hit',sm?16:pf?12:6,now,hb&&hb.eq&&hb.eq.fx)}S._lt={x:sh0.tx,y:sh0.ty,sm};if(mine&&S._sk!=null)vib(sm?35:12);else if(sm)vib(25)}
    else if(S._sk)snd('land');S._sk=key}
    {const tot=S.pts[0]+S.pts[1];if(S._pp==null)S._pp=tot;if(tot>S._pp){S._cel={t:now/1000,team:S.pts[0]>(S._p0||0)?0:1};for(const q of S.pl)emo(q,q.team===S._cel.team?pick(['😆','🤩','😎','🥳']):pick(['😭','😩','😫','😤']),1.6);const L=S._lt||{x:CW/2,y:NET};juice(L.x,L.y,'pt',18,now);if(L.sm&&S.flash<=0)S.flash=0.18}S._pp=tot;S._p0=S.pts[0]}}
  if(S.shake>0){const a=Math.min(1,S.shake)*0.16*s;ctx.translate(rnd(-a,a),rnd(-a,a))}
  drawCourt();
  for(const f of S.fx)if(f.type==='frost')drawFx(f);
  const sh=S.sh;
  
  const order=S.pl.slice().sort((a,b)=>a.x-b.x);
  for(const p of order){
    const e=eff(p),cx=X(p.x,p.y),cy=Y(p.x,p.y),r=0.42*s;
    if(p.seat===ME){ctx.strokeStyle=p.dash>0||p.mag>0?'rgba(60,207,142,.85)':'rgba(255,255,255,.5)';ctx.setLineDash([4*G.dpr,4*G.dpr]);ctx.lineWidth=1.5*G.dpr;ctx.beginPath();ctx.arc(cx,cy,e.reach*s,0,7);ctx.stroke();ctx.strokeStyle='rgba(60,207,142,.45)';ctx.beginPath();ctx.arc(cx,cy,e.reach*0.35*s,0,7);ctx.stroke();ctx.setLineDash([])}
    const A=S.arm[p.team];if(p.seat===ME&&Object.keys(A).length){const id=Object.keys(A)[0];ctx.strokeStyle=(SKILLS[id]||ULTS[A.ult]||{c:'#fff'}).c;ctx.lineWidth=3*G.dpr;ctx.beginPath();ctx.arc(cx,cy,r*1.5+Math.sin(now/120)*2*G.dpr,0,7);ctx.stroke()}
    ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(cx+r*0.2,cy+r*1.0,r*0.95,r*0.32,0,0,7);ctx.fill();
    if(p.eq&&p.eq.aura){const c=p.eq.aura,pu=0.5+0.5*Math.sin(now/220+p.seat);ctx.save();ctx.globalAlpha=0.35+0.3*pu;ctx.fillStyle=c==='rainbow'?`hsl(${(now/8)%360},90%,60%)`:c;ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=18*G.dpr;ctx.beginPath();ctx.ellipse(cx,cy+r*1.0,r*(1.25+0.1*pu),r*0.48,0,0,7);ctx.fill();ctx.restore()}
    ctx.strokeStyle=p.deb>0?'#ff6b63':p.team===0?'#fff':'#ffd166';ctx.lineWidth=(p.seat===ME?4:2.5)*G.dpr;ctx.beginPath();ctx.ellipse(cx,cy+r*1.0,r*1.05,r*0.38,0,0,7);ctx.stroke();
    {const tn=now/1000;if(p._lt!=null){const dt=Math.max(0.001,tn-p._lt),vx=(p.x-p._lx)/dt,v=Math.hypot(vx,(p.y-p._ly)/dt);p._v=(p._v||0)*0.8+v*0.2;p._vx=(p._vx||0)*0.8+vx*0.2}p._lt=tn;p._lx=p.x;p._ly=p.y;
     const sm=p.flash>0&&S.sh&&S.sh.by===p&&String(S.sh.kind||'').includes('殺');
     if(p.flash>(p._pf||0)+0.05){p._ht=tn;p._hk=sm?'s':(p.rec>=0.45?'w':'n');const ee=sm?'😤':p.rec>=0.7?'😱':S.perf===p.seat?'😎':null;if(ee)emo(p,ee,0.9)}p._pf=p.flash;
     {const scx=cx/s,dtt=Math.max(0.001,tn-(p._st||tn-0.016));if(p._sx!=null){const v=(scx-p._sx)/dtt;p._svx=(p._svx||0)*0.8+v*0.2}p._sx=scx;p._st=tn}
     const sh2=S.sh,inc=sh2&&sh2.recv===p.team&&!S.over,cel=S._cel&&tn-S._cel.t<1.1?(S._cel.team===p.team?1:-1)*((tn-S._cel.t)/1.1):0;
     paint(ctx,p.look,cx,cy,r*(p.flash>0&&!(p.look&&p.look.full)?1.12:1),{rig:1,swing:p.flash>0,sw:p.flash>0?1-p.flash/0.25:0,sp:p._v||0,lean:Math.sign(p._vx||0),smash:sm,flip:p.team===1,seed:p.seat*1.7,
       dir:Math.abs(p._svx||0)>0.4?Math.sign(p._svx):0,ht:p._ht!=null&&tn-p._ht<0.8?tn-p._ht:null,hk:p._hk,ready:inc&&(p._v||0)<0.8?1:0,hop:inc&&sh2.p!=null&&sh2.p<0.2?sh2.p/0.2:0,unst:p.unst||0,cel:cel||0})}
    if(p.plan&&p.plan.vis&&p.team!==ME_.team){const ax=X(p.plan.sx,p.plan.sy),ay=Y(p.plan.sx,p.plan.sy),pulse=0.5+0.5*Math.sin(now/90);ctx.save();ctx.strokeStyle=`rgba(255,107,99,${0.5+0.4*pulse})`;ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=2.5*G.dpr;ctx.setLineDash([7*G.dpr,5*G.dpr]);ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(ax,ay);ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.arc(ax,ay,0.22*s,0,7);ctx.stroke();ctx.font=`800 ${Math.round(0.26*s)}px Figtree,"PingFang TC",sans-serif`;ctx.textAlign='center';ctx.fillText('瞄準？',ax,ay-0.38*s);ctx.restore()}
    if(p.frz>0){ctx.fillStyle='rgba(127,227,255,.4)';ctx.beginPath();ctx.arc(cx,cy,r*1.2,0,7);ctx.fill()}
    ctx.fillStyle=p.team===0?'#fff':'#ffd166';ctx.font=`${Math.round(r*0.62)}px "Yuji Boku","PingFang TC",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(p.name,cx,cy+r*1.85);
    {const now2=now/1000,E=p._emo&&p._emo.until>now2?p._emo.e:p.frz>0?'😵':p.slow>0?'🥴':(p.sta!=null&&p.sta<20)?'🥵':null;if(E){const k=p._emo&&p._emo.until>now2?Math.min(1,(now2-p._emo.t0)/0.15):1,sz=r*1.25*(0.6+0.4*k)*(1+0.06*Math.sin(now2*8)),sd=p.team===1?-1:1;ctx.font=`${Math.round(sz)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(E,cx+sd*r*1.25,cy-r*3.3)}}
    // 能量條
    {const f=(p.sta??100)/100;ctx.fillStyle='rgba(0,0,0,.4)';ctx.fillRect(cx-r*0.7,cy+r*1.42,r*1.4,3*G.dpr);ctx.fillStyle=f>0.6?'#3ccf8e':f>0.3?'#ffd166':'#ff6b63';ctx.fillRect(cx-r*0.7,cy+r*1.42,r*1.4*f,3*G.dpr)}
    if(!NOSK){ctx.fillStyle='rgba(0,0,0,.4)';ctx.fillRect(cx-r*0.8,cy-r*1.25,r*1.6,4*G.dpr);ctx.fillStyle=p.en>=100?ULTS[p.kit.ult].c:'#fff';ctx.fillRect(cx-r*0.8,cy-r*1.25,r*1.6*p.en/100,4*G.dpr)}
    const tag=p.frz>0?'🥶':p.unst>0?'😵‍💫':(p.sta??100)<25?'😮‍💨':p.deb>0?'💫':p.slow>0?'🐢':'';
    if(tag){ctx.fillStyle='#fff';ctx.font=`700 ${Math.round(r*0.55)}px sans-serif`;ctx.fillText(tag,cx,cy-r*1.6)}
  }
  if(S.tut&&S.tut.i===0&&S.tut.goal){const g=S.tut.goal,cx=X(g.x,g.y),cy=Y(g.x,g.y);ctx.save();ctx.strokeStyle='#ffd166';ctx.fillStyle='rgba(255,209,102,.25)';ctx.lineWidth=4*G.dpr;ctx.beginPath();ctx.arc(cx,cy,(0.5+0.06*Math.sin(now/140))*s,0,7);ctx.fill();ctx.stroke();ctx.restore()}
  if(!sh&&S.server===ME_&&!(S.tut&&S.tut.i<4)){ctx.save();ctx.strokeStyle='rgba(255,209,102,.95)';ctx.lineWidth=3*G.dpr;ctx.font=`800 ${Math.round(0.24*s)}px Figtree,"PingFang TC",sans-serif`;ctx.textAlign='center';ctx.fillStyle='#ffd166';for(const c of srvCorners(ME_)){const cx=X(c.x,c.y),cy=Y(c.x,c.y);ctx.beginPath();ctx.arc(cx,cy,(0.3+0.04*Math.sin(now/150))*s,0,7);ctx.stroke();ctx.fillText(c.long?'長':'短',cx,cy+0.09*s)}ctx.restore()}
  if(S.tapMk&&S.tapMk.t>0){S.tapMk.t-=1/60;const m=S.tapMk,cx=X(m.x,m.y),cy=Y(m.x,m.y);ctx.save();ctx.globalAlpha=Math.min(1,m.t*2);ctx.strokeStyle='#3ccf8e';ctx.lineWidth=3*G.dpr;ctx.beginPath();ctx.arc(cx,cy,0.3*s*(1.4-m.t),0,7);ctx.stroke();cross(m.x,m.y);ctx.restore()}
  for(const p of S.pl){const a=MODE==='client'&&p.seat!==ME?(p.aimN&&{tx:p.aimN[0],ty:p.aimN[1]}):(p.human&&p.pre?{tx:p.pre.x,ty:p.pre.y}:null);if(!a)continue;
    const cx=X(p.x,p.y),cy=Y(p.x,p.y),ax=X(a.tx,a.ty),ay=Y(a.tx,a.ty),col=p.team===ME_.team?'60,207,142':'255,107,99';
    ctx.save();ctx.strokeStyle=`rgba(${col},.9)`;ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=3*G.dpr;ctx.setLineDash([9*G.dpr,6*G.dpr]);ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(ax,ay);ctx.stroke();ctx.setLineDash([]);
    ctx.beginPath();ctx.arc(ax,ay,0.28*s,0,7);ctx.stroke();ctx.font=`800 ${Math.round(0.26*s)}px Figtree,"PingFang TC",sans-serif`;ctx.textAlign='center';{const dr=p.team===0?-1:1,dd=dr*(a.ty-NET),lb=a.sm?'殺球':dd<=0.05?'掛網':(a.ty<0||a.ty>CL)?'出界':dd>4.6?'遠':dd>2.2?'中':'近';ctx.fillText(p.seat===ME?'架拍':'對手架拍',ax,ay-0.42*s)}
    
    ctx.restore()}
  {const sb=ov.querySelector('.pad');if(sb){if(smashOn(sh,ME_)){const xa=X(0,NET),xb=ME_.team===0?X(0,0):X(0,CL);ctx.fillStyle=`rgba(255,90,79,${0.12+0.06*Math.sin(now/90)})`;ctx.fillRect(Math.min(xa,xb),G.oy,Math.abs(xb-xa),CW*s);const cx=X(ME_.x,ME_.y),cy=Y(ME_.x,ME_.y);ctx.strokeStyle='#ff5a4f';ctx.lineWidth=5*G.dpr;ctx.beginPath();ctx.arc(cx,cy,0.75*s+Math.sin(now/90)*2*G.dpr,0,7);ctx.stroke();ctx.fillStyle='#ff5a4f';ctx.font=`900 ${Math.round(0.34*s)}px Figtree,"PingFang TC",sans-serif`;ctx.textAlign='center';ctx.fillText('殺球！',cx,cy-1.2*s)}let go=false;if(sh&&sh.recv===ME_.team&&sh.p>=0.3&&sh.z!=null){const e=eff(ME_),d=Math.hypot(ME_.x-sh.x,ME_.y-sh.y),hh=2.2+0.07*ME_.st.reach+(ME_.mag>0?0.5:0);go=d<=e.reach&&sh.z<=hh&&(sh.peak<3||sh.p>=0.62);
      if(go){const r=d/e.reach,cx=X(ME_.x,ME_.y),cy=Y(ME_.x,ME_.y);ctx.strokeStyle=r<0.35?'#3ccf8e':r<0.7?'#ffd166':'#ff8a3c';ctx.lineWidth=(5+3*Math.sin(now/70))*G.dpr;ctx.beginPath();ctx.arc(cx,cy,e.reach*s*(1+0.05*Math.sin(now/70)),0,7);ctx.stroke();ctx.fillStyle=ctx.strokeStyle;ctx.font=`900 ${Math.round(0.5*s)}px Figtree,"PingFang TC",sans-serif`;ctx.textAlign='center';if(S.tut)ctx.fillText(r<0.35?'⭐ 現在！':'👆 打！',cx,cy-0.95*s)}}
}}
  for(const f of S.fakes)if(!f.gone&&f.z!=null)drawShuttle(f);
  if(sh&&sh.z!=null)drawShuttle(sh);
  for(const f of S.fx)if(f.type!=='frost')drawFx(f);
  for(const p of S.pl)if(p.bub){const r=0.42*s,cx=X(p.x,p.y),cy=Y(p.x,p.y)-r*2.1;ctx.font=`800 ${Math.round(0.3*s)}px Figtree,"PingFang TC",sans-serif`;
    const w=ctx.measureText(p.bub.text).width+0.4*s,h=0.55*s,bx=clamp(cx-w/2,4,G.W-w-4);ctx.globalAlpha=Math.min(1,p.bub.t*3);
    ctx.fillStyle=p.team===0?'#fff':'#ffd166';ctx.beginPath();if(ctx.roundRect)ctx.roundRect(bx,cy-h,w,h,h/2);else ctx.rect(bx,cy-h,w,h);ctx.fill();
    ctx.beginPath();ctx.moveTo(cx-0.1*s,cy-1);ctx.lineTo(cx+0.1*s,cy-1);ctx.lineTo(cx,cy+0.15*s);ctx.fill();
    ctx.fillStyle='#14181f';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(p.bub.text,bx+w/2,cy-h/2);ctx.globalAlpha=1}
  ctx.restore();
  drawJuice(now,s);
  if(S.flash>0){ctx.fillStyle=`rgba(255,255,220,${S.flash*2})`;ctx.fillRect(0,0,W,H)}
  for(const t of[0,1])if(S.shield[t]>0){ctx.fillStyle='#ffb400';ctx.font=`700 ${Math.round(0.3*s)}px Figtree,"PingFang TC",sans-serif`;ctx.textAlign='center';ctx.fillText(`守護 ×${S.shield[t]}`,t===0?X(0,CL-1):X(0,1),Y(0,0)-0.2*s)}
  if(S.msgT>0&&!S.pause){ctx.font=`800 ${Math.round(0.42*s)}px Figtree,"PingFang TC",sans-serif`;const w=ctx.measureText(S.msg).width+0.6*s;ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(W/2-w/2,Y(CW/2,0)-0.4*s,w,0.8*s);ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(S.msg,W/2,Y(CW/2,0))}
  if(S.rally>=3&&!S.pause&&S.sh){if(S._rc!==S.rally){S._rc=S.rally;S._rt=now}const k=Math.min(1,(now-S._rt)/180),sc=1+0.6*(1-k)*(1-k),r=S.rally,col=r>=15?'#ff4d3d':r>=10?'#ff8a3c':r>=6?'#ffd84d':'#ffffff';ctx.save();ctx.translate(W/2,G.oy+0.75*s);ctx.scale(sc,sc);ctx.globalAlpha=0.85;ctx.font=`900 ${Math.round((0.7+Math.min(r,20)*0.03)*s)}px Figtree,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=5*G.dpr;ctx.strokeStyle='rgba(0,0,0,.5)';const tx=(r>=10?'🔥':'')+r;ctx.strokeText(tx,0,0);ctx.fillStyle=col;ctx.fillText(tx,0,0);ctx.restore()}
  {const PZ=S.pause;if(S._lp&&!PZ){const cp=S._lp.p,u=S._lp.u;S.ultFx={t0:now,c:(ULTS[u]||{}).c||'#fff',u,x:cp?X(cp.x,cp.y):W/2,y:cp?Y(cp.x,cp.y):H/2};ultSnd(u);vib([60,40,120])}S._lp=PZ?{p:PZ.p,u:PZ.u}:null}
  if(S.ultFx){const U=S.ultFx,k=(now-U.t0)/1300;if(k>=1)S.ultFx=null;else{const c=U.c,dg=Math.max(W,H);ctx.save();
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=Math.max(0,0.55*(1-k*2.2));ctx.fillStyle=c;ctx.fillRect(0,0,W,H);
    for(let r=0;r<3;r++){const kk=k*1.25-r*0.13;if(kk<=0||kk>=1)continue;ctx.globalAlpha=(1-kk)*0.9;ctx.strokeStyle=r===1?'#fff':c;ctx.lineWidth=(18-kk*14)*G.dpr;ctx.beginPath();ctx.arc(U.x,U.y,kk*dg*0.9,0,7);ctx.stroke()}
    const sd=U.t0%997;for(let i=0;i<48;i++){const a=i/48*6.283+sd,v=(0.35+((i*73+sd)%100)/100*0.65)*dg*0.7,d=k*v,l=(1-k)*40*G.dpr;ctx.globalAlpha=(1-k);ctx.strokeStyle=i%3?c:'#fff';ctx.lineWidth=(3+(i%4))*G.dpr*(1-k);ctx.beginPath();ctx.moveTo(U.x+Math.cos(a)*d,U.y+Math.sin(a)*d);ctx.lineTo(U.x+Math.cos(a)*(d+l),U.y+Math.sin(a)*(d+l));ctx.stroke()}
    ctx.globalCompositeOperation='source-over';
    const vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.35,W/2,H/2,dg*0.7);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,c);ctx.globalAlpha=0.6*(1-k)*(0.7+0.3*Math.sin(now/40));ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
    const ic=ULT_IC[U.u]||'💥';
    const ks=k<0.25?k/0.25:1,sc=(0.4+ks*1.1)*(1+0.08*Math.sin(now/30));ctx.globalAlpha=k<0.6?1:(1-k)/0.4;ctx.font=`${Math.round(H*0.36*sc)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.shadowColor=c;ctx.shadowBlur=40*G.dpr;ctx.fillText(ic,W/2,H/2);
    ctx.restore();if(k<0.5)S.shake=Math.max(S.shake||0,0.35)}}
  if(S.pause){ // 大絕演出
    if(S._pz!==S.pause){S._pz=S.pause;const cp=S.pause.p;if(cp)for(const q of S.pl)emo(q,q===cp?'😈':q.team===cp.team?'😏':'😨',2.6);ultSnd(S.pause.u,'c');ultSay(S.pause.u)}
    const P=S.pause,k=1-P.t/P.dur,u=ULTS[P.u],c=u.c,tm=now/1000;
    ctx.fillStyle=`rgba(5,8,20,${Math.min(0.82,k*3)})`;ctx.fillRect(0,0,W,H);
    ctx.save();ctx.translate(W/2,H/2);ctx.rotate(tm*0.6);
    for(let i=0;i<24;i++){ctx.rotate(Math.PI/12);ctx.fillStyle=i%2?c:'#fff';ctx.globalAlpha=(i%2?0.18:0.07)*(0.7+0.3*Math.sin(tm*12+i));ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(W*1.2,-50*G.dpr);ctx.lineTo(W*1.2,50*G.dpr);ctx.fill()}
    ctx.restore();ctx.globalAlpha=1;
    // 背景粒子
    ctx.save();ctx.globalCompositeOperation='lighter';for(let i=0;i<40;i++){const sp=((i*97)%100)/100,y=((i*53)%100)/100*H,x=((sp*W*3+tm*W*(0.8+sp))%(W*1.3))-W*0.15;ctx.globalAlpha=0.5*Math.min(1,k*4);ctx.fillStyle=i%3?c:'#fff';ctx.fillRect(P.p.team===0?x:W-x,y,(14+sp*40)*G.dpr,2*G.dpr)}ctx.restore();
    const band=H*0.3,ein=Math.min(1,k*4),ease=1-Math.pow(1-ein,3),bx=(1-ease)*W*(P.p.team===0?-1:1);
    const gr=ctx.createLinearGradient(0,H/2-band/2,0,H/2+band/2);gr.addColorStop(0,'#fff');gr.addColorStop(0.18,c);gr.addColorStop(0.82,c);gr.addColorStop(1,'rgba(0,0,0,.6)');
    ctx.save();ctx.translate(bx,0);ctx.beginPath();ctx.moveTo(0,H/2-band/2-12*G.dpr);ctx.lineTo(W,H/2-band/2+12*G.dpr);ctx.lineTo(W,H/2+band/2+12*G.dpr);ctx.lineTo(0,H/2+band/2-12*G.dpr);ctx.closePath();ctx.fillStyle=gr;ctx.shadowColor=c;ctx.shadowBlur=30*G.dpr;ctx.fill();ctx.restore();
    // 角色：大、帶光暈
    const av=Math.min(band*1.15,220*G.dpr),cx2=bx+W*0.2,pul=1+0.04*Math.sin(tm*14);
    ctx.save();const ag=ctx.createRadialGradient(cx2,H/2,0,cx2,H/2,av*1.1);ag.addColorStop(0,'rgba(255,255,255,.85)');ag.addColorStop(0.4,c);ag.addColorStop(1,'rgba(0,0,0,0)');ctx.globalAlpha=0.8;ctx.fillStyle=ag;ctx.beginPath();ctx.arc(cx2,H/2,av*1.1*pul,0,7);ctx.fill();ctx.restore();
    paint(ctx,P.p.look,cx2,H/2+av*0.1,av*0.42*pul,{});
    // 招式名稱：砸下來＋描邊＋發光
    const sl=k<0.22?Math.max(0,(0.22-k)/0.22):0,sc=1+sl*2.2,sh=(k>0.22&&k<0.3)?(Math.random()-0.5)*10*G.dpr:0;
    ctx.save();ctx.translate(bx+W*0.6+sh,H/2+sh);ctx.scale(sc,sc);ctx.globalAlpha=1-sl*0.7;ctx.textAlign='center';ctx.textBaseline='middle';
    const fs=Math.round(band*0.46);ctx.font=`900 ${fs}px "Yuji Boku",Figtree,"PingFang TC",sans-serif`;
    ctx.lineJoin='round';ctx.lineWidth=fs*0.16;ctx.strokeStyle='#14181f';ctx.strokeText(u.n,0,-band*0.06);
    const tg=ctx.createLinearGradient(0,-fs*0.6,0,fs*0.4);tg.addColorStop(0,'#fff');tg.addColorStop(0.55,'#fff6c2');tg.addColorStop(1,'#ffd84d');ctx.fillStyle=tg;ctx.shadowColor=c;ctx.shadowBlur=24*G.dpr;ctx.fillText(u.n,0,-band*0.06);
    ctx.shadowBlur=0;ctx.font=`800 ${Math.round(band*0.13)}px Figtree,"PingFang TC",sans-serif`;ctx.lineWidth=4*G.dpr;ctx.strokeText(`${P.p.name} 發動大絕！`,0,band*0.32);ctx.fillStyle='#fff';ctx.fillText(`${P.p.name} 發動大絕！`,0,band*0.32);ctx.restore();
    if(k>0.9){ctx.fillStyle=`rgba(255,255,255,${(k-0.9)*8})`;ctx.fillRect(0,0,W,H)}
  }
  ov.querySelector('#dbl-s').textContent=`${S.pts[ME_.team]} : ${S.pts[1-ME_.team]}`;
  const H0=ME_;

}

function note(t){const e=ov&&ov.querySelector('#dbl-n');if(e)e.textContent=t}
window.Doubles={GRADE_ST,gradeStats,sumSt,note,tauntsFor,sadsFor,start,statsFor,baseStats,STATS,LOOK,defaultLook,paint,avatarURL,kitFor,SKILLS,ULTS};
})();
