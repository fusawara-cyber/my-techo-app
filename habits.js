// 習慣と目標: 記録の読み書きと計算、グラフの部品（画面は app.js、通信は google.js）
{
// Each habit and goal is one task in a list of its own in Google ToDo; its data is the last line of the memo.
// habit {k:'h', r:'d' every day | 'w' chosen weekdays | 'n' times a week, w:[weekdays], n, c colour, s first day, y:{2026: hex, one bit per day}}
// goal  {k:'g', m:'l' linked items | 'n' a number, s first day, l:[ids], a from, b target, u unit, v:[[day,number]]}
const MARK='#techo',D=k=>Date.UTC(+k.slice(0,4),k.slice(5,7)-1,+k.slice(8)),key=t=>new Date(t).toISOString().slice(0,10),add=(k,n)=>key(D(k)+n*864e5),dif=(a,b)=>Math.round((D(b)-D(a))/864e5),dow=k=>new Date(D(k)).getUTCDay(),W='日月火水木金土';
const parse=s=>{const i=(s||'').lastIndexOf(MARK);if(i<0)return null;try{const d=JSON.parse(s.slice(i+MARK.length));return d.k==='h'||d.k==='g'?d:null}catch{return null}};
const rule=h=>h.r==='w'?(h.w||[]).slice().sort().map(i=>W[i]).join('・')+'曜':h.r==='n'?`週に${h.n}回`:'毎日';
const text=d=>(d.k==='h'?'習慣（'+rule(d)+'）':'目標')+'。手帳アプリの記録です。下の行は消さないでください。\n'+MARK+JSON.stringify(d);
const bit=k=>BigInt(dif(k.slice(0,4)+'-01-01',k)),memo=new Map(),bits=x=>{if(!x)return 0n;let b=memo.get(x);if(b===undefined){if(memo.size>500)memo.clear();try{b=BigInt('0x'+x)}catch{b=0n}memo.set(x,b)}return b};
const has=(h,k)=>!!(bits(h.y?.[k.slice(0,4)])>>bit(k)&1n);
const set=(h,k,on)=>{const y=k.slice(0,4),b=bits(h.y?.[y]),m=1n<<bit(k);h.y={...h.y,[y]:(on?b|m:b&~m).toString(16)};if(on&&k<h.s)h.s=k;return h};
const on=(h,k)=>h.r!=='w'||(h.w||[]).includes(dow(k)); // is the habit meant for this day
const wk0=(k,ws)=>add(k,-((dow(k)-ws+7)%7)),week=(h,k,ws)=>{const a=wk0(k,ws);let n=0;for(let i=0;i<7;i++)n+=has(h,add(a,i));return n};
// days (or weeks) in a row; today, or this week, still open does not break it
function streak(h,t,ws){let n=0;if(h.r==='n'){let k=wk0(t,ws);if(week(h,k,ws)>=h.n)n++;for(let i=0;i<600;i++){k=add(k,-7);if(week(h,k,ws)<h.n)break;n++}return[n,'週']}
 let k=t;if(!has(h,k))k=add(k,-1);for(let i=0;i<4000;i++,k=add(k,-1)){if(has(h,k))n++;else if(on(h,k))break}return[n,'日']}
// [done, meant] between two days; today counts only once it is done
function count(h,a,b,t){if(a<h.s)a=h.s;if(b>t)b=t;let d=0,m=0,n=0;for(let k=a;k<=b;k=add(k,1)){const x=has(h,k);if(k===t&&!x)continue;n++;if(h.r==='n')d+=x;else if(on(h,k)){m++;d+=x}}
 if(h.r==='n'){m=Math.min(h.n,7)*n/7;if(n===1)m=d;return[Math.min(d,m),m]}return[d,m]}
const pct=(d,m)=>m>0?Math.min(100,Math.round(d/m*100)):null;
// how far a goal is, 0-100; find(id) gives a habit {data} or a task {done}
function goal(g,due,find,t){if(g.m==='n'){const v=g.v?.length?g.v.at(-1)[1]:g.a;return g.b===g.a?(v===g.b?100:0):Math.max(0,Math.min(100,Math.round((v-g.a)/(g.b-g.a)*100)))}
 const l=(g.l||[]).map(find).filter(Boolean);if(!l.length)return 0;const end=due||t;
 return Math.floor(l.reduce((s,x)=>{if(!x.data)return s+(x.done?1:0);const h=x.data,a=g.s,b=end<a?a:end;let m=0,d=0;for(let k=a;k<=b;k=add(k,1)){if(on(h,k))m++;if(k<=t&&has(h,k))d++}if(h.r==='n')m=Math.max(1,Math.round(h.n*(dif(a,b)+1)/7));return s+Math.min(1,m?d/m:0)},0)/l.length*100)}
const pace=(g,due,t)=>!due||due<=g.s?null:Math.max(0,Math.min(100,Math.round(dif(g.s,t)/dif(g.s,due)*100)));
// ---- charts: one series each, in the theme colour; the value of a bar is read out above on touch, hover or focus
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const nice=m=>{for(const s of[4,6,8,10,16,20,30,40,60,80,100,160,200,300,400,600,1000])if(m<=s)return s;return Math.ceil(m/1000)*1000};
function bars(id,title,L,unit,max){const top=max||nice(Math.max(1,...L.map(x=>x.v||0))),last=L.at(-1),say=x=>`${x.t}　${x.v===null?'記録なし':x.v+unit}`;
 return`<figure class="cf"><figcaption><b>${title}</b><span id="${id}" aria-live="polite">${esc(say(last))}</span></figcaption><div class="cb2" style="--n:${L.length}"><i class="g0">${top}${unit==='%'?'%':''}</i><i class="g1">${top/2}${unit==='%'?'%':''}</i><i class="g2">0</i>${L.map((x,i)=>`<button type="button" data-a="bar" data-v="${id}" data-t="${esc(say(x))}" aria-label="${esc(say(x))}" class="${i===L.length-1?'on':''}"><u style="height:${(x.v||0)/top*100}%"></u></button>`).join('')}</div><div class="cx" style="--n:${L.length}">${L.map(x=>`<span>${esc(x.l)}</span>`).join('')}</div></figure>`}
const meter=(p,o={})=>`<span class="mt" style="${o.c?'--k:'+o.c:''}" role="img" aria-label="${p}%${o.pace!=null?'、予定は'+o.pace+'%':''}"><u style="width:${p}%"></u>${o.pace!=null&&p<100?`<i style="left:${o.pace}%"></i>`:''}</span>`;
function line(id,V,to,unit){const x0=D(V[0][0]),x1=D(V.at(-1)[0]),ys=[...V.map(v=>v[1]),to],lo=Math.min(...ys),hi=Math.max(...ys),X=k=>x1>x0?8+(D(k)-x0)/(x1-x0)*284:150,Y=v=>hi>lo?92-(v-lo)/(hi-lo)*78:50,s=v=>`${+v[0].slice(5,7)}/${+v[0].slice(8)}　${v[1]}${unit}`;
 return`<div class="ln"><div class="lh"><span>目標 ${to}${esc(unit)}</span><span id="${id}">${esc(s(V.at(-1)))}</span></div><svg viewBox="0 0 300 100" role="img" aria-label="数字の移り変わり"><path class="tg" d="M0 ${Y(to)}H300"/><path class="ll" d="M${V.map(v=>X(v[0]).toFixed(1)+' '+Y(v[1]).toFixed(1)).join('L')}"/>${V.map(v=>`<g data-a="bar" data-v="${id}" data-t="${esc(s(v))}"><circle class="ht" cx="${X(v[0]).toFixed(1)}" cy="${Y(v[1]).toFixed(1)}" r="12"/><circle class="pt" cx="${X(v[0]).toFixed(1)}" cy="${Y(v[1]).toFixed(1)}" r="4"/></g>`).join('')}</svg></div>`}
window.HB={parse,text,rule,has,set,on,week,streak,count,pct,goal,pace,bars,meter,line,add,dif};
}
