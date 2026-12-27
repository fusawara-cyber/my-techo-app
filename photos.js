// 日記とノートの写真。この端末のIndexedDBに保存する（full: 長辺1600px、thumb: 720px）。idの先頭は追加した時刻。
{
const ok=i=>/^[0-9a-z]{6,12}-[0-9a-f]{8}$/.test(i);let dbp;
const db=()=>dbp??=new Promise((y,n)=>{const r=indexedDB.open('techo',1);r.onupgradeneeded=()=>r.result.createObjectStore('photos');r.onsuccess=()=>y(r.result);r.onerror=()=>{dbp=null;n(r.error)}});
const tx=async(m,f)=>{const d=await db();return new Promise((y,n)=>{const t=d.transaction('photos',m),r=f(t.objectStore('photos'));t.oncomplete=()=>y(r?.result);t.onerror=t.onabort=()=>n(t.error)})};
const load=async b=>{const u=URL.createObjectURL(b),i=new Image();try{i.src=u;await i.decode();return i}finally{setTimeout(()=>URL.revokeObjectURL(u),0)}};
const shrink=(i,max)=>{const k=Math.min(1,max/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(i.naturalWidth*k));c.height=Math.max(1,Math.round(i.naturalHeight*k));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);return new Promise((y,n)=>c.toBlob(b=>{c.width=c.height=0;b?y(b):n(new Error('encode'))},'image/jpeg',.84))};
const urls=new Map(),get=i=>tx('readonly',s=>s.get(i));
const url=i=>{if(!urls.has(i))urls.set(i,get(i).then(r=>r?URL.createObjectURL(r.thumb):'').catch(()=>''));return urls.get(i)};
const io=new IntersectionObserver(l=>{for(const e of l)if(e.isIntersecting){const m=e.target;io.unobserve(m);url(m.dataset.p).then(u=>{if(u)m.src=u;else m.replaceWith(Object.assign(document.createElement('span'),{className:'np',textContent:'写真なし'}))})}},{rootMargin:'400px'});
window.PH={ok,
 async add(file){const i=await load(file),full=await shrink(i,1600),thumb=await shrink(i,720),id=Date.now().toString(36)+'-'+crypto.randomUUID().slice(0,8);await tx('readwrite',s=>s.put({full,thumb},id));return id},
 show(root){for(const m of root.querySelectorAll('img[data-p]:not([src])'))io.observe(m)},
 full:async i=>{const r=await get(i);return r?URL.createObjectURL(r.full):''},
 // drop photos no entry uses, but only ones older than a day (drafts and undo may still need new ones)
 async clean(used){for(const i of await tx('readonly',s=>s.getAllKeys()))if(!used.has(i)&&parseInt(i,36)<Date.now()-864e5)await tx('readwrite',s=>s.delete(i))},
 async stat(){let n=0,b=0;await tx('readonly',s=>{s.openCursor().onsuccess=e=>{const c=e.target.result;if(c){n++;b+=c.value.full.size+c.value.thumb.size;c.continue()}}});return{n,mb:b/1048576}},
 // backup: first line is the text data, then one photo per line
 async backup(head,used){const out=[JSON.stringify(head)+'\n'];for(const i of used){const r=await get(i).catch(()=>null);if(!r)continue;const t=await new Promise((y,n)=>{const f=new FileReader();f.onload=()=>y(f.result);f.onerror=n;f.readAsDataURL(r.full)});out.push(new Blob([JSON.stringify({p:i,d:t})+'\n']))}return new Blob(out,{type:'application/json'})},
 async restore(file,onHead){let buf='',first=1,n=0,photos=0;const R=file.stream().getReader(),T=new TextDecoder(),line=async l=>{if(!l.trim())return;const o=JSON.parse(l);if(first){first=0;n=onHead(o);return}
   if(!ok(o.p)||!/^data:image\/jpeg;base64,/.test(o.d)||await get(o.p))return;const s=atob(o.d.slice(o.d.indexOf(',')+1)),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);const full=new Blob([a],{type:'image/jpeg'}),thumb=await shrink(await load(full),720);await tx('readwrite',x=>x.put({full,thumb},o.p));photos++};
  for(;;){const{done,value}=await R.read();buf+=done?T.decode():T.decode(value,{stream:true});const p=buf.split('\n');buf=done?'':p.pop();for(const l of p)await line(l);if(done)break}return{n,photos}}};
}
