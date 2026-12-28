'use strict';
/* قوالب الصور: كذا صورة مرة واحدة، كل صورة لوحدها أو مجمعين في تصميم واحد */
const Frames=(()=>{
const cv=$('#fcv'),cx=cv.getContext('2d'),MAX=20,MAXC=9;
const SIZES={p:1.25,sq:1,st:16/9,orig:0};
const THEME={mashhad:{logo:'assets/logo.png',lw:250,pos:'tr',color:'black',line:['#e0143a','#e0143a'],name:'أحمر'},estefham:{logo:'assets/estefham-logo.png',lw:320,pos:'tl',color:'theme',line:['#d0000c','#8f0007'],name:'أحمر'},scene:{logo:'assets/scene-logo.png',lw:210,pos:'tr',color:'theme',line:['#ffd35a','#e59a12'],name:'دهبي'}};
const base=()=>({mode:'each',size:'p',color:THEME[page].color,thick:13,pos:THEME[page].pos,logo:100,fit:'fill',lay:0});
let o=base(),pics=[],act=0,logos={},own=null,busy=false;
const key=k=>'frames.'+page+'.'+k,img=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error('فيه صورة مش بتفتح'));i.src=u});
/* تقسيمات التصميم المجمّع: كل خانة [x,y,عرض,ارتفاع] من 1 */
const grid=(c,r)=>Array.from({length:c*r},(_,i)=>[(i%c)/c,Math.floor(i/c)/r,1/c,1/r]),rows=(...n)=>n.flatMap((k,j)=>Array.from({length:k},(_,i)=>[i/k,j/n.length,1/k,1/n.length]));
const big=(n,s)=>[[0,0,1,s],...Array.from({length:n},(_,i)=>[i/n,s,1/n,1-s])],side=(n,s)=>[[1-s,0,s,1],...Array.from({length:n},(_,i)=>[0,i/n,1-s,1/n])];
const LAY={1:[grid(1,1)],2:[grid(2,1),grid(1,2)],3:[big(2,.6),side(2,.6),grid(3,1),grid(1,3)],4:[grid(2,2),big(3,.64),side(3,.64)],5:[rows(2,3),big(4,.68),side(4,.68)],6:[grid(2,3),grid(3,2),big(5,.7)],7:[rows(2,3,2),rows(3,4)],8:[grid(2,4),rows(2,3,3),grid(4,2)],9:[grid(3,3),rows(2,3,4)]};
const multi=()=>o.mode==='all'&&pics.length>1,lays=()=>LAY[Math.min(MAXC,pics.length)]||LAY[1];
const cur=()=>multi()?pics.slice(0,MAXC):[pics[act]].filter(Boolean);
function dims(list){const r=o.size==='orig'&&!multi()&&list[0]?Math.min(2,Math.max(.5,list[0].im.height/list[0].im.width)):SIZES[o.size]||1.25;return[1080,Math.round(1080*r)]}
function cells(list,W,H){const t=o.color==='none'?0:o.thick,g=o.color==='none'?0:Math.max(6,t*.8),L=multi()?lays()[Math.min(o.lay,lays().length-1)]:LAY[1][0],iw=W-2*t,ih=H-2*t;
 /* الترتيب من اليمين للشمال */
 return L.map(([x,y,w,h])=>{x=1-x-w;const l=x>.001?g/2:0,r=x+w<.999?g/2:0,a=y>.001?g/2:0,b=y+h<.999?g/2:0;return{x:t+x*iw+l,y:t+y*ih+a,w:w*iw-l-r,h:h*ih-a-b}})}
function place(p,c,full){const m=(full?Math.min:Math.max)(c.w/p.im.width,c.h/p.im.height)*p.zoom,w=p.im.width*m,h=p.im.height*m;return{x:c.x+(c.w-w)*p.x,y:c.y+(c.h-h)*p.y,w,h}}
function soft(p){if(!p.soft){const c=document.createElement('canvas');c.width=20;c.height=Math.max(8,Math.round(20*p.im.height/p.im.width));const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(p.im,0,0,c.width,c.height);p.soft=c}return p.soft}
function paint(g,list,W,H){g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 if(o.color==='white')g.fillStyle='#fff';else if(o.color==='theme'){const q=g.createLinearGradient(0,0,W,H),l=THEME[page].line;q.addColorStop(0,l[0]);q.addColorStop(.5,l[1]);q.addColorStop(1,l[0]);g.fillStyle=q}else g.fillStyle='#000';g.fillRect(0,0,W,H);
 cells(list,W,H).forEach((c,i)=>{const p=list[i];if(!p)return;g.save();g.beginPath();g.rect(c.x,c.y,c.w,c.h);g.clip();
  if(o.fit==='full'){const s=soft(p),m=Math.max(c.w/s.width,c.h/s.height)*1.15;g.drawImage(s,c.x+(c.w-s.width*m)/2,c.y+(c.h-s.height*m)/2,s.width*m,s.height*m);g.fillStyle='rgba(0,0,0,.28)';g.fillRect(c.x,c.y,c.w,c.h)}
  const b=place(p,c,o.fit==='full');g.drawImage(p.im,b.x,b.y,b.w,b.h);g.restore()});
 if(own)g.drawImage(own,0,0,W,H);
 const l=logos[page];if(l&&o.pos!=='none'){const t=o.color==='none'?0:o.thick,m=t+16,w=THEME[page].lw*o.logo/100,h=w*l.height/l.width,x=o.pos[1]==='r'?W-m-w:m,y=o.pos[0]==='t'?m+(o.size==='st'?o.video?50:150:0):H-m-h-(o.size==='st'?o.video?300:190:0);g.save();g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=14;g.drawImage(l,x,y,w,h);g.restore()}}
