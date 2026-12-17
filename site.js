/* 獨立網址轉接層：把 window.claude.use('db'|'room'|'user') 換成 Firebase Realtime Database。
   遊戲程式（index.html / game.js）與 Claude 版共用同一份，不需修改。 */
(function(){
window.BD_SITE=true;
const CFG=window.BD_FIREBASE;const V='10.12.2',G='https://www.gstatic.com/firebasejs/'+V+'/';
let fb=null;
async function boot(){if(fb)return fb;const A=await import(G+'firebase-app.js'),D=await import(G+'firebase-database.js');
  const app=A.initializeApp(CFG),db=D.getDatabase(app);fb={D,db};seed();return fb}
const enc=s=>String(s).replace(/[.#$\[\]\/]/g,c=>'%'+c.charCodeAt(0).toString(16));
const LS=k=>{try{return localStorage.getItem(k)}catch{return null}};
function uid(){let u=LS('bd-uid');if(!u){u='u'+Math.random().toString(36).slice(2,12)+Date.now().toString(36);try{localStorage.setItem('bd-uid',u)}catch{}}return u}
// 第一次開站：把 Claude 版的球員資料帶進來
async function seed(){const{D,db}=fb;try{const s=await D.get(D.ref(db,'meta/seeded'));if(s.exists())return;const r=await fetch('seed.json');if(!r.ok)return;const data=await r.json();
  const up={};for(const c in data)for(const id in data[c])up['db/'+c+'/'+enc(id)]=JSON.stringify(data[c][id]);up['meta/seeded']=Date.now();await D.update(D.ref(db),up)}catch(e){console.warn('seed',e)}}
// 帳本：唯讀者讀 Pages 上的 seasons.json；管理者（持 GitHub token）直接讀寫 repo 的 seasons.json
const GH='https://api.github.com/repos/r0975773653/badminton/contents/seasons.json';
let ghTok=LS('bd-gh');window.BD_ADMIN=!!ghTok;
let seaSubs=[],seaData=null,seaSha=null;
const b64d=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)));
const b64e=s=>{const u=new TextEncoder().encode(s);let b='';for(let i=0;i<u.length;i+=0x8000)b+=String.fromCharCode(...u.subarray(i,i+0x8000));return btoa(b)};
const ghH=t=>({Authorization:'Bearer '+(t||ghTok),Accept:'application/vnd.github+json'});
async function ghGet(t){const r=await fetch(GH+'?ref=main&t='+Date.now(),{headers:ghH(t),cache:'no-store'});if(!r.ok)throw Object.assign(new Error('GitHub '+r.status),{status:r.status});const j=await r.json();seaSha=j.sha;return JSON.parse(b64d(j.content))}
async function ghSave(id,v){
  for(let i=0;i<3;i++){const all=await ghGet();all[id]=v;
    const r=await fetch(GH,{method:'PUT',headers:{...ghH(),'Content-Type':'application/json'},body:JSON.stringify({message:'網站記帳：'+id,content:b64e(JSON.stringify(all,null,1)+'\n'),sha:seaSha,branch:'main'})});
    if(r.ok){const j=await r.json();seaSha=j.content.sha;seaData=all;emitSea();return}
    if(r.status===409||r.status===422)continue;
    if(r.status===401||r.status===403)throw new Error('沒有寫入權限（token 失效或權限不足，請重新登入）');
    throw new Error('GitHub '+r.status)}
  throw new Error('剛好有別人同時在存，請再按一次')}
const seaSnap=o=>({docs:Object.entries(o).map(([id,v])=>({id,data:()=>structuredClone(v)})),metadata:{fromCache:false}});
function emitSea(){const s=seaSnap(seaData);seaSubs.forEach(f=>{try{f(s)}catch(e){console.error(e)}})}
async function loadSea(){
  if(ghTok){try{seaData=await ghGet();return}catch(e){if(e.status===401){try{localStorage.removeItem('bd-gh')}catch{}ghTok=null;window.BD_ADMIN=false;delete document.body.dataset.admin;adminUi()}}}
  const r=await fetch('seasons.json',{cache:'no-store'});seaData=await r.json()}
// 管理者登入列（帳本頁最下方）
function adminUi(){const sec=document.getElementById('t-ledger');if(!sec)return;let el=document.getElementById('adm');
  if(!el){el=document.createElement('div');el.id='adm';el.style.cssText='margin:18px 0 8px;text-align:center;font-size:13px;opacity:.85';sec.appendChild(el)}
  if(window.BD_ADMIN){el.innerHTML='🔑 管理者模式：可記帳 · <button class="sm" id="adm-out">登出</button>';el.querySelector('#adm-out').onclick=()=>{try{localStorage.removeItem('bd-gh')}catch{}location.reload()};return}
  el.innerHTML='<button class="sm" id="adm-go">🔑 管理者登入</button><div id="adm-f" hidden style="margin-top:8px;text-align:left"><input id="adm-t" type="password" autocomplete="off" placeholder="貼上 GitHub token" style="width:100%"><div style="display:flex;gap:6px;margin-top:6px"><button class="pri sm" id="adm-ok">登入</button><span id="adm-m" class="note" style="align-self:center"></span></div><p class="note" style="margin:6px 0 0">只有本人用。token 只存在這支手機。<a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">建立 token</a>：Repository access 選 badminton、Permissions → Contents 選 Read and write。</p></div>';
  el.querySelector('#adm-go').onclick=()=>{el.querySelector('#adm-f').hidden=false;el.querySelector('#adm-t').focus()};
  el.querySelector('#adm-ok').onclick=async()=>{const t=el.querySelector('#adm-t').value.trim(),m=el.querySelector('#adm-m');if(!t)return;m.textContent='驗證中…';
    try{const r=await fetch('https://api.github.com/repos/r0975773653/badminton',{headers:ghH(t)});const j=r.ok?await r.json():null;
      if(!j||!j.permissions||!j.permissions.push){m.textContent='這個 token 沒有寫入權限';return}
      localStorage.setItem('bd-gh',t);location.reload()}catch(e){m.textContent='驗證失敗：'+(e.message||e)}}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',adminUi);else setTimeout(adminUi);
const SITE_SEASON={id:'site',members:[],court:0,startBal:{},weeks:[{date:new Date().toISOString().slice(0,10)}]};
function dbApi(){return{
  collection:name=>({onSnapshot:(cb,err)=>{
    if(name==='roster'||name==='grades'){fetch(name+'.json',{cache:'no-store'}).then(r=>r.json()).then(o=>cb({docs:Object.entries(o).map(([id,v])=>({id,data:()=>structuredClone(v)})),metadata:{fromCache:false}})).catch(()=>cb({docs:[],metadata:{fromCache:false}}));return()=>{}} // 名單與等級跟 Claude 版同步（由 Claude 匯出）
    if(name==='seasons'){seaSubs.push(cb);(seaData?Promise.resolve():loadSea()).then(()=>cb(seaSnap(seaData))).catch(()=>cb(seaSnap({site:SITE_SEASON})));return()=>{seaSubs=seaSubs.filter(f=>f!==cb)}}
    let off=()=>{};boot().then(({D,db})=>{off=D.onValue(D.ref(db,'db/'+name),s=>{const v=s.val()||{},docs=[];
      for(const k in v){let d;try{d=JSON.parse(v[k])}catch{continue}docs.push({id:decodeURIComponent(k),data:()=>structuredClone(d)})}
      cb({docs,metadata:{fromCache:false}})},e=>err&&err(e))}).catch(e=>err&&err(e));return()=>off()}}),
  doc:path=>({set:async v=>{const[c,...r]=path.split('/');if(c==='seasons'){if(!ghTok)throw new Error('網站版帳本只能看');return ghSave(r.join('/'),v)}const{D,db}=await boot();await D.set(D.ref(db,'db/'+c+'/'+enc(r.join('/'))),JSON.stringify(v))}})}}
function roomApi(){return{join:async name=>{const{D,db}=await boot();const me='p'+Math.random().toString(36).slice(2,10),base=D.ref(db,'rooms/'+enc(name)),mine=D.child(base,me);
  let pres={},peers=[],subs=[],closed=[];const self=()=>({peer:me,isMe:true,sameTab:true,kind:'viewer',presence:pres});
  const rebuild=v=>{const out=[self()];for(const k in v||{}){if(k===me)continue;let p;try{p=JSON.parse(v[k].j)}catch{continue}if(Date.now()-(+v[k].t||0)>10*60e3)continue;out.push({peer:k,isMe:false,sameTab:false,kind:'viewer',presence:p})}peers=Object.freeze(out);subs.forEach(f=>{try{f({peers})}catch(e){console.error(e)}})};
  D.onDisconnect(mine).remove();let last={};
  const off=D.onValue(base,s=>{last=s.val()||{};rebuild(last)});
  let pend=null,timer=null,lastF=0;const flush=()=>{timer=null;lastF=Date.now();const j=JSON.stringify(pres);D.set(mine,{j,t:lastF}).catch(()=>{})};
  return{name,peers:()=>peers,connected:()=>true,
    onPeers:(f,onClose)=>{subs.push(f);if(onClose)closed.push(onClose);setTimeout(()=>f({peers}));return()=>{subs=subs.filter(x=>x!==f)}},
    presence:async patch=>{pres={...pres,...patch};for(const k in patch)if(patch[k]===null)delete pres[k];peers=Object.freeze([self(),...peers.filter(p=>!p.isMe)]);if(!timer){const w=30-(Date.now()-lastF);if(w<=0)flush();else timer=setTimeout(flush,w)}},
    leave:async()=>{off();await D.remove(mine).catch(()=>{});closed.forEach(f=>{try{f()}catch{}})}}}}}
window.claude={use:async k=>{if(!CFG)return null;if(k==='db')return dbApi();if(k==='room')return roomApi();if(k==='user')return{id:async()=>uid()};return null}};
})();
