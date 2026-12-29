// Google接続部分: ログイン、Calendar API、Tasks API、端末内の保存領域
{
const LS={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){localStorage.setItem(k,JSON.stringify(v))},del(k){localStorage.removeItem(k)}};
const SC=['https://www.googleapis.com/auth/calendar.events','https://www.googleapis.com/auth/calendar.calendarlist.readonly','https://www.googleapis.com/auth/tasks'];
const cid=()=>window.GOOGLE_CLIENT_ID||LS.get('clientId')||'',redir=location.origin+location.pathname.replace(/index\.html$/,'');
let tok=LS.get('token'),authErr='';
const live=()=>!!tok&&tok.exp>Date.now()+60000;
// ---- login: full-page redirect, so it also works from the home screen
function login(silent){
 const st=crypto.randomUUID();sessionStorage.setItem('oauth',st);if(silent)LS.set('silentAt',Date.now());
 try{const s=G.save?.();if(s)sessionStorage.setItem('resume',JSON.stringify(s))}catch{}
 const q={client_id:cid(),redirect_uri:redir,response_type:'token',scope:SC.join(' '),state:st,include_granted_scopes:'false'},h=LS.get('hint');
 if(silent)q.prompt='none';if(h)q.login_hint=h;location.assign('https://accounts.google.com/o/oauth2/v2/auth?'+new URLSearchParams(q))}
{const p=new URLSearchParams(location.hash.slice(1));if(p.has('state')){history.replaceState(null,'',redir);const ok=p.get('state')===sessionStorage.getItem('oauth');sessionStorage.removeItem('oauth');
 if(ok&&p.has('access_token')){const g=(p.get('scope')||'').split(' ');
  if(SC.every(s=>g.includes(s))){tok={t:p.get('access_token'),exp:Date.now()+(+p.get('expires_in')||3600)*1000};LS.set('token',tok);LS.set('used',1);LS.del('silentAt');LS.del('silentNo')}
  else authErr='カレンダーとToDoの両方の許可が必要です。もう一度ログインし、すべての項目にチェックを入れてください。'}
 else if(ok&&(LS.set('silentNo',Date.now()),1)&&!/^(interaction_required|login_required|consent_required|account_selection_required)$/.test(p.get('error')))authErr=p.get('error')==='access_denied'?'ログインが許可されませんでした。':'ログインできませんでした（'+(p.get('error')||'').slice(0,60)+'）。'}}
// renew quietly while Google still knows the person; at most once every 5 minutes (kept in localStorage: losing it would loop forever)
const quiet=()=>{if(live()||!cid()||!LS.get('used')||authErr||Math.abs(Date.now()-(LS.get('silentAt')||0))<3e5||!navigator.onLine)return false;login(true);return true};
// A login lasts one hour. On a computer the window stays in view for longer than that, so renew ahead of time,
// while nobody is typing or clicking; behind other windows (mouse computers only) at any moment.
let used0=Date.now(),busyR=0;for(const e of['pointerdown','pointermove','keydown','wheel','touchstart'])addEventListener(e,()=>used0=Date.now(),{passive:true,capture:true});
const calm=()=>!document.querySelector('dialog[open]')&&!G.busy?.()&&(document.hidden?matchMedia('(hover:hover) and (pointer:fine)').matches:Date.now()-used0>(live()?2e4:3e3));
async function renew(){if(busyR||!tok&&!LS.get('used')||tok&&tok.exp-Date.now()>6e5||!cid()||authErr||!navigator.onLine||Date.now()-(LS.get('silentAt')||0)<3e5||Date.now()-(LS.get('silentNo')||0)<36e5||!calm())return;
 busyR=1;try{await fetch('https://www.googleapis.com/',{mode:'no-cors',cache:'no-store'});if(calm()&&!(tok&&tok.exp-Date.now()>6e5))login(true)}catch{}finally{setTimeout(()=>busyR=0,15000)}}
