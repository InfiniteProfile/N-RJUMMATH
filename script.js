'use strict';
const $=s=>document.querySelector(s),app=$('#app');
/* ---------- Exact profile identifiers ----------
   IDs are decimal strings on the wire and BigInts internally. No profile ID
   is ever converted to Number, parseInt, or parseFloat.
*/
const BASE=10n**17n,MUL=982451653n,ID_WIDTH=BASE.toString().length;
// Current public profile IDs are simple, stable, one-based decimal numbers:
// profile index 0 is shown as Profile ID: 1, index 1 as Profile ID: 2, etc.
// BigInt keeps this exact for profile indexes much larger than Number can hold.
const idOf=n=>(BigInt(n)+1n).toString();
function decodeProfileId(value){
 const s=String(value);
 if(!/^\d+$/.test(s))return null;
 try{
  const v=BigInt(s);
  return v===0n?0n:v-1n; // zero remains a compatibility alias for profile #1.
 }catch{return null}
}
// Previous releases encoded ordinary IDs as BASE + index * MUL. Keep a
// separate decoder solely for old copied links and old custom-ID aliases.
const legacyEncodedIdOf=n=>(BASE+BigInt(n)*MUL).toString();
function decodeLegacyEncodedProfileId(value){
 const s=String(value);
 if(!/^\d+$/.test(s))return null;
 try{
  const v=BigInt(s),delta=v-BASE;
  if(delta<0n||delta%MUL!==0n)return null;
  const n=delta/MUL;
  return legacyEncodedIdOf(n)===s?n:null;
 }catch{return null}
}
const nOf=s=>decodeLegacyEncodedProfileId(s)??decodeProfileId(s)??-1n;
function numericSearchToken(raw){
 const s=String(raw).normalize('NFKC').trim();
 if(/^\d+$/.test(s))return s;
 // Accept the exact label printed on profile cards as well as common variants:
 // "Profile ID:1", "Profile ID: 1", "Profile ID #1", "profile 1", "id:1".
 const prefixed=s.match(/^(?:(?:profile\s+)?id|profile|user)\s*[:#]?\s*(?:#\s*)?(\d+)$/i);
 if(prefixed)return prefixed[1];
 const hash=s.match(/^#\s*(\d+)$/);
 return hash?hash[1]:null;
}
function numericQueryIndex(s){
 s=String(s).trim();
 const byId=decodeProfileId(s);
 if(byId!==null)return byId; // Exact permanent ID always wins.
 if(!/^\d+$/.test(s))return null;
 // Human-friendly ordinal search: 1 opens profile #1, 2 opens #2, etc.
 // Zero is retained as an alias for the first profile. BigInt preserves all digits.
 try{const value=BigInt(s);return value===0n?0n:value-1n}catch{return null}
}
const seedOf=(...parts)=>{let h=2166136261;for(const ch of parts.join('|')){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
const esc=s=>String(s).replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]));
const normSearch=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f\u064B-\u065F\u0670]/g,'').toLocaleLowerCase().trim().replace(/\s+/g,' ');
function parseBase36BigInt(s){
 if(!/^[0-9a-z]+$/i.test(s))return null;
 let out=0n;
 for(const c of s.toLowerCase()){
  const code=c.charCodeAt(0),v=code>=48&&code<=57?code-48:code-87;
  if(v<0||v>=36)return null;
  out=out*36n+BigInt(v);
 }
 return out;
}
const R=s=>{let a=s>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const pk=(r,a)=>a[Math.floor(r()*a.length)],ri=(r,a,b)=>a+Math.floor(r()*(b-a+1));
const sp=a=>a.split(';').map(x=>x.split('|'));
const CU=[
{m:'Abdullah,Yusuf,Omar,Khalid,Hamza,Salman,Faisal,Idris',f:'Maryam,Aisha,Layla,Noor,Hana,Salma,Reem,Zainab',s:'Al-Harbi,Al-Qahtani,Al-Zahrani,Al-Ghamdi,Al-Shehri,Haddad,Mansour',co:[['Saudi Arabia|السعودية','Riyadh|الرياض;Jeddah|جدة'],['Egypt|مصر','Cairo|القاهرة;Alexandria|الإسكندرية'],['Morocco|المغرب','Fez|فاس;Marrakesh|مراكش'],['UAE|الإمارات','Dubai|دبي;Abu Dhabi|أبوظبي']]},
{m:'Emre,Mehmet,Burak,Kerem,Yusuf,Mustafa',f:'Elif,Zeynep,Ayşe,Meryem,Esra,Hatice',s:'Yılmaz,Demir,Kaya,Çelik,Aydın',co:[['Türkiye|تركيا','Istanbul|إسطنبول;Konya|قونية']]},
{m:'Rahim,Tariq,Imran,Farhan,Sakib,Anis',f:'Fatima,Nusrat,Sadia,Ayesha,Tasnim,Rukhsana',s:'Rahman,Hossain,Khan,Chowdhury,Siddiqui,Ahmed',co:[['Bangladesh|بنغلاديش','Dhaka|داكا;Sylhet|سيلهت'],['Pakistan|باكستان','Lahore|لاهور;Karachi|كراتشي']]},
{m:'Ahmad,Irfan,Hakim,Syafiq,Fikri,Zaki',f:'Aisyah,Siti,Aminah,Farah,Nadia,Husna',s:'Hidayat,Ismail,Rahim,Abdullah,Saputra',co:[['Malaysia|ماليزيا','Kuala Lumpur|كوالالمبور;Penang|بينانغ'],['Indonesia|إندونيسيا','Jakarta|جاكرتا;Bandung|باندونغ']]},
{m:'Mamadou,Ibrahim,Abdi,Usman,Cheikh,Bilal',f:'Fatou,Amina,Halima,Khadija,Aissatou,Sumaya',s:'Diallo,Ndiaye,Bello,Warsame,Sow,Camara',co:[['Senegal|السنغال','Dakar|داكار;Touba|طوبى'],['Nigeria|نيجيريا','Kano|كانو;Abuja|أبوجا'],['Somalia|الصومال','Mogadishu|مقديشو;Hargeisa|هرجيسا']]}];
/* Every configured first-name + family-name pairing is assigned one stable
   profile index in the first cycle. A seeded shuffle keeps the feed varied,
   while the finite catalog makes exact/partial name search exhaustive.
*/
const IDENTITY_CYCLE=[];
CU.forEach((culture,ci)=>{
 let localSlot=0;
 for(const g of ['m','f']){
  for(const fn of culture[g].split(',')){
   for(const sn of culture.s.split(',')){
    const handle=(fn+'.'+sn).normalize('NFD').replace(/[^A-Za-z.]/g,'').toLowerCase();
    IDENTITY_CYCLE.push({ci,g,fn,sn,handle,localSlot:localSlot++});
   }
  }
 }
});
const identityShuffle=R(0x4e55524a);
for(let i=IDENTITY_CYCLE.length-1;i>0;i--){
 const j=Math.floor(identityShuffle()*(i+1));
 [IDENTITY_CYCLE[i],IDENTITY_CYCLE[j]]=[IDENTITY_CYCLE[j],IDENTITY_CYCLE[i]];
}
IDENTITY_CYCLE.forEach((identity,slot)=>identity.slot=BigInt(slot));
const IDENTITY_COUNT=BigInt(IDENTITY_CYCLE.length);

const PR=sp('Physician|طبيب;Architect|مهندس معماري;Teacher|معلم;Photographer|مصور;Chef|طاهٍ;Software Engineer|مهندس برمجيات;Calligrapher|خطاط;Pharmacist|صيدلاني;Travel Writer|كاتب رحلات;Gardener|بستاني;Journalist|صحفي;Carpenter|نجار;Librarian|أمين مكتبة;Graphic Designer|مصمم جرافيك');
const IN=sp('calligraphy|الخط العربي;hiking|المشي في الطبيعة;reading|القراءة;gardening|البستنة;coffee|القهوة;astronomy|الفلك;cooking|الطبخ;poetry|الشعر;architecture|العمارة;travel|السفر;tea|الشاي;volunteering|العمل التطوعي');
const BIO=[['{p} from {c}. Lover of {a} and {b}.','{p} من {c}. أحب {a} و{b}.'],['Quiet mornings, {a}, and long walks in {c}.','صباحات هادئة، و{a}، ومشاوير طويلة في {c}.'],['{p} by day, {a} enthusiast by night. {c}.','{p} نهارًا، ومحب لـ{a} ليلًا. {c}.'],['Collecting small joys: {a}, {b}. Based in {c}.','أجمع الأفراح الصغيرة: {a}، {b}. من {c}.']];
const CAP=sp('Morning light and a quiet heart.|ضوء الصباح وقلب هادئ.;Found a peaceful corner today.|وجدت اليوم ركنًا هادئًا.;Grateful for simple things.|ممتن للأشياء البسيطة.;Golden hour never gets old.|الساعة الذهبية لا تُمل.;A walk to clear the mind.|مشوار لصفاء الذهن.;Weekend plans: slow and calm.|خطط نهاية الأسبوع: هدوء وسكينة.;New pattern sketch, still working on it.|رسمة زخرفة جديدة، لا أزال أعمل عليها.;Tea, a window and a good book.|شاي ونافذة وكتاب جيد.;Sharing a little light from my day.|أشارك قليلًا من نور يومي.;Evening skies from the rooftop.|سماء المساء من السطح.');
const ISL=[
{ar:'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا',en:'For indeed, with hardship [will be] ease. Indeed, with hardship [will be] ease.',ref:['Quran 94:5–6','القرآن الكريم 94:5–6']},
{ar:'فَاذْكُرُونِي أَذْكُرْكُمْ',en:'So remember Me; I will remember you.',ref:['Quran 2:152','القرآن الكريم 2:152']},
{ar:'يَا أَيُّهَا الَّذِينَ آمَنُوا إِذَا نُودِيَ لِلصَّلَاةِ مِن يَوْمِ الْجُمُعَةِ فَاسْعَوْا إِلَىٰ ذِكْرِ اللَّهِ وَذَرُوا الْبَيْعَ',en:'O you who have believed, when the call is made for prayer on the day of Jumu\u2019ah, then proceed to the remembrance of Allah and leave trade.',ref:['Quran 62:9','القرآن الكريم 62:9']},
{ar:'خَيْرُ يَوْمٍ طَلَعَتْ عَلَيْهِ الشَّمْسُ يَوْمُ الْجُمُعَةِ',en:'The best day on which the sun has risen is Friday.',ref:['Sahih Muslim 854','صحيح مسلم 854']}];
const T={en:{tag:'ONE UNIVERSE · INFINITE PROFILES · ENDLESS LIGHT',search:'Search Profile ID:1, username, name, country, profession',jummah:'Jummah',profiles:'Profiles',pq:'Search all profiles, endlessly…',end:'Searching the generated universe…',photos:'Photos',videos:'Videos',audio:'Audio',timeline:'Timeline',none:'No match',jm:'Jummah Mubarak',age:'Age',id:'Profile ID',voice:'Voice note',nf:'Profile not found',posts:'posts',fri:'May your Friday be filled with light and peace.',loc:'Check your local mosque for Jummah prayer time.',note:'All profiles, posts and media are fictional and generated locally. Visuals are CSS artwork; video and audio playback is simulated.'},
ar:{tag:'كون واحد. ملفات لا نهائية. نور لا ينقطع.',search:'ابحث بالمعرّف أو اسم المستخدم أو الاسم أو البلد',jummah:'الجمعة',profiles:'الملفات',pq:'ابحث في جميع الملفات بلا نهاية…',end:'جارٍ البحث في عالم الملفات…',photos:'الصور',videos:'الفيديو',audio:'الصوت',timeline:'المنشورات',none:'لا نتائج',jm:'جمعة مباركة',age:'العمر',id:'معرّف الملف',voice:'رسالة صوتية',nf:'الملف غير موجود',posts:'منشور',fri:'جمعة مباركة مليئة بالنور والسلام.',loc:'راجع مسجدك المحلي لمعرفة وقت صلاة الجمعة.',note:'جميع الملفات والمنشورات والوسائط خيالية ومولَّدة محليًا. المرئيات رسومات CSS، وتشغيل الفيديو والصوت محاكاة.'}};
let L=localStorage.getItem('nurjummath-language')||'en';const li=()=>L==='ar'?1:0,t=k=>T[L][k],b=p=>p[li()];
/* ---------- profiles & posts ---------- */
const cache=new Map();
function prof(n){
 n=BigInt(n);
 let p=cache.get(n);if(p)return p;
 // Every profile's searchable identity fields repeat through a finite, fully
 // enumerated catalogue. The numeric ID and username remain unique forever.
 const template=n%IDENTITY_COUNT;
 const identity=IDENTITY_CYCLE[Number(template)],cu=CU[identity.ci];
 const r=R(seedOf(template,17));
 const g=identity.g,fn=identity.fn,sn=identity.sn;
 const co=cu.co[identity.localSlot%cu.co.length];
 const cities=sp(co[1]);
 const city=cities[Math.floor(identity.localSlot/cu.co.length)%cities.length];
 const pr=PR[identity.localSlot%PR.length];
 const i1=IN[identity.localSlot%IN.length];
 const i2=IN[(identity.localSlot+1)%IN.length];
 const un=identity.handle+'.'+n.toString(36);
 p={n,id:idOf(n),g,fn,name:fn+' '+sn,un,co:sp(co[0])[0],city,pr,i:[i1,i2],age:ri(r,19,58),bio:Math.floor(r()*BIO.length),
 h:g==='m'?ri(r,150,185):ri(r,160,200),h2:g==='m'?ri(r,172,190):ri(r,36,48),cs:Math.floor(r()*6),ch:ri(r,150,200),cx:ri(r,20,70)};
 if(cache.size>20000)cache.clear();cache.set(n,p);return p}
/* Each profile timeline is a deterministic community stream, not a copy of
   the owner's own posts. The owner appears among many generated actors;
   every other actor gets a distinct, stable profile index. */
function profileTimelineActor(owner,sequence){
 const seq=BigInt(sequence),roll=seedOf(owner.n,seq,'profile-timeline-author');
 if(roll%5===0||seq%9n===0n)return owner;
 const actorIndex=(owner.n+1n)*10n**18n+seq*10000000000n+BigInt(roll%4000000000);
 return prof(actorIndex);
}
function profileTimelineItem(owner,sequence){
 const seq=BigInt(sequence),actor=profileTimelineActor(owner,seq);
 const postKey=Number(BigInt(seedOf(owner.n,seq,'profile-timeline-post'))%899999n);
 return card(actor.n,postKey,actor);
}
/* Compatibility resolver for usernames created by the previous
   generator release. That version chose a seeded random identity per numeric index.
   Search can still resolve those exact old handles without changing the new
   deterministic profile catalogue. */
const legacyCache=new Map();
function legacyProf(index){
 index=BigInt(index);
 if(index<0n||index>BigInt(Number.MAX_SAFE_INTEGER))return null;
 let p=legacyCache.get(index);if(p)return p;
 const n=Number(index),r=R(n*2654435761+17),cu=pk(r,CU),g=r()<.5?'m':'f';
 const fn=pk(r,cu[g].split(',')),sn=pk(r,cu.s.split(',')),co=pk(r,cu.co),city=pk(r,sp(co[1])),pr=pk(r,PR);
 const i1=pk(r,IN);let i2=pk(r,IN);if(i2===i1)i2=IN[(IN.indexOf(i1)+1)%IN.length];
 const un=(fn+'.'+sn).normalize('NFD').replace(/[^A-Za-z.]/g,'').toLowerCase()+'.'+index.toString(36);
 p={n:index,id:idOf(index),g,fn,name:fn+' '+sn,un,co:sp(co[0])[0],city,pr,i:[i1,i2],age:ri(r,19,58),bio:Math.floor(r()*BIO.length),
  h:g==='m'?ri(r,150,185):ri(r,160,200),h2:g==='m'?ri(r,172,190):ri(r,36,48),cs:Math.floor(r()*6),ch:ri(r,150,200),cx:ri(r,20,70),legacy:true};
 if(legacyCache.size>10000)legacyCache.clear();legacyCache.set(index,p);return p;
}
const T0=Math.floor(Date.now()/864e5)*864e5;
function post(n,k){const r=R(seedOf(n,k,3)),F=k>=900000;
const ty=F?'islamic':pk(r,['p1','p1','pN','v1','vN','pt','pt','vt','au','tx','tx','pv','mx','islamic']);
const o={n,k,t:ty,cap:Math.floor(r()*CAP.length),m:[]};
const mi=kd=>({kd,s:Math.floor(r()*6),h:ri(r,150,200),x:ri(r,20,70),d:ri(r,20,280)});
const c=(a,kd)=>{for(let i=0;i<a;i++)o.m.push(mi(kd))};
if(ty==='p1'||ty==='pt')c(1,'i');else if(ty==='pN')c(ri(r,2,3),'i');else if(ty==='v1'||ty==='vt')c(1,'v');else if(ty==='vN')c(2,'v');
else if(ty==='pv'){c(1,'i');c(1,'v')}else if(ty==='mx'){c(2,'i');c(1,'v')}else if(ty==='au')o.au=mi('a');else if(ty==='islamic'){o.vs=Math.floor(r()*ISL.length);c(1,'i');o.m[0].s=r()<.5?0:2}
o.bars=Array.from({length:30},()=>ri(r,15,100));
o.l=Math.floor(r()**3*5000);o.c=Math.floor(o.l*r()*.1);o.sh=Math.floor(o.l*r()*.04);
o.ts=T0-Math.floor(r()*400*864e5)-(F?0:Number(BigInt(k)%1000000n)*36e5);return o}
/* ---------- rendering ---------- */
const dur=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const av=(p,sz)=>`<span class="av ${p.g}" style="--h:${p.h};--h2:${p.h2};--sz:${sz||46}px"><b>${p.fn[0].toUpperCase()}</b></span>`;
const art=(m,c)=>`<div class="art s${m.s} ${c||''}" style="--h:${m.h};--x:${m.x}%"></div>`;
const wave=(q,m)=>`<div class="au" style="--d:${m.d}s" data-a="pl"><button>▶</button><div class="wv">${q.bars.map((h,i)=>`<i style="--b:${h}%;--dl:${(i%7)*.1}s"></i>`).join('')}</div><span>${dur(m.d)}</span><div class="pg"></div></div>`;
function card(n,k,profileOverride){const p=profileOverride||prof(n),q=post(n,k),dt=new Date(q.ts).toLocaleDateString(L==='ar'?'ar':'en',{year:'numeric',month:'short',day:'numeric'});
let body='';
if(q.t==='islamic'){const v=ISL[q.vs];body=`<blockquote class="vs" dir="rtl" lang="ar">${v.ar}</blockquote>${L==='ar'?'':`<p class="txt" style="text-align:center">${v.en}</p>`}<cite>${b(v.ref)}</cite>`}
else if(q.t!=='pN'&&q.t!=='vN')body=`<p class="txt">${b(CAP[q.cap])}</p>`;
if(q.au)body+=wave(q,q.au);
if(q.m.length)body+=`<div class="mg g${q.m.length}">${q.m.map((m,i)=>`<div class="mi" data-a="vw" data-n="${n}" data-k="${k}" data-i="${i}">${art(m,m.kd==='v'?'vid':'')}${m.kd==='v'?`<span class="pb">▶ ${dur(m.d)}</span>`:''}</div>`).join('')}</div>`;
return`<article class="card"><a class="ph" href="#/p/${p.id}">${av(p)}<span><b>${esc(p.name)}</b><small>@${esc(p.un)} · ${b(p.co)} · ${dt}</small></span></a>${body}<div class="acts"><span>♡ ${q.l}</span><span>✎ ${q.c}</span><span>↗ ${q.sh}</span></div></article>`}
/* infinite list with bounded DOM */
let stop=()=>{};
function infinite(feed,sen,mk,step,spacer){
 let i=0n,dead=false,busy=false,io=null;
 const go=()=>{
  if(dead||busy)return; busy=true;
  let h='';
  for(let j=0;j<step;j++){const x=mk(i++);if(x===null){dead=true;break}h+=x}
  if(h)feed.insertAdjacentHTML('beforeend',h);
  if(spacer&&feed.children.length>150){
   const nodes=[...feed.children],cut=nodes.slice(0,40);
   const first=cut[0].getBoundingClientRect().top;
   const last=cut[cut.length-1].getBoundingClientRect().bottom;
   spacer.style.height=(parseFloat(spacer.style.height)||0)+(last-first)+'px';
   cut.forEach(el=>el.remove());
  }
  if(i%300n<BigInt(step))pre(Number((i/300n)*300n%9000000000000000n));
  busy=false;
  if(!dead && sen.getBoundingClientRect().top<innerHeight+1600) requestAnimationFrame(go);
 };
 if('IntersectionObserver' in window){
  io=new IntersectionObserver(entries=>{if(entries.some(x=>x.isIntersecting))go()},{rootMargin:'1600px'});
  io.observe(sen);
 }else{
  const onScroll=()=>{if(sen.getBoundingClientRect().top<innerHeight+1600)go()};
  addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',onScroll);
  const oldStop=()=>{removeEventListener('scroll',onScroll);removeEventListener('resize',onScroll)};
  io={disconnect:oldStop};
 }
 go();
 return{stop:()=>{dead=true;io&&io.disconnect()},add:h=>feed.insertAdjacentHTML('afterbegin',h)};
}
/* ---------- local cache (IndexedDB) ---------- */
const DB=new Promise(res=>{try{const q=indexedDB.open('nurjummath',1);q.onupgradeneeded=()=>q.result.createObjectStore('p');q.onsuccess=()=>res(q.result);q.onerror=()=>res(null)}catch(e){res(null)}});
const idb=async(m,k,v)=>{const d=await DB;if(!d)return;return new Promise(r=>{try{const s=d.transaction('p',m==='get'?'readonly':'readwrite').objectStore('p'),q=m==='get'?s.get(k):s.put(v,k);q.onsuccess=()=>r(q.result);q.onerror=()=>r()}catch(e){r()}})};
let pre0=-1;function pre(i){const bt=Math.floor(i/300)+1;if(bt<=pre0)return;pre0=bt;(window.requestIdleCallback||setTimeout)(()=>{const a=[];for(let n=bt*300;n<bt*300+300;n++)a.push(prof(n));idb('put','batch'+bt,a.map(x=>x.id))})}
/* ---------- views ---------- */
const jmBanner=()=>new Date().getDay()===5?`<div class="jb"><div class="ar" lang="ar" dir="rtl">جُمُعَة مُبَارَكَة</div><h2>${t('jm')}</h2><cite>${t('fri')}</cite></div>`:'';
function homeFeedItem(i){
 // Each eight-item block contains six generated story posts and two profile
 // discoveries, but their positions are shuffled deterministically. This
 // creates a visibly mixed infinite feed without random reload-to-reload jumps.
 const block=i/8n,slot=Number(i%8n);
 const a=BigInt(seedOf(block,'home-profile-a')%8);
 const z=(a+1n+BigInt(seedOf(block,'home-profile-b')%7))%8n;
 const first=a<z?a:z,second=a<z?z:a;
 if(BigInt(slot)===first||BigInt(slot)===second){
  const ordinal=block*2n+(BigInt(slot)===first?1n:2n);
  return `<div class="stream-kicker">✦ PROFILE DISCOVERY</div>${profCard(prof(ordinal-1n))}`;
 }
 const actorIndex=10n**20n+i*10000000000n+BigInt(seedOf(i,'home-actor'));
 const actor=prof(actorIndex),kindRoll=R(seedOf(i,'home-post-type'));
 const kind=kindRoll()<.18?900000+Math.floor(kindRoll()*7):Math.floor(kindRoll()*30);
 return card(actor.n,kind,actor);
}
function feedView(){app.className='';app.innerHTML=`${jmBanner()}<div class="hero">${t('tag')}</div><div class="feed-intro">A living stream of people, moments and stories — generated endlessly.</div><div id="sp"></div><div id="fd"></div><div id="sn" style="height:4px"></div>`;
const f=infinite($('#fd'),$('#sn'),homeFeedItem,12,$('#sp'));stop=f.stop;
}
const bioOf=p=>b(BIO[p.bio]).replace('{p}',b(p.pr)).replace(/\{c\}/g,b(p.city)+', '+b(p.co)).replace('{a}',b(p.i[0])).replace('{b}',b(p.i[1]));
const profileHref=p=>`#/p/${p.id}${p.customQuery?`?q=${encodeURIComponent(p.customQuery)}`:p.legacy?'?legacy=1':''}`;
const profCard=p=>`<a class="card pc" href="${profileHref(p)}">${av(p,56)}<span><b>${esc(p.name)}</b><small>@${esc(p.un)} · ${b(p.pr)} · ${b(p.city)}, ${b(p.co)}</small><small class="pid">${t('id')}: ${esc(p.id)}</small><em>${bioOf(p)}</em></span></a>`;

/* Deterministic catch-all profiles make every non-empty search useful.
   The search phrase is hashed into a stable, very large BigInt index, then
   carried in the profile URL so refreshes and shared links recreate the same
   visible name without a server or local storage dependency. */
const CUSTOM_OFFSET=10n**100n;
const HASH_MASK=(1n<<128n)-1n;
function customIndexFor(value){
 // Store the normalized search phrase reversibly in the username's base-36
 // suffix. This makes custom usernames resolvable without a lookup database.
 return CUSTOM_OFFSET+BigInt('0x'+utf8Hex(canonicalCustomQuery(value)));
}
function legacyCustomIndexFor(value){
 // Exact one-way hash used by the previous releases, retained only to map old IDs.
 const input=usernameSlug(value);
 let h=0x6c62272e07bb014262b821756295c58dn;
 for(const ch of input){h^=BigInt(ch.codePointAt(0));h=(h*0x1000000000000000000013Bn)&HASH_MASK}
 return CUSTOM_OFFSET+h;
}
function usernameSlug(value){
 return String(value).normalize('NFKC').toLocaleLowerCase()
  .replace(/^@/,'').trim().replace(/\s+/g,'-')
  .replace(/[^\p{L}\p{N}._-]+/gu,'').replace(/-+/g,'-').replace(/^[-._]+|[-._]+$/g,'')||'profile';
}
// Custom-search IDs are reversible numeric IDs. They use a different
// remainder modulo MUL from ordinary sequence IDs, so both namespaces can
// be decoded exactly without localStorage or a server-side lookup table.
const CUSTOM_ID_BASE=BASE+1n+MUL*(10n**90n);
function canonicalCustomQuery(value){
 return String(value).normalize('NFKC').replace(/^@/,'').trim().replace(/\s+/g,' ');
}
function utf8Hex(value){
 const bytes=new TextEncoder().encode(value);
 return 'a1'+Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
}
function utf8FromHex(hex){
 if(!/^a1(?:[0-9a-f]{2})*$/i.test(hex))return null;
 const raw=hex.slice(2),bytes=new Uint8Array(raw.length/2);
 for(let i=0;i<bytes.length;i++)bytes[i]=parseInt(raw.slice(i*2,i*2+2),16);
 try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{return null}
}
function customIdFor(value){
 const canonical=canonicalCustomQuery(value);
 if(!canonical)return null;
 return (CUSTOM_ID_BASE+BigInt('0x'+utf8Hex(canonical))*MUL).toString();
}
function decodeCustomProfileId(value){
 const s=String(value);
 if(!/^\d+$/.test(s))return null;
 try{
  const v=BigInt(s),delta=v-CUSTOM_ID_BASE;
  if(delta<0n||delta%MUL!==0n)return null;
  const query=utf8FromHex((delta/MUL).toString(16));
  if(query===null||!query||canonicalCustomQuery(query)!==query)return null;
  return customIdFor(query)===s?query:null;
 }catch{return null}
}
function decodeCustomIndex(index){
 try{
  const n=BigInt(index),delta=n-CUSTOM_OFFSET;
  if(delta<=0n)return null;
  const query=utf8FromHex(delta.toString(16));
  return query&&canonicalCustomQuery(query)===query?query:null;
 }catch{return null}
}
function displaySearchName(value){
 const clean=String(value).trim().replace(/^@/,'').replace(/\s+/g,' ');
 if(!clean)return 'New Profile';
 return clean.replace(/(^|[\s-])(\p{L})/gu,(all,space,letter)=>space+letter.toLocaleUpperCase());
}
const legacyCustomAliasMemory=new Map();
// One published regression example from the earlier release is retained as a
// built-in migration alias, so the user's already-copied Alpha ID still works.
const REPORTED_LEGACY_CUSTOM_IDS=new Map([[legacyEncodedIdOf(legacyCustomIndexFor('alpha')),'alpha']]);
function rememberLegacyCustomAlias(query){
 const oldId=legacyEncodedIdOf(legacyCustomIndexFor(query)),key='nurjummath-custom-id-alias:'+oldId,value=canonicalCustomQuery(query);
 legacyCustomAliasMemory.set(oldId,value);
 try{localStorage.setItem(key,value)}catch{}
}
function readLegacyCustomAlias(id){
 const key=String(id);
 if(REPORTED_LEGACY_CUSTOM_IDS.has(key))return REPORTED_LEGACY_CUSTOM_IDS.get(key);
 if(legacyCustomAliasMemory.has(key))return legacyCustomAliasMemory.get(key);
 try{return localStorage.getItem('nurjummath-custom-id-alias:'+key)}catch{return null}
}
function customProfileFromQuery(value){
 const clean=String(value).normalize('NFKC').trim().replace(/^@/,'').trim().replace(/\s+/g,' ');
 const n=customIndexFor(clean),base=prof(n),slug=usernameSlug(clean),id=customIdFor(clean);
 rememberLegacyCustomAlias(clean);
 return {...base,n,id,fn:displaySearchName(clean).split(/\s+/)[0]||'New',
  name:displaySearchName(clean),un:slug+'.'+n.toString(36),customQuery:clean,custom:true};
}
function searchProfiles(raw,limit=8){
 const original=String(raw??'').trim();
 if(!original)return [];
 const query=normSearch(original.replace(/^@/,''));
 if(!query)return [customProfileFromQuery(original)];

 // A permanent numeric ID is exact. Short numbers and #/profile/id prefixes
 // resolve as 1-based profile ordinals; BigInt keeps arbitrarily long values exact.
 const numericToken=numericSearchToken(original);
 if(numericToken!==null){
  const customQuery=decodeCustomProfileId(numericToken);
  if(customQuery!==null)return [customProfileFromQuery(customQuery)];
  const legacyIndex=decodeLegacyEncodedProfileId(numericToken);
  if(legacyIndex!==null&&legacyIndex>=CUSTOM_OFFSET){
   const oldQuery=readLegacyCustomAlias(numericToken);
   if(oldQuery)return [customProfileFromQuery(oldQuery)];
  }
  // Old sequence IDs are migrated to the same profile's new short public ID.
  if(legacyIndex!==null&&legacyIndex<CUSTOM_OFFSET)return [legacyProf(legacyIndex)];
  const index=numericQueryIndex(numericToken);
  return index===null?[]:[prof(index)];
 }

 // Resolve an exact generated username from its base-36 suffix. This branch
 // accepts usernames with or without @ and ignores case/diacritics.
 const usernameInput=original.replace(/^@/,'').trim();
 if(usernameInput.includes('.')){
  const dot=usernameInput.lastIndexOf('.');
  if(dot>0){
   const prefix=usernameInput.slice(0,dot),index=parseBase36BigInt(usernameInput.slice(dot+1));
   if(index!==null){
    const customName=decodeCustomIndex(index);
    if(customName!==null){
     const generated=customProfileFromQuery(customName);
     if(generated.n===index&&normSearch(generated.un)===normSearch(usernameInput))return [generated];
    }
    const candidate=prof(index);
    if(usernameSlug(candidate.un)===usernameSlug(usernameInput))return [candidate];
    const legacy=legacyProf(index);
    if(legacy&&usernameSlug(legacy.un)===usernameSlug(usernameInput))return [legacy];
    // Compatibility for custom usernames generated by the previous hashed release.
    const oldGenerated=customProfileFromQuery(prefix.replace(/-/g,' '));
    if(legacyCustomIndexFor(oldGenerated.customQuery)===index&&usernameSlug(oldGenerated.un)===usernameSlug(usernameInput))return [oldGenerated];
   }
  }
 }

 // Search the complete deterministic identity catalogue and all searchable fields.
 const exact=[],partial=[],terms=query.split(/\s+/).filter(Boolean);
 for(const identity of IDENTITY_CYCLE){
  const p=prof(identity.slot);
  const name=normSearch(identity.fn+' '+identity.sn),handle=normSearch(identity.handle);
  const fields=[name,handle,normSearch(p.un),normSearch(p.co.join(' ')),
   normSearch(p.city.join(' ')),normSearch(p.pr.join(' ')),
   ...p.i.map(value=>normSearch(value.join(' ')))];
  if(name===query||handle===query||normSearch(p.un)===query)exact.push(p);
  else if(terms.every(term=>fields.some(value=>value.includes(term))))partial.push(p);
 }
 const matches=exact.concat(partial).slice(0,limit);
 // Never return an empty result for a non-empty search: synthesize a stable
 // profile whose name/handle are derived from exactly what the visitor typed.
 return matches.length?matches:[customProfileFromQuery(original)];
}
function profilesView(q0){
 app.className='';
 app.innerHTML=`<div class="hero">${t('tag')}</div><input id="pq" class="pq" type="search" autocomplete="off" spellcheck="false" placeholder="${t('pq')}" value="${String(q0).replace(/&/g,'&amp;').replace(/\"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}"><div id="fd"></div>`;
 const input=$('#pq'),feed=$('#fd');
 let generation=0;
 const render=q=>{
  const token=++generation;
  stop();stop=()=>{};
  feed.innerHTML='';
  if(!q.trim()){
   feed.innerHTML='<div id="sp"></div><div id="directory"></div><div id="sn" style="height:4px"></div>';
   const f=infinite($('#directory'),$('#sn'),i=>profCard(prof(i)),12,$('#sp'));
   stop=f.stop;
   return;
  }
  const results=searchProfiles(q,40);
  if(token!==generation)return;
  feed.innerHTML=results.length?results.map(profCard).join(''):`<p class="hero">${t('none')}</p>`;
 };
 render(q0);
 let timer;
 input.oninput=e=>{clearTimeout(timer);timer=setTimeout(()=>render(e.target.value),100)};
}
function profView(id,customQuery='',legacy=false){
 const decodedCustom=decodeCustomProfileId(id);
 let p=null,n=nOf(id);
 if(customQuery){
  const candidate=customProfileFromQuery(customQuery);
  if(candidate.id===String(id)||(n>=CUSTOM_OFFSET&&(customIndexFor(customQuery)===n||legacyCustomIndexFor(customQuery)===n)))p={...candidate,id:String(id)};
 }
 if(!p&&decodedCustom!==null)p=customProfileFromQuery(decodedCustom);
 if(!p&&n>=0n)p=legacy?(legacyProf(n)||prof(n)):prof(n);
 if(!p){app.innerHTML=`<p class="hero">${t('nf')}</p>`;return}
 app.className='wide';const cv={s:p.cs,h:p.ch,x:p.cx};
app.innerHTML=`<div class="cv">${art(cv)}</div><section class="pf">${av(p,104)}<h1>${esc(p.name)}</h1><div>@${esc(p.un)}</div><div class="idc">${t('id')}: ${p.id}</div>
<p class="txt">${bioOf(p)}</p>
<div class="chips"><span>${b(p.co)}</span><span>${b(p.city)}</span><span>${t('age')} ${p.age}</span><span>${b(p.pr)}</span>${p.i.map(x=>`<span>${b(x)}</span>`).join('')}</div></section>
<div class="tabs">${['timeline','photos','videos','audio'].map((k,i)=>`<button data-a="tab" data-t="${k}" class="${i?'':'on'}">${t(k)}</button>`).join('')}</div><div id="pane" style="max-width:620px;margin:auto"></div>`;
const pane=$('#pane');window.tabTo=k=>{stop();document.querySelectorAll('.tabs button').forEach(e=>e.classList.toggle('on',e.dataset.t===k));
if(k==='timeline'){pane.innerHTML='<div class="timeline-meta">✦ COMMUNITY TIMELINE · MIXED AUTHORS · CONTINUES AS YOU SCROLL</div><div id="psp"></div><div id="fd"></div><div id="sn" style="height:4px"></div>';stop=infinite($('#fd'),$('#sn'),i=>profileTimelineItem(p,i),8,$('#psp')).stop;return}
let h='';for(let i=0;i<80;i++){const q=post(n,i);if(k==='audio'&&q.au)h+=`<div class="card">${wave(q,q.au)}<small>${t('voice')}</small></div>`;
else if(k!=='audio')q.m.forEach((m,j)=>{if((k==='photos')===(m.kd==='i'))h+=`<div class="mi" data-a="vw" data-n="${n}" data-k="${i}" data-i="${j}">${art(m,m.kd==='v'?'vid':'')}${m.kd==='v'?`<span class="pb">▶ ${dur(m.d)}</span>`:''}</div>`})}
pane.innerHTML=k==='audio'?h:`<div class="gal">${h}</div>`};tabTo('timeline')}
function jumView(){app.className='';app.innerHTML=`<div class="jb" style="display:block"><div class="ar" lang="ar" dir="rtl">جُمُعَة مُبَارَكَة</div><h2>${t('jm')}</h2><cite>${t('loc')}</cite></div><div class="vsec">${ISL.map(v=>`<div class="card"><blockquote class="vs" dir="rtl" lang="ar">${v.ar}</blockquote>${L==='ar'?'':`<p class="txt">${v.en}</p>`}<cite>${b(v.ref)}</cite></div>`).join('')}</div>`}
function route(){stop();stop=()=>{};$('#sr').hidden=true;const h=location.hash;scrollTo(0,0);
$('#q').placeholder=t('search');document.querySelector('[data-i=jummah]').textContent=t('jummah');document.querySelector('[data-i=profiles]').textContent=t('profiles');$('#ft').textContent=t('note');
document.documentElement.lang=L;document.documentElement.dir=L==='ar'?'rtl':'ltr';
const m=h.match(/^#\/p\/(\d+)(?:\?(.*))?$/);const pm=h.match(/^#\/profiles(?:\/(.*))?$/);if(m){let custom='',legacy=false;try{const params=new URLSearchParams(m[2]||'');custom=params.get('q')||'';legacy=params.get('legacy')==='1'}catch{}profView(m[1],custom,legacy)}else if(pm){let q='';try{q=decodeURIComponent(pm[1]||'')}catch{q=pm[1]||''}profilesView(q)}else if(h==='#/jummah')jumView();else feedView()}
/* ---------- viewer ---------- */
let V=null;function view(n,k,i){V={n,k,i};const q=post(n,k),m=q.m[i];const vd=m.kd==='v';
const w=$('#vw');w.hidden=false;w.innerHTML=`<div class="vb"><button class="vx" data-a="x">×</button><div style="position:relative" id="vs" style="--d:${m.d}s">${art(m,vd?'vid':'')}${vd?`<div class="pg" style="--d:${m.d}s;bottom:0"></div>`:''}</div><div class="vc">${q.m.length>1?'<button data-a="nv" data-d="-1">‹</button>':''}${vd?'<button data-a="pl2">▶</button>':''}${q.m.length>1?'<button data-a="nv" data-d="1">›</button>':''}</div></div>`}
/* ---------- events ---------- */
document.addEventListener('click',e=>{const a=e.target.closest('[data-a]');if(!a){if(!e.target.closest('.sb'))$('#sr').hidden=true;return}const d=a.dataset;
if(d.a==='pl'){a.classList.toggle('run')}
else if(d.a==='vw')view(BigInt(d.n),BigInt(d.k),+d.i);
else if(d.a==='x')$('#vw').hidden=true;
else if(d.a==='pl2'){const s=$('#vs');s.classList.toggle('run');a.textContent=s.classList.contains('run')?'❚❚':'▶'}
else if(d.a==='nv'){const q=post(V.n,V.k);view(V.n,V.k,(V.i+ +d.d+q.m.length)%q.m.length)}
else if(d.a==='tab')tabTo(d.t)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('#vw').hidden=true});
$('#lg').onclick=()=>{L=L==='ar'?'en':'ar';localStorage.setItem('nurjummath-language',L);route()};
/* ---------- shared, deterministic search ---------- */
let tm,searchToken=0;
function openSearch(value){
 const text=String(value||'').trim();
 if(!text)return;
 $('#sr').hidden=true;
 const numericToken=numericSearchToken(text);
 // An ordinal or permanent ID is an exact lookup, so open the profile itself
 // instead of making the visitor select a result card from the directory.
 if(numericToken!==null){
  const exact=searchProfiles(numericToken,1)[0];
  if(exact){location.hash=profileHref(exact);return;}
 }
 const results=searchProfiles(text,40);
 const normalized=normSearch(text.replace(/^@/,''));
 const exactMatches=results.filter(p=>normSearch(p.name)===normalized||normSearch(p.un)===normalized);
 // Full @handles, complete usernames, exact full names, and arbitrary new
 // phrases that create a custom profile should open directly as well.
 const isHandle=text.startsWith('@')||(/[.][0-9a-z]+$/i.test(text)&&results.length===1&&normSearch(results[0].un)===normalized);
 if(results.length===1&&(isHandle||exactMatches.length===1||results[0].custom)){
  location.hash=profileHref(results[0]);
  return;
 }
 location.hash='#/profiles/'+encodeURIComponent(text);
}
$('#q').oninput=e=>{clearTimeout(tm);tm=setTimeout(()=>search(e.target.value),70)};
$('#q').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();openSearch(e.target.value)}};
const searchButton=$('#qs');
if(searchButton)searchButton.onclick=()=>openSearch($('#q').value);
function search(value){
 const sr=$('#sr'),token=++searchToken;
 if(!value.trim()){sr.hidden=true;sr.innerHTML='';return}
 const results=searchProfiles(value,8);
 if(token!==searchToken)return;
 sr.hidden=false;
 sr.innerHTML=results.map(p=>`<a class="sx" href="${profileHref(p)}">${av(p,34)}<span>${p.name}<small>@${p.un} · ${b(p.pr)} · ${b(p.co)}</small><small class="sid">${t('id')}: ${esc(p.id)}</small></span></a>`).join('');
}
addEventListener('hashchange',route);
idb('get','batch0').then(()=>idb('put','visit',Date.now()));
for(let n=0;n<300;n++)prof(n);route();
