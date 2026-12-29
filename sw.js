// アプリの画面だけを保存する。Googleのデータは保存しない。
// 保存した画面をすぐ出すので、通信が遅くても開く。中身を変えたら必ず V の番号を上げること（上げないと更新されない）。
const V='techo-29',F=['./','app.js','google.js','stamps.js','photos.js','habits.js','say.js','config.js','manifest.webmanifest','icon-192.png'];
addEventListener('install',e=>{skipWaiting();e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))))});
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('techo-')&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 const key=u.pathname.endsWith('/index.html')?'./':e.request;
 e.respondWith(caches.open(V).then(c=>c.match(key,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