function draw(){const list=cur(),[W,H]=dims(list);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
 if(!list.length){cx.fillStyle='#15121c';cx.fillRect(0,0,W,H);cx.fillStyle='#a59db5';cx.font='600 44px "Segoe UI",Tahoma,sans-serif';cx.textAlign='center';cx.direction='rtl';cx.fillText('دوس هنا واختار الصور',W/2,H/2);return}
 paint(cx,list,W,H);if(multi()&&pics.length>1){const c=cells(list,W,H)[act];if(c&&show.t){cx.strokeStyle='#b48cf5';cx.lineWidth=8;cx.strokeRect(c.x+4,c.y+4,c.w-8,c.h-8)}}}
/* تحديد الخانة المختارة بيظهر لحظة وما بيتحفظش في الصورة */
const show={t:0};function flash(){clearTimeout(show.t);show.t=setTimeout(()=>{show.t=0;draw()},1200);draw()}
async function make(list){const[W,H]=dims(list),cs=cells(list,W,H);let k=1;list.forEach((p,i)=>{const c=cs[i];if(c)k=Math.max(k,p.im.width/place(p,c,o.fit==='full').w)});k=Math.min(2,k);
 const c=document.createElement('canvas');c.width=Math.round(W*k);c.height=Math.round(H*k);const g=c.getContext('2d');g.scale(c.width/W,c.height/H);paint(g,list,W,H);const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.95));c.width=c.height=1;if(!b)throw Error('الموبايل ما قدرش يجهّز الصورة. قلل عدد الصور');return b}
