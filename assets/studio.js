'use strict';
const Studio=(()=>{
const S={sq:[1080,1080],p:[1080,1350],st:[1080,1920]};
const cv=$('#cv'),cx=cv.getContext('2d'),F=['head','small','role','punch','tag','caption','details'];
let id=null,kind='news',size='sq',src=null,story=null,pic=null,P=[],act=0,RH=0,mix='grid',texts=[],ta=-1,lay=0,grip='place',sel=0,ready=false,saveT;
const img=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error('الصورة دي مش بتفتح'));i.src=u});
const ICONS=[[576, 512, "M549.7 124.1C543.5 100.4 524.9 81.8 501.4 75.5 458.9 64 288.1 64 288.1 64S117.3 64 74.7 75.5C51.2 81.8 32.7 100.4 26.4 124.1 15 167 15 256.4 15 256.4s0 89.4 11.4 132.3c6.3 23.6 24.8 41.5 48.3 47.8 42.6 11.5 213.4 11.5 213.4 11.5s170.8 0 213.4-11.5c23.5-6.3 42-24.2 48.3-47.8 11.4-42.9 11.4-132.3 11.4-132.3s0-89.4-11.4-132.3zM232.2 337.6l0-162.4 142.7 81.2-142.7 81.2z"], [448, 512, "M448.5 209.9c-44 .1-87-13.6-122.8-39.2l0 178.7c0 33.1-10.1 65.4-29 92.6s-45.6 48-76.6 59.6-64.8 13.5-96.9 5.3-60.9-25.9-82.7-50.8-35.3-56-39-88.9 2.9-66.1 18.6-95.2 40-52.7 69.6-67.7 62.9-20.5 95.7-16l0 89.9c-15-4.7-31.1-4.6-46 .4s-27.9 14.6-37 27.3-14 28.1-13.9 43.9 5.2 31 14.5 43.7 22.4 22.1 37.4 26.9 31.1 4.8 46-.1 28-14.4 37.2-27.1 14.2-28.1 14.2-43.8l0-349.4 88 0c-.1 7.4 .6 14.9 1.9 22.2 3.1 16.3 9.4 31.9 18.7 45.7s21.3 25.6 35.2 34.6c19.9 13.1 43.2 20.1 67 20.1l0 87.4z"], [448, 512, "M357.2 48L427.8 48 273.6 224.2 455 464 313 464 201.7 318.6 74.5 464 3.8 464 168.7 275.5-5.2 48 140.4 48 240.9 180.9 357.2 48zM332.4 421.8l39.1 0-252.4-333.8-42 0 255.3 333.8z"], [448, 512, "M224.3 141a115 115 0 1 0 -.6 230 115 115 0 1 0 .6-230zm-.6 40.4a74.6 74.6 0 1 1 .6 149.2 74.6 74.6 0 1 1 -.6-149.2zm93.4-45.1a26.8 26.8 0 1 1 53.6 0 26.8 26.8 0 1 1 -53.6 0zm129.7 27.2c-1.7-35.9-9.9-67.7-36.2-93.9-26.2-26.2-58-34.4-93.9-36.2-37-2.1-147.9-2.1-184.9 0-35.8 1.7-67.6 9.9-93.9 36.1s-34.4 58-36.2 93.9c-2.1 37-2.1 147.9 0 184.9 1.7 35.9 9.9 67.7 36.2 93.9s58 34.4 93.9 36.2c37 2.1 147.9 2.1 184.9 0 35.9-1.7 67.7-9.9 93.9-36.2 26.2-26.2 34.4-58 36.2-93.9 2.1-37 2.1-147.8 0-184.8zM399 388c-7.8 19.6-22.9 34.7-42.6 42.6-29.5 11.7-99.5 9-132.1 9s-102.7 2.6-132.1-9c-19.6-7.8-34.7-22.9-42.6-42.6-11.7-29.5-9-99.5-9-132.1s-2.6-102.7 9-132.1c7.8-19.6 22.9-34.7 42.6-42.6 29.5-11.7 99.5-9 132.1-9s102.7-2.6 132.1 9c19.6 7.8 34.7 22.9 42.6 42.6 11.7 29.5 9 99.5 9 132.1s2.7 102.7-9 132.1z"], [320, 512, "M80 299.3l0 212.7 116 0 0-212.7 86.5 0 18-97.8-104.5 0 0-34.6c0-51.7 20.3-71.5 72.7-71.5 16.3 0 29.4 .4 37 1.2l0-88.7C291.4 4 256.4 0 236.2 0 129.3 0 80 50.5 80 159.4l0 42.1-66 0 0 97.8 66 0z"]].map(([w,h,d])=>({w,h,p:new Path2D(d)}));
const T={mashhad:{name:'المشهد',fam:'Readex',w2:500,hl:'#e0143a',color:'أحمر',size:'sq',kind:'news',line:'#e0143a'},estefham:{name:'إستفهام؟',fam:'CairoP',w2:600,hl:'#ffd23f',color:'أصفر',size:'p',kind:'quote',line:'#d0000c'},scene:{name:'The Scene المشهد',fam:'RubikP',w2:500,hl:'#ffc20e',color:'أصفر',size:'p',kind:'news',line:'#f5b81c',noTag:true}};
const th=()=>T[page],RED='#e0143a';let logo,icon,elogo,slogo;
const boot=Promise.all([img('assets/logo.png').then(i=>logo=i),img('assets/icon.png').then(i=>icon=i),img('assets/estefham-logo.png').then(i=>elogo=i),img('assets/scene-logo.png').then(i=>slogo=i),
 ...[500,700].flatMap(w=>[document.fonts.load(`${w} 40px RubikP`,'خبر'),document.fonts.load(`${w} 40px RubikP`,'News 24')]),
 ...[600,700].flatMap(w=>[document.fonts.load(`${w} 40px CairoP`,'خبر'),document.fonts.load(`${w} 40px CairoP`,'News 24')]),
 ...[500,700].flatMap(w=>[document.fonts.load(`${w} 40px Readex`,'خبر'),document.fonts.load(`${w} 40px Readex`,'News 24')])]).then(()=>{ready=true;draw()}).catch(e=>toast(e.message));
const font=(px,w=700)=>{cx.font=`${w} ${px}px ${th().fam}, Tahoma, 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif`};
const isLat=t=>/[A-Za-z]/.test(t)&&!/[\u0600-\u06ff]/.test(t);

/* النص: كلمات، وكل كلمة أجزاء عادية أو حمراء */
function parse(text){const lines=[];for(const para of text.trim().replace(/\d[\d.,]*%/g,'\u2066$&\u2069').split(/\n+/)){const words=[];let red=false,cur=[];
 for(const part of para.split(/(\*)/)){if(part==='*'){red=!red;continue}
  part.split(/(\s+)/).forEach(t=>{if(!t)return;if(/^\s+$/.test(t)){if(cur.length)words.push(cur);cur=[]}else cur.push({t,red})})}
 if(cur.length)words.push(cur);if(words.length)lines.push(words)}return lines}