setInterval(renew,15000);
// another window of the app logged in, renewed or logged out
addEventListener('storage',e=>{if(e.key!=='token')return;const was=live();tok=LS.get('token');if(!was&&live())G.onLive?.()});
async function api(url,{method='GET',q,body}={}){
 if(!live())throw{code:'needs_reauth'};let r,sent;const u=new URL(url);for(const k in q||{})if(q[k]!==undefined&&q[k]!=='')u.searchParams.set(k,q[k]);
 try{r=await fetch(u,{method,cache:'no-store',headers:{Authorization:'Bearer '+(sent=tok.t),...(body?{'Content-Type':'application/json'}:{})},body:body&&JSON.stringify(body)})}catch{throw{code:'offline'}}
 if(r.ok)return r.status===204?{}:r.json().catch(()=>({}));
 const e=(await r.json().catch(()=>({}))).error||{},why=e.errors?.[0]?.reason||e.details?.[0]?.reason||'';
 if(r.status===401){if(tok?.t===sent)tok=null;if(LS.get('token')?.t===sent)LS.del('token');throw{code:'needs_reauth'}}
 if(r.status===429||/rateLimit|quotaExceeded|RATE_LIMIT/i.test(why))throw{code:'rate_limited'};
 if(/accessNotConfigured|SERVICE_DISABLED/.test(why))throw{code:'api_off'};
 throw{code:'tool_error',status:r.status,message:e.message||'HTTP '+r.status}}
// ---- Calendar: same tool names and arguments as the Claude version
const CB='https://www.googleapis.com/calendar/v3/',ce=id=>CB+'calendars/'+encodeURIComponent(id)+'/events',iso=s=>new Date(s).toISOString();
const when=(s,ad,tz)=>ad?{date:s.slice(0,10),dateTime:null,timeZone:null}:{dateTime:s,timeZone:tz,date:null};
const T={
 async list_calendars(i){const r=await api(CB+'users/me/calendarList',{q:{maxResults:250,pageToken:i.pageToken}});const c=r.items||[],me=c.find(x=>x.primary);if(me)LS.set('hint',me.id);
  return{calendars:c.map(x=>({id:x.id,summary:x.summaryOverride||x.summary,color:x.backgroundColor,primary:!!x.primary,role:x.accessRole})),nextPageToken:r.nextPageToken}},
 async get_event(i){return api(ce(i.calendarId)+'/'+encodeURIComponent(i.eventId),{q:{timeZone:i.timeZone}})},
 async list_events(i){const r=await api(ce(i.calendarId),{q:{singleEvents:true,orderBy:'startTime',timeMin:iso(i.startTime),timeMax:iso(i.endTime),timeZone:i.timeZone,maxResults:i.pageSize,q:i.fullText,pageToken:i.pageToken}});
  return{accessRole:r.accessRole,events:(r.items||[]).filter(e=>e.eventType!=='workingLocation'),nextPageToken:r.nextPageToken}},
 create_event(i){const b={summary:i.summary,location:i.location,description:i.description,colorId:i.colorId,start:when(i.startTime,i.allDay,i.timeZone),end:when(i.endTime,i.allDay,i.timeZone),recurrence:i.recurrenceData};
  if(i.useDefaultReminders===false||i.overrideReminders)b.reminders={useDefault:false,overrides:i.overrideReminders||[]};return api(ce(i.calendarId),{method:'POST',body:b})},
 update_event(i){const b={};for(const k of['summary','location','description','colorId'])if(k in i)b[k]=i[k];if(i.startTime){b.start=when(i.startTime,i.allDay,i.timeZone);b.end=when(i.endTime,i.allDay,i.timeZone)}
  return api(ce(i.calendarId)+'/'+encodeURIComponent(i.eventId),{method:'PATCH',q:{sendUpdates:Object.keys(b).some(k=>k!=='colorId')?'all':'none'},body:b})},
 delete_event(i){return api(ce(i.calendarId)+'/'+encodeURIComponent(i.eventId),{method:'DELETE',q:{sendUpdates:'all'}})}};
