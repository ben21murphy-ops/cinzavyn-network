/* Thumbnail tab: YouTube thumbnails for a live match and for match highlights.
   A small layer editor: move, resize, turn, hide, order, add and delete pictures, words, shapes and players.
   Designs are kept in S.thumb, so they are saved with everything else in OBS. */
window.ThumbTab=(()=>{
const W=1920,H=1080,$t=s=>document.querySelector('#th '+s);
const TEXT={en:['MATCH','HIGHLIGHTS'],es:['MEJORES','MOMENTOS'],pt:['MELHORES','MOMENTOS']};
/* background themes; panel, accent and second accent colour the shapes that belong to the template */
const THEMES={
 cn:{n:'CN',po:.86,panel:'#081126',accent:'#19C3FF',accent2:'#19C3FF',logo:'/banners/cn-dark.png'},
 pcs:{n:'PCS',po:1,panel:'#0A1C4D',accent:'#FFFFFF',accent2:'#FFFFFF',logo:'/banners/pcs-badge.png'},
 emf:{n:'EMF',po:.92,panel:'#06123A',accent:'#12B57C',accent2:'#FF5A14',logo:'/banners/emf-ball.png'}};
let doc=null,tpl='live',sel=null,cv=null,cx=null,zoom=.5,drag=null,undo=[],redo=[],built=false,busy=new Set,snapX=null,snapY=null;
const pics=new Map;
const uid=()=>Math.random().toString(36).slice(2,9);
const clone=o=>JSON.parse(JSON.stringify(o));
const esc=s=>String(s);
const mk=(t,a={},...kids)=>{const e=document.createElement(t);for(const[k,v]of Object.entries(a)){if(k=='class')e.className=v;else if(k=='on')for(const[ev,f]of Object.entries(v))e.addEventListener(ev,f);else if(k in e&&k!='list')e[k]=v;else e.setAttribute(k,v)}e.append(...kids);return e};
const say=m=>{const e=$t('#thSay');if(e)e.textContent=m};

/* ---------- pictures */
function pic(src){if(!src)return null;let p=pics.get(src);if(!p){p={ok:false,img:null};pics.set(src,p);Kit.im(src).then(i=>{p.img=i;p.ok=true;paint()}).catch(()=>{p.bad=true;paint()})}return p.ok?p.img:null}
const blob=c=>new Promise(r=>c.toBlob(r,'image/png'));
let nth=0;
/* a picture is saved next to the boards as lay-th..., so the design still has it after OBS restarts */
async function keep(src){
 let c=src;if(!src.getContext){c=document.createElement('canvas');c.width=src.naturalWidth||src.width;c.height=src.naturalHeight||src.height;c.getContext('2d').drawImage(src,0,0)}
 const big=Math.max(c.width,c.height);if(big>2000){const z=2000/big,t=document.createElement('canvas');t.width=Math.round(c.width*z);t.height=Math.round(c.height*z);const x=t.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(c,0,0,t.width,t.height);c=t}
 const f='lay-th'+Date.now().toString(36)+(nth++).toString(36);
 try{await api('/board?name='+f,{method:'POST',body:await blob(c),ms:30000});const src='/boards/'+f+'.png';const p={ok:true,img:c};pics.set(src,p);return src}
 catch{const u=c.toDataURL('image/png');pics.set(u,{ok:true,img:c});say('OBS isn’t answering, so this picture won’t be kept after a restart.');return u}}
function trim(img){const c=document.createElement('canvas');c.width=img.naturalWidth||img.width;c.height=img.naturalHeight||img.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0);
 const d=x.getImageData(0,0,c.width,c.height).data;let a=c.width,b=c.height,e=-1,f=-1;
 for(let y=0;y<c.height;y++)for(let i=0;i<c.width;i++)if(d[(y*c.width+i)*4+3]>8){if(i<a)a=i;if(i>e)e=i;if(y<b)b=y;if(y>f)f=y}
 if(e<0)return c;const t=document.createElement('canvas');t.width=e-a+1;t.height=f-b+1;t.getContext('2d').drawImage(c,-a,-b);return t}
function pickFile(){return new Promise(r=>{const i=mk('input',{type:'file',accept:'image/*'});i.onchange=()=>{const f=i.files[0];if(!f)return r(null);const u=URL.createObjectURL(f);Kit.im(u).then(r,()=>{say('That file isn’t a picture.');r(null)})};i.click()})}

/* ---------- the match, from the rest of the page */
const T=k=>S[k];
const teamOf=k=>{const t=T(k);return{name:t.name||(k=='home'?'Home':'Away'),short:(typeof short=='function'?short(t):(t.name||k).slice(0,3).toUpperCase())||(k=='home'?'HOM':'AWY'),crest:t.badge?'/'+t.badge:''}};
function people(){const o=[];for(const k of['home','away'])for(const list of['players','subs'])(T(k)[list]||[]).forEach((p,i)=>{if(p&&p.id&&p.state=='ok')o.push({k,list,i,p,label:`${teamOf(k).short} · ${p.name||p.user||p.who}${p.pos?' ('+p.pos+')':''}`})});return o}
function bestOf(k,skip){const L=people().filter(q=>q.k==k&&q.list=='players'&&!(skip&&skip.i==q.i&&skip.k==q.k));return L.length?L[L.length-1]:null}

/* ---------- templates */
function fields(){const s=S.score||[0,0];return{home:teamOf('home'),away:teamOf('away'),comp:(S.title||'Competition').toUpperCase(),brand:'CINZAVYN NETWORK',lang:'en',t1:TEXT.en[0],t2:TEXT.en[1],s1:String(s[0]??0),s2:String(s[1]??0)}}
const text=(n,bind,x,y,w,h,o={})=>({id:uid(),type:'text',n,bind,x,y,w,h,r:0,o:1,t:'',font:'BC',weight:800,size:Math.round(h*.86),color:'#FFFFFF',stroke:'',sw:0,align:'center',italic:false,shadow:true,ls:0,...o});
const img=(n,bind,x,y,w,h,src='',o={})=>({id:uid(),type:'img',n,bind,x,y,w,h,r:0,o:1,src,fit:true,...o});
const shape=(n,role,x,y,w,h,kind,slant,o={})=>({id:uid(),type:'shape',n,role,x,y,w,h,r:0,o:1,kind,slant,color:'#06123A',...o});
/* players are placed by the middle of their box, its top and their height; the width follows the picture */
const player=(n,mid,y,h,pl)=>({id:uid(),type:'player',n,x:Math.round(mid-h*.35),y,w:Math.round(h*.7),h,r:0,o:1,src:'',fit:true,pl});
function build(which,theme='cn'){
 const f=fields(),L=[{id:uid(),type:'bg',n:'Background',x:0,y:0,w:W,h:H,r:0,o:1,theme,src:'',lock:true}];
 if(which=='live'){
  const a=bestOf('home'),b=bestOf('away');
  L.push(player('Player 2',830,300,800,b?{k:b.k,list:b.list,i:b.i,kit:'away',pose:'cross'}:{k:'away',list:'players',i:-1,kit:'away',pose:'cross'}),
   player('Player 1',390,190,910,a?{k:a.k,list:a.list,i:a.i,kit:'home',pose:'point'}:{k:'home',list:'players',i:-1,kit:'home',pose:'point'}),
   shape('Side panel','panel',1150,0,770,H,'slantL',.18),
   shape('Side line','accent',1134,0,155,H,'bandL',139/155,{o:1}),
   img('CN logo','logo',1336,46,90,102,'/banners/cn-dark.png'),
   text('Network name','brand',1440,58,440,76,{align:'left',size:62,weight:800,ls:2}),
   img('Home crest','home.crest',1300,236,200,200),
   text('Home name','home.short',1530,236,350,200,{size:190}),
   text('Versus','vs',1600,446,200,80,{t:'×',size:80,weight:600,shadow:false,color:'#CFE3FF'}),
   img('Away crest','away.crest',1300,536,200,200),
   text('Away name','away.short',1530,536,350,200,{size:190}),
   img('Competition logo','theme.logo',1300,850,140,140,''),
   text('Competition','comp',1460,880,440,84,{align:'left',size:64,weight:700}))
 }else{
  const s1=+f.s1||0,s2=+f.s2||0,win=s2>s1?'away':'home',m=bestOf(win);
  L.push(player('MVP',1420,90,1010,m?{k:m.k,list:m.list,i:m.i,kit:win,pose:'muscle'}:{k:win,list:'players',i:-1,kit:win,pose:'muscle'}),
   shape('Title panel','panel',0,0,980,H,'slantR',.14,{o:1}),
   shape('Panel line','accent',843,0,159,H,'bandL',137/159,{o:1}),
   text('Title line 1','t1',60,70,780,210,{size:200,align:'left'}),
   text('Title line 2','t2',60,280,780,120,{size:112,align:'left'}),
   img('Home crest','home.crest',60,520,200,200),
   text('Home score','s1',280,505,150,230,{size:220}),
   img('Competition logo','theme.logo',448,570,104,104,''),
   text('Away score','s2',570,505,150,230,{size:220}),
   img('Away crest','away.crest',740,520,200,200))
 }
 return{tpl:which,f,L,theme}}
function cur(){S.thumb=S.thumb||{};if(!S.thumb[tpl])S.thumb[tpl]=build(tpl);return S.thumb[tpl]}

/* ---------- drawing */
function bound(L){const f=doc.f;switch(L.bind){case'home.short':return f.home.short;case'away.short':return f.away.short;case'comp':return f.comp;case'brand':return f.brand;case't1':return f.t1;case't2':return f.t2;case's1':return f.s1;case's2':return f.s2;default:return L.t}}
function srcOf(L){if(L.bind=='home.crest')return doc.f.home.crest;if(L.bind=='away.crest')return doc.f.away.crest;if(L.bind=='theme.logo'&&!L.src)return THEMES[doc.theme]?.logo||'';return L.src}
function background(x,L){
 const th=L.theme;
 if(th=='custom'){const i=pic(L.src);if(i){const z=Math.max(W/i.width,H/i.height);x.drawImage(i,(W-i.width*z)/2,(H-i.height*z)/2,i.width*z,i.height*z)}else{x.fillStyle='#0A1C4D';x.fillRect(0,0,W,H)}return}
 const lin=(a,b,stops)=>{const g=x.createLinearGradient(...a,...b);stops.forEach(([o,c])=>g.addColorStop(o,c));return g};
 const poly=(pts,fill)=>{x.beginPath();pts.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fillStyle=fill;x.fill()};
 if(th=='pcs'){
  x.fillStyle=lin([0,0],[W,H],[[0,'#FF8A1F'],[.55,'#FF6A00'],[1,'#E04E00']]);x.fillRect(0,0,W,H);
  poly([[0,0],[760,0],[260,H],[0,H]],'rgba(255,255,255,.07)');poly([[420,0],[980,0],[600,H],[90,H]],'rgba(255,255,255,.05)');
  poly([[1180,0],[1500,0],[1020,H],[760,H]],'rgba(255,190,120,.10)');poly([[W,0],[W,620],[1380,0]],'rgba(120,30,0,.18)');
  x.fillStyle=lin([0,H*.55],[0,H],[[0,'rgba(120,30,0,0)'],[1,'rgba(120,30,0,.35)']]);x.fillRect(0,H*.55,W,H*.45)
 }else if(th=='emf'){
  x.fillStyle=lin([0,0],[W,H],[[0,'#0B2160'],[.6,'#081A4C'],[1,'#050F33']]);x.fillRect(0,0,W,H);
  x.save();x.strokeStyle='rgba(120,160,255,.10)';x.lineWidth=46;for(const[c,r]of[[[260,1260],620],[[260,1260],880],[[1700,-200],520],[[1700,-200],760]]){x.beginPath();x.arc(...c,r,0,Math.PI*2);x.stroke()}x.restore();
  poly([[0,0],[W,0],[W,12],[0,12]],lin([0,0],[W,0],[[0,'#12B57C'],[.5,'#12B57C'],[.5,'#FF5A14'],[1,'#FF5A14']]));
  poly([[0,H-150],[700,H],[0,H]],'rgba(18,181,124,.20)');poly([[W,H-260],[W,H],[1240,H]],'rgba(255,90,20,.16)');
  x.fillStyle=lin([0,0],[0,H],[[0,'rgba(0,0,0,0)'],[1,'rgba(0,0,20,.35)']]);x.fillRect(0,0,W,H)
 }else if(th=='plain'){x.fillStyle=L.color||'#0A1C4D';x.fillRect(0,0,W,H)}
 else{ /* cn */
  x.fillStyle=lin([0,0],[W,H],[[0,'#0B1A3E'],[.5,'#070F27'],[1,'#03060F']]);x.fillRect(0,0,W,H);
  const r=x.createRadialGradient(560,520,40,560,520,900);r.addColorStop(0,'rgba(25,195,255,.30)');r.addColorStop(1,'rgba(25,195,255,0)');x.fillStyle=r;x.fillRect(0,0,W,H);
  poly([[300,0],[520,0],[120,H],[-100,H]],'rgba(25,195,255,.08)');poly([[640,0],[700,0],[300,H],[240,H]],'rgba(25,195,255,.16)');poly([[980,0],[1010,0],[610,H],[580,H]],'rgba(255,255,255,.06)');
  x.save();x.globalAlpha=.07;x.strokeStyle='#9FDFFF';x.lineWidth=1;for(let i=0;i<W;i+=60){x.beginPath();x.moveTo(i,0);x.lineTo(i,H);x.stroke()}for(let j=0;j<H;j+=60){x.beginPath();x.moveTo(0,j);x.lineTo(W,j);x.stroke()}x.restore();
  x.fillStyle=lin([0,H*.6],[0,H],[[0,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,.45)']]);x.fillRect(0,H*.6,W,H*.4)
 }}
function path(x,L){const{w,h}=L,s=Math.max(0,Math.min(1,L.slant??0))*w;x.beginPath();
 if(L.kind=='slantR'){x.moveTo(0,0);x.lineTo(w,0);x.lineTo(w-s,h);x.lineTo(0,h)}
 else if(L.kind=='slantL'){x.moveTo(s,0);x.lineTo(w,0);x.lineTo(w,h);x.lineTo(0,h)}
 else if(L.kind=='bandL'){x.moveTo(s,0);x.lineTo(w,0);x.lineTo(w-s,h);x.lineTo(0,h)}
 else if(L.kind=='bandR'){x.moveTo(0,0);x.lineTo(w-s,0);x.lineTo(w,h);x.lineTo(s,h)}
 else if(L.kind=='circle')x.ellipse(w/2,h/2,w/2,h/2,0,0,Math.PI*2);
 else x.rect(0,0,w,h);x.closePath()}
function shapeColour(L){const th=THEMES[doc.theme]||THEMES.cn;if(L.own)return L.color;if(L.role=='panel')return th.panel;if(L.role=='accent'){return th.accent==th.accent2?th.accent:null}return L.color}
function drawLayer(x,L,edit){
 if(L.hide)return;x.save();x.globalAlpha=L.o??1;if(L.role=='panel'&&!L.own&&L.type=='shape')x.globalAlpha*=THEMES[doc.theme]?.po??1;
 if(L.type=='bg'){background(x,L);x.restore();return}
 x.translate(L.x+L.w/2,L.y+L.h/2);x.rotate((L.r||0)*Math.PI/180);if(L.flip)x.scale(-1,1);x.translate(-L.w/2,-L.h/2);
 if(L.type=='shape'){path(x,L);const c=shapeColour(L);if(c)x.fillStyle=c;else{const th=THEMES[doc.theme];const g=x.createLinearGradient(0,0,0,L.h);g.addColorStop(0,th.accent);g.addColorStop(.5,th.accent);g.addColorStop(.5,th.accent2);g.addColorStop(1,th.accent2);x.fillStyle=g}x.fill()}
 else if(L.type=='img'||L.type=='player'){const src=srcOf(L),i=pic(src);
  if(i){let w=L.w,h=L.h,ox=0,oy=0;if(L.fit){const z=Math.min(L.w/i.width,L.h/i.height);w=i.width*z;h=i.height*z;ox=(L.w-w)/2;oy=L.anchor=='bottom'?L.h-h:(L.h-h)/2}
   if(L.type=='player'||L.bind){x.shadowColor='rgba(0,0,0,.45)';x.shadowBlur=30;x.shadowOffsetY=10}
   x.drawImage(i,ox,oy,w,h)}
  else if(edit){if(L.type=='player'&&L.pl&&L.pl.i>=0&&src&&pics.get(src)?.bad&&!busy.has(L.id)&&!L.retried){L.retried=1;setTimeout(()=>drawPlayer(L,true))}x.setLineDash([16,12]);x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=3;x.strokeRect(0,0,L.w,L.h);x.fillStyle='rgba(255,255,255,.75)';x.font='600 34px BC,Arial';x.textAlign='center';
   x.fillText(busy.has(L.id)?'Drawing player...':L.type=='player'&&!(L.pl&&L.pl.i>=0)?'Pick a player':src&&pics.get(src)?.bad?'Picture missing':src?'Loading...':'Add a picture',L.w/2,L.h/2,L.w-20)}}
 else if(L.type=='text'){const t=String(bound(L)??'');const lines=t.split('\n');x.font=`${L.italic?'italic ':''}${L.weight||800} ${L.size}px ${L.font=='OF'?'OF':'BC'},Arial`;try{x.letterSpacing=(L.ls||0)+'px'}catch{}
  x.textBaseline='middle';const lh=L.size*1.0,tot=lh*lines.length;
  lines.forEach((s,n)=>{const mw=x.measureText(s).width,sq=mw>L.w?L.w/mw:1,yy=L.h/2-tot/2+lh*(n+.5)+L.size*.04;let xx=L.align=='left'?0:L.align=='right'?L.w:L.w/2;
   x.save();x.translate(xx,yy);x.scale(sq,1);x.textAlign=L.align||'center';
   if(L.shadow){x.shadowColor='rgba(0,0,0,.5)';x.shadowBlur=L.size*.12;x.shadowOffsetY=L.size*.04}
   if(L.stroke&&L.sw>0){x.lineJoin='round';x.strokeStyle=L.stroke;x.lineWidth=L.sw*2;x.strokeText(s,0,0);x.shadowColor='transparent'}
   x.fillStyle=L.color||'#fff';x.fillText(s,0,0);x.restore()})}
 x.restore()}
function render(x,edit){x.clearRect(0,0,W,H);for(const L of doc.L)drawLayer(x,L,edit)}
function corners(L){const c=Math.cos((L.r||0)*Math.PI/180),s=Math.sin((L.r||0)*Math.PI/180),cx0=L.x+L.w/2,cy0=L.y+L.h/2;return[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[cx0+a*L.w/2*c-b*L.h/2*s,cy0+a*L.w/2*s+b*L.h/2*c])}
function paint(){if(!cx||!doc)return;render(cx,true);const L=doc.L.find(q=>q.id==sel);
 if(snapX!=null||snapY!=null){cx.save();cx.strokeStyle='#FF3DCB';cx.lineWidth=2/zoom;if(snapX!=null){cx.beginPath();cx.moveTo(snapX,0);cx.lineTo(snapX,H);cx.stroke()}if(snapY!=null){cx.beginPath();cx.moveTo(0,snapY);cx.lineTo(W,snapY);cx.stroke()}cx.restore()}
 if(L&&!L.hide&&L.type!='bg'){const p=corners(L),hs=9/zoom;cx.save();cx.strokeStyle='#19C3FF';cx.lineWidth=2/zoom;cx.beginPath();p.forEach(([a,b],i)=>i?cx.lineTo(a,b):cx.moveTo(a,b));cx.closePath();cx.stroke();
  for(const[a,b]of handles(L))if(a!=null){cx.fillStyle='#fff';cx.fillRect(a-hs,b-hs,hs*2,hs*2);cx.strokeRect(a-hs,b-hs,hs*2,hs*2)}
  const[rx,ry]=rotHandle(L);cx.beginPath();cx.arc(rx,ry,hs*1.1,0,Math.PI*2);cx.fillStyle='#19C3FF';cx.fill();cx.restore()}}
/* handle n: 0-3 corners, 4-7 edge middles */
function handles(L){const p=corners(L),m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];return[...p,m(p[0],p[1]),m(p[1],p[2]),m(p[2],p[3]),m(p[3],p[0])]}
function rotHandle(L){const a=(L.r||0)*Math.PI/180,cx0=L.x+L.w/2,cy0=L.y+L.h/2,d=L.h/2+60/zoom;return[cx0+Math.sin(a)*d,cy0-Math.cos(a)*d]}
function local(L,px,py){const a=-(L.r||0)*Math.PI/180,dx=px-(L.x+L.w/2),dy=py-(L.y+L.h/2);return[dx*Math.cos(a)-dy*Math.sin(a),dx*Math.sin(a)+dy*Math.cos(a)]}

/* ---------- history and saving */
function snap(){undo.push(JSON.stringify(doc));if(undo.length>60)undo.shift();redo=[]}
let svT;function store(){S.thumb[tpl]=doc;clearTimeout(svT);svT=setTimeout(()=>typeof save=='function'&&save(),400)}
function changed(noSnap){if(!noSnap)snap();store();paint();layersUI();propsUI();fieldsUI()}
function back(){if(!undo.length)return;redo.push(JSON.stringify(doc));doc=JSON.parse(undo.pop());S.thumb[tpl]=doc;if(!doc.L.some(q=>q.id==sel))sel=null;store();paint();layersUI();propsUI();fieldsUI()}
function fwd(){if(!redo.length)return;undo.push(JSON.stringify(doc));doc=JSON.parse(redo.pop());S.thumb[tpl]=doc;store();paint();layersUI();propsUI();fieldsUI()}

/* ---------- players */
async function drawPlayer(L,force){
 const pl=L.pl;if(!pl||pl.i<0)return;const q=(T(pl.k)?.[pl.list]||[])[pl.i];if(!q||!q.id||q.state!='ok'){say('That player isn’t in the line-ups any more. Pick another one.');return}
 const kitT=T(pl.kit=='own'?pl.k:String(pl.kit||pl.k).startsWith('away')?'away':'home'),opt={pose:Kit.POSES[pl.pose]?pl.pose:'stand',gk:/gk$/.test(pl.kit||''),own:pl.kit=='own'};
 const key='th'+hash(JSON.stringify([q.id,q.items,q.head,q.skin,opt,pl.kit=='own'?[q.shirt,q.pants]:[kitT.ids,kitT.color,kitT.shorts,kitT.gk,kitT.badge,kitT.kit]]));
 if(!force&&L.src&&L.key==key)return;if(busy.has(L.id))return;busy.add(L.id);paint();say('Drawing '+(q.name||q.user||'the player')+'...');
 try{const job=jobs.then(()=>picture(kitT,{...q},opt,key));jobs=job.catch(()=>{});const r=await job;if(!r)throw Error('none');
  const im=await Kit.im(r.url+(r.url.includes('?')?'&':'?')+Date.now()),src=await keep(trim(im));
  const D=S.thumb[tpl]?.L.find(z=>z.id==L.id)||L,t=pics.get(src)?.img;if(t&&D.type=='player'){const mid=D.x+D.w/2,w=Math.round(D.h*t.width/t.height);D.w=w;D.x=Math.round(mid-w/2)}D.src=src;D.key=key;delete D.retried;store();if(D.id==sel)propsUI();say('')}
 catch(e){say(e&&e.message&&e.message!='none'?e.message:'Couldn’t draw that player. Try again.')}
 finally{busy.delete(L.id);paint();propsUI()}}
function drawAll(){for(const L of doc.L)if(L.type=='player'&&L.pl&&L.pl.i>=0&&!L.src)drawPlayer(L)}

/* ---------- canvas interaction */
function at(e){const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height]}
function hit(px,py){for(let i=doc.L.length-1;i>=0;i--){const L=doc.L[i];if(L.hide||L.lock||L.type=='bg')continue;const[a,b]=local(L,px,py);if(Math.abs(a)<=L.w/2&&Math.abs(b)<=L.h/2)return L}return null}
function down(e){if(!doc)return;cv.setPointerCapture(e.pointerId);const[px,py]=at(e),L=doc.L.find(q=>q.id==sel),tol=14/zoom;
 if(L&&!L.lock&&L.type!='bg'){const[rx,ry]=rotHandle(L);if(Math.hypot(px-rx,py-ry)<tol*1.4){drag={mode:'rot',L,start:JSON.stringify(doc)};return}
  const hs=handles(L);for(let n=0;n<8;n++)if(Math.hypot(px-hs[n][0],py-hs[n][1])<tol){drag={mode:'size',n,L,o:{...L},start:JSON.stringify(doc),px,py};return}}
 const h=hit(px,py);sel=h?h.id:null;if(h)drag={mode:'move',L:h,dx:px-h.x,dy:py-h.y,start:JSON.stringify(doc)};paint();layersUI();propsUI()}
function move(e){if(!drag)return;const[px,py]=at(e),L=drag.L;drag.moved=true;snapX=snapY=null;
 if(drag.mode=='move'){let x=px-drag.dx,y=py-drag.dy;if(!e.altKey){const c=x+L.w/2,m=y+L.h/2;for(const g of[W/2,0,W]){if(Math.abs(c-g)<10){x=g-L.w/2;snapX=g}if(Math.abs(x-g)<10){x=g;snapX=g}if(Math.abs(x+L.w-g)<10){x=g-L.w;snapX=g}}for(const g of[H/2,0,H]){if(Math.abs(m-g)<10){y=g-L.h/2;snapY=g}if(Math.abs(y-g)<10){y=g;snapY=g}if(Math.abs(y+L.h-g)<10){y=g-L.h;snapY=g}}}L.x=Math.round(x);L.y=Math.round(y)}
 else if(drag.mode=='rot'){let a=Math.atan2(px-(L.x+L.w/2),-(py-(L.y+L.h/2)))*180/Math.PI;if(e.shiftKey)a=Math.round(a/15)*15;else for(const s of[0,90,180,-90,-180])if(Math.abs(a-s)<3)a=s;L.r=Math.round(a*10)/10}
 else{const o=drag.o,n=drag.n,[ax,ay]=local(o,px,py),[bx,by]=local(o,drag.px,drag.py),dx=ax-bx,dy=ay-by;
  const sx=[-1,1,1,-1,0,1,0,-1][n],sy=[-1,-1,1,1,-1,0,1,0][n];let w=Math.max(10,o.w+sx*dx),h=Math.max(10,o.h+sy*dy);
  const keepRatio=n<4&&(L.type!='shape'&&L.type!='text'?!e.shiftKey:e.shiftKey||L.type=='text');if(keepRatio){const z=Math.max(w/o.w,h/o.h);w=o.w*z;h=o.h*z}
  /* the opposite side stays put */
  const a=(o.r||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),mx=sx*(w-o.w)/2,my=sy*(h-o.h)/2,cx0=o.x+o.w/2+mx*c-my*s,cy0=o.y+o.h/2+mx*s+my*c;
  L.w=Math.round(w);L.h=Math.round(h);L.x=Math.round(cx0-w/2);L.y=Math.round(cy0-h/2);if(L.type=='text'&&sy)L.size=Math.max(8,Math.round(o.size*h/o.h))}
 paint();propsUI(true)}
function up(){if(drag&&drag.moved){undo.push(drag.start);redo=[];if(undo.length>60)undo.shift();store();layersUI();propsUI()}drag=null;snapX=snapY=null;paint()}
function key(e){if(!$t('#thCanvas')||$('#th').hidden)return;const tg=e.target;if(tg&&(tg.tagName=='INPUT'||tg.tagName=='TEXTAREA'||tg.tagName=='SELECT'||tg.isContentEditable))return;
 const c=e.ctrlKey||e.metaKey;if(c&&e.key.toLowerCase()=='z'){e.preventDefault();e.shiftKey?fwd():back();return}if(c&&e.key.toLowerCase()=='y'){e.preventDefault();fwd();return}
 const L=doc.L.find(q=>q.id==sel);if(!L)return;
 if(e.key=='Delete'||e.key=='Backspace'){e.preventDefault();del(L);return}
 if(c&&e.key.toLowerCase()=='d'){e.preventDefault();dup(L);return}
 const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(d&&!L.lock){e.preventDefault();snap();const k=e.shiftKey?10:1;L.x+=d[0]*k;L.y+=d[1]*k;changed(true)}}
function del(L){if(L.type=='bg')return say('The background can’t be deleted. Pick another one at the top.');snap();doc.L=doc.L.filter(q=>q!==L);sel=null;changed(true)}
function dup(L){if(L.type=='bg')return;snap();const n={...clone(L),id:uid(),n:L.n+' copy',x:L.x+30,y:L.y+30};if(n.bind&&n.type=='text'){n.t=bound(L);delete n.bind}doc.L.splice(doc.L.indexOf(L)+1,0,n);sel=n.id;changed(true)}
function order(L,d){const i=doc.L.indexOf(L),j=i+d;if(j<1||j>=doc.L.length||L.type=='bg')return;snap();doc.L.splice(i,1);doc.L.splice(j,0,L);changed(true)}
function add(L){snap();doc.L.push(L);sel=L.id;changed(true)}

/* ---------- panels */
function layersUI(){const box=$t('#thLayers');if(!box)return;box.replaceChildren();
 for(const L of[...doc.L].reverse()){const row=mk('div',{class:'thRow'+(L.id==sel?' on':'')});
  const eye=mk('button',{class:'thIco',title:L.hide?'Show':'Hide','aria-label':(L.hide?'Show ':'Hide ')+L.n,textContent:L.hide?'◌':'●',on:{click:e=>{e.stopPropagation();snap();L.hide=!L.hide;changed(true)}}});
  const lock=mk('button',{class:'thIco',title:L.lock?'Unlock':'Lock','aria-label':(L.lock?'Unlock ':'Lock ')+L.n,textContent:L.lock?'🔒':'🔓',on:{click:e=>{e.stopPropagation();snap();L.lock=!L.lock;changed(true)}}});
  const kind={bg:'Background',img:'Picture',text:'Words',shape:'Shape',player:'Player'}[L.type];
  row.append(eye,lock,mk('span',{class:'thName',textContent:L.n}),mk('small',{textContent:kind}));row.onclick=()=>{sel=L.id;paint();layersUI();propsUI()};box.append(row)}}
const num=(lab,v,set,o={})=>{const i=mk('input',{type:'number',value:Math.round(v*100)/100,step:o.step||1,...(o.min!=null?{min:o.min}:{}),...(o.max!=null?{max:o.max}:{})});i.onchange=()=>{const n=parseFloat(i.value);if(!isNaN(n)){snap();set(n);changed(true)}};return mk('label',{class:'thF'},mk('span',{textContent:lab}),i)};
const col=(lab,v,set)=>{const i=mk('input',{type:'color',value:/^#[0-9a-f]{6}$/i.test(v||'')?v:'#ffffff'});i.oninput=()=>{set(i.value);store();paint()};i.onchange=()=>{changed()};return mk('label',{class:'thF'},mk('span',{textContent:lab}),i)};
const sel_=(lab,opts,v,set)=>{const s=mk('select');for(const[k,n]of opts)s.append(new Option(n,k));s.value=v;s.onchange=()=>{snap();set(s.value);changed(true)};return mk('label',{class:'thF'},mk('span',{textContent:lab}),s)};
const btn=(t,f,cls='')=>mk('button',{textContent:t,class:cls,on:{click:f}});
function propsUI(light){const box=$t('#thProps');if(!box)return;const L=doc.L.find(q=>q.id==sel);
 if(light&&L&&box.dataset.id==L.id){for(const[k,i]of[['x',0],['y',1],['w',2],['h',3],['r',4]]){const e=box.querySelectorAll('.thGeo input')[i];if(e&&document.activeElement!==e)e.value=Math.round(L[k]||0)}return}
 box.replaceChildren();box.dataset.id=L?L.id:'';
 if(!L){box.append(mk('p',{class:'thHint',textContent:'Click something on the thumbnail, or in Layers, to change it. Drag to move it, drag the white squares to resize, drag the blue dot to turn it. Delete removes it, Ctrl+Z undoes.'}));return}
 const nm=mk('input',{value:L.n,maxLength:40});nm.onchange=()=>{snap();L.n=nm.value.trim()||L.n;changed(true)};box.append(mk('label',{class:'thF wide'},mk('span',{textContent:'Layer name'}),nm));
 if(L.type=='bg'){
  box.append(sel_('Background',[['cn','CN'],['pcs','PCS'],['emf','EMF'],['plain','One colour'],['custom','Your picture']],L.theme,v=>{L.theme=v;if(v=='cn'||v=='pcs'||v=='emf')doc.theme=v}));
  if(L.theme=='plain')box.append(col('Colour',L.color||'#0A1C4D',v=>L.color=v));
  box.append(btn('Use your own picture...',async()=>{const i=await pickFile();if(!i)return;const s=await keep(i);snap();L.theme='custom';L.src=s;changed(true)}));
  box.append(num('Opacity %',(L.o??1)*100,v=>L.o=Math.max(0,Math.min(1,v/100)),{min:0,max:100}));return}
 const geo=mk('div',{class:'thGeo'});geo.append(num('X',L.x,v=>L.x=v),num('Y',L.y,v=>L.y=v),num('Width',L.w,v=>{if(L.type=='text')L.size=Math.max(8,L.size);L.w=Math.max(10,v)}),num('Height',L.h,v=>{if(L.type=='text')L.size=Math.max(8,Math.round(L.size*v/L.h));L.h=Math.max(10,v)}),num('Turn °',L.r||0,v=>L.r=v,{step:1}));box.append(geo);
 const op=mk('input',{type:'range',min:0,max:100,value:Math.round((L.o??1)*100)});op.oninput=()=>{L.o=op.value/100;paint()};op.onchange=()=>{changed()};box.append(mk('label',{class:'thF wide'},mk('span',{textContent:'Opacity'}),op));
 if(L.type=='text'){
  const ta=mk('textarea',{rows:2,value:bound(L)});ta.oninput=()=>{setText(L,ta.value);store();paint();fieldsUI()};ta.onchange=()=>changed();box.append(mk('label',{class:'thF wide'},mk('span',{textContent:'Words'}),ta));
  box.append(sel_('Font',[['BC','Barlow Condensed'],['OF','Outfit']],L.font,v=>L.font=v),sel_('Weight',[['500','Medium'],['600','Semi bold'],['700','Bold'],['800','Extra bold']],String(L.weight),v=>L.weight=+v),
   num('Size',L.size,v=>{const z=v/L.size;L.size=Math.max(8,v);L.h=Math.round(L.h*z)}),sel_('Line up',[['left','Left'],['center','Middle'],['right','Right']],L.align,v=>L.align=v),
   num('Letter space',L.ls||0,v=>L.ls=v),col('Colour',L.color,v=>L.color=v),col('Outline',L.stroke||'#000000',v=>{L.stroke=v;if(!L.sw)L.sw=4}),num('Outline width',L.sw||0,v=>{L.sw=Math.max(0,v);if(!L.stroke)L.stroke='#000000'},{min:0}));
  const ck=(t,k)=>{const i=mk('input',{type:'checkbox',checked:!!L[k]});i.onchange=()=>{snap();L[k]=i.checked;changed(true)};return mk('label',{class:'thChk'},i,t)};box.append(ck('Italic','italic'),ck('Shadow','shadow'))}
 if(L.type=='shape'){box.append(sel_('Shape',[['rect','Box'],['slantR','Slanted right edge'],['slantL','Slanted left edge'],['bandL','Slanted stripe /'],['bandR','Slanted stripe \\'],['circle','Circle']],L.kind,v=>L.kind=v),num('Slant %',Math.round((L.slant||0)*100),v=>L.slant=Math.max(0,Math.min(100,v))/100,{min:0,max:100}),
   col('Colour',shapeColour(L)||L.color,v=>{L.color=v;L.own=true}));if(L.own)box.append(btn('Use the theme colour',()=>{snap();L.own=false;changed(true)}))}
 if(L.type=='img'){
  box.append(btn('Change picture...',async()=>{const i=await pickFile();if(!i)return;const s=await keep(i);snap();setSrc(L,s);changed(true)}));
  const fit=mk('input',{type:'checkbox',checked:!!L.fit});fit.onchange=()=>{snap();L.fit=fit.checked;changed(true)};box.append(mk('label',{class:'thChk'},fit,'Keep its shape'))}
 if(L.type=='player'){
  const ppl=people(),opts=[['-1','Pick a player'],...ppl.map(q=>[`${q.k}|${q.list}|${q.i}`,q.label])],cur=L.pl&&L.pl.i>=0?`${L.pl.k}|${L.pl.list}|${L.pl.i}`:'-1';
  box.append(sel_('Player',opts,opts.some(o=>o[0]==cur)?cur:'-1',v=>{if(v=='-1')return;const[k,list,i]=v.split('|');L.pl={...L.pl,k,list,i:+i};if(!L.pl.kit)L.pl.kit=k;L.src='';L.key='';setTimeout(()=>drawPlayer(L))}));
  if(!ppl.length)box.append(mk('p',{class:'thHint',textContent:'Players come from Line-ups. Add them there first, or use a picture of your own.'}));
  box.append(sel_('Kit',[['home','Home kit'],['homegk','Home goalkeeper kit'],['away','Away kit'],['awaygk','Away goalkeeper kit'],['own','Their own clothes']],L.pl?.kit||'home',v=>{L.pl.kit=v;L.key='';setTimeout(()=>drawPlayer(L))}),
   sel_('Pose',Object.entries(Kit.POSES).map(([k,v])=>[k,v[0]]),L.pl?.pose||'stand',v=>{L.pl.pose=v;L.key='';setTimeout(()=>drawPlayer(L))}));
  box.append(btn(busy.has(L.id)?'Drawing...':'Draw again',()=>drawPlayer(L,true)),btn('Use a picture instead...',async()=>{const i=await pickFile();if(!i)return;const s=await keep(i);snap();L.type='img';L.src=s;delete L.pl;changed(true)}))}
 const row=mk('div',{class:'thBtns'});const fl=mk('input',{type:'checkbox',checked:!!L.flip});fl.onchange=()=>{snap();L.flip=fl.checked;changed(true)};
 row.append(mk('label',{class:'thChk'},fl,'Flip'),btn('Forward',()=>order(L,1)),btn('Back',()=>order(L,-1)),btn('Copy',()=>dup(L)),btn('Delete',()=>del(L),'thDel'));box.append(row)}
function setText(L,v){const f=doc.f;switch(L.bind){case'home.short':f.home.short=v;break;case'away.short':f.away.short=v;break;case'comp':f.comp=v;break;case'brand':f.brand=v;break;case't1':f.t1=v;break;case't2':f.t2=v;break;case's1':f.s1=v;break;case's2':f.s2=v;break;default:L.t=v}}
function setSrc(L,s){if(L.bind=='home.crest')doc.f.home.crest=s;else if(L.bind=='away.crest')doc.f.away.crest=s;else L.src=s}

/* the quick details: teams, score, words */
function fieldsUI(){const box=$t('#thFields'),a=document.activeElement;if(!box||box.contains(a)&&a.tagName=='INPUT')return;box.replaceChildren();const f=doc.f;
 const inp=(lab,v,set,o={})=>{const i=mk('input',{value:v,maxLength:o.max||40,...(o.w?{style:'width:'+o.w}:{})});i.oninput=()=>{set(i.value);store();paint()};i.onchange=()=>changed();return mk('label',{class:'thF'},mk('span',{textContent:lab}),i)};
 for(const k of['home','away']){const t=f[k],c=mk('button',{class:'thCrest',title:'Change the crest','aria-label':'Change the '+k+' crest'});if(t.crest){const i=mk('img',{src:t.crest,alt:''});i.onerror=()=>{c.textContent='+'};c.append(i)}else c.textContent='+';c.onclick=()=>teamPicker(k);
  box.append(mk('div',{class:'thTeam'},c,inp(k=='home'?'Home team':'Away team',t.short,v=>t.short=v.toUpperCase(),{max:12})))}
 if(tpl=='hl'){box.append(mk('div',{class:'thScore'},inp('Home score',f.s1,v=>f.s1=v,{max:3,w:'60px'}),inp('Away score',f.s2,v=>f.s2=v,{max:3,w:'60px'})));
  box.append(inp('Title line 1',f.t1,v=>f.t1=v),inp('Title line 2',f.t2,v=>f.t2=v));
  const lg=mk('div',{class:'thSeg',role:'group','aria-label':'Title language'});for(const[k,n]of[['en','English'],['es','Español'],['pt','Português']])lg.append(btn(n,()=>{snap();f.lang=k;[f.t1,f.t2]=TEXT[k];changed(true)},f.lang==k?'on':''));box.append(lg)}
 else box.append(inp('Network name',f.brand,v=>f.brand=v));
 box.append(inp('Competition',f.comp,v=>f.comp=v,{max:48}),btn('Use the match teams and score',()=>{snap();const m=fields();f.home=m.home;f.away=m.away;f.s1=m.s1;f.s2=m.s2;changed(true);say('Teams and score copied from the match.')}))}
function teamPicker(k){const d=$t('#thPick');d.replaceChildren();const q=mk('input',{placeholder:'Search for a team',maxLength:40}),list=mk('div',{class:'thPickList'}),st=mk('p',{class:'thHint'});
 const close=()=>d.close();
 d.append(mk('h3',{textContent:k=='home'?'Home team':'Away team'}),q,list,st,mk('div',{class:'thBtns'},btn('Use the match team',()=>{snap();doc.f[k]=teamOf(k);changed(true);close()}),btn('Upload a crest...',async()=>{const i=await pickFile();if(!i)return;const s=await keep(i);snap();doc.f[k].crest=s;changed(true);close()}),btn('No crest',()=>{snap();doc.f[k].crest='';changed(true);close()}),btn('Close',close)));
 let tm;q.oninput=()=>{clearTimeout(tm);const v=q.value.trim();list.replaceChildren();if(!v)return;const L=Teams.local(v,typeof mine=='function'?mine():[]).slice(0,18);show(L);tm=setTimeout(async()=>{if(v.length<3)return;try{const more=await Teams.online(v);if(q.value.trim()!=v)return;const have=new Set(L.map(a=>a.t));show(L.concat(more.filter(a=>!have.has(a.t))).slice(0,24))}catch{}},500)};
 function show(L){list.replaceChildren();for(const a of L){const c=mk('span',{class:'thPc'}),b=mk('button',{class:'thPt'},c,mk('span',{textContent:a.n}));if(typeof crestInto=='function')crestInto(c,a);
   b.onclick=async()=>{st.textContent='Getting the crest...';try{const src=await Teams.forStream(a);const im=await Kit.im(src),s=await keep(im);snap();doc.f[k]={name:a.n,short:a.n.replace(/[^\p{L}\p{N}]/gu,'').slice(0,3).toUpperCase(),crest:s};changed(true);close()}catch{st.textContent='That crest didn’t load. Try another one, or upload it.'}};list.append(b)}}
 d.showModal();q.focus()}

/* ---------- adding */
async function addMenu(kind){
 const cx0=W/2,cy0=H/2;
 if(kind=='text')add(text('Words','',cx0-300,cy0-60,600,120,{t:'NEW TEXT',size:100,bind:''}));
 else if(kind=='image'){const i=await pickFile();if(!i)return;const s=await keep(i),z=Math.min(1,700/Math.max(i.width,i.height));add(img('Picture','',cx0-i.width*z/2,cy0-i.height*z/2,Math.round(i.width*z),Math.round(i.height*z),s))}
 else if(kind=='shape')add(shape('Box','',cx0-250,cy0-150,500,300,'rect',0,{color:'#06123A',own:true,o:.85}));
 else if(kind=='player')add(player('Player',cx0,200,880,{k:'home',list:'players',i:-1,kit:'home',pose:'stand'}));
 else if(kind.startsWith('logo:')){const v=kind.slice(5),src={cn:'/banners/cn-dark.png',cnb:'/banners/cn-light.png',pcs:'/banners/pcs-badge.png',euro:'/banners/pcs-lockup.png',emf:'/banners/emf-ball.png'}[v];
  if(v=='home'||v=='away'){add(img((v=='home'?'Home':'Away')+' crest',v+'.crest',cx0-110,cy0-110,220,220));return}
  try{const i=await Kit.im(src),z=Math.min(260/i.width,260/i.height);add(img({cn:'CN logo',cnb:'CN logo',pcs:'PCS logo',euro:'Euro S4',emf:'EMF logo'}[v],'',Math.round(cx0-i.width*z/2),Math.round(cy0-i.height*z/2),Math.round(i.width*z),Math.round(i.height*z),src))}catch{say('That logo didn’t load.')}}}

/* ---------- download */
async function out(w){const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');render(x,false);if(w==W)return c;const t=document.createElement('canvas');t.width=w;t.height=Math.round(w*9/16);const y=t.getContext('2d');y.imageSmoothingQuality='high';y.drawImage(c,0,0,t.width,t.height);return t}
async function download(w){const c=await out(w),b=await blob(c),a=mk('a',{href:URL.createObjectURL(b),download:`thumbnail-${tpl=='live'?'live':'highlights'}-${doc.f.home.short}-${doc.f.away.short}.png`.replace(/[^\w.\- ]/g,'')});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);say(`Saved ${c.width} x ${c.height}. Check your Downloads folder.`)}
async function copy(){try{const b=await blob(await out(1280));await navigator.clipboard.write([new ClipboardItem({'image/png':b})]);say('Copied. Paste it with Ctrl+V.')}catch{say('Copying isn’t allowed here, so use Download instead.')}}

/* ---------- page */
function css(){if($('#thCss'))return;document.head.append(mk('style',{id:'thCss',textContent:`
#th{padding:14px 18px;color:#fff}#th .thTop{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:12px}
#th .thSeg{display:inline-flex;gap:0;border:1px solid var(--line);border-radius:6px;overflow:hidden}#th .thSeg button{border:0;border-radius:0;margin:0}#th .thSeg button.on{background:var(--green);color:#04121f}
#th .thMain{display:grid;grid-template-columns:minmax(0,1fr) 360px;gap:16px;align-items:start}
#th .thStage{background:repeating-conic-gradient(#0d1a3a 0 25%,#13224a 0 50%) 0 0/24px 24px;border:1px solid var(--line);border-radius:6px;padding:10px}
#th canvas{width:100%;aspect-ratio:16/9;display:block;touch-action:none;cursor:default;box-shadow:0 6px 30px #0008}
#th .thAdd{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;align-items:center}
#th .thSide{display:flex;flex-direction:column;gap:12px}#th .thBox{background:var(--deep);border:1px solid var(--line);border-radius:6px;padding:12px}
#th .thBox h3{margin:0 0 8px;font:700 15px BC,Arial;letter-spacing:.06em;text-transform:uppercase;color:var(--soft)}
#th .thF{display:flex;flex-direction:column;gap:3px;font-size:12px;color:var(--soft)}#th .thF input,#th .thF select,#th .thF textarea{width:100%;box-sizing:border-box}
#th .thF.wide{grid-column:1/-1}#th #thProps{display:grid;grid-template-columns:1fr 1fr;gap:8px}#th .thGeo{grid-column:1/-1;display:grid;grid-template-columns:repeat(5,1fr);gap:6px}
#th .thBtns{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:6px;align-items:center}#th .thDel{background:#7a1a1a}
#th .thChk{display:flex;gap:6px;align-items:center;font-size:13px}#th .thHint{grid-column:1/-1;margin:0;font-size:13px;color:var(--soft)}
#th #thLayers{max-height:300px;overflow:auto;display:flex;flex-direction:column;gap:2px}
#th .thRow{display:flex;align-items:center;gap:6px;padding:4px 6px;border-radius:4px;cursor:pointer;font-size:14px}#th .thRow:hover{background:#ffffff10}#th .thRow.on{background:#19c3ff33;outline:1px solid #19c3ff}
#th .thRow .thName{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#th .thRow small{color:var(--soft);font-size:11px}
#th .thIco{padding:0 6px;min-width:26px;height:24px;font-size:12px;background:transparent;border:1px solid var(--line)}
#th #thFields{display:flex;flex-direction:column;gap:8px}#th .thTeam{display:flex;gap:8px;align-items:end}#th .thTeam .thF{flex:1}
#th .thCrest{width:52px;height:52px;padding:4px;display:grid;place-items:center;font-size:22px}#th .thCrest img{max-width:100%;max-height:100%}
#th .thScore{display:flex;gap:10px}#th #thSay{min-height:1.3em;margin:8px 0 0;color:var(--soft)}
#th dialog{background:var(--navy);color:#fff;border:1px solid var(--line);border-radius:8px;width:min(620px,92vw)}#th dialog input{width:100%;box-sizing:border-box}
#th .thPickList{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:6px;max-height:340px;overflow:auto;margin:10px 0}
#th .thPt{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px;font-size:13px}#th .thPc{width:56px;height:56px;display:grid;place-items:center}#th .thPc img{max-width:100%;max-height:100%}
@media (max-width:1100px){#th .thMain{grid-template-columns:1fr}}`}))}
function page(){css();const root=$('#th');root.replaceChildren();
 const tplSeg=mk('div',{class:'thSeg',role:'group','aria-label':'Template'});for(const[k,n]of[['live','Live match'],['hl','Match highlights']])tplSeg.append(btn(n,()=>{tpl=k;sel=null;undo=[];redo=[];open()},tpl==k?'on':''));
 const thSeg=mk('div',{class:'thSeg',role:'group','aria-label':'Background'});for(const k of['cn','pcs','emf'])thSeg.append(btn(THEMES[k].n,()=>{snap();doc.theme=k;const b=doc.L.find(q=>q.type=='bg');if(b){b.theme=k}changed(true)},doc.theme==k&&doc.L.find(q=>q.type=='bg')?.theme==k?'on':''));
 thSeg.append(btn('Your picture',async()=>{const i=await pickFile();if(!i)return;const s=await keep(i);snap();const b=doc.L.find(q=>q.type=='bg');b.theme='custom';b.src=s;changed(true)},doc.L.find(q=>q.type=='bg')?.theme=='custom'?'on':''));
 root.append(mk('div',{class:'thTop'},tplSeg,mk('span',{textContent:'Background'}),thSeg,btn('Undo',back),btn('Redo',fwd),
  btn('Start again',()=>{if(!confirm('Start this thumbnail again? Your changes to it are lost.'))return;snap();doc=build(tpl,doc.theme);S.thumb[tpl]=doc;sel=null;changed(true);drawAll()}),
  btn('Download 1280 x 720',()=>download(1280)),btn('Download 1920 x 1080',()=>download(W)),btn('Copy',copy)));
 cv=mk('canvas',{id:'thCanvas',width:W,height:H,'aria-label':'Thumbnail editor'});cx=cv.getContext('2d');cv.addEventListener('pointerdown',down);cv.addEventListener('pointermove',move);cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 cv.addEventListener('dblclick',()=>{const t=$t('#thProps textarea');if(t){t.focus();t.select()}});
 const lg=mk('select',{'aria-label':'Add a logo'});lg.append(new Option('Add a logo...',''),new Option('CN logo (for dark)','cn'),new Option('CN logo (for light)','cnb'),new Option('PCS logo','pcs'),new Option('Euro S4','euro'),new Option('EMF logo','emf'),new Option('Home crest','home'),new Option('Away crest','away'));lg.onchange=()=>{const v=lg.value;lg.value='';if(v)addMenu('logo:'+v)};
 const stage=mk('div',{},mk('div',{class:'thStage'},cv),mk('div',{class:'thAdd'},mk('strong',{textContent:'Add'}),btn('Words',()=>addMenu('text')),btn('Picture...',()=>addMenu('image')),lg,btn('Shape',()=>addMenu('shape')),btn('Player',()=>addMenu('player'))),mk('p',{id:'thSay',role:'status'}));
 const side=mk('div',{class:'thSide'},mk('div',{class:'thBox'},mk('h3',{textContent:'Details'}),mk('div',{id:'thFields'})),mk('div',{class:'thBox'},mk('h3',{textContent:'Selected'}),mk('div',{id:'thProps'})),mk('div',{class:'thBox'},mk('h3',{textContent:'Layers'}),mk('div',{id:'thLayers'})));
 root.append(mk('div',{class:'thMain'},stage,side),mk('dialog',{id:'thPick'}));
 const z=()=>{zoom=cv.getBoundingClientRect().width/W||.5};new ResizeObserver(()=>{z();paint()}).observe(cv);z()}
function open(){doc=cur();page();paint();layersUI();propsUI();fieldsUI();document.fonts?.load('800 100px BC').then(paint,()=>{});document.fonts?.load('700 100px BC').then(paint,()=>{});drawAll();if(!built){built=true;addEventListener('keydown',key)}}
return{open,_doc:()=>doc}})();