/* نجمع الكلمات المتجاورة بنفس اللون والاتجاه عشان الحروف والأسماء الإنجليزي تطلع مظبوطة */
function runs(words){const out=[];words.forEach((w,i)=>w.forEach((p,j)=>{const last=out[out.length-1],sp=i&&!j?' ':'',lat=isLat(p.t);
 if(last&&last.red===p.red&&last.lat===lat)last.t+=sp+p.t;else out.push({t:p.t,red:p.red,lat,gap:!!sp})}));return out}
const width=words=>{const sp=cx.measureText(' ').width;return runs(words).reduce((a,r)=>a+cx.measureText(r.t).width+(r.gap?sp:0),0)};
function wrap(paras,max){const out=[];for(const words of paras){let cur=[];for(const w of words){if(cur.length&&width([...cur,w])>max){out.push(cur);cur=[w]}else cur.push(w)}out.push(cur)}return out}
function fit(text,max,maxH,big,small){const p=parse(text);if(!p.length)return{px:big,lines:[],lh:0};let px=big,lines;
 for(;;px-=2){font(px);lines=wrap(p,max);const ok=lines.length*px*1.42<=maxH&&lines.every(l=>width(l)<=max)&&(lines.length<=3||px<=big*.72);if(ok||px<=small)break}
 let lo=max*.45,hi=max;const n=lines.length;while(hi-lo>6){const m=(lo+hi)/2,l=wrap(p,m);if(l.length<=n&&l.every(x=>width(x)<=m))hi=m;else lo=m}
 return{px,lines:wrap(p,hi),lh:px*1.42,over:n*px*1.42>maxH+1}}
function line(words,mid,y){const sp=cx.measureText(' ').width;let x=mid+width(words)/2;cx.textAlign='right';cx.textBaseline='alphabetic';
 for(const r of runs(words)){if(r.gap)x-=sp;cx.direction=r.lat?'ltr':'rtl';cx.fillStyle=r.red?th().hl:'#fff';cx.fillText(r.t,x,y);x-=cx.measureText(r.t).width}}
function rule(x1,x2,y){cx.fillStyle=RED;cx.fillRect(x1,y-1.5,x2-x1,3)}
function quote(mid,y){cx.fillStyle=RED;for(const x of[mid-21,mid+21]){cx.beginPath();cx.arc(x,y+10,18,0,7);cx.fill();cx.beginPath();cx.moveTo(x-18,y+10);cx.quadraticCurveTo(x-19,y-20,x+10,y-29);cx.lineTo(x+13,y-22);cx.quadraticCurveTo(x-2,y-14,x-1,y-6);cx.closePath();cx.fill()}}
/* صورة أو صورتين جنب بعض: الأولى يمين والتانية شمال */
const MAXP=6,over2=()=>mix==='over'&&P.length>1,gridOn=()=>mix==='grid'&&P.length>1,lays=()=>Frames.lay(P.length);
/* مكان كل صورة: خانة في التقسيمة، أو الصورة الأساسية، أو صورة صغيرة فوقها */
function slotOf(i){const[W,H]=S[size],p=P[i];if(gridOn()){const L=lays()[Math.min(lay,lays().length-1)][i],g=3,x=1-L[0]-L[2],y=L[1],a=x>.001?g:0,b=x+L[2]<.999?g:0,c=y>.001?g:0,d=y+L[3]<.999?g:0;return{x0:x*W+a,y0:y*RH+c,w0:L[2]*W-a-b,h0:L[3]*RH-c-d}}
 if(over2()&&i){const w=p.is*W,h=p.shape==='free'?w*Math.min(1.7,Math.max(.55,p.img.height/p.img.width)):w;return{x0:p.ix*W-w/2,y0:p.iy*H-h/2,w0:w,h0:h}}return{x0:0,y0:0,w0:W,h0:RH}}
function box(i){const c=slotOf(i),p=P[i],s=Math.max(c.w0/p.img.width,c.h0/p.img.height)*p.zoom,w=p.img.width*s,h=p.img.height*s;return{...c,x:c.x0+(c.w0-w)*p.x,y:c.y0+(c.h0-h)*p.y,w,h,s}}
/* h ارتفاع الصورة الواحدة، و cut حد التقسيمة عشان الكلام ما يغطيش الصور اللي تحت */
function photos(h,cut){RH=gridOn()?Math.min(h,cut):h;cx.imageSmoothingQuality='high';if(gridOn()){cx.fillStyle=th().line;cx.fillRect(0,0,S[size][0],RH)}
 P.forEach((p,i)=>{if(over2()&&i)return;const b=box(i);cx.save();cx.beginPath();cx.rect(b.x0,b.y0,b.w0,b.h0);cx.clip();cx.drawImage(p.img,b.x,b.y,b.w,b.h);cx.restore();if(sel&&ta<0&&i===act&&P.length>1)mark(()=>cx.rect(b.x0+5,b.y0+5,b.w0-10,b.h0-10))})}
function mark(f){cx.save();cx.strokeStyle='#b48cf5';cx.lineWidth=8;cx.setLineDash([22,12]);cx.beginPath();f();cx.stroke();cx.restore()}
function insets(){if(!over2())return;P.forEach((p,i)=>{if(!i)return;const b=box(i),X=b.x0+b.w0/2,Y=b.y0+b.h0/2,path=(c,g=0)=>{if(p.shape==='circle')c.arc(0,0,b.w0/2+g,0,7);else c.roundRect(-b.w0/2-g,-b.h0/2-g,b.w0+2*g,b.h0+2*g,18)};cx.save();cx.translate(X,Y);cx.rotate(p.tilt*Math.PI/180);
  cx.save();cx.shadowColor='rgba(0,0,0,.6)';cx.shadowBlur=26;cx.shadowOffsetY=8;cx.fillStyle=p.edge==='white'?'#fff':th().line;cx.beginPath();path(cx,p.edge==='none'?0:8);cx.fill();cx.restore();
  cx.save();cx.beginPath();path(cx);cx.clip();cx.drawImage(p.img,b.x-X,b.y-Y,b.w,b.h);cx.restore();if(sel&&ta<0&&i===act)mark(()=>path(cx,14));cx.restore()})}
