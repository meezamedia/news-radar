'use strict';
/* النسخة المستقلة: الأخبار من news.json، واختياراتك وتصميماتك محفوظة على الجهاز نفسه */
const Cloud=(()=>{
const MAP={'أ':'ا','إ':'ا','آ':'ا','ٱ':'ا','ى':'ي','ة':'ه','ؤ':'و','ئ':'ي'},MARKS=/[\u0610-\u061a\u064b-\u065f\u0670\u0640\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g;
const norm=s=>(s||'').replace(MARKS,'').toLowerCase().replace(/[أإآٱىةؤئ]/g,c=>MAP[c]).replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632);
const W='[\\p{L}\\p{N}_]';
function matcher(words){const l=words.map(w=>{const n=norm(w).replace(/\s+/g,' ').trim();if(!n)return;const core=n.startsWith('ال')&&n.length>4?n.slice(2):n;
 return[w,new RegExp(`(?<!${W})[وف]?(?:ال|بال|كال|لل|[بلك])?${core.split(' ').map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('\\s+')}(?!${W})`,'u')]}).filter(Boolean);return t=>{const n=norm(t);return l.filter(([,r])=>r.test(n)).map(([w])=>w)}}
let data=null,at=0;
const read=(k,d)=>{try{return JSON.parse(localStorage['radar.'+page+'.'+k])??d}catch{return d}};
const write=(k,v)=>{try{localStorage['radar.'+page+'.'+k]=JSON.stringify(v)}catch{throw Error('مساحة المتصفح مليانة أو التصفح خاص، وما قدرتش أحفظ')}};
async function news(force){if(data&&!force&&Date.now()-at<120000)return data;let r;try{r=await fetch('news.json?t='+Math.floor(Date.now()/60000),{cache:'no-store'});if(!r.ok)throw 0;data=await r.json();at=Date.now();newer(data.build)}catch{if(!data)throw Error('ما قدرتش أجيب الأخبار. اتأكد من الإنترنت')}return data}
/* لو الموبايل فاتح نسخة قديمة، نحمّل الجديدة لوحدها */
function newer(b){if(!b||!window.BUILD||b===window.BUILD)return;let tried;try{tried=sessionStorage.tried;}catch{}if(tried===b)return;if(tab!=='news'||Videos.busy)return toast('فيه تحديث جديد للأداة. هيتحمّل لما ترجع لصفحة الأخبار');try{sessionStorage.tried=b}catch{}location.replace(location.pathname+'?v='+b)}
const words=d=>({watch:read('watch',d.watch),urgent:read('urgent',d.urgent)});
/* الخبر المختار بيتحفظ كامل عشان ما يضيعش لما يخرج من آخر الأخبار */
const prune=m=>{const old=Date.now()-6048e5;for(const k in m)if(m[k].s==='rejected'&&m[k].t<old)delete m[k];return m};
async function list(q){const d=await news(),st=read('status',{}),off=new Set(read('off',[])),w=words(d),mw=matcher(w.watch),mu=matcher(w.urgent),want=q.get('status')||'new',text=norm(q.get('q')).trim();
 let rows=(want==='selected'||want==='published')?Object.values(st).filter(x=>x.s===want&&x.story).map(x=>({...x.story,...(d.items.find(i=>i.id===x.story.id)||{}),status:want})):d.items.filter(i=>(st[i.id]?.s||'new')===want).map(i=>({...i,status:want}));
 if(want==='new')rows=rows.map(i=>({...i,sources:i.sources.filter(s=>!off.has(s.source))})).filter(i=>i.sources.length);
 rows.sort((a,b)=>b.ts-a.ts);const counts={},items=[],alerts=[];
 for(const r of rows){r.watch=mw(r.title);r.urgent=mu(r.title);if(r.urgent.length&&r.fresh&&want==='new')alerts.push({id:r.id,title:r.title,source:r.sources[0].source});
  if(text&&!norm([r.title,r.trend||'',...r.sources.map(s=>s.source)].join(' ')).includes(text))continue;if(q.get('multi')==='1'&&(r.outlets||1)<2)continue;if(q.get('only')==='watch'&&!r.watch.length&&!r.urgent.length)continue;
  counts['']=(counts['']||0)+1;r.sections.forEach(s=>counts[s]=(counts[s]||0)+1);if(q.get('section')&&!r.sections.includes(q.get('section')))continue;items.push(r)}
 if(q.get('section')==='ترندات مصر')items.sort((a,b)=>(b.hits||0)-(a.hits||0)||(b.outlets||1)-(a.outlets||1)||b.ts-a.ts);
 return{items:items.slice(0,300),total:items.length,counts,alerts:alerts.slice(0,20),busy:false,last:d.at,bad:d.sources.filter(s=>s.health&&!s.health.ok&&!off.has(s.name)).length}}
async function api(p,b){const u=new URL(p,'http://x/'),k=u.pathname.slice(1),q=u.searchParams;
 if(k==='news')return list(q);
 if(k==='settings'){const d=await news(),off=new Set(read('off',[]));return{...words(d),minutes:20,sections:d.sections,sources:d.sources.map(s=>({...s,on:!off.has(s.name)}))}}
 if(k==='draft'){const m=read('drafts',{});if(!b)return m[q.get('id')]||{};const{id,done,...v}=b;m[id]={...v,done:!!done||!!m[id]?.done,t:Date.now()};const ks=Object.keys(m).sort((x,y)=>m[y].t-m[x].t);ks.slice(150).forEach(x=>delete m[x]);write('drafts',m);return{ok:1}}
 if(k==='status'){const m=prune(read('status',{}));if(b.status==='new')delete m[b.id];else{const s=(await news()).items.find(i=>i.id===b.id)||m[b.id]?.story;m[b.id]={s:b.status,t:Date.now(),...(b.status!=='rejected'&&s?{story:{id:s.id,title:s.title,link:s.link,ts:s.ts,dated:s.dated,sections:s.sections,trend:s.trend,hits:s.hits,buzz:s.buzz,outlets:s.outlets,sources:s.sources}}:{})}}write('status',m);return{ok:1}}
 if(k==='scan'){await news(true);return{ok:1}}
 if(k==='words'){const f=t=>[...new Set(t.split(/[\n,،]/).map(x=>x.trim()).filter(Boolean))].slice(0,200);write('watch',f(b.watch));write('urgent',f(b.urgent));return{ok:1}}
 if(k==='source/toggle'){const s=new Set(read('off',[]));b.on?s.delete(b.name):s.add(b.name);write('off',[...s]);return{ok:1}}
 throw Error('الحاجة دي مش متاحة في النسخة دي')}
function csv(){const m=read('status',{}),dr=read('drafts',{}),c=v=>{v=String(v??'');if(/^[=+\-@\t\r]/.test(v))v="'"+v;return/[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v},rows=[['التاريخ','القسم','العنوان','المصادر','عدد المصادر','الرابط','حالة التحقق','الكابشن','حالة التصميم','ميعاد النشر','الحالة','التفاعل بعد 24 ساعة']];
 for(const[st,n]of[['selected','هننشره'],['published','اتنشر']])Object.values(m).filter(x=>x.s===st&&x.story).sort((a,b)=>b.story.ts-a.story.ts).forEach(({story:s})=>rows.push([new Date(s.ts*1000).toLocaleString('sv-SE').slice(0,16),s.sections[0],s.title,s.sources.map(x=>x.source).join('، '),s.sources.length,s.link,'',dr[s.id]?.caption||'',dr[s.id]?.done?'جاهز':'','',n,'']));
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(c).join(',')).join('\r\n')],{type:'text/csv'}));a.download=page+'-news.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000)}
document.querySelector('#csv').addEventListener('click',e=>{e.preventDefault();csv()});
document.querySelector('#add').hidden=true;document.querySelector('#wf [name=minutes]').closest('label').hidden=true;
document.head.append(Object.assign(document.createElement('style'),{textContent:'#srcs .acts button:nth-child(2){display:none}'}));
return{api}})();