const call=async(_,n,i)=>({payload:await T[n](i)});
const mcp={callTool:call,watchTool(s,n,i,h){let on=1;const go=()=>{if(document.hidden)return;call(s,n,i).then(r=>on&&h({type:'data',result:r}),e=>on&&h({type:'error',error:e}))},t=setInterval(go,3e5),v=()=>{if(!document.hidden)go()};go();document.addEventListener('visibilitychange',v);return()=>{on=0;clearInterval(t);document.removeEventListener('visibilitychange',v)}}};
// ---- Tasks
const TB='https://tasks.googleapis.com/tasks/v1/',te=(l,t)=>TB+'lists/'+encodeURIComponent(l)+'/tasks'+(t?'/'+encodeURIComponent(t):'');
let lists=[],items=[],ver=0,subs=[],loaded=false,busy=null;
const emit=()=>{if(loaded)subs.forEach(f=>f())};
const conv=(t,l,n)=>({id:l.id+'|'+t.id,title:t.title||'(タイトルなし)',notes:t.notes||'',due:(t.due||'').slice(0,10),done:t.status==='completed'?+new Date(t.completed)||1:0,list:l.name,at:n,parent:t.parent||'',shared:!!t.assignmentInfo});
const lid=n=>(lists.find(l=>l.name===n)||lists[0])?.id,ids=k=>{const i=k.indexOf('|');return[k.slice(0,i),k.slice(i+1)]};
async function pages(u,q){const o=[];let p,n=0;do{const r=await api(u,{q:{...q,maxResults:100,pageToken:p}});o.push(...(r.items||[]));p=r.nextPageToken}while(p&&n++<50);return o}
function loadTasks(){return busy??=(async()=>{try{for(let k=0;k<4;k++){const v=ver,seen={},all=await pages(TB+'users/@me/lists',{}),own=all.filter(l=>l.title===HL),X=[],L=all.filter(l=>l.title!==HL).map(l=>{let n=l.title||'無題';seen[n]=(seen[n]||0)+1;if(seen[n]>1)n+=` (${seen[n]})`;return{id:l.id,name:n}}),R=[];
  for(const l of L)R.push(...(await pages(te(l.id),{showCompleted:true,showHidden:true})).filter(t=>!t.deleted).sort((a,b)=>a.position<b.position?-1:1).map((t,n)=>conv(t,l,n)));
  for(const l of own)X.push(...(await pages(te(l.id),{showCompleted:true,showHidden:true})).filter(t=>!t.deleted).sort((a,b)=>a.position<b.position?-1:1).map(t=>hconv(t,l.id)).filter(Boolean));
  if(v!==ver||pend)continue;lists=L;items=R;hx=X;hl=own[0]?.id||'';loaded=true;G.taskAt=Date.now();break}G.onTask?.('');emit()}catch(e){G.onTask?.(e);throw e}finally{busy=null}})()}