function flash(){clearTimeout(sel);sel=0;if(P.length<2&&ta<0)return draw();sel=setTimeout(()=>{sel=0;draw()},1500);draw()}
let over=false;
/* ---- قالب إستفهام؟ ---- */
const layers={};
function layer(key,w,h,paint){const k=key+w+'x'+h;if(!layers[key]||layers[key].k!==k){const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);layers[key]={k,c}}return layers[key].c}
/* الصندوق الأحمر اللامع والدخان حواليه، بيترسم مرة واحدة لكل مقاس */
const PAD=90,panel=(w,h)=>layer('panel',w+PAD*2,h+PAD*2,(g)=>{const rr=(x,y,a,b,r)=>{g.beginPath();g.roundRect(x,y,a,b,r)},blob=(x,y,rx,ry,c)=>{g.save();g.translate(x,y);g.scale(rx,ry);const q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,c);q.addColorStop(1,c.replace(/[\d.]+\)$/,'0)'));g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore()};
 g.translate(PAD,PAD);
 for(const[x,y,a,b,o]of[[0,.12,90,80,.85],[1,.1,80,90,.8],[-.01,.85,85,75,.7],[1.01,.8,85,85,.85],[.3,0,260,46,.6],[.72,0,240,40,.5],[.98,1.02,120,60,.55],[.05,1.02,130,55,.45]])blob(x*w,y*h,a,b,`rgba(190,0,10,${o})`);
 g.save();g.shadowColor='rgba(255,0,20,.55)';g.shadowBlur=26;g.fillStyle='#b30007';rr(0,0,w,h,46);g.fill();g.restore();
 g.save();rr(0,0,w,h,46);g.clip();const q=g.createLinearGradient(0,0,w,h);[[0,'#e8000a'],[.22,'#c00008'],[.45,'#e3000b'],[.7,'#a30007'],[1,'#d2000a']].forEach(a=>q.addColorStop(...a));g.fillStyle=q;g.fillRect(0,0,w,h);
 blob(w*.27,h*.55,170,h*.7,'rgba(255,30,30,.55)');blob(w*.8,h*.2,220,h*.5,'rgba(255,25,25,.5)');blob(w*.55,h*.95,420,h*.4,'rgba(90,0,4,.55)');blob(w*.06,h*.75,170,h*.5,'rgba(80,0,4,.5)');blob(w*.97,h*.75,150,h*.5,'rgba(80,0,4,.5)');
 const t=g.createLinearGradient(0,0,0,60);t.addColorStop(0,'rgba(255,140,130,.45)');t.addColorStop(1,'rgba(255,120,110,0)');g.fillStyle=t;g.fillRect(0,0,w,60);g.restore();
 const e=g.createLinearGradient(0,0,w,h);[[0,'rgba(255,236,205,1)'],[.16,'rgba(255,190,180,.35)'],[.5,'rgba(255,90,90,.35)'],[.86,'rgba(255,190,180,.35)'],[1,'rgba(255,235,225,.95)']].forEach(a=>e.addColorStop(...a));g.strokeStyle=e;g.lineWidth=3;rr(5,5,w-10,h-10,42);g.stroke()});
function streak(W,H,y){const g=cx.createLinearGradient(W-130,0,W,0);g.addColorStop(0,'#7d0005');g.addColorStop(.5,'#e3000c');g.addColorStop(1,'#8a0006');cx.save();cx.beginPath();cx.moveTo(W,y-300);cx.lineTo(W,y-222);cx.lineTo(W-104,y);cx.lineTo(W-140,y);cx.closePath();cx.fillStyle=g;cx.fill();cx.beginPath();cx.moveTo(W,y-222);cx.lineTo(W,y);cx.lineTo(W-104,y);cx.closePath();cx.fillStyle='rgba(30,0,3,.88)';cx.fill();cx.strokeStyle='rgba(255,190,180,.8)';cx.lineWidth=2;cx.beginPath();cx.moveTo(W,y-294);cx.lineTo(W-134,y-4);cx.stroke();cx.restore()}
function divider(mid,y,n){for(const s of[-1,1]){const g=cx.createLinearGradient(mid+s*34,0,mid+s*n,0);g.addColorStop(0,'rgba(255,225,215,.9)');g.addColorStop(1,'rgba(255,225,215,0)');cx.strokeStyle=g;cx.lineWidth=2;cx.beginPath();cx.moveTo(mid,y);cx.bezierCurveTo(mid+s*12,y-9,mid+s*24,y-7,mid+s*40,y);cx.lineTo(mid+s*n,y);cx.stroke()}}
function center(t,mid,y,px,w,max){font(px,w);while(cx.measureText(t).width>max&&px>20)font(--px,w);cx.direction=isLat(t)?'ltr':'rtl';cx.textAlign='center';cx.textBaseline='alphabetic';cx.fillText(t,mid,y)}
function social(mid,y){const gap=26,sz=34;font(38,700);const nm=th().name,nw=cx.measureText(nm).width,ws=ICONS.map(i=>i.w*sz/i.h),tot=nw+gap*2+3+ws.reduce((a,b)=>a+b,0)+gap*(ws.length-1);let x=mid+tot/2;
 cx.fillStyle='#fff';cx.direction='rtl';cx.textAlign='right';cx.textBaseline='alphabetic';cx.fillText(nm,x,y+13);x-=nw+gap;cx.fillRect(x-3,y-19,3,38);x-=3+gap;
 ICONS.forEach((i,n)=>{x-=ws[n];cx.save();cx.translate(x,y-sz/2);cx.scale(sz/i.h,sz/i.h);cx.fill(i.p);cx.restore();x-=gap})}
function drawEstefham(){const[W,H]=S[size],mid=W/2,st=size==='st',foot=st?230:0,top=st?200:26,k=+$('#dark').value,q=kind==='quote';
 const name=$('#small').value.trim(),role=q?$('#role').value.trim():'',tag=q?'':(kind==='urgent'?'عاجل':$('#tag').value).trim();
 const pw=W-60,px=30,f=fit($('#head').value,pw-76,Math.min(H,1350)*(pic?.27:.4),pic?66:78,36);over=f.over;f.lh=f.px*1.36;
 const nameH=name?(q?78:62):0,roleH=role?44:0,div=nameH?26:0,ph=Math.max(130,36+(tag?16:0)+f.lines.length*f.lh+div+nameH+roleH+30),bar=100;
 const y=pic?H-foot-bar-ph:Math.max(top+230,(H-bar-foot-ph)/2+70);
 cx.fillStyle='#050304';cx.fillRect(0,0,W,H);
 if(pic){photos(H,y+30);const g=cx.createLinearGradient(0,y-230,0,y+40);g.addColorStop(0,'rgba(5,3,4,0)');g.addColorStop(1,`rgba(5,3,4,${Math.min(1,.97*k)})`);cx.fillStyle=g;cx.fillRect(0,y-230,W,270);cx.fillStyle=`rgba(5,3,4,${Math.min(1,.97*k)})`;cx.fillRect(0,y+40,W,H);insets()}
 else{const g=cx.createRadialGradient(mid,y+ph/2,0,mid,y+ph/2,H*.75);g.addColorStop(0,'#5a0006');g.addColorStop(1,'#080203');cx.fillStyle=g;cx.fillRect(0,0,W,H);cx.save();cx.globalAlpha=.16;cx.fillStyle='#ff1a22';font(W*1.05,700);cx.direction='rtl';cx.textAlign='center';cx.textBaseline='middle';cx.fillText('؟',W*.8,H*.42);cx.restore()}
 streak(W,H,y);cx.drawImage(panel(pw,ph),px-PAD,y-PAD);
 if(tag){const u=kind==='urgent';font(u?44:32);const w=cx.measureText(tag).width+64,h=u?70:56;cx.save();cx.shadowColor='rgba(0,0,0,.45)';cx.shadowBlur=14;cx.shadowOffsetY=4;cx.fillStyle='#fff';cx.beginPath();cx.roundRect(mid-w/2,y-h/2,w,h,14);cx.fill();cx.restore();cx.fillStyle='#c00008';cx.direction='rtl';cx.textAlign='center';cx.textBaseline='alphabetic';const m=cx.measureText(tag);cx.fillText(tag,mid,y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2)}
 cx.save();cx.shadowColor='rgba(40,0,0,.75)';cx.shadowBlur=6;cx.shadowOffsetY=3;let z=y+36+(tag?16:0);if(!nameH)z+=(ph-(z-y)-30-f.lines.length*f.lh)/2;font(f.px);f.lines.forEach((l,i)=>line(l,mid,z+f.lh*i+f.px*.98));z+=f.lines.length*f.lh;
 if(name){cx.fillStyle='#fff';center(name,mid,z+div+(q?46:36),q?48:34,q?700:600,pw-120)}if(role)center(role,mid,z+div+nameH+20,32,600,pw-120);cx.restore();if(name)divider(mid,z+16,310);
 cx.strokeStyle='#b80009';cx.lineWidth=7;cx.beginPath();cx.roundRect(11,11,W-22,H-22,16);cx.stroke();
 const lw=350;cx.drawImage(elogo,26,top,lw,lw*elogo.height/elogo.width);social(mid,H-foot-52);info()}
