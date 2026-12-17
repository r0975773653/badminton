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
const SITE_SEASON={id:'site',members:[],court:0,startBal:{},weeks:[{date:new Date().toISOString().slice(0,10)}]};
function dbApi(){return{
  collection:name=>({onSnapshot:(cb,err)=>{
    if(name==='roster'||name==='grades'){fetch(name+'.json',{cache:'no-store'}).then(r=>r.json()).then(o=>cb({docs:Object.entries(o).map(([id,v])=>({id,data:()=>structuredClone(v)})),metadata:{fromCache:false}})).catch(()=>cb({docs:[],metadata:{fromCache:false}}));return()=>{}} // 名單與等級跟 Claude 版同步（由 Claude 匯出）
    if(name==='seasons'){fetch('seasons.json',{cache:'no-store'}).then(r=>r.json()).then(o=>cb({docs:Object.entries(o).map(([id,v])=>({id,data:()=>structuredClone(v)})),metadata:{fromCache:false}})).catch(()=>cb({docs:[{id:'site',data:()=>structuredClone(SITE_SEASON)}],metadata:{fromCache:false}}));return()=>{}}
    let off=()=>{};boot().then(({D,db})=>{off=D.onValue(D.ref(db,'db/'+name),s=>{const v=s.val()||{},docs=[];
      for(const k in v){let d;try{d=JSON.parse(v[k])}catch{continue}docs.push({id:decodeURIComponent(k),data:()=>structuredClone(d)})}
      cb({docs,metadata:{fromCache:false}})},e=>err&&err(e))}).catch(e=>err&&err(e));return()=>off()}}),
  doc:path=>({set:async v=>{const[c,...r]=path.split('/');const{D,db}=await boot();await D.set(D.ref(db,'db/'+c+'/'+enc(r.join('/'))),JSON.stringify(v))}})}}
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