const rfc=d=>d?d+'T00:00:00.000Z':null;
// ---- habits and goals: a task list of their own, so the phone and the computer share them
const HL='習慣と目標（手帳アプリ）';let hx=[],hl='',pend=0,hq=Promise.resolve();
const hconv=(t,l)=>{const data=HB.parse(t.notes);return data&&{id:l+'|'+t.id,title:t.title||'(名前なし)',due:(t.due||'').slice(0,10),done:t.status==='completed',data}};
const hbody=(n,o)=>{const b={},s=HB.text(n.data);if(s.length>8000)throw{code:'tool_error',message:'記録が長すぎます'};if(!o||s!==HB.text(o.data))b.notes=s;if(!o||n.title!==o.title)b.title=n.title;if((n.due||'')!==(o?.due||''))b.due=rfc(n.due);if(!!n.done!==!!o?.done)Object.assign(b,n.done?{status:'completed'}:{status:'needsAction',completed:null});return b};
const inTurn=f=>{const p=hq.then(f);hq=p.catch(()=>{});return p};
const hab={list:()=>hx,ready:()=>loaded,
 // the change is made on Google's newest copy, so a day ticked on the other device is not lost
 change(id,f){const mk=x=>f(structuredClone(x)),old=hx;ver++;pend++;hx=hx.map(x=>x.id===id?mk(x):x);emit();return inTurn(async()=>{const[l,t]=ids(id);try{const r=await api(te(l,t)),o=!r.deleted&&hconv(r,l);if(!o)throw{code:'tool_error',status:404,message:'記録が見つかりません'};
   const n=mk(o),b=hbody(n,o);if(Object.keys(b).length)await api(te(l,t),{method:'PATCH',body:b});ver++;if(!--pend){hx=hx.map(x=>x.id===id?n:x);emit()}}catch(e){pend--;ver++;if(hx.some(x=>x.id===id))hx=hx.map(x=>x.id===id?old.find(y=>y.id===id)||x:x);emit();loadTasks().catch(()=>{});throw e}})},
 add(v){return inTurn(async()=>{if(!loaded)await loadTasks();ver++;if(!hl)hl=(await api(TB+'users/@me/lists',{method:'POST',body:{title:HL}})).id;const r=await api(te(hl),{method:'POST',body:hbody(v)});ver++;hx=[...hx,{...v,id:hl+'|'+r.id}];emit()})},
 del(id){return inTurn(async()=>{const[l,t]=ids(id);ver++;await api(te(l,t),{method:'DELETE'});ver++;hx=hx.filter(x=>x.id!==id);emit()})}};
async function edit(id,f){let[l,t]=ids(id);const o=items.find(x=>x.id===id);ver++;const b={};
 for(const k of['title','notes'])if(k in f&&f[k]!==o[k])b[k]=f[k];if('due'in f&&f.due!==o.due)b.due=rfc(f.due);
 if('done'in f&&!!f.done!==!!o.done)Object.assign(b,f.done?{status:'completed'}:{status:'needsAction',completed:null});
 let n={...o,...f};items=items.map(x=>x.id===id?n:x);emit();
 try{if(Object.keys(b).length)await api(te(l,t),{method:'PATCH',body:b});
  if(f.list&&f.list!==o.list){const to=lid(f.list),r=await api(te(l,t)+'/move',{method:'POST',q:{destinationTasklist:to}});items=items.map(x=>x.id===id?{...n,id:to+'|'+r.id,parent:''}:x);G.onMoved?.(id,to+'|'+r.id);loadTasks().catch(()=>{})}}
 catch(e){items=items.map(x=>x.id===id?o:x);loadTasks().catch(()=>{});throw e}finally{ver++;emit()}}
async function insert(v){ver++;const l=lists.find(x=>x.id===lid(v.list));if(!l)throw{code:'needs_reauth'};const b={title:v.title,notes:v.notes||undefined,due:rfc(v.due)||undefined};if(v.done)b.status='completed';
 const has=v.parent&&items.some(x=>x.id===l.id+'|'+v.parent),r=await api(te(l.id),{method:'POST',q:{parent:has?v.parent:undefined},body:b});ver++;const n=conv(r,l,-Date.now());items=[...items,n];emit();return n.id}
async function drop(id){ver++;const[l,t]=ids(id);await api(te(l,t),{method:'DELETE'});ver++;items=items.filter(x=>x.id!==id);emit();if(items.some(x=>x.parent===t))loadTasks().catch(()=>{})}
const taskCol={doc:id=>({id,async set(v){if(id&&items.some(x=>x.id===id))return edit(id,v);this.id=await insert(v);if(id)G.onMoved?.(id,this.id)},update:v=>edit(id,v),delete:()=>drop(id)}),
 onSnapshot(f){subs.push(()=>f({docs:items.map(x=>({id:x.id,data:()=>x})),metadata:{fromCache:false}}));emit()}};