/* ---- قالب The Scene ---- */
const swoosh=(W,H)=>layer('swoosh',W,H,g=>{const glow=(x,y,r,c)=>{const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c);q.addColorStop(1,c.replace(/[\d.]+\)$/,'0)'));g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)};
 glow(0,H-60,330,'rgba(190,14,8,.85)');glow(W,H-70,380,'rgba(190,14,8,.9)');
 g.fillStyle='#0c0809';g.beginPath();g.moveTo(0,H-104);g.bezierCurveTo(W*.16,H-22,W*.34,H-16,W*.5,H-16);g.bezierCurveTo(W*.7,H-16,W*.88,H-40,W,H-158);g.lineTo(W,H-330);g.bezierCurveTo(W*.8,H-190,W*.2,H-190,0,H-300);g.closePath();g.save();g.shadowColor='#0c0809';g.shadowBlur=52;g.shadowOffsetX=W*2;g.translate(-W*2,0);g.fill();g.restore();
 const arc=(d,lw,c,b)=>{g.save();g.shadowColor='#ff8a00';g.shadowBlur=b;g.strokeStyle=c;g.lineWidth=lw;g.beginPath();g.moveTo(-4,H-106+d);g.bezierCurveTo(W*.16,H-24+d*.4,W*.34,H-16,W*.5,H-16);g.bezierCurveTo(W*.7,H-16,W*.88,H-42+d*.4,W+4,H-160+d);g.stroke();g.restore()};
 const q=g.createLinearGradient(0,0,W,0);[[0,'#ff9a1a'],[.1,'#ffd35a'],[.36,'rgba(255,190,40,.25)'],[.62,'rgba(255,190,40,.25)'],[.9,'#ffd35a'],[1,'#ff9a1a']].forEach(a=>q.addColorStop(...a));arc(0,4,q,18);arc(16,2,q,8);
 g.globalCompositeOperation='lighter';glow(28,H-88,46,'rgba(255,170,60,.4)');glow(W-52,H-112,56,'rgba(255,170,60,.42)')});
function drawScene(){const[W,H]=S[size],mid=W/2,st=size==='st',foot=st?170:0,top=st?200:24,k=+$('#dark').value,q=kind==='quote',cap=Math.min(H,1350);
 const name=$('#small').value.trim(),tag=q?'':(kind==='urgent'?'عاجل':$('#tag').value).trim(),punch=$('#punch').value.trim();
 const f=fit($('#head').value,W-100,cap*(pic?.21:.28),punch?56:72,34);f.lh=f.px*1.44;const pf=fit(punch,W-130,cap*.16,88,46);pf.lh=pf.px*1.34;over=f.over||pf.over;
 const tagH=tag?82:0,nameH=name?66:0,block=tagH+f.lines.length*f.lh+(punch?pf.lines.length*pf.lh+6:0)+nameH+34,y=pic?H-foot-100-block:Math.max(top+400,(H-foot-block)/2+110);
 cx.fillStyle='#0c0809';cx.fillRect(0,0,W,H);
 if(pic){photos(Math.min(H,y+70),y+70);const g=cx.createLinearGradient(0,y-150,0,y+70);g.addColorStop(0,'rgba(12,8,9,0)');g.addColorStop(.62,`rgba(12,8,9,${Math.min(1,.88*k)})`);g.addColorStop(1,'rgba(12,8,9,1)');cx.fillStyle=g;cx.fillRect(0,y-150,W,221);insets()}
 else{const g=cx.createRadialGradient(mid,H*.3,0,mid,H*.3,H*.7);g.addColorStop(0,'#5a0a08');g.addColorStop(1,'#0c0809');cx.fillStyle=g;cx.fillRect(0,0,W,H)}
 cx.drawImage(swoosh(W,H),0,0);let z=y;
 if(tag){const u=kind==='urgent';font(u?42:32);const w=cx.measureText(tag).width+60,h=u?66:54,c=z+34;cx.fillStyle=u?'#d5060c':'#ffc20e';cx.beginPath();cx.roundRect(mid-w/2,c-h/2,w,h,12);cx.fill();cx.fillStyle=u?'#fff':'#140c05';cx.direction='rtl';cx.textAlign='center';cx.textBaseline='alphabetic';const m=cx.measureText(tag);cx.fillText(tag,mid,c+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);z+=tagH}
 cx.save();cx.shadowColor='rgba(0,0,0,.8)';cx.shadowBlur=8;cx.shadowOffsetY=3;font(f.px);f.lines.forEach((l,i)=>line(l,mid,z+f.lh*i+f.px*1.02));z+=f.lines.length*f.lh;
 if(punch){font(pf.px);pf.lines.forEach((l,i)=>line(l.map(w=>w.map(p=>({...p,red:true}))),mid,z+6+pf.lh*i+pf.px*.98));z+=pf.lines.length*pf.lh+6}
 if(name){cx.fillStyle='#fff';center(name,mid,z+44,40,500,W-200);z+=nameH}cx.restore();
 z+=20;const g=cx.createLinearGradient(mid-360,0,mid+360,0);[[0,'rgba(255,180,20,0)'],[.3,'rgba(255,190,40,.9)'],[.5,'#fff3c4'],[.7,'rgba(255,190,40,.9)'],[1,'rgba(255,180,20,0)']].forEach(a=>g.addColorStop(...a));cx.fillStyle=g;cx.fillRect(mid-360,z-1.5,720,3);
 cx.save();cx.translate(mid,z);cx.scale(1,.3);const e=cx.createRadialGradient(0,0,0,0,0,60);e.addColorStop(0,'rgba(255,240,190,1)');e.addColorStop(.3,'rgba(255,150,20,.75)');e.addColorStop(1,'rgba(255,120,0,0)');cx.fillStyle=e;cx.fillRect(-60,-60,120,120);cx.restore();
 cx.save();cx.strokeStyle='#ffc62b';cx.lineWidth=3;cx.shadowColor='rgba(255,140,0,.7)';cx.shadowBlur=6;cx.beginPath();cx.roundRect(12,14,W-24,H-34,18);cx.stroke();cx.restore();
 const lw=pic?210:380;cx.drawImage(slogo,pic?W-34-lw:mid-lw/2,pic?top+6:top+40,lw,lw*slogo.height/slogo.width);info()}