function sync(){const set=(id,v)=>document.querySelectorAll(id+' button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===String(v)));if(multi()&&o.size==='orig')o.size='p';
 set('#fmode',o.mode);set('#fsize',o.size);set('#fcolor',o.color);set('#fpos',o.pos);set('#ffit',o.fit);$('#fcolor [data-v=theme]').textContent=THEME[page].name;$('#fsize [data-v=orig]').hidden=o.mode==='all';
 $('#fthick').value=o.thick;$('#flogo').value=o.logo;$('#fzoom').value=pics[act]?.zoom||1;$('#fown0').hidden=!own;$('#ftk').hidden=o.color==='none';
 const L=$('#flay');L.hidden=!multi();if(multi())L.replaceChildren(...lays().map((l,i)=>{const b=el('button',{type:'button',title:'تقسيمة '+(i+1),onclick:()=>{o.lay=i;keep();sync()}});b.setAttribute('aria-label','تقسيمة '+(i+1));b.setAttribute('aria-pressed',i===Math.min(o.lay,lays().length-1));l.forEach(([x,y,w,h])=>{const s=el('i');s.style.cssText=`left:${(1-x-w)*100}%;top:${y*100}%;width:${w*100}%;height:${h*100}%`;b.append(s)});return b}));
 $('#fth').replaceChildren(...pics.map((p,i)=>{const b=el('button',{type:'button',className:'ph',onclick:()=>{act=i;sync();if(multi())flash()}});b.style.backgroundImage=`url(${p.th})`;b.setAttribute('aria-label','صورة '+(i+1));b.setAttribute('aria-pressed',i===act);const x=el('button',{type:'button',className:'x',textContent:'×',onclick:()=>{pics.splice(i,1);act=Math.max(0,Math.min(act,pics.length-1));sync()}});x.setAttribute('aria-label','شيل صورة '+(i+1));return el('div',{},b,x)}));
 $('#ford').hidden=!(multi()&&act>0);$('#fclear').hidden=!pics.length;const n=multi()?1:pics.length;$('#fsave').textContent=n>1?`احفظ الـ${n} صور`:'احفظ التصميم';$('#fsave').disabled=!pics.length||busy;
 $('#fmsg').textContent=!pics.length?'لحد 20 صورة في المرة.':multi()?(pics.length>MAXC?`التصميم الواحد بياخد 9 صور. هستخدم أول 9 من ${pics.length}.`:'دوس على أي صورة في التصميم وحركها لحد ما تظبط.'):'دوس على أي صورة تحت عشان تراجعها وتحركها لوحدها.';
 cv.style.touchAction=pics.length?'none':'pan-y';draw()}
const keep=()=>{try{localStorage[key('set')]=JSON.stringify(o)}catch{}};
async function add(files){const l=[...files].filter(f=>f.type.startsWith('image/'));if(!l.length)return toast('اختار صور');const room=MAX-pics.length;if(l.length>room)toast(`الحد 20 صورة. هاخد ${room} بس`);busy=true;$('#fmsg').textContent='بجهّز الصور…';let bad=0;
 for(const f of l.slice(0,room)){const u=URL.createObjectURL(f);try{const i=await img(u),k=Math.min(1,2600/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(i,0,0,c.width,c.height);const t=document.createElement('canvas');t.width=t.height=120;const m=Math.max(120/c.width,120/c.height);t.getContext('2d').drawImage(c,(120-c.width*m)/2,(120-c.height*m)*.3,c.width*m,c.height*m);pics.push({im:c,th:t.toDataURL('image/jpeg',.7),x:.5,y:.35,zoom:1})}catch{bad++}finally{URL.revokeObjectURL(u)}}
 busy=false;if(bad)toast(bad+' صورة ما فتحتش');sync()}
/* ملف ZIP بسيط عشان الكمبيوتر ينزّل كل الصور مرة واحدة */
async function zip(files){const T=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?3988292384^n>>>1:n>>>1;return n>>>0}),crc=b=>{let c=~0;for(const x of b)c=T[(c^x)&255]^c>>>8;return~c>>>0},parts=[],dir=[];let off=0;
 for(const f of files){const d=new Uint8Array(await f.arrayBuffer()),n=new TextEncoder().encode(f.name),h=new DataView(new ArrayBuffer(26));h.setUint16(0,20,1);h.setUint16(8,33,1);h.setUint32(10,crc(d),1);h.setUint32(14,d.length,1);h.setUint32(18,d.length,1);h.setUint16(22,n.length,1);const e=new DataView(new ArrayBuffer(14));e.setUint32(10,off,1);parts.push(new Uint8Array([80,75,3,4]),h.buffer,n,d);dir.push(new Uint8Array([80,75,1,2,20,0]),h.buffer,e.buffer,n);off+=30+n.length+d.length}
 const s=dir.reduce((a,b)=>a+b.byteLength,0),z=new DataView(new ArrayBuffer(22));z.setUint32(0,0x06054b50,1);z.setUint16(8,files.length,1);z.setUint16(10,files.length,1);z.setUint32(12,s,1);z.setUint32(16,off,1);return new Blob([...parts,...dir,z.buffer],{type:'application/zip'})}
function down(b,name){const a=el('a',{href:URL.createObjectURL(b),download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),20000)}
async function save(){if(!pics.length||busy)return;busy=true;const B=$('#fsave');B.disabled=true;const files=[];try{const jobs=multi()?[cur()]:pics.map(p=>[p]),st=Date.now();for(let i=0;i<jobs.length;i++){B.textContent=jobs.length>1?`بجهّز ${i+1} من ${jobs.length}…`:'بجهّز…';files.push(new File([await make(jobs[i])],`${page}-${st}-${i+1}.jpg`,{type:'image/jpeg'}));await new Promise(r=>setTimeout(r))}}finally{busy=false;sync()}
 if(!(onPhone&&touch)){files.length>1?down(await zip(files),`${page}-${Date.now()}.zip`):down(files[0],files[0].name);return toast(files.length>1?'اتحمّلوا في ملف مضغوط':'اتحمّل التصميم')}
 const box=$('#fout'),urls=files.map(f=>URL.createObjectURL(f)),can=!!(navigator.canShare&&navigator.canShare({files}));$('#fimgs').replaceChildren(...urls.map(u=>el('img',{src:u,alt:'صورة جاهزة'})));$('#fshare').hidden=!can;$('#fshare').textContent=files.length>1?`احفظ أو شارك الـ${files.length} صور`:'احفظ أو شارك';box.hidden=false;
 $('#fshare').onclick=async()=>{try{await navigator.share({files})}catch(e){if(e.name!=='AbortError')toast('المشاركة ما اشتغلتش. اضغط مطوّل على كل صورة واحفظها')}};
 $('#fclose').onclick=()=>{box.hidden=true;$('#fimgs').replaceChildren();urls.forEach(u=>URL.revokeObjectURL(u))}}
