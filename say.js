// 話した言葉（または打った文）から、予定やタスクを読み取る。端末の中だけで計算し、どこにも送らない
{
const W='日月火水木金土',p2=n=>String(n).padStart(2,'0'),D=k=>Date.UTC(+k.slice(0,4),k.slice(5,7)-1,+k.slice(8)),key=t=>new Date(t).toISOString().slice(0,10),add=(k,n)=>key(D(k)+n*864e5),dow=k=>new Date(D(k)).getUTCDay();
const ymd=(y,m,d)=>{const k=y+'-'+p2(m)+'-'+p2(d);return m>=1&&m<=12&&d>=1&&d<=31&&!isNaN(D(k))&&key(D(k))===k?k:''};
const addM=(k,n)=>{const t=new Date(D(k.slice(0,7)+'-01'));t.setUTCMonth(t.getUTCMonth()+n);return t.toISOString().slice(0,7)},last=ym=>key(D(addM(ym+'-01',1)+'-01')-864e5);
const kan=s=>{if(/^\d+$/.test(s))return s;const n='〇一二三四五六七八九';let r=0,c=0;for(const x of s){if(x==='百'){r+=(c||1)*100;c=0}else if(x==='十'){r+=(c||1)*10;c=0}else c=c*10+n.indexOf(x)}return String(r+c)};
const norm=s=>s.normalize('NFKC').replace(/[〇一二三四五六七八九十百]+(?=時|分|日(?!本|曜|中)|月(?!曜)|年|泊|週間|時間|か月|ヶ月|回)/g,(m,i,a)=>a[i-1]==='第'?m:kan(m)).replace(/[，]/g,'、').replace(/[．]/g,'。').replace(/[ \t　]+/g,' ').trim();
const P='(?:の|に|は|が|、|から|までに?|頃|ごろ|くらい|ぐらい| )*',AM='朝|早朝|午前中?|今朝',PM='午後|昼|お昼|昼間|夕方|夕|夜|今夜|今晩|晩|深夜|夜中|真夜中',H='(\\d{1,2})(?:時(?!間)(?:(半)|(\\d{1,2})分)?|:(\\d{2}))';
const TASK=/(買う|買い物|買っておく|出す|提出|払う|支払い?|振り込む?|送る|返す|返信|連絡|電話|予約する|申し込む?|作る|書く|読む|調べる|準備|片付ける?|掃除|洗濯|捨てる|確認|取りに行く|受け取る|する|やる|しておく|しなきゃ|しないと|しなければ)$/;
// day words -> date; returns [date, matched text] and leaves the rest
function day(s,t,after){let m;const hit=(r,f)=>{m=s.match(new RegExp(r));if(!m)return;const k=f(m);if(!k)return;return{k,s:s.slice(0,m.index)+'\u0001'+s.slice(m.index+m[0].length)}},mon=add(t,-((dow(t)+6)%7)),fut=k=>k<(after||t);
 return hit('(\\d{4})年(\\d{1,2})月(\\d{1,2})日(?:\\([日月火水木金土]\\)|[日月火水木金土]曜日?)?'+P,m=>ymd(m[1],+m[2],+m[3]))
 ||hit('(?:来年の?)?(\\d{1,2})(?:月(\\d{1,2})日|\\/(\\d{1,2})(?!\\d))(?:\\([日月火水木金土]\\)|[日月火水木金土]曜日?)?'+P,m=>{let y=+t.slice(0,4)+(/^来年/.test(m[0])?1:0);const d=+(m[2]||m[3]);let k=ymd(y,+m[1],d);if(k&&fut(k)&&!/^来年/.test(m[0]))k=ymd(y+1,+m[1],d);return k})
 ||hit('来月の?(\\d{1,2})日'+P,m=>{const a=addM(t,1);return ymd(a.slice(0,4),+a.slice(5),+m[1])})
 ||hit('(来月|今月)の?(?:末|終わり)日?'+P,m=>last(m[1]==='来月'?addM(t,1):t.slice(0,7)))||hit('月末'+P,()=>last(t.slice(0,7)))
 ||hit('(\\d{1,3})(日|週間|か月|ヶ月)後'+P,m=>m[2]==='日'?add(t,+m[1]):m[2]==='週間'?add(t,7*m[1]):(x=>ymd(x.slice(0,4),+x.slice(5),+t.slice(8))||last(x))(addM(t,+m[1])))
 ||hit('(?:しあさって|明々後日|明明後日)'+P,()=>add(t,3))||hit('(?:明後日|あさって)'+P,()=>add(t,2))||hit('(?:明日|あした)(?=朝|の朝|昼|の昼|夜|の夜|晩|の晩)の?',()=>add(t,1))||hit('(?:明日|あした|あす)'+P,()=>add(t,1))
 ||hit('(再来週|来週|今週)の?(?:([日月火水木金土])曜日?|([日月火水木金土])(?=[のに、 \\d朝昼夕夜午]))'+P,m=>add(mon,{今週:0,来週:7,再来週:14}[m[1]]+(W.indexOf(m[2]||m[3])+6)%7))
 ||hit('(今度|次)の?([日月火水木金土])曜日?'+P,m=>add(t,(W.indexOf(m[2])-dow(t)+6)%7+1))||hit('([日月火水木金土])曜日?'+P,m=>add(after||t,(W.indexOf(m[1])-dow(after||t)+7)%7))
 ||hit('(来週|再来週|今週)?の?(?:週末)'+P,m=>add(mon,5+(m[1]==='来週'?7:m[1]==='再来週'?14:0)))||hit('(再来週|来週)'+P,m=>add(t,m[1]==='来週'?7:14))
 ||hit('(?:今日|本日|きょう)(?=中)中?'+P,()=>t)||hit('(?:今日|本日|きょう)'+P,()=>t)||hit('(?=今夜|今晩|今朝)',()=>t)
 ||hit('(?<![\\d泊])(\\d{1,2})日(?!間|目|後|連続)(?:\\([日月火水木金土]\\)|[日月火水木金土]曜日?)?'+P,m=>{const a=after||t;let k=ymd(a.slice(0,4),+a.slice(5,7),+m[1]);if(!k||k<a){const x=addM(a,1);k=ymd(x.slice(0,4),+x.slice(5),+m[1])}return k})}
// minutes from midnight; the words before the hour decide morning or afternoon
function clock(part,h,half,mi,mi2){h=+h;let m=half?30:+(mi||mi2||0),amb=false,next=0;if(h>24||m>59)return null;
 if(new RegExp('^(?:'+AM+')').test(part||'')){if(h===12)h=0}
 else if(/深夜|夜中/.test(part||'')){if(h===12||h===24)h=0;if(h<5)next=1;else if(h<12)h+=12}
 else if(/夜|晩/.test(part||'')){if(h===12||h===24||h<4){h%=12;next=1}else if(h<12)h+=12}
 else if(part){if(h<12)h+=12}
 else if(h<13){amb=true;if(h>=1&&h<=6)h+=12}
 if(h===24){h=0;next=1}return{m:h*60+m,amb,next}}
// spoken Japanese -> short words: drops the talk around the point and puts verbs back into the plain form
const AR={か:'く',が:'ぐ',さ:'す',た:'つ',な:'ぬ',ば:'ぶ',ま:'む',ら:'る',わ:'う'},IR={き:'く',ぎ:'ぐ',し:'す',ち:'つ',に:'ぬ',び:'ぶ',み:'む',り:'る',い:'う'};
const neg=v=>/し$/.test(v)?v.slice(0,-1)+'する':AR[v.at(-1)]?v.slice(0,-1)+AR[v.at(-1)]:v+'る',pol=v=>/(?:[^で]て|[んい]で)き$/.test(v)?v.slice(0,-1)+'くる':/(?:^|に|が|へ)来$/.test(v)?v+'る':/(?:^|[一-龠ァ-ヶーをと])し$/.test(v)&&!/[出話返渡消直貸押探指示]し$/.test(v)?v.slice(0,-1)+'する':/(?:起き|借り|降り|でき|足り|い|着)$/.test(v)&&!/(?:買|会|使|払|洗|習|もら|言|歌|思|手伝)い$/.test(v)?v+'る':IR[v.at(-1)]?v.slice(0,-1)+IR[v.at(-1)]:v+'る';
// "買って" -> "買う"
const TE={買:'う',会:'う',払:'う',使:'う',洗:'う',習:'う',もら:'う',言:'う',拾:'う',待:'つ',持:'つ',打:'つ',行:'く'},te=v=>{let m;if(m=v.match(/^(.*?)([^っ]{1,2})って$/)){const k=Object.keys(TE).find(k=>(m[1]+m[2]).endsWith(k));return m[1]+m[2]+(k?TE[k]:'る')}if(/んで$/.test(v))return v.slice(0,-2)+(/[遊呼運学選並飛]んで$/.test(v)?'ぶ':'む');if(/いで$/.test(v))return v.slice(0,-2)+'ぐ';if(/いて$/.test(v))return v.slice(0,-2)+'く';if(/して$/.test(v))return/[出話返渡消直貸押探指示ろ]して$/.test(v)?v.slice(0,-2)+'す':v.slice(0,-2)+'する';return v.slice(0,-1)+'る'};
const OU={こ:'く',ご:'ぐ',そ:'す',と:'つ',の:'ぬ',ぼ:'ぶ',も:'む',ろ:'る',お:'う'};
const TAIL=[/(?:とか|などと?)(?:言ったら|言って|いう|いった)?(?:感じ)?(?:で)?$/,/(?:の|する)?約束(?:を|が)?(?:して(?:い)?(?:る|ます)|した|しました|あります|ある)?$/,/[、。 ]+$/,/(?:な)?(?:んです|のです|んだ|のだ)(?:けれども|けれど|けど|が|よ|ね|よね)?$/,/(?:なので|ので|けれども|けれど|けど|だから)$/,/(?<=[るたうくすつむぶぐいだ])(?:から|し|よ|ね|よね|かな|かも(?:しれない)?|って|みたい(?:です)?|らしい(?:です)?|そうです|そうだ)$/,/(?:だよね?|だね|ですね?|ですよね?|でした|だった|だ)$/,/と思(?:う|います|ってる|っている|ってます|っています)$/,/(?:という|っていう)(?:予定|用事|話|感じ|こと)?$/,
 /(?:の|こと)?(?:を|も)?(?:忘れないよう(?:に)?(?:したい|する|して|しないと)?|忘れずに(?:やる|する)?|忘れないで|覚えておいて|覚えといて|覚えておきたい|覚えておく|思い出させて|リマインドして|教えて|お願い(?:します|したい)?|よろしく(?:お願いします)?)$/,/(?:を|に|と)?(?:追加|登録|メモ|記録)?(?:して(?:おいて|おきたい|ほしい|ください|くれる)?|入れて(?:おいて|おきたい|ほしい|ください|くれる)?|しといて|入れといて)$/,
 /ことに(?:なった|なりました|なってる|なっている|なっています|した|しました)$/,/(?:の)?(?:つもり|予定|用事)(?:が(?:ある|あって|あります|ありまして|入った|入ってる|入っている|入っています|入りました))?$/,/(?:が|も)?(?:あって|ある|あります|ありまして)$/,/が(?:入った|入って|入ってる|入っている|入っています|入ってます|入りました|入る)$/,/(?<=.)(?:のを|ことを|の|に|は|が|を|へ|で|(?<!な[いきく]?|ちゃ)と)$/];
let duty=false;function tidy(x){let a;x=x.replace(/^(?:[、。 ]|(?:なんか|あと|それで|で、|まあ|ちょっと|とりあえず|一応|また|そろそろ|そういえば|ていうか|の|に|は|が|を|も)(?=.))+/,'').trim();
 for(let i=0;i<12&&a!==x;i++){a=x;for(const r of TAIL)x=x.replace(r,'');
  x=x.replace(/^(.*?)(し|[こごそとのぼもろお]|)(よう|う)(?:か)?(?:な)?(?:あ)?(?:と(?:思(?:う|います|ってる|っている|ってます|っています|って)|する|してる))?$/,(m,v,c,u)=>!/(?:か|な|あ|と思.*|とする|としてる)$/.test(m)&&!(c==='し'&&u==='よう')&&!/[一-龠][こごそとのぼもろお]う$/.test(m)?m:c==='し'&&u==='よう'?v+'する':OU[c]&&u==='う'?v+OU[c]:!c&&u==='よう'&&v?v+'る':m)
   .replace(/^(.*(?:買っ|し|寄っ|食べ|飲ん)て?)帰る$/,(m,v)=>te(v)).replace(/^(.*[てで])(?:(?:お|と)く|くる|来る|もらう|いる|る|ます|います|あげる|きた|きて)$/,(m,v)=>/(?:立て|当て|育て|捨て|建て|慌て|出)$/.test(v)&&/てる$|でる$/.test(m)?m:te(v));
  x=x.replace(/^(.*?)な(?:いと(?:いけない|いけません|ダメ|だめ|まずい|ならない)?|きゃ(?:いけない|いけません|ならない|ダメ|だめ)?|くちゃ(?:いけない|ダメ|だめ)?|くては(?:いけない|ならない|いけません)|ければ(?:いけない|ならない|いけません|なりません)?)(?:な)?$/,(m,v)=>{if(!v)return m;duty=true;return neg(v)})
   .replace(/^(.+?)(?:ておかないと|とかないと)$/,'$1る').replace(/^(.*[ぁ-ん])たい$/,(m,v)=>pol(v)).replace(/^(.+?)(?:ます|ました)$/,(m,v)=>pol(v))}
 return x.trim()}
// the last polish of a title: "歯医者に行く" -> "歯医者", "会議をする" -> "会議"
const EV=/(?:を|に|へ|が|も|で)?(?:食べる|頂く|いただく|見る|観る|受ける|行う|開く|開催する|する|やる|(?:に)?参加(?:する)?|(?:に)?出席(?:する)?|に出す|の?予約(?:を)?(?:取る|する|した|してある)?)$/;
const brief=(x,ev)=>{if(ev){let a;x=x.replace(/^(.+)を(?:お)?迎え(?:に)?(?:行く|いく)$/,'$1の迎え').replace(/^(.*を.*?|.*[ぁ-んァ-ヶー一-龠])(食べ|見|観|買い|切り|取り|受け|もらい|遊び|借り|返し|出し)に(?:行く|いく)$/,(m,v,k)=>k==='遊び'?v+k:v+pol(k)).replace(/飲みに(?:行く|いく)$/,'飲み');for(let i=0;i<4&&a!==x;i++){a=x;const y=x.replace(EV,'').replace(/^(.*)(?:に|へ)(?:行く|いく)$/,(m,v)=>/[一-龠ァ-ヶーA-Za-z0-9]$|迎え$/.test(v)?v:m);if(y.length>1||/^[一-龠]$/.test(y))x=y}}
 x=x.replace(/(?:を)?食べに(?:行く|いく)$/,'').replace(/(?<=[一-龠ァ-ヶーA-Za-z0-9]|迎え)(?<!を.)(?:に|へ)(?:行く|いく|行ってくる|行って|出かける)$/,'').replace(/(?<=..)(?:を)?(?:する|やる)$/,(m,i,a)=>/を/.test(m)||/[一-龠ァ-ヶーせい]$/.test(a.slice(0,i))?'':m);if(ev)x=x.replace(/(?<=.)の予約$/,'').replace(/(?<=さん|くん|君|ちゃん|先生|様)(?:と|に)会う$/,m=>m);return x.trim()};
const NOPL=/^(?:車|電車|バス|自転車|自動車|徒歩|電話|メール|家族|全員|一人|二人|三人|四人|\d+人|夫婦|皆|自分|英語|日本語|現金|無料|仕事|出張|用事|急|朝一|早め|風邪|前半|後半|全部|\d+円|\d+)$/;
function one(raw,t,min,base,day1){duty=false;let s=' '+norm(raw)+' ',o={kind:'',title:'',d0:'',d1:'',s:null,e:null,amb:false,loc:'',rep:'',rem:'',raw:raw.trim()},m;const cut=r=>{m=s.match(r);if(m)s=s.slice(0,m.index)+'\u0001'+s.slice(m.index+m[0].length);return m};
 s=s.replace(/(?:えーっと|えーと|えっと|ええと|えー|あのー|そのー|うーんと|うーん)[、 ]*/g,'').replace(/(^|[ 、。にはで])(?:あの|その|なんか|まあ|えと)、/g,'$1').replace(/^ (?:なんか|まあ|あの(?=明|来|今|\d))/,' ');
 // "3時、いや4時": the later one counts
 {const no='[、 ]*(?:いや|じゃなくて|じゃなかった|ではなくて|ちがう|違う|違った|間違えた|間違い)[、 ]*',hr='(?:(?:'+AM+'|'+PM+')の?)?\\d{1,2}(?:時(?!間)(?:半|\\d{1,2}分)?|:\\d{2})',dy='(?:(?:今週|来週|再来週)の?)?(?:[日月火水木金土]曜日?|今日|明日|あした|明後日|あさって|(?:\\d{1,2}月)?\\d{1,2}日)';s=s.replace(new RegExp(hr+'(?:から|に|の)?'+no+'(?='+hr+')'),'').replace(new RegExp(dy+'(?:の|に)?'+no+'(?='+dy+')'),'')}
 if(cut(/(?:を|に|の|、| )*(?:予定|カレンダー)(?:に|として|で)?(?:入れ|追加|登録)[^。、]*/))o.kind='event';else if(cut(/(?:を|に|の|、| )*(?:タスク|やること|ToDo|トゥードゥー)(?:(?:に|として|で)(?:入れ|追加|登録)[^。、\u0001]{0,12})? *$/i)||cut(/^ *(?:タスク|やること)(?:で|に|は|、|:| )+/))o.kind='task';else if(cut(/^ *予定(?:で|は|、|:| )+/))o.kind='event';
 cut(/(?:を|に|と|、| )*(?:追加して|登録して|入れて|入れといて|入れておいて|メモして)(?:おいて|ください|ね|くれる|ほしい)*[。 ]*$/);
 if(cut(/(\d{1,3})(分|時間|日)前に?(?:通知|知らせ|お知らせ|リマインド|教え|アラーム)[^、。]*/))o.rem=String(m[1]*{分:1,時間:60,日:1440}[m[2]]);
 if(cut(/(?:、| )*場所は、?([^、。\u0001]+?)(?:です|で)?(?=[、。 \u0001]|$)/))o.loc=m[1].trim();
 let due=/までに|締め切り|締切|しめきり|期限/.test(s);
 // repeats
 if(cut(new RegExp('毎週の?([日月火水木金土])曜日?'+P))){o.rep='WEEKLY';o.d0=add(t,(W.indexOf(m[1])-dow(t)+7)%7)}else if(cut(new RegExp('毎月の?(\\d{1,2})日'+P))){o.rep='MONTHLY';const k=ymd(t.slice(0,4),+t.slice(5,7),+m[1]);const x=addM(t,1);o.d0=k&&k>=t?k:ymd(x.slice(0,4),+x.slice(5),+m[1])}else if(cut(new RegExp('毎(日|週|月|年)'+P)))o.rep={日:'DAILY',週:'WEEKLY',月:'MONTHLY',年:'YEARLY'}[m[1]];else if(cut(new RegExp('毎(朝|晩)'+P))){o.rep='DAILY';s=s.replace('\u0001','\u0001'+m[1])}
 o.said=!!o.d0;
 o.ex=!!o.kind;
 // days
 const range=/日(?:\([^)]\)|[日月火水木金土]曜日?)?から[^時]*?日(?:\([^)]\))?(?:まで|に|の|、| |$)/.test(s)||/曜日?から[^時]*?曜日?まで/.test(s);
 if(cut(new RegExp('(再来週|来週|今週)?の?土日'+P))){const x=add(t,-((dow(t)+6)%7)+5+(m[1]==='来週'?7:m[1]==='再来週'?14:0));o.d0=x;o.d1=add(x,1)}
 let a=o.d1?null:day(s,t);if(o.d1)o.said=true;if(a){o.said=true;o.d0=a.k;s=a.s;if(range){const b=day(s,t,a.k);if(b&&b.k>=a.k){o.d1=b.k;s=b.s}}}
 if(cut(new RegExp('(\\d{1,2})泊(?:(\\d{1,2})日)?'+P)))o.d1=add(o.d0||t,+(m[2]?m[2]-1:m[1]));else if(cut(new RegExp('(\\d{1,2})日間'+P)))o.d1=add(o.d0||t,m[1]-1);
 if(!o.d0&&day1){o.d0=day1;o.said=true}
 // hours
 const part='(?:('+AM+'|'+PM+')の?)?';let x=null,y=null;s=s.replace(/正午/,'昼の12時').replace(/(お昼|昼)の?12時/,'午後0時');
 if(cut(new RegExp(part+H+'(?:頃|ごろ)?(?:から|~|〜|-|ー)'+part+H+'(?:まで)?'+P))){x=clock(m[1],m[2],m[3],m[4],m[5]);y=clock(m[6]||(m[1]&&!/夜|晩|深夜/.test(m[1])&&+m[7]>+m[2]?m[1]:''),m[7],m[8],m[9],m[10]);
  if(x&&y){while(y.m<=x.m&&y.m<720)y.m+=720;if(y.m-x.m>720&&!m[6])y.m-=720}}
 else if(cut(new RegExp(part+H+P))){x=clock(m[1],m[2],m[3],m[4],m[5]);if(x&&(cut(new RegExp('(\\d{1,2})時間(?:(半)|(\\d{1,2})分)?(?:間|の|、| )*'))))y={m:x.m+m[1]*60+(m[2]?30:+(m[3]||0))};else if(x&&cut(new RegExp('(\\d{1,3})分(?:間|の|、| )*')))y={m:x.m+ +m[1]}}
 // only "お昼" or "夜": a usual hour for it. "昼ご飯" gives the hour too but stays in the title
 if(!x&&!due&&o.kind!=='task'&&!o.d1){const w=s.match(/(^|[\u0001 、とはのに])(今夜|今晩|今朝|早朝|朝一番?|朝|午前中?|お昼|昼間|昼|午後|夕方|夕(?=食|飯|ご飯|ごはん)|夜|晩)(?!礼|景|寝|市|活|勤|練|顔|日|ドラ|刊|型|空|明け|休み|過ぎ)(食|ご飯|ごはん)?/);
  if(w&&(w[3]||w[1]||o.d0)){const h={早朝:6,今朝:8,朝:8,朝一:9,朝一番:9,午前:10,午前中:10,お昼:12,昼:12,昼間:12,午後:13,夕方:17}[w[2]]||19,i=w.index+w[1].length;x={m:h*60,amb:false,next:0};if(!w[3]){const R=s.slice(i+w[2].length).replace(new RegExp('^(?:で|'+P.slice(3,-2)+')*'),'');s=s.slice(0,i)+'\u0001'+R}}}
 if(x){o.s=x.m;o.amb=x.amb;let d=o.d0||base||t;if(!o.d0&&!base){if(x.m<=min){if(x.amb&&x.m<600&&x.m+720>min)x.m+=720,o.s=x.m,y&&y.m<=x.m&&(y.m+=720);else if(!x.next)d=add(d,1)}}else if(o.d0===t&&x.amb&&x.m<720&&x.m<=min&&x.m+720>min){o.s=x.m+=720;if(y&&y.m<=x.m)y.m+=720}
  if(x.next)d=add(d,1);o.d0=d;o.e=y&&y.m>x.m?y.m:x.m+60;if(o.d1&&o.d1<=d)o.d1=''}
 // what is left is the title
 let T=s.replace(/までに|(?:の|が)?(?:締め切り|締切|しめきり|期限)(?:は|が|で|なので|だから)?/g,'').replace(/[。]+/g,' ').replace(/\u0001(?:の|に|は|が|を|、|から|で| )*/g,'\u0001').replace(/(?:に|は|、|が| )*\u0001(?= *$)/,'').replace(/\u0001/g,'').replace(/^ *(?:予定|カレンダー|タスク)(?:に|で|は|として)、? */,'').replace(/^[、。 をにはがで]+|[、。 をにはがの]+$/g,'').replace(/ +/g,' ').trim();
 // the first part that means something is the title, what follows is a memo
 const C=T.replace(/(?:に|へ)(?:行って|いって|寄って)(?:から)?(?:、|(?=..))/g,(m,i,a)=>/^(?:くる|きま|きた|きて|おく|おき|おい|おか|いる|いま|る|ます|みる|もら|から)/.test(a.slice(i+m.length))||/[見観]$|(?:食べ|買い|飲み|取り|切り)$/.test(a.slice(0,i))?m:'\u0002').replace(/(?<=を?)して(?:から)?(?:、|(?=..))/g,(m,i,a)=>!/^(?:くる|くれ|きま|きた|きて|おく|おき|おい|おか|いる|いま|いた|る|ます|みる|もら|ほし|あげ|帰|、| )/.test(a.slice(i+m.length))&&/[一-龠ァ-ヶー]を?$/.test(a.slice(0,i))?'\u0002':m).split(/\u0002|(?:(?:なん|ん|の)(?:だけれど|だけど|ですけれども|ですけど|ですが)|だけれど|だけど|ですけど|ますけど|ますが|ですが|なので|ので|けれども|けど|(?<=[るただ])から|がありまして|があって|が入っていて|が入ってて)(?:、|(?=.))/).map(tidy).filter(x=>x&&!/^(?:予定|タスク|用事|カレンダー|お願い|それ|これ)$/.test(x));
 T=C[0]||'';o.memo=C.slice(1).map(x=>brief(x,0)).join('、');
 if(!o.kind)o.kind=due?'task':o.s!==null||o.rep||o.d1?'event':duty&&!/(?:行く|いく|会う)$/.test(T)?'task':o.d0?(TASK.test(T)&&!/(?:みんな|家族|友達|友人|さん|くん|妻|夫|彼氏|彼女|両親|母|父)(?:で|と)/.test(T)&&!/(?:会議|面談|旅行|飲み会|食事会?|デート|待ち合わせ|打ち合わせ)(?:を)?する$/.test(T)?'task':'event'):'task';
 if(o.kind==='event'){const pl=T.match(/^(.*?(?:と|、|は)|)([^と、はにで]{1,16})で(?=[^すきもはの])(.+)$/);if(pl&&!NOPL.test(pl[2])&&/^[^ぁ-ん]+(?:の[^ぁ-ん]+)?$/.test(pl[2])){if(!o.loc)o.loc=pl[2];T=pl[1]+pl[3]}}
 if(o.kind==='event'&&!o.loc){const q=T.match(/^(.*?出張)で([^ぁ-ん]{1,12})(?:に|へ)?(?:行く|いく)?$/);if(q){T=q[1];o.loc=q[2]}}T=brief(T,o.kind==='event');T=T.replace(/^[、 ]+|[、 ]+$/g,'');if(/^(?:予定|タスク|用事)$/.test(T))T='';o.title=T;
 if(o.kind==='event'){o.d0=o.d0||base||t;o.d1=o.s!==null?'':o.d1||o.d0}return o}
// several things can be said in one go
// base: the day to use when no day is said (the day picked on the calendar, or the day said just before)
// day1: the day that was tapped in the list; anything said without a day belongs to it
function parse(text,t,min=0,base='',day1=''){const L=[];for(const p of norm(text).split(/[。\n]+|、?(?:それから|それと|あとは?、|そして、?)/)){const q=p.replace(/^[、 ]+|[、 ]+$/g,'');if(!q)continue;if(L.length&&/^(?:場所は|\d+(?:分|時間|日)前に?(?:通知|知らせ|お知らせ|教え|リマインド))/.test(q))L[L.length-1]+='、'+q;else L.push(q)}
 const R=[];for(const q of L){const b0=R.at(-1)?.said?R.at(-1).d0:'',o=one(q,t,min,b0||base,b0||day1);if(b0&&!o.said&&o.s!==null)o.said=true;if(!o.title&&R.length){const b=R.at(-1);if(o.s===null&&!o.d0)continue}R.push(o)}return R}
window.SAY={parse};
}