/* قالب حر: الصورة واللوجو والإطار بس، والكلام على مزاجك */
function drawFree(){const[W,H]=S[size],st=size==='st',es=page==='estefham',sc=page==='scene';over=false;cx.fillStyle='#08080b';cx.fillRect(0,0,W,H);
 if(pic){photos(H,H);const g=cx.createLinearGradient(0,0,0,300);g.addColorStop(0,'rgba(8,8,11,.45)');g.addColorStop(1,'rgba(8,8,11,0)');cx.fillStyle=g;cx.fillRect(0,0,W,300);insets()}else{const g=cx.createRadialGradient(W*.2,H*.15,0,W*.2,H*.15,H*.95);g.addColorStop(0,es?'#5a0006':sc?'#5a0a08':'#2a0a14');g.addColorStop(1,'#08080b');cx.fillStyle=g;cx.fillRect(0,0,W,H)}
 if(es||sc){cx.strokeStyle=es?'#b80009':'#ffc62b';cx.lineWidth=es?7:3;cx.beginPath();cx.roundRect(12,12,W-24,H-24,17);cx.stroke()}
 const l=es?elogo:sc?slogo:logo,w=es?350:sc?210:236;cx.drawImage(l,es?26:W-(sc?34:44)-w,st?200:es?26:sc?30:46,w,w*l.height/l.width);info()}
function draw(){if(!ready)return;if(kind==='free'){const[W,H]=S[size];if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}return drawFree()}if(page!=='mashhad'){const[W,H]=S[size];if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}return page==='scene'?drawScene():drawEstefham()}const[W,H]=S[size],mid=W/2;if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
 cx.fillStyle='#08080b';cx.fillRect(0,0,W,H);
 const foot=size==='st'?250:0,topPad=size==='st'?210:46,k=+$('#dark').value;
 const small=$('#small').value.trim(),head=$('#head').value,tag=(kind==='urgent'?'عاجل':$('#tag').value).trim();
 const f=fit(head,W-(size==='sq'?170:150),Math.min(H,1350)*(pic?.36:.5),pic?76:92,44);over=f.over;
 const smallH=small?84:0,markH=kind==='quote'?92:tag?(kind==='urgent'?112:86):0,block=f.lines.length*f.lh+smallH+markH;
 let y=pic?H-foot-34-block:Math.max(topPad+190,(H-block)/2+30);
 if(pic){photos(H,y+60);
  const g=cx.createLinearGradient(0,y-190,0,Math.min(H,y+210));g.addColorStop(0,'rgba(8,8,11,0)');g.addColorStop(.45,`rgba(8,8,11,${Math.min(1,.62*k)})`);g.addColorStop(1,`rgba(8,8,11,${Math.min(1,.96*k)})`);cx.fillStyle=g;cx.fillRect(0,y-190,W,H-y+190);
  const t=cx.createLinearGradient(0,0,0,topPad+190);t.addColorStop(0,`rgba(8,8,11,${Math.min(.8,.5*k)})`);t.addColorStop(1,'rgba(8,8,11,0)');cx.fillStyle=t;cx.fillRect(0,0,W,topPad+190);insets()}
 else{const g=cx.createRadialGradient(W*.15,H*.1,0,W*.15,H*.1,H*.9);g.addColorStop(0,'#2a0a14');g.addColorStop(1,'#08080b');cx.fillStyle=g;cx.fillRect(0,0,W,H);
  cx.globalAlpha=.1;const w=W*.95;cx.drawImage(icon,-W*.3,H-w*.62,w,w*icon.height/icon.width);cx.globalAlpha=1}
 const lw=236;cx.drawImage(logo,W-44-lw,topPad,lw,lw*logo.height/logo.width);
 if(kind==='quote'){quote(mid,y+38);rule(mid-200,mid-66,y+38);rule(mid+66,mid+200,y+38)}
 else if(tag){const u=kind==='urgent';font(u?46:30);const w=cx.measureText(tag).width+(u?76:48),h=u?78:54,c=y+h/2;cx.fillStyle=RED;cx.fillRect(mid-w/2,c-h/2,w,h);rule(mid-w/2-154,mid-w/2-20,c);rule(mid+w/2+20,mid+w/2+154,c);cx.fillStyle='#fff';cx.direction='rtl';cx.textAlign='center';cx.textBaseline='alphabetic';const m=cx.measureText(tag);cx.fillText(tag,mid,c+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2)}
 y+=markH;font(f.px);f.lines.forEach((l,i)=>line(l,mid,y+f.lh*i+f.px*1.02));y+=f.lines.length*f.lh;
 if(small){let px=34;for(font(px,500);cx.measureText(small).width>W-330&&px>20;)font(--px,500);const w=cx.measureText(small).width,b=y+50;cx.fillStyle='#fff';cx.direction=isLat(small)?'ltr':'rtl';cx.textAlign='center';cx.textBaseline='alphabetic';cx.fillText(small,mid,b);const n=Math.min(122,mid-w/2-60);rule(mid-w/2-28-n,mid-w/2-28,b-10);rule(mid+w/2+28,mid+w/2+28+n,b-10)}
 info()}