// ---- diary, notes and settings stay on this device
const loc=n=>{const K='d:'+n,L=[],all=()=>LS.get(K)||{},w=f=>{const a=all();f(a);LS.set(K,a);L.forEach(x=>x())};addEventListener('storage',e=>{if(e.key===K)L.forEach(x=>x())});
 return{doc:(id=crypto.randomUUID())=>({id,set:async v=>w(a=>a[id]=v),delete:async()=>w(a=>delete a[id])}),onSnapshot(f){const g=()=>f({docs:Object.entries(all()).map(([id,v])=>({id,data:()=>v})),metadata:{fromCache:false}});L.push(g);g()}}};
const C={tasks:taskCol,diary:loc('diary'),notes:loc('notes'),stamps:loc('stamps')},merge=(a,b)=>{const o={...a};for(const k in b)o[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])?merge(o[k]||{},b[k]):b[k];return o};
let pf;const prefs={onSnapshot(f){pf=()=>f({exists:!!LS.get('d:prefs'),data:()=>LS.get('d:prefs'),metadata:{fromCache:false}});pf()},async set(v){LS.set('d:prefs',v);pf()},async update(v){LS.set('d:prefs',merge(LS.get('d:prefs')||{},v));pf()}};
const poll=()=>{if(!document.hidden&&live())loadTasks().catch(()=>{})};setInterval(poll,3e5);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!live()&&!document.querySelector('dialog[open]'))quiet();else poll()});
window.G={mcp,hab,db:{collection:p=>C[p.split('/').pop()],doc:()=>prefs},live,login,quiet,cid,redir,taskAt:0,loadTasks,
 error:()=>authErr,setCid(v){LS.set('clientId',v)},used:()=>!!LS.get('used'),lists:()=>lists.map(l=>l.name),kids:id=>items.filter(x=>x.parent&&x.parent===ids(id)[1]&&x.id.startsWith(ids(id)[0]+'|')).length,
 async addList(n){await api(TB+'users/@me/lists',{method:'POST',body:{title:n}});ver++;await loadTasks()},
 async logout(){const t=tok?.t;for(const k of['token','used','hint','said'])LS.del(k);tok=null;if(t)await fetch('https://oauth2.googleapis.com/revoke',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'token='+encodeURIComponent(t)}).catch(()=>{});location.reload()},
 resume(){const s=sessionStorage.getItem('resume'),d=LS.get('draft');sessionStorage.removeItem('resume');LS.del('draft');try{const r=JSON.parse(s);return!r?.sheet&&d&&Date.now()-d.t<2592e5?d.s:r||{}}catch{return{}}},
 draft(s){try{s?LS.set('draft',{t:Date.now(),s}):LS.del('draft')}catch{}},
 photos(){const o=new Set();for(const k of['diary','notes'])for(const v of Object.values(LS.get('d:'+k)||{}))for(const i of v.ph||[])o.add(i);return o},
 backup:()=>({app:'techo',v:1,diary:LS.get('d:diary')||{},notes:LS.get('d:notes')||{},stamps:LS.get('d:stamps')||{}}),
 restore(b){if(b?.app!=='techo')throw 0;let n=0;for(const k of['diary','notes','stamps']){const a=LS.get('d:'+k)||{};for(const[i,v]of Object.entries(b[k]||{}))if(v&&typeof v==='object'&&(k==='notes'||/^\d{4}-\d\d-\d\d$/.test(i))&&!((a[i]?.at||0)>=(v.at||0)&&a[i])){a[i]=k==='stamps'?{s:(Array.isArray(v.s)?v.s:[]).map(String).slice(0,3),at:+v.at||0}:{title:String(v.title||''),text:String(v.text||''),mood:+v.mood||0,pin:!!v.pin,at:+v.at||0,ph:(Array.isArray(v.ph)?v.ph:[]).map(String).filter(PH.ok),ln:(Array.isArray(v.ln)?v.ln:[]).filter(l=>l&&(l.t==='ev'||l.t==='task')).map(l=>({t:l.t,id:String(l.id),cal:String(l.cal||''),title:String(l.title||''),d:/^\d{4}-\d\d-\d\d$/.test(l.d)?l.d:''}))};n++}LS.set('d:'+k,a)}return n}};
}