for(const[id,k]of[['#fmode','mode'],['#fsize','size'],['#fcolor','color'],['#fpos','pos'],['#ffit','fit']])document.querySelectorAll(id+' button').forEach(b=>b.onclick=()=>{o[k]=b.dataset.v;if(k==='mode'){o.lay=0;act=Math.min(act,Math.max(0,pics.length-1))}keep();sync()});
$('#fthick').oninput=e=>{o.thick=+e.target.value;keep();draw()};$('#flogo').oninput=e=>{o.logo=+e.target.value;keep();draw()};$('#fzoom').oninput=e=>{if(pics[act])pics[act].zoom=+e.target.value;draw()};
$('#fpick').onclick=()=>$('#ffile').click();$('#ffile').onchange=safe(async e=>{const f=[...e.target.files];e.target.value='';if(f.length)await add(f)});
$('#fclear').onclick=()=>{pics=[];act=0;sync()};$('#ford').onclick=()=>{[pics[act-1],pics[act]]=[pics[act],pics[act-1]];act--;sync();flash()};
$('#fown').onclick=()=>$('#fownf').click();$('#fownf').onchange=safe(async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const c=await readOwn(f);own=c;try{localStorage[key('own')]=c.toDataURL('image/png')}catch{toast('الإطار اشتغل، بس حجمه كبير ومش هيتحفظ للمرة الجاية')}sync()});
$('#fown0').onclick=()=>{own=null;try{delete localStorage[key('own')]}catch{}sync()};$('#fsave').onclick=safe(save);
$('#freset').onclick=()=>{o=base();keep();sync();toast('رجع لشكل الصفحة الأصلي')};
cv.onclick=()=>{if(!pics.length)$('#ffile').click()};cv.ondragover=e=>e.preventDefault();cv.ondrop=safe(async e=>{e.preventDefault();await add(e.dataTransfer.files)});document.addEventListener('paste',safe(async e=>{if(tab!=='frames')return;const f=[...e.clipboardData.files];if(f.length){e.preventDefault();await add(f)}}));
let d=null;const at=e=>{const r=cv.getBoundingClientRect(),k=Math.max(cv.width/r.width,cv.height/r.height);return{k,x:(e.clientX-r.left-r.width/2)*k+cv.width/2,y:(e.clientY-r.top-r.height/2)*k+cv.height/2}};
cv.onpointerdown=e=>{if(!pics.length)return;const q=at(e),list=cur(),cs=cells(list,cv.width,cv.height);if(multi()){const i=cs.findIndex(c=>q.x>=c.x&&q.x<=c.x+c.w&&q.y>=c.y&&q.y<=c.y+c.h);if(i<0||!pics[i])return;if(i!==act){act=i;sync()}flash()}d={q,c:cs[multi()?act:0],p:pics[act],x:pics[act].x,y:pics[act].y};cv.setPointerCapture(e.pointerId)};
cv.onpointermove=e=>{if(!d)return;const q=at(e),b=place(d.p,d.c,o.fit==='full'),c=v=>Math.min(1,Math.max(0,v)),dx=d.c.w-b.w,dy=d.c.h-b.h;if(Math.abs(dx)>1)d.p.x=c(d.x+(q.x-d.q.x)/dx);if(Math.abs(dy)>1)d.p.y=c(d.y+(q.y-d.q.y)/dy);draw()};cv.onpointerup=cv.onpointercancel=()=>d=null;
async function setPage(){o=base();own=null;try{o={...o,...JSON.parse(localStorage[key('set')]||'{}')}}catch{}const p=page;if(!logos[p])logos[p]=await img(THEME[p].logo);try{const s=localStorage[key('own')];if(s){const i=await img(s);if(p===page)own=i}}catch{}if(p===page)sync()}
/* قوالب الفيديو بترسم بنفس الكود، بس باختياراتها هي */
const toCanvas=i=>{const k=Math.min(1,1080/i.width),c=document.createElement('canvas');c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);c.getContext('2d',{willReadFrequently:true}).drawImage(i,0,0,c.width,c.height);return c};
async function readOwn(f){const u=URL.createObjectURL(f);try{const c=toCanvas(await img(u));if(c.getContext('2d').getImageData(c.width>>1,c.height>>1,1,1).data[3]>250)throw Error('الإطار لازم يكون PNG ونصه شفاف عشان الصورة تبان من تحته');return c}finally{URL.revokeObjectURL(u)}}
function as(o2,own2,f){const a=o,b=own;o=o2;own=own2;try{return f({paint,dims,cells,place})}finally{o=a;own=b}}
return{lay:n=>LAY[n]||LAY[1],setPage:safe(setPage),show:()=>sync(),as,readOwn,toCanvas,theme:p=>THEME[p],ready:async p=>{if(!logos[p])logos[p]=await img(THEME[p].logo)}}})();