function info(){Stick.paint(cx,cv.width,cv.height,texts,'#000');if(sel&&texts[ta])Stick.outline(cx,cv.width,cv.height,texts[ta]);persist();const m=over?'العنوان طويل على التصميم. اختصره.':P.some((p,i)=>box(i).s>1.6)?'جودة الصورة ضعيفة على المقاس ده. الأفضل صورة أكبر أو تكبير أقل.':'';const p=$('#pinfo');p.textContent=m||(over2()?'دوس على أي صورة وحركها. الصور الصغيرة تتحط في أي مكان.':P[1]?'دوس على أي صورة عشان تحركها أو تكبرها.':pic?'حرّك الصورة بالماوس لحد ما تظبط.':'اسحب الصورة هنا أو الصقها بـ Ctrl+V، وحرّكها بالماوس.');p.className=m?'hint u':'hint'}
function sync(){document.querySelectorAll('#kinds button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===kind));document.querySelectorAll('#sizes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===size));
 {const f=kind==='free';for(const q of['#headl','#hl','#smallw'])$(q).hidden=f;$('#freeh').hidden=!f;Stick.thumbs($('#stl'),texts,ta,i=>{ta=i;sync();flash()},i=>{texts.splice(i,1);ta=-1;sync()});$('#stc').hidden=!texts[ta];if(texts[ta])Stick.controls($('#stc'),texts[ta],{draw:flash,grip:()=>'place'})}
 $('#tagl').hidden=kind!=='news';$('#punchl').hidden=page!=='scene'||kind==='free';$('#pick').textContent=P.length?'زوّد صور':'اختار صور';$('#pick').hidden=P.length>=MAXP;tools();$('#rolel').hidden=page!=='estefham'||kind!=='quote';$('#hl').textContent=`حط الكلام اللي عايزه ${th().color} بين نجمتين، زي: وحقيقة أنها *لن تدوم*`;$('#smalll').textContent=kind==='quote'?'اسم صاحب الكلام':'السطر الصغير (اختياري)';$('#nopic').hidden=!pic;cv.style.touchAction=pic||texts.length?'none':'pan-y';$('#pub').hidden=!id;draw()}
const body=()=>Object.assign({id,kind,size},Object.fromEntries(F.map(k=>[k,$('#'+k).value])));
const save=async done=>{clearTimeout(saveT);if(id)await api('draft',{...body(),done:!!done})};
const later=()=>{clearTimeout(saveT);if(id)saveT=setTimeout(safe(()=>save()),900)};
function focus(i){act=Math.max(0,Math.min(i,P.length-1));$('#zoom').value=P[act]?P[act].zoom:1}
const SPOT=[[.23,.38],[.77,.44],[.5,.3],[.23,.17],[.77,.2]];
let serial=0;function put(im,blob){const n=P.length,[ix,iy]=SPOT[(n+4)%5];const t=document.createElement('canvas');t.width=t.height=110;const m=Math.max(110/im.width,110/im.height);t.getContext('2d').drawImage(im,(110-im.width*m)/2,(110-im.height*m)*.3,im.width*m,im.height*m);const p={n:++serial,blob,img:im,th:t.toDataURL('image/jpeg',.7),x:.5,y:.3,zoom:1,ix,iy,is:.36,shape:'circle',edge:'theme',tilt:0};P.push(p);if(!blob)im.toBlob(b=>{p.blob=b;last='';persist()},'image/jpeg',.92)}
const refresh=()=>{pic=P[0]?P[0].img:null;lay=Math.min(lay,P.length>1?lays().length-1:0);focus(act);sync()};
function setPic(){P=[];mix='grid';lay=0;act=0;grip='place';$('#dark').value=1;refresh()}
async function take(files){const l=[...files].filter(f=>f.type.startsWith('image/'));if(!l.length)return toast('اختار ملف صورة');const room=MAXP-P.length;if(l.length>room)toast(room?`التصميم بياخد 6 صور. هاخد ${room} بس`:'التصميم بياخد 6 صور. شيل صورة الأول');
 for(const f of l.slice(0,room)){const u=URL.createObjectURL(f);try{const i=await img(u),k=Math.min(1,2400/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(i,0,0,c.width,c.height);put(c)}finally{URL.revokeObjectURL(u)}}act=P.length-1;refresh();flash()}
/* أدوات الصور اللي بتظهر لما يبقى فيه أكتر من صورة */
function tools(){const n=P.length,o=over2()&&act>0,p=P[act],set=(id,v)=>document.querySelectorAll(id+' button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));$('#mixr').hidden=false;$('#mixh').hidden=n>1;document.querySelectorAll('#mix button').forEach(b=>b.disabled=n<2);$('#insr').hidden=!o;$('#first').hidden=n<2||!act;$('#first').textContent=over2()?'خليها الأساسية':'قدّمها خطوة';set('#mix',mix);if(o){set('#ishape',p.shape);set('#iedge',p.edge);set('#igrip',grip);$('#isize').value=p.is;$('#itilt').value=p.tilt}
 $('#sth').replaceChildren(...P.map((q,i)=>{const b=el('button',{type:'button',className:'ph',onclick:()=>{focus(i);sync();flash()}});b.style.backgroundImage=`url(${q.th})`;b.setAttribute('aria-label','صورة '+(i+1));b.setAttribute('aria-pressed',i===act);const x=el('button',{type:'button',className:'x',textContent:'×',onclick:()=>{P.splice(i,1);if(act>=i&&act)act--;refresh()}});x.setAttribute('aria-label','شيل صورة '+(i+1));return el('div',{},b,x)}));
 const L=$('#slay');L.hidden=!gridOn();if(gridOn())L.replaceChildren(...lays().map((l,i)=>{const b=el('button',{type:'button',onclick:()=>{lay=i;sync()}});b.setAttribute('aria-label','تقسيمة '+(i+1));b.setAttribute('aria-pressed',i===lay);l.forEach(([x,y,w,h])=>{const s=el('i');s.style.cssText=`left:${(1-x-w)*100}%;top:${y*100}%;width:${w*100}%;height:${h*100}%`;b.append(s)});return b}))}
/* الصور وأماكنها بتتحفظ على الجهاز مع كل خبر، عشان ما تضيعش لو الأداة اتقفلت */
const META=['x','y','zoom','ix','iy','is','shape','edge','tilt'];let last='',keepT=0,loading=0;
const idb=()=>new Promise((ok,no)=>{const q=indexedDB.open('radar',1);q.onupgradeneeded=()=>q.result.createObjectStore('designs');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
async function store(mode,f){const b=await idb();try{return await new Promise((ok,no)=>{const t=b.transaction('designs',mode),q=f(t.objectStore('designs'));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error)})}finally{b.close()}}
const pure=()=>texts.map(({cc,ck,cd,...t})=>t);
const slotKey=()=>page+':'+(id||'new'),sign=()=>JSON.stringify([slotKey(),pure(),mix,lay,$('#dark').value,P.map(p=>[p.n,...META.map(k=>p[k])]),id?0:[kind,size,...F.map(k=>$('#'+k).value)]]);
function snap(){return{t:Date.now(),texts:pure(),mix,lay,act,dark:$('#dark').value,pics:P.filter(p=>p.blob).map(p=>({blob:p.blob,...Object.fromEntries(META.map(k=>[k,p[k]]))})),text:id?null:{kind,size,...Object.fromEntries(F.map(k=>[k,$('#'+k).value]))}}}
async function keepNow(){clearTimeout(keepT);keepT=0;const g=sign();if(loading||g===last)return;last=g;const k=slotKey(),v=snap();try{await store('readwrite',o=>v.pics.length||v.texts.length||v.text&&F.some(f=>v.text[f])?o.put(v,k):o.delete(k))}catch(e){console.warn(e)}}
function persist(){if(loading||sign()===last)return;clearTimeout(keepT);keepT=setTimeout(keepNow,700)}
async function restore(){texts=[];ta=-1;const k=slotKey(),me=++loading;let v=null;try{v=await store('readonly',o=>o.get(k));if(v&&k===slotKey()){const l=[];for(const q of v.pics){const u=URL.createObjectURL(q.blob);try{const i=await img(u),c=document.createElement('canvas');c.width=i.width;c.height=i.height;c.getContext('2d').drawImage(i,0,0);l.push([c,q])}finally{URL.revokeObjectURL(u)}}
  if(k===slotKey()&&me===loading&&!P.length){for(const[c,q]of l){put(c,q.blob);for(const f of META)P[P.length-1][f]=q[f]}mix=v.mix;lay=v.lay;texts=v.texts||[];act=v.act||0;$('#dark').value=v.dark;if(v.text&&!id){kind=v.text.kind;size=v.text.size;F.forEach(f=>{if(!$('#'+f).value)$('#'+f).value=v.text[f]||''})}}}}catch(e){console.warn(e)}
 if(me===loading){loading=0;if(k===slotKey()){refresh();last=sign()}}}
(async()=>{try{const ks=await store('readonly',o=>o.getAllKeys());if(ks.length>60){const old=[];for(const k of ks)old.push([k,(await store('readonly',o=>o.get(k)))?.t||0]);old.sort((a,b)=>a[1]-b[1]);await store('readwrite',o=>{old.slice(0,ks.length-50).forEach(x=>o.delete(x[0]))})}}catch{}})();
document.addEventListener('visibilitychange',()=>{if(document.hidden)keepNow()});
const at=e=>{const r=cv.getBoundingClientRect(),k=Math.max(cv.width/r.width,cv.height/r.height);return{x:(e.clientX-r.left-r.width/2)*k+cv.width/2,y:(e.clientY-r.top-r.height/2)*k+cv.height/2}};
const hit=q=>{for(let i=P.length-1;i>=0;i--){const c=slotOf(i);if(q.x>=c.x0&&q.x<=c.x0+c.w0&&q.y>=c.y0&&q.y<=c.y0+c.h0)return i}return act};

function prompt(){const q=story?story.sources.map(s=>`- ${s.source}: ${s.title}\n  ${s.link}`).join('\n'):$('#head').value;
return `إنت محرر أخبار في صفحة «${th().name}» على السوشيال ميديا. صُغ الخبر ده بأسلوبنا: عربي واضح ومباشر، من غير مبالغة ولا عناوين مضللة.

القواعد:
- استخدم المعلومات المكتوبة تحت بس. ممنوع تضيف أي اسم أو رقم أو تاريخ أو تفصيلة مش موجودة.
- ما تنقلش جمل المصدر بالنص، ما عدا التصريحات: تتكتب زي ما هي من غير أي تغيير.
- لو المعلومة منسوبة لمصدر أو لسه مش مؤكدة، وضّح ده.
- العنوان من 6 إلى 14 كلمة. لو اقتباس، انقل كلام الشخص بالنص لحد 40 كلمة. وحط أهم كلمة أو كلمتين بين نجمتين *كده*.
- الكابشن من 40 إلى 80 كلمة، وفي آخره اسم المصدر، وبعده 3 هاشتاجات بحد أقصى.
- لو المعلومات مش كفاية للكابشن، اكتبه أقصر بدل ما تخمّن.

الخبر:
${q}
${$('#details').value.trim()?'\nالتفاصيل:\n'+$('#details').value.trim()+'\n':''}
رد بالشكل ده بالظبط، من غير أي كلام قبله أو بعده:
النوع: (خبر أو عاجل أو اقتباس)
العنوان: 
السطر الصغير: (اسم صاحب الكلام لو اقتباس، غير كده سيبه فاضي)
${page==='scene'?'الجملة الصفرا: (من 2 إلى 5 كلمات تختم العنوان، من غير أي معلومة جديدة)\n':''}${page==='estefham'?'الصفة: (صفة صاحب الكلام لو مكتوبة في الخبر، زي فنان أو لاعب، غير كده سيبها فاضية)\n':''}الكابشن: `}
/* بيفهم الرد حتى لو السطور لزقت في بعض وقت النسخ من الموبايل، أو جه من غير أسماء الخانات */
const LABELS=[['النوع','النوع|نوع الخبر'],['العنوان','العنوان(?: الرئيسي)?'],['الجملة الصفرا','الجمل[ةه] الصفرا[ءى]?(?: الكبيرة)?'],['السطر الصغير','السطر الصغير|اسم صاحب الكلام'],['الصفة','الصف[ةه]'],['الكابشن','الكابشن|كابشن|الوصف']];
function splitReply(t){t=t.replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g,'').replace(/[\u00a0\u2028\u2029]/g,m=>m==='\u00a0'?' ':'\n').replace(/\r\n?/g,'\n').replace(/^\s*```\w*\s*$/gm,'').trim();
 const hits=[];for(const[k,p]of LABELS){const m=new RegExp('(^|\\s)[*#_>\\-•\\d.)]*\\s*(?:'+p+')[ \\t]*(?:\\*\\*|__)?[ \\t]*(?:[:：][ \\t]*(?:\\*\\*|__)?|(?=\\n))','m').exec(t);if(m)hits.push({k,a:m.index,b:m.index+m[0].length})}
 hits.sort((x,y)=>x.a-y.a);const g={};hits.forEach((h,i)=>g[h.k]=t.slice(h.b,hits[i+1]?hits[i+1].a:t.length));
 if(!(g['العنوان']||'').trim()){const l=t.slice(0,hits.find(h=>h.k==='الكابشن')?.a??t.length).replace(/(^|\n)\s*(?:النوع)[^\n]*/,'').trim().split(/\n+/).filter(x=>x.trim());if(!l.length)return null;g['العنوان']=l[0];if(!g['الكابشن'])g['الكابشن']=t.slice(t.indexOf(l[0])+l[0].length)}
 return g}
function readReply(t){const g=splitReply(t);if(!g)return false;const c=k=>(g[k]||'').trim().replace(/\*\*/g,'*');
 kind=/عاجل/.test(c('النوع'))?'urgent':/اقتباس/.test(c('النوع'))?'quote':'news';$('#head').value=c('العنوان');const s=k=>{const v=c(k).replace(/\*/g,'');return/^\(|^(فاضي|فاضية|لا يوجد|-+)$/.test(v)?'':v};$('#small').value=s('السطر الصغير');$('#role').value=s('الصفة');if(page==='scene')$('#punch').value=s('الجملة الصفرا');if(g['الكابشن'])$('#caption').value=(g['الكابشن']||'').trim().replace(/\*\*/g,'');sync();later();return true}

$('#caption').after(Stick.emoji($('#caption')));$('#headl').append(Stick.emoji($('#head')));
F.forEach(k=>$('#'+k).addEventListener('input',()=>{draw();later()}));$('#dark').oninput=draw;$('#zoom').oninput=()=>{if(P[act])P[act].zoom=+$('#zoom').value;draw()};
$('#isize').oninput=e=>{if(P[act])P[act].is=+e.target.value;draw()};$('#itilt').oninput=e=>{if(P[act])P[act].tilt=+e.target.value;draw()};
for(const[q,f]of[['#mix',v=>{mix=v;if(v==='over'&&!act)act=P.length-1}],['#ishape',v=>P[act].shape=v],['#iedge',v=>P[act].edge=v],['#igrip',v=>grip=v]])document.querySelectorAll(q+' button').forEach(b=>b.onclick=()=>{f(b.dataset.v);refresh();flash()});
$('#first').onclick=()=>{const j=over2()?0:act-1,a=P[act],b=P[j];if(over2())for(const k of['ix','iy','is','shape','edge','tilt'])b[k]=a[k];P[act]=b;P[j]=a;act=j;refresh();flash()};
document.querySelectorAll('#kinds button').forEach(b=>b.onclick=()=>{kind=b.dataset.v;sync();later()});
document.querySelectorAll('#sizes button').forEach(b=>b.onclick=()=>{size=b.dataset.v;sync();later()});
$('#pick').onclick=()=>$('#file').click();$('#file').onchange=safe(async e=>{const f=[...e.target.files];e.target.value='';if(f.length)await take(f)});$('#nopic').onclick=()=>setPic();
cv.ondragover=e=>{e.preventDefault();cv.classList.add('drop')};cv.ondragleave=()=>cv.classList.remove('drop');cv.ondrop=safe(async e=>{e.preventDefault();cv.classList.remove('drop');const f=[...e.dataTransfer.files];if(!f.length)return toast('نزّل الصورة على جهازك الأول وبعدها اسحبها');await take(f)});
document.addEventListener('paste',safe(async e=>{if(tab!=='studio')return;const f=[...e.clipboardData.files].filter(x=>x.type.startsWith('image/'));if(f.length){e.preventDefault();await take(f)}}));
let d=null;cv.onpointerdown=e=>{const q=at(e),j=Stick.hit(texts,q,cv.width,cv.height);if(j!==ta){ta=j;sync()}if(j>=0){flash();d={q,k:texts[j],s:{...texts[j]}};return cv.setPointerCapture(e.pointerId)}if(!pic)return;const i=hit(q);if(i!==act){focus(i);sync()}flash();d={q,p:{...P[act]}};cv.setPointerCapture(e.pointerId)};
cv.onpointermove=e=>{if(!d)return;if(d.s){const n=at(e);Stick.drag(d.k,d.s,n.x-d.q.x,n.y-d.q.y,cv.width,cv.height,'place');return draw()}const[W,H]=S[size],b=box(act),p=P[act],n=at(e),q=v=>Math.min(1,Math.max(0,v)),X=n.x-d.q.x,Y=n.y-d.q.y;if(over2()&&act&&grip==='place'){p.ix=q(d.p.ix+X/W);p.iy=q(d.p.iy+Y/H);return draw()}if(b.w0-b.w<-1)p.x=q(d.p.x+X/(b.w0-b.w));if(b.h0-b.h<-1)p.y=q(d.p.y+Y/(b.h0-b.h));draw()};cv.onpointerup=cv.onpointercancel=()=>d=null;
$('#ask').onclick=safe(async()=>{if(!story&&!$('#head').value.trim())throw Error('اكتب الخبر في العنوان الأول');await copy(prompt());toast('اتنسخ. الصقه في ChatGPT أو Claude')});
$('#reply').oninput=e=>{if(e.target.value.trim()&&readReply(e.target.value)){e.target.value='';toast('اتملى التصميم والكابشن. راجعهم')}};
$('#reply').addEventListener('paste',()=>setTimeout(()=>{if($('#reply').value.trim())toast('ما لقيتش كلام في الرد. انسخه تاني')},60));
if(isSecureContext&&navigator.clipboard?.readText){$('#pst').hidden=false;$('#pst').onclick=async()=>{let t;try{t=await navigator.clipboard.readText()}catch{return toast('اضغط مطوّل في الخانة واختار لصق')}
 if(/^إنت محرر أخبار/.test(t.trim()))return toast('ده طلب الصياغة نفسه. انسخ رد ChatGPT الأول');toast(t.trim()&&readReply(t)?'اتملى التصميم والكابشن. راجعهم':'مفيش كلام منسوخ')}}
$('#cpcap').onclick=safe(async()=>{if(!$('#caption').value.trim())throw Error('الكابشن لسه فاضي');await copy($('#caption').value);toast('اتنسخ الكابشن')});
$('#dl').onclick=safe(async()=>{if(kind==='free'){if(!pic&&!texts.length)throw Error('حط صورة أو اكتب كلام الأول')}else if(!$('#head').value.trim())throw Error('اكتب العنوان الأول');if(kind==='quote'&&!$('#small').value.trim())throw Error('اكتب اسم صاحب الكلام');await boot;clearTimeout(sel);sel=0;draw();
 if(onPhone&&touch){$('#shot img').src=cv.toDataURL('image/png');$('#shot').hidden=false;const b=await new Promise(r=>cv.toBlob(r,'image/png')),f=new File([b],page+'-'+Date.now()+'.png',{type:'image/png'}),can=!!(navigator.canShare&&navigator.canShare({files:[f]}));$('#share').hidden=!can;
  $('#share').onclick=async()=>{try{await navigator.share({files:[f]})}catch(e){if(e.name!=='AbortError')toast('المشاركة ما اشتغلتش. اضغط مطوّل على الصورة واحفظها')}};return save(true)}
 const bl=await new Promise(r=>cv.toBlob(r,'image/png'));const t=new Date(),n=x=>String(x).padStart(2,'0');const a=el('a',{href:URL.createObjectURL(bl),download:`${page}-${t.getFullYear()}${n(t.getMonth()+1)}${n(t.getDate())}-${n(t.getHours())}${n(t.getMinutes())}${n(t.getSeconds())}.png`});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);await save(true);toast('اتحمّل التصميم')});
$('#stadd').onclick=()=>{if(texts.length>=8)return toast('لحد 8 نصوص');texts.push(Stick.text(texts.length));ta=texts.length-1;sync();flash()};
$('#fresh').onclick=safe(async()=>{if((P.length||texts.length||F.some(k=>$('#'+k).value))&&!confirm('تبدأ تصميم جديد فاضي؟'))return;await keepNow();if(id)await save();id=null;story=null;kind=th().kind;size=th().size;[...F,'reply'].forEach(k=>$('#'+k).value='');$('#sname').textContent='تصميم جديد';$('#slinks').textContent='اكتب الخبر وحط الصور، أو اختار خبر من صفحة الأخبار.';texts=[];ta=-1;setPic();last='';await keepNow()});
$('#pub').onclick=safe(async()=>{await save();await api('status',{id,status:'published'});toast('اتسجل إنه اتنشر')});

async function open(r){await keepNow();if(id)await safe(()=>save())();let q={};try{q=await api('draft?id='+r.id);if(r.status==='new')await api('status',{id:r.id,status:'selected'})}catch(e){return toast(e.message)}
 id=r.id;story=r;kind=q.kind||(r.urgent.length?'urgent':'news');size=q.size||th().size;F.forEach(k=>$('#'+k).value=q[k]||'');if(!q.head)$('#head').value=r.title;if(!q.kind&&!th().noTag)$('#tag').value=r.sections[0];$('#reply').value='';
 $('#sname').textContent=r.title;$('#sname').dir='auto';$('#slinks').replaceChildren('المصدر: ',...r.sources.flatMap((s,i)=>[i?'، ':'',link(s.link,s.source)]));setPic();restore();$('[data-tab=studio]').click();scrollTo(0,0)}
return{open,show(){sync()},leave:async()=>{await keepNow();await save()},
 reset(){id=null;story=null;kind=th().kind;size=th().size;[...F,'reply'].forEach(k=>$('#'+k).value='');$('#sname').textContent='تصميم جديد';$('#slinks').textContent='اختار خبر من صفحة الأخبار ودوس «صمّم»، أو اكتب هنا من الأول.';loading++;setPic();restore()}}})();
