/* Banner and Replays tabs: saved pictures, and an editor that always saves a new copy */
window.Art=(()=>{
const KINDS={
 banner:{w:1920,h:220,dir:'banners',save:'/banner',use:'/usebanner',one:'banner',many:'Your banners',first:'Green and orange',wins:[],at:[960,112,560,150],pcs:[1290,110,300,140],
  about:'Press Add logo to put a logo in the middle. Add tournament logos does lots at once: pick all the files, and each goes to the banner it’s named after. The words under a logo are cut off; press Trim bottom if any are left.'},
 skin:{w:1920,h:1080,dir:'skins',save:'/skin',use:'/useskin',one:'replay',many:'Your replays',first:'Green and orange',wins:[[576,252,1296,729,'The replay plays here'],[48,448,480,270,'Live game']],at:[288,320,440,170],pcs:[474,932,140,150],
  parts:'/replay-parts.png',partsName:'Instant Replay title and white frames',about:'This is the full screen behind an instant replay, 1920 x 1080. The two windows for the replay and the live game are cut out for you.'},
 board:{w:1400,h:600,dir:'boards',save:'/board',one:'full time board',many:'Your full time boards',first:'Green and orange',wins:[],at:[700,466,220,126],pcs:[390,52,170,76],parts:'/board-parts.png',partsName:'Dark bars at the top and bottom',
  about:'This is the board for Show score, Half time and Full time, 1400 x 600. The names, badges, score and scorers are put on by themselves, so leave room for them.'},
 group:{w:1920,h:1080,dir:'boards',save:'/board',one:'group picture',many:'Your group pictures',first:'Green and orange',wins:[],at:[235,80,330,104],pcs:[960,1030,420,72],
  about:'This is the full screen behind the group tables, 1920 x 1080. The title and the tables are put on by themselves, on top of your pictures.'},
 sboard:{w:1000,h:88,dir:'boards',save:'/board',one:'scoreboard',many:'Your scoreboards',first:'Green and orange',wins:[[326,0,12,88,'']],at:[48,44,80,68],pcs:[48,44,70,70],parts:'/score-parts.png',partsName:'White clock box and dark score box',
  about:'This is the small scoreboard for during the match, 1000 x 88. The clock, team names, team colours and score are put on by themselves. The square on the left is for a logo.'}};
const BOARDS=new Set(['original','pcseuro','ucl','uel','uecl','supercup','euros','nations','qualifiers','regionscup','worldcup']);let srv=0; // srv: 2 once OBS runs the script that knows about boards
const HINT='Close OBS and open it again to finish the update.';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},btn=(t,f,c)=>{const b=el('button',c,t);b.type='button';b.onclick=f;return b};
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const list=k=>{S.art=S.art||{};if(!S.art[k])S.art[k]=k=='banner'?(S.banners||[]).map((id,i)=>({id,n:'Banner '+(i+1)})):[];return S.art[k]};
const boardAuto=()=>S.boardAuto!==false,scAuto=()=>S.sbAuto!==false;
// with "match the banner" on, the board is the one that belongs to the banner on stream
const matching=()=>{const id=(S.using||{}).banner||S.banner||'original',a=list('banner').find(x=>x.id==id),t=a?a.theme:id;return BOARDS.has(t)?t:''};
const using=k=>k=='sboard'&&scAuto()?matching()||'original':k=='group'?GroupTab.using():k=='board'&&boardAuto()?matching():(S.using||{})[k]||(k=='banner'&&S.banner)||'original';
// the ones that come with the website: renaming, pinning and deleting them is kept in S.own
const READY=[["pcseuro", "PCS Euro S4"], ["ucl", "UCL"], ["uel", "UEL"], ["uecl", "UECL"], ["supercup", "Super Cup"], ["euros", "Euros"], ["nations", "Nations League"], ["qualifiers", "European Qualifiers"], ["regionscup", "Regions' Cup"], ["worldcup", "World Cup"]];
/* colours of each theme: goals, cards and scoreboards follow the banner that is on */
const LOOKS={"pcseuro":{"base":"#1B1B1B","deep":"#111111","a":"#FF7D00","b":"#E85400","tag":"#FF6000","ink":"#fff","line":["#FF9D00","#FFFFFF"],"dim":0.16},"ucl":{"base":"#070B38","deep":"#03051C","a":"#2A3FE8","b":"#1A2796","tag":"#2F57F0","ink":"#fff","line":["#E9EEFF","#3F6BFF"]},"uel":{"base":"#3B0002","deep":"#1B0001","a":"#B91006","b":"#7C0603","tag":"#FF6A00","ink":"#1B0400","line":["#FF6A00","#FFB25A"]},"uecl":{"base":"#05170C","deep":"#020A05","a":"#0F9E3C","b":"#0A5A26","tag":"#17C94E","ink":"#03120A","line":["#17C94E","#E9FFF0"]},"supercup":{"base":"#1A1F29","deep":"#0A0C11","a":"#8292AE","b":"#465267","tag":"#D3DDEC","ink":"#0B0D10","line":["#F0F5FF","#8C9CB8"]},"youthleague":{"base":"#12128C","deep":"#08084A","a":"#3F3FFF","b":"#2525C2","tag":"#37F05A","ink":"#06210C","line":["#37F05A","#FFFFFF"]},"uwcl":{"base":"#07294F","deep":"#03152B","a":"#1E78D6","b":"#12508F","tag":"#1E78D6","ink":"#fff","line":["#7CC4FF","#FFFFFF"]},"uwec":{"base":"#12150A","deep":"#090B04","a":"#A9CB12","b":"#4C5C0B","tag":"#D8F21A","ink":"#12150A","line":["#D8F21A","#FFFFFF"]},"euros":{"base":"#1E0A78","deep":"#0F0440","a":"#F0146E","b":"#4A22D2","tag":"#F0146E","ink":"#fff","line":["#F0146E","#5B2BFF","#1C9BF5","#17D870"]},"nations":{"base":"#1D384F","deep":"#0D1D2B","a":"#3F7CA8","b":"#2A5474","tag":"#E0202B","ink":"#fff","line":["#E0202B","#F2CF1D","#FFFFFF","#149A55","#2A63C9"]},"qualifiers":{"base":"#05343C","deep":"#021A1F","a":"#12A0A8","b":"#0B626B","tag":"#12A0A8","ink":"#0B0D10","line":["#19C3CC","#FFFFFF"]},"weuro":{"base":"#06323F","deep":"#031B23","a":"#12AFCF","b":"#0B6C82","tag":"#E2355A","ink":"#fff","line":["#12B5D6","#E2355A"]},"wnations":{"base":"#2C0A66","deep":"#15033A","a":"#7F22FF","b":"#5416C0","tag":"#7A1CFF","ink":"#fff","line":["#8B3DFF","#4FE077"]},"u21":{"base":"#06304F","deep":"#031A2C","a":"#1590E0","b":"#0D5C93","tag":"#1590E0","ink":"#0B0D10","line":["#1FA2F2","#FFFFFF"]},"u19":{"base":"#0C2E0C","deep":"#051605","a":"#36B82E","b":"#1F7020","tag":"#45CC38","ink":"#051605","line":["#45CC38","#D9F59A"]},"u17":{"base":"#4A1E00","deep":"#220D00","a":"#FF7A0A","b":"#B04F06","tag":"#FF7A0A","ink":"#220D00","line":["#FF7A0A","#FFC36B"]},"wu19":{"base":"#42042A","deep":"#220115","a":"#DB1478","b":"#8C0C4E","tag":"#DB1478","ink":"#fff","line":["#F0248C","#FFB8DC"]},"wu17":{"base":"#2A1A45","deep":"#150B26","a":"#8A63C9","b":"#563B85","tag":"#7B55BB","ink":"#fff","line":["#9E78DD","#E2D6F7"]},"futsalcl":{"base":"#101114","deep":"#060608","a":"#5A5F6B","b":"#2D3038","tag":"#E8C15A","ink":"#0B0D10","line":["#FFFFFF","#E8C15A"]},"futsaleuro":{"base":"#082447","deep":"#041227","a":"#1795D6","b":"#1D5290","tag":"#16A4E2","ink":"#0B0D10","line":["#16B4F5","#3A62A8"]},"wfutsaleuro":{"base":"#3A0C1E","deep":"#1C040D","a":"#C23A57","b":"#7A2138","tag":"#36B5CE","ink":"#1C040D","line":["#C23A57","#36B5CE"]},"u19futsal":{"base":"#05301A","deep":"#02170C","a":"#149652","b":"#0C5B33","tag":"#86BC32","ink":"#02170C","line":["#1BA85E","#9BD03A"]},"regionscup":{"base":"#063047","deep":"#031A28","a":"#12A6E2","b":"#0B6790","tag":"#96D255","ink":"#031A28","line":["#12B2F2","#96D255","#F5283C"]},"worldcup":{"base":"#4B0A24","deep":"#240310","a":"#B32A58","b":"#7A1A3D","tag":"#E2B84A","ink":"#2A0412","line":["#E2B84A","#FFF0C4"]}};
const bl=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.substr(i,2),16)*(1-t)+parseInt(b.substr(i,2),16)*t).toString(16).padStart(2,'0')).join('');
async function fromPic(src){const im=await Kit.im(src),c=cv(480,55);c.getContext('2d').drawImage(im,0,0,480,55);let m=Kit.mainColour(c)||'#17347F';const v=[1,3,5].map(i=>parseInt(m.substr(i,2),16)),l=(.3*v[0]+.59*v[1]+.11*v[2]);const a=l<70?bl(m,'#FFFFFF',.3):m;return{base:bl(m,'#05060B',l<70?.2:.6),deep:bl(m,'#05060B',l<70?.5:.82),a,b:bl(a,'#05060B',.4),tag:a,ink:l>140?'#0B0D10':'#FFFFFF',line:[a,bl(a,'#FFFFFF',.6)]}}
const lookOf=th=>LOOKS[th]?{...LOOKS[th],bg:`banners/${th}.png`,full:`banners/full-${th}.png`,shape:`banners/shape-${th}.png`}:null;
function look(){const id=using('banner'),a=all('banner').find(x=>x.id==id)||{id},th=LOOKS[id]?id:a.theme;if(LOOKS[th])return lookOf(th);return a.look?{...a.look,bg:`banners/${id}.png`}:null}
const own=(k,id)=>{S.own=S.own||{};const a=S.own[k]=S.own[k]||{};return a[id]=a[id]||{}};
const K2=k=>k=='board'||k=='group'||k=='sboard';
const all=k=>{const o=list(k).slice().reverse();for(const[id,n]of[['original',KINDS[k].first],...READY]){const m=((S.own||{})[k]||{})[id]||{},f=id=='original';if(K2(k)&&!BOARDS.has(id))continue;if(!m.gone)o.push({id,n:m.n||K2(k)&&(((S.own||{}).banner||{})[id]||{}).n||f&&(S.firstName||{})[K2(k)?'banner':k]||n,pin:m.pin??(f?(S.firstPin||{})[k]:false),ready:1,base:f,...k=='sboard'&&(id=='pcseuro'||(S.logos||{})[k+'-'+id])?{cn:false}:{}})}return o.sort((a,b)=>!!b.pin-!!a.pin)};
const fileOf=(k,id)=>k=='group'&&BOARDS.has(id)?'g-'+id:k=='sboard'&&BOARDS.has(id)?'s-'+id:id,url=(k,a)=>`/${KINDS[k].dir}/${fileOf(k,a.id)}.png`,src=(k,a)=>url(k,a)+(a.v?'?'+a.v:'');
KINDS.lineart={...KINDS.group,at:[180,115,260,150]};
KINDS.stats={...KINDS.group,one:'stats picture',pcs:[960,1026,340,76],at:[235,80,300,108]};
const at=k=>document.getElementById({banner:'bn',skin:'sk',board:'bd',group:'gp',stats:'stat-art',lineart:'line-art',sboard:'so'}[k]);
let note={},fresh='',thumbs=Promise.resolve();

/* the CN logo goes on when a picture is put on stream, so the saved one stays clean and every new one gets it too */
const CN={stats:[1850,992,72],banner:[1848,54,120],skin:[1872,39,112],board:[1366,17,70],group:[1850,992,72],sboard:[75.2,11,62]},CNP={};
const cnPic=v=>CNP[v]=CNP[v]||Kit.im(`/banners/cn-${v}.png`);
// {x,y} is the middle. A picture that was edited keeps its own place in a.cn; false means the logo was taken off it
function cnSpot(k,a={}){if(a.cn)return a.cn;const[r,t,h]=CN[k],d=CNP.pic,w=h*d.naturalWidth/d.naturalHeight;return{x:r-w/2,y:t+h/2,w,h,r:0,o:1}}
// black C on a light background, white C on a dark one
function cnTone(x,p){const c=Math.abs(Math.cos(p.r)),s=Math.abs(Math.sin(p.r)),bw=p.w*c+p.h*s,bh=p.w*s+p.h*c,W=x.canvas.width,H=x.canvas.height,a=Math.max(0,Math.round(p.x-bw/2)),b=Math.max(0,Math.round(p.y-bh/2)),e=Math.min(W,Math.round(p.x+bw/2)),f=Math.min(H,Math.round(p.y+bh/2));if(e<=a||f<=b)return'dark';const q=x.getImageData(a,b,e-a,f-b).data;let l=0,n=0;for(let i=0;i<q.length;i+=16){l+=(.3*q[i]+.59*q[i+1]+.11*q[i+2])*q[i+3]/255;n++}return l/n>150?'light':'dark'}
const cnLoad=()=>Promise.all([cnPic('dark'),cnPic('light')]).then(([d,l])=>{CNP.pic=d;CNP.lit=l;return d});
function cnDraw(x,p,v){x.save();x.globalAlpha=p.o;x.translate(p.x,p.y);x.rotate(p.r);x.imageSmoothingQuality='high';x.drawImage(v=='light'?CNP.lit:CNP.pic,-p.w/2,-p.h/2,p.w,p.h);x.restore()}
async function stamp(x,k,a={}){if(a.cn===false)return;await cnLoad();const p=cnSpot(k,a);cnDraw(x,p,cnTone(x,p))}
async function mark2(x,k,a){if(!logoOf(k,a))return;const i=await Kit.im(logoUrl(k,a)).catch(()=>null);if(!i)return;const [X,Y,w,h]=KINDS[k].at,z=Math.min(w/i.naturalWidth,h/i.naturalHeight);x.imageSmoothingQuality='high';x.drawImage(i,X-i.naturalWidth*z/2,Y-i.naturalHeight*z/2,i.naturalWidth*z,i.naturalHeight*z)}
let bannerQueue=Promise.resolve(),bannerReady=false;
function putOn(k,a){
 if(k!=='banner')return publish(k,a);
 const next=bannerQueue.then(()=>publish(k,a)).then(()=>{bannerReady=true});
 bannerQueue=next.catch(()=>{});
 return next;
}
async function syncBanner(){
 if(bannerReady)return;
 const a=all('banner').find(x=>x.id===using('banner'));
 if(!a)return;
 bannerReady=true;
 try{await putOn('banner',a)}catch{bannerReady=false;say('Could not refresh banner. Check OBS.')}
}

async function publish(k,a){const K=KINDS[k];if(k=='group')return;if(k=='board')return putBoard(a);if(k=='sboard')return putScore(a);if(k!=='banner'&&S.cn===false&&!logoOf(k,a))return api(K.use+'?name='+a.id,{method:'POST'});
 const c=cv(K.w,K.h),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(await Kit.im(url(k,a)+'?'+Date.now()),0,0,K.w,K.h);await mark2(x,k,a);if(S.cn!==false)await stamp(x,k,a);const png=await new Promise(r=>c.toBlob(r,'image/png'));await api(K.save+'?name=live',{method:'POST',body:png,ms:30000});await api(K.use+'?name=live',{method:'POST'})}
/* full time board: the picture plus its logo, and whether the words on it have to be white or dark */
const shade=(x,a,b,w,h)=>{const q=x.getImageData(a,b,w,h).data;let l=0,n=0;for(let i=0;i<q.length;i+=64){l+=(.3*q[i]+.59*q[i+1]+.11*q[i+2])*q[i+3]/255;n++}return l/n>165?'#10131A':'#FFFFFF'};
const inks=x=>({hink:shade(x,300,10,800,84),ink:shade(x,60,130,1280,390)});
async function putBoard(a){if(!a||!a.id){S.board=null;return}const K=KINDS.board,c=cv(K.w,K.h),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(await Kit.im(url('board',a)+'?'+Date.now()),0,0,K.w,K.h);const i=a.id=='pcseuro'||a.theme=='pcseuro'?{hink:'#FFFFFF',ink:'#FFFFFF',pcs:1}:inks(x);await mark2(x,'board',a);await cnLoad();if(a.cn===false)i.cn=false;else if(a.cn)i.cn={...a.cn,v:cnTone(x,a.cn)};
 const png=await new Promise(r=>c.toBlob(r,'image/png'));await api(K.save+'?name=live',{method:'POST',body:png,ms:30000});S.board={src:'boards/live.png?'+Date.now(),...i}}
/* small scoreboard: one finished picture, and the colours that can be read on each part of it */
const scInk=x=>({ink:shade(x,360,12,220,64),kink:shade(x,110,12,200,64),sink:shade(x,610,16,50,56),sbg:'#'+[...x.getImageData(612,30,1,1).data].slice(0,3).map(v=>v.toString(16).padStart(2,'0')).join('')});
async function putScore(a){const K=KINDS.sboard,c=cv(K.w,K.h),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(await Kit.im(url('sboard',a)+'?'+Date.now()),0,0,K.w,K.h);const i=scInk(x),pcs=a.id=='pcseuro'||a.theme=='pcseuro';if(pcs&&a.ready)i.ink='#FFFFFF';await mark2(x,'sboard',a);await stamp(x,'sboard',a);
 await api(K.save+'?name=s-live',{method:'POST',body:await new Promise(r=>c.toBlob(r,'image/png')),ms:30000});S.sb={src:'boards/s-live.png?'+Date.now(),...i,...pcs?{pcs:1}:{}}}
const scNow=()=>all('sboard').find(a=>a.id==using('sboard'))||all('sboard').find(a=>a.base);
async function syncScore(){if(srv<3||!scAuto())return;await putScore(scNow());save()}
async function syncBoard(){if(srv>2&&scAuto())await syncScore();if(srv<2||!boardAuto())return;const id=matching();await putBoard(id?all('board').find(a=>a.id==id)||{id,ready:1}:null);save()}
const SMP={};function sample(i){const key=JSON.stringify(i);if(SMP[key])return SMP[key];const c=cv(1400,600),x=c.getContext('2d'),f=(s,n)=>`${i.pcs?700:800} ${s}px ${i.pcs?n:'BC'}`,t=(s,X,Y,z,n,k=i.ink)=>{x.font=f(z,n);x.fillStyle=k;x.textAlign='center';x.fillText(s,X,Y)};t('FULL TIME',700,74,58,'PA',i.hink);t('2 – 1',700,305,170,'PA');t('HOME',260,352,48,'PM');t('AWAY',1140,352,48,'PM');t('CINZAVYN NETWORK',700,578,28,'PM',i.hink=='#FFFFFF'||!i.hink?'#FFFFFF':i.hink);x.globalAlpha=.35;x.fillStyle=i.ink;for(const a of[185,1065]){x.beginPath();x.roundRect(a,150,150,140,14);x.fill()}return SMP[key]=c}
const scSample=i=>{const c=cv(1000,88),x=c.getContext('2d'),f=(s,n)=>`${i.pcs?700:800} ${s}px ${i.pcs?n:'BC'}`,t=(s,X,z,n,k)=>{x.font=f(z,n);x.fillStyle=k;x.fillText(s,X,46)};x.textAlign='center';x.textBaseline='middle';t('45:00',211,i.pcs?54:62,'PA',i.kink||'#10131A');t('HOM',471,i.pcs?52:60,'PM',i.ink||'#FFFFFF');t('AWY',867,i.pcs?52:60,'PM',i.ink||'#FFFFFF');t('2',635,i.pcs?56:64,'PA',i.sink||'#FFFFFF');t('1',703,i.pcs?56:64,'PA',i.sink||'#FFFFFF');x.fillStyle=S.home.color;x.fillRect(338,0,14,88);x.fillStyle=S.away.color;x.fillRect(986,0,14,88);return c};
const inkOf=a=>a.id=='pcseuro'||a.theme=='pcseuro'?{hink:'#FFFFFF',ink:'#FFFFFF',pcs:1}:a.ink||{hink:'#FFFFFF',ink:'#FFFFFF'};
async function again(){for(const k of['banner','skin']){const a=all(k).find(x=>x.id==using(k));if(a)await putOn(k,a)}}
/* once, for the pictures that were already on before the logo existed */
async function first(){if(S.cnDone)syncBanner();try{srv=(await api('/status')).v||0}catch{}if(!S.cnDone)try{await again();S.cnDone=1;save()}catch{}if((S.artv|0)<3)try{const N=new Set('ucl uel uecl supercup euros nations qualifiers regionscup worldcup'.split(' ')),a=(k,id)=>all(k).find(x=>x.id==id);if((S.artv|0)<2&&N.has(using('banner')))await putOn('banner',a('banner',using('banner')));if(N.has(using('skin')))await putOn('skin',a('skin',using('skin')));if(srv>1){if(boardAuto())await syncBoard();else if(N.has(using('board')))await putBoard(a('board',using('board')));if(srv>2&&!scAuto()&&N.has(using('sboard')))await putScore(a('sboard',using('sboard')));save();window.ScoreTab&&ScoreTab.send()}S.artv=3;save()}catch{}if((S.artv|0)<4)try{if(using('banner')=='original')await putOn('banner',all('banner').find(x=>x.id=='original'));S.artv=4;save()}catch{}/* the new Green and orange banner *//* new pictures for the ready-made themes: put the ones in use on again */if(srv>1)try{if(S.board===undefined||S.board&&!(await fetch('/'+S.board.src)).ok){if(boardAuto())await syncBoard();else{await putBoard(all('board').find(a=>a.id==using('board')));save()}}}catch{}if(srv>2)try{if(!S.sb||!(await fetch('/'+S.sb.src)).ok){await putScore(scNow()).catch(()=>putScore(all('sboard').find(x=>x.id=='original')));save();window.ScoreTab&&ScoreTab.send()}}catch{}}
async function use(k,a,quiet){if(k=='group'){GroupTab.usePic(a.id);note[k]=`“${a.n}” is now the picture for “${GroupTab.setName()}”.`;return show(k)}try{await putOn(k,a);if(k=='banner'&&!a.ready&&!LOOKS[a.theme]&&a.theme!='original'){const m=list(k).find(x=>x.id==a.id);if(m)m.look=await fromPic(src(k,a)).catch(()=>null)}S.using={...S.using,[k]:a.id};if(k=='board')S.boardAuto=false;if(k=='sboard')S.sbAuto=false;if(k=='banner')await syncBoard();save();note[k]=k=='banner'?`“${a.n}” is on. Goals, cards${boardAuto()?', scoreboards':''} and line-ups now match it.`:k=='board'?`“${a.n}” is on. Show score, Half time and Full time use it.`:k=='sboard'?`“${a.n}” is now your scoreboard.${(S.sbd||{}).on?'':' Press Show scoreboard to put it on stream.'}`:`“${a.n}” is on. Your next instant replay uses it.`}catch{note[k]='Couldn’t change it. Is OBS open?'}if(quiet){if(!docs[k])at(k).replaceChildren()}else show(k)}
function show(k){const K=KINDS[k],r=at(k);if(!r)return;if(K2(k)&&srv<(k=='sboard'?3:2)){r.replaceChildren(el('p',null,HINT));api('/status').then(s=>{if((srv=s.v||0)>(k=='sboard'?2:1))show(k)}).catch(()=>{});return}const now=using(k);r.replaceChildren();
 const top=el('div','atop');top.append(el('h2',null,K.many),k=='group'?chk('Match the banner that’s on',GroupTab.auto(),v=>{GroupTab.usePic(v?'banner':using(k)||'original');note[k]=v?'The picture changes with the banner.':'The picture stays on the one you pick.';show(k)}):k=='sboard'?chk('Match the banner that’s on',scAuto(),async v=>{if(!v)S.using={...S.using,sboard:using(k)};S.sbAuto=v;save();try{await putScore(scNow());save();note[k]=v?'The scoreboard changes with the banner.':'The scoreboard stays on the one you pick.'}catch{note[k]='Couldn’t change it. Is OBS open?'}show(k)}):k=='board'?chk('Match the banner that’s on',boardAuto(),async v=>{S.boardAuto=v;if(!v)S.using={...S.using,board:matching()||'original'};save();try{const a=all(k).find(x=>x.id==using(k));if(v)await syncBoard();else if(a){await putBoard(a);save()}note[k]=v?(matching()?'The board changes with the banner.':'This banner has no board of its own, so the board uses its colours.'):'The board stays on the one you pick.'}catch{note[k]='Couldn’t change it. Is OBS open?'}show(k)}):chk('CN logo on banners and replays',S.cn!==false,async v=>{S.cn=v;save();note[k]=v?'The logo is on.':'The logo is off for banners and replays.';try{await again()}catch{note[k]='Couldn’t change it. Is OBS open?'}show(k)}),btn('Add tournament logos',()=>logos(k)),btn('Upload a picture',()=>upload(k),'go'));
 const st=el('p','ast',note[k]||'');st.setAttribute('role','status');note[k]='';
 const g=el('div','al '+k);
 for(const a of all(k)){const on=a.id==now,d=el('div',(on?'on':'')+(a.id==fresh?' new':'')),i=new Image;i.src=src(k,a);i.alt=a.n;i.loading='lazy';
  const n=el('input','an');n.value=a.n;n.maxLength=40;n.setAttribute('aria-label','Name');n.onchange=()=>{const v=n.value.trim();if(!v){n.value=a.n;return}if(a.ready)own(k,a.id).n=v;else a.n=v;save()};
  const u=btn(on?k=='group'||k=='sboard'?'In use':'On stream':'Use this',()=>use(k,a),on?'':'go');u.disabled=on;
  const p=btn(a.pin?'Unpin':'Pin',()=>{if(a.ready)own(k,a.id).pin=!a.pin;else a.pin=!a.pin;save();show(k)});p.setAttribute('aria-pressed',!!a.pin);
  const acts=el('div','aa');acts.append(u,...a.id=='pcseuro'?[]:[btn(logoOf(k,a)?'Change logo':'Add logo',()=>a.ready?ask(async l=>{try{await setLogo(k,a.id,await logoPic(l[0]));note[k]=`The logo is on the “${a.n}” ${K.one}.`}catch{note[k]='There’s no picture I can open in that file. Use a PNG, SVG or JPG.'}show(k)},1):ask(async f=>{let c;try{c=await pic(f)}catch{note[k]=bad;return show(k)}await edit(k,a);if(D)addPic(f,null,c)}))],btn('Edit',()=>edit(k,a)),p);if(logoOf(k,a))acts.append(btn('Trim bottom',async()=>{try{await trim(k,a)}catch{note[k]='Couldn’t trim it. Is OBS open?'}show(k)}),btn('Remove logo',async()=>{try{await setLogo(k,a.id,null)}catch{note[k]='Couldn’t remove it. Is OBS open?'}show(k)}));
  if(!a.base||k=='banner'){const x=btn('Delete',async()=>{if(!x.dataset.sure){x.dataset.sure=1;x.textContent='Press again';setTimeout(()=>{delete x.dataset.sure;x.textContent='Delete'},3000);return}try{if(!a.base&&!list(k).some(y=>y!=a&&y.doc&&y.doc.from==a.id))await api(K.save+'?name='+fileOf(k,a.id),{method:'POST',body:''});sweep(k,filesOf(a),a)}catch{note[k]='Not deleted. Is OBS open?';return show(k)}if(a.ready)own(k,a.id).gone=1;else S.art[k]=S.art[k].filter(y=>y.id!=a.id);save();show(k)});if(on||k=='group'&&GroupTab.busy(a.id)){x.disabled=true;x.title=k=='sboard'?'It’s the one in use. Use another one first.':k=='group'?'One of your group stages uses it. Pick another one there first.':'It’s on stream. Use another one first.'}acts.append(x)}
  const w=el('div','ath');if(k=='group'){const c=cv(960,540);w.append(c);thumbs=thumbs.then(()=>c.isConnected&&GroupTab.picture(a.id).then(p=>{const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(p,0,0,960,540)})).catch(()=>{})}else w.append(i);if(k=='board'){const c=cv(1400,600);c.className='smp';(window.Groups?Groups.fonts():document.fonts.ready).then(()=>c.getContext('2d').drawImage(sample(inkOf(a)),0,0));w.append(c)}if(k=='sboard'){const c=cv(1000,88);c.className='smp';(window.Groups?Groups.fonts():document.fonts.ready).then(()=>c.getContext('2d').drawImage(scSample({pcs:a.id=='pcseuro'||a.theme=='pcseuro',...a.ink}),0,0));w.append(c)}if(k!='group'&&a.cn!==false&&(K2(k)||S.cn!==false)){const c=new Image;c.className='acn';c.alt='';c.src=`/banners/cn-${k=='board'&&inkOf(a).hink!='#FFFFFF'?'light':'dark'}.png`;const p=a.cn;if(p){c.src=`/banners/cn-${p.v||'dark'}.png`;c.style.cssText=`right:auto;left:${(p.x-p.w/2)/K.w*100}%;top:${(p.y-p.h/2)/K.h*100}%;width:${p.w/K.w*100}%;height:${p.h/K.h*100}%;rotate:${p.r}rad;opacity:${p.o}`}w.append(c)}if(logoOf(k,a)&&k!='group'){const c=new Image;c.className='alg';c.alt='';c.src=logoUrl(k,a);w.append(c)}d.append(w,n,acts);g.append(d)}
 r.append(top,el('p','asub',K.about),...k=='sboard'&&window.ScoreTab?[ScoreTab.place()]:[],st,g);fresh=''}

/* ---------- editor ---------- */
let D=null;const docs={}; // the open document, one per tab so switching tabs loses nothing
const chk=(t,on,f)=>{const l=el('label','chk'),i=el('input');i.type='checkbox';i.checked=on;i.onchange=()=>f(i.checked);l.append(i,t);return l};
async function pic(file){const svg=/svg/.test(file.type),u=URL.createObjectURL(file);let im;try{im=await Kit.im(u)}finally{setTimeout(()=>URL.revokeObjectURL(u),1000)}const W=im.naturalWidth||800,H=im.naturalHeight||800,z=svg?1200/Math.max(W,H):Math.min(1,2400/Math.max(W,H)),c=cv(Math.max(1,Math.round(W*z)),Math.max(1,Math.round(H*z))),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,0,0,c.width,c.height);return c}
function ask(f,many){const i=document.getElementById('file'),o=i.accept;i.value='';if(many){i.accept='image/*,.svg,.zip';i.multiple=many>1}const done=()=>{i.accept=o;i.multiple=false};i.oncancel=done;i.onchange=()=>{const l=[...i.files];done();if(l.length)f(many?l:l[0])};i.click()}
/* ---------- a tournament's logo: sits on its banner and its replay, can be changed or taken off at any time ---------- */
const logoOf=(k,a)=>a.ready&&(S.logos||{})[k+'-'+a.id],logoUrl=(k,a)=>`/banners/logo-${k}-${a.id}.png?${S.logos[k+'-'+a.id]}`;
// the pictures inside a zip, best one first
async function unzip(f){const b=await f.arrayBuffer(),v=new DataView(b),T=new TextDecoder,out=[];let e=b.byteLength-22;while(e>=0&&v.getUint32(e,true)!=0x06054b50)e--;if(e<0)throw Error('zip');let p=v.getUint32(e+16,true);
 for(let n=v.getUint16(e+10,true);n--;){const m=v.getUint16(p+10,true),cs=v.getUint32(p+20,true),us=v.getUint32(p+24,true),l=v.getUint16(p+28,true),name=T.decode(new Uint8Array(b,p+46,l)),o=v.getUint32(p+42,true);p+=46+l+v.getUint16(p+30,true)+v.getUint16(p+32,true);
  const x=(name.match(/\.(png|svg|webp|jpe?g)$/i)||[])[1];if(!x||/__MACOSX|\/\./.test(name)||us>4e7||m&&m!=8)continue;const s=new Uint8Array(b,o+30+v.getUint16(o+26,true)+v.getUint16(o+28,true),cs);const type='image/'+({svg:'svg+xml',jpg:'jpeg'}[x.toLowerCase()]||x.toLowerCase());
  out.push({name,score:({png:3,svg:3,webp:2}[x.toLowerCase()]||0)+(/white|neg|rev|dark.?b/i.test(name)?3:0)+(/col|rgb|full/i.test(name)?1:0)-(/black|mono|cmyk|sponsor|horizontal/i.test(name)?2:0),get:async()=>new File([m?await new Response(new Blob([s]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer():s],name.split('/').pop(),{type})})}
 return out.sort((a,b)=>b.score-a.score)}
async function logoPic(f){if(!/\.zip$/i.test(f.name))return pic(f);for(const x of(await unzip(f)).slice(0,6))try{return await pic(await x.get())}catch{}throw Error('none')}
// no white box, no empty edges, and nothing black on a dark banner
function tidy(c){const w=c.width,h=c.height,x=c.getContext('2d',{willReadFrequently:true}),q=x.getImageData(0,0,w,h),d=q.data,pale=i=>d[i+3]>250&&d[i]>238&&d[i+1]>238&&d[i+2]>238;
 if([0,w-1,(h-1)*w,h*w-1].every(i=>pale(i*4))){const st=[],seen=new Uint8Array(w*h),add=i=>{if(!seen[i]&&pale(i*4)){seen[i]=1;st.push(i)}};for(let i=0;i<w;i++){add(i);add((h-1)*w+i)}for(let j=0;j<h;j++){add(j*w);add(j*w+w-1)}
  while(st.length){const i=st.pop(),X=i%w;d[i*4+3]=0;if(X)add(i-1);if(X<w-1)add(i+1);if(i>=w)add(i-w);if(i<w*(h-1))add(i+w)}
  for(let i=0;i<w*h;i++)if(d[i*4+3]&&((i%w&&seen[i-1])||(i%w<w-1&&seen[i+1])||seen[i-w]||seen[i+w])){const m=Math.min(d[i*4],d[i*4+1],d[i*4+2]);d[i*4+3]=Math.max(40,255-m)}x.putImageData(q,0,0)}
 let a=w,b=h,e=0,f=0;for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(d[(j*w+i)*4+3]>12){if(i<a)a=i;if(i>e)e=i;if(j<b)b=j;if(j>f)f=j}if(e<a)return c;
 const z=Math.min(1,900/Math.max(e-a+1,f-b+1)),o=cv(Math.max(1,Math.round((e-a+1)*z)),Math.max(1,Math.round((f-b+1)*z))),y=o.getContext('2d');y.imageSmoothingQuality='high';y.drawImage(c,a,b,e-a+1,f-b+1,0,0,o.width,o.height);const L={img:o};if(dark(o))white(L);return L.img}
// the parts of a logo that stand clear of each other, from top to bottom: normally the picture, then the words
function parts(c){const w=c.width,h=c.height,d=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data,o=[];let s=-1,gap=0;for(let j=0;j<h;j++){let n=0;for(let i=0;i<w&&n<2;i++)if(d[(j*w+i)*4+3]>40)n++;if(n>1){if(s<0)s=j;gap=0}else if(s>=0&&++gap>=Math.max(2,h*.006)){o.push([s,j-gap+1]);s=-1;gap=0}}if(s>=0)o.push([s,h-gap]);return o}
const top=(c,y)=>{const o=cv(c.width,Math.max(1,y));o.getContext('2d').drawImage(c,0,0);return o};
function noWords(c){const P=parts(c);for(const p of P.slice(0,-1))if(p[1]>=c.height*.3)return tidy(top(c,p[1]));return c}
// takes off the lowest part, or a slice when the words touch the picture
async function trim(k,a){const i=await Kit.im(logoUrl(k,a)),c=cv(i.naturalWidth,i.naturalHeight);c.getContext('2d').drawImage(i,0,0);const P=parts(c),y=P.length>1?P[P.length-2][1]:Math.round(c.height*.93);await setLogo(k,a.id,top(c,y),1)}
async function setLogo(k,id,c,keep){if(c){c=tidy(c);if(!keep)c=noWords(c)}const png=c&&await new Promise(r=>c.toBlob(r,'image/png'));await api(`/banner?name=logo-${k}-${id}`,{method:'POST',body:png||'',ms:20000});S.logos={...S.logos};if(c)S.logos[k+'-'+id]=Date.now();else delete S.logos[k+'-'+id];save();if(k=='group')GroupTab.fresh();else if(using(k)==id&&(k!='board'||srv>1)){await putOn(k,all(k).find(x=>x.id==id)||{id,ready:1});save()}}
const GUESS=[['wfutsaleuro',/futsal.*wom|wom.*futsal/],['u19futsal',/futsal.*19|19.*futsal/],['futsalcl',/futsal.*champ/],['futsaleuro',/futsal/],['wu19',/wom.*19/],['wu17',/wom.*17/],['uwcl',/wom.*champ/],['uwec',/wom.*europa/],['wnations',/wom.*nations/],['weuro',/wom.*euro/],['u21',/under ?21|u ?21/],['u19',/under ?19|u ?19/],['u17',/under ?17|u ?17/],['youthleague',/youth/],['regionscup',/region/],['supercup',/super ?cup/],['worldcup',/world ?cup|fifa/],['uecl',/conference|uecl/],['nations',/nations/],['qualifiers',/qualif/],['uel',/europa|uel/],['ucl',/champions|ucl/],['euros',/euros?( |$)|euro ?20/]];
function logos(k){ask(async l=>{note[k]='Adding...';show(k);const ok=[],no=[],here=new Set(all(k).map(a=>a.id));for(const f of l){const t=' '+f.name.toLowerCase().replace(/\.\w+$/,'').replace(/[^a-z0-9]+/g,' ').trim(),g=GUESS.find(x=>x[1].test(t));if(!g||!here.has(g[0])){no.push(f.name+` (no ${KINDS[k].one} with that name)`);continue}try{await setLogo(k,g[0],await logoPic(f));ok.push(READY.find(x=>x[0]==g[0])[1])}catch{no.push(f.name+' (no picture I can open)')}}
 note[k]=(ok.length?`Added: ${ok.join(', ')}. `:'')+(no.length?`Not added: ${no.join(', ')}.`:'');show(k)},2)}
const bad='That file isn’t a picture I can open. Use a PNG, JPG or WebP.';
function upload(k){ask(async f=>{let c;try{c=await pic(f)}catch{note[k]=bad;return show(k)}const K=KINDS[k],z=Math.max(K.w/c.width,K.h/c.height),name=f.name.replace(/\.\w+$/,'').replace(/[_-]+/g,' ').slice(0,40);
 let parts=null;if(K.parts)parts=await Kit.im(K.parts).catch(()=>null);
 const L={img:c,x:K.w/2,y:K.h/2,w:c.width*z,h:c.height*z,r:0,o:1,n:'Your picture',bg:true};
 // a skin made in another program may already have its windows cut out: then leave it exactly as it is
 let holes=false;if(k=='skin'){const t=cv(K.w,K.h),x=t.getContext('2d',{willReadFrequently:true});x.drawImage(c,L.x-L.w/2,L.y-L.h/2,L.w,L.h);holes=x.getImageData(1224,616,1,1).data[3]<40}
 open(k,{base:null,fill:'#0a1c4d',layers:[L],parts:holes?null:parts,hasParts:!!parts,showParts:!holes,cut:!holes,name:name||'New '+K.one,sel:null})})}
const PCSL={"banner":[["pcs-lockup","Euro S4",237.5,112.8,371.3,192.0],["pcs-badge","PCS",959.5,110.7,186.8,187.8]],"skin":[["pcs-lockup","Euro S4",288.0,309.4,400,206.8],["pcs-badge","PCS",288.0,930.5,184,184.9]],"board":[["pcs-lockup","Euro S4",111.2,52.0,162.5,84],["pcs-badge","PCS",700.0,464.3,120,120.6]],"sboard":[["pcs-badge","PCS",47.8,44.0,75.6,76]]};
async function edit(k,a){const K=KINDS[k],get=n=>Kit.im(`/${K.dir}/${fileOf(k,n)}.png?`+Date.now());let b=null,q=a.doc,lay=[],lost=0,parts=null;
 try{if(q&&q.from)b=await get(q.from)}catch{q=null}
 let bare=(!q&&a.ready&&a.id=='pcseuro'||q&&q.from=='pcseuro')&&PCSL[k]?(k=='sboard'?'s-':'')+'pcseuro-bare':'';if(bare)try{b=await get(bare)}catch{bare=''}/* also copies made before the logos could move */
 if(!q&&!b)try{b=await Kit.im(url(k,a)+'?'+Date.now())}catch{note[k]='Couldn’t open that picture.';return show(k)}
 if(q){for(const L of q.L)try{lay.push({...L,img:await get(L.f)})}catch{lost++}if(q.parts)parts=await Kit.im(K.parts).catch(()=>null)}
 if(logoOf(k,a))try{const i=await Kit.im(logoUrl(k,a)),c=cv(i.naturalWidth,i.naturalHeight),[X,Y,w,h]=K.at,z=Math.min(w/c.width,h/c.height);c.getContext('2d').drawImage(i,0,0);lay.push({img:c,x:X,y:Y,w:c.width*z,h:c.height*z,r:0,o:1,n:'Logo'});if(k=='group')lay[lay.length-1].x=70+c.width*z/2}catch{}
 if(bare&&b)for(const[f,n,x,y,w,h]of[...PCSL[k]].reverse())try{const i=await Kit.im(`/banners/${f}.png`),c=cv(i.naturalWidth,i.naturalHeight);c.getContext('2d').drawImage(i,0,0);lay.unshift({img:c,x,y,w,h,r:0,o:1,n})}catch{}/* the league's logos as their own layers, so they can be moved */
 if(k=='group'&&a.ready&&a.id=='pcseuro')for(const[f,n,H,left]of[['pcs-lockup','Euro S4',104,70],['pcs-badge','PCS',112,0]])try{const i=await Kit.im(`/banners/${f}.png`),c=cv(i.naturalWidth,i.naturalHeight),w=H*c.width/c.height;c.getContext('2d').drawImage(i,0,0);lay.push({img:c,x:left?left+w/2:1850-w/2,y:80,w,h:H,r:0,o:1,n})}catch{}
 open(k,{base:b,from:bare&&b?bare:q?q.from:a.id,fill:q&&q.fill||'#0a1c4d',cut:q?q.cut:undefined,parts,hasParts:!!parts,showParts:!!(q&&q.show),layers:lay,theme:a.ready?a.id:a.theme,cn:a.cn,look:a.look,id:a.id,own:a.ready?'':a.id,name:a.ready?(a.n+' copy').slice(0,40):a.n,sel:null});if(lost)D.st.textContent=`${lost} picture${lost>1?'s':''} couldn’t be loaded, so press Add a picture to put ${lost>1?'them':'it'} back.`}
/* the loose pictures of a saved one are kept next to it, named lay-... */
const toPng=c=>new Promise(r=>c.toBlob(r,'image/png')),filesOf=a=>a.doc?[...a.doc.L.map(L=>L.f),a.doc.from||'',a.bg||''].filter(f=>f.startsWith('lay-')):[];
/* a group picture without the loose ones on it, and the colour its title and its legend need */
function under(d){const c=cv(d.K.w,d.K.h),x=c.getContext('2d',{willReadFrequently:true}),D0=D,L=d.layers;D=d;d.layers=L.filter(q=>q.bg);try{draw(x,false)}finally{d.layers=L;D=D0}return{c,ti:shade(x,560,40,800,90),li:shade(x,70,1000,420,56)}}
let nth=0;async function keepPic(K,c){if(!c.getContext){const t=cv(c.naturalWidth,c.naturalHeight);t.getContext('2d').drawImage(c,0,0);c=t}let png=await toPng(c);while(png.size>8e6){const t=cv(Math.round(c.width*.75),Math.round(c.height*.75)),x=t.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(c,0,0,t.width,t.height);c=t;png=await toPng(c)}const f='lay-'+Date.now().toString(36)+(nth++).toString(36);await api(K.save+'?name='+f,{method:'POST',body:png,ms:30000});return f}
function sweep(k,fs,gone){const keep=new Set(list(k).filter(a=>a!=gone).flatMap(filesOf));for(const f of new Set(fs))if(!keep.has(f))api(KINDS[k].save+'?name='+f,{method:'POST',body:''}).catch(()=>{})}

async function editLineArt(key,pics,done){
 const base=cv(1920,1080),x=base.getContext('2d'),layers=[];
 const fill=x.createLinearGradient(0,0,1920,1080);fill.addColorStop(0,'#132f66');fill.addColorStop(1,'#06132f');x.fillStyle=fill;x.fillRect(0,0,1920,1080);
 function area(a,b,w,h,label){
  x.fillStyle='#ffffff0d';x.fillRect(a,b,w,h);x.strokeStyle='#ffffff4f';x.lineWidth=2;x.strokeRect(a,b,w,h);
  x.fillStyle='#b3ccff';x.font='600 36px BC,Arial';x.textAlign='center';x.fillText(label,a+w/2,b+h/2+10,w-12)
 }
 if(key.endsWith('sheet')){area(65,140,540,350,'Formation & manager');area(65,530,540,360,'Substitutes');area(745,50,1120,980,'Team formation')}
 else if(key.endsWith('manager')){area(40,100,540,880,'Manager');area(710,40,1170,1000,'Team name')}
 else if(key.startsWith('intro'))area(530,320,860,480,'Match intro')
 else if(key==='all')area(98,56,1724,968,'Line-up safe area')
 else{for(let i=0;i<3;i++){area(i*586+24,220,536,575,'Avatar');area(i*586+24,820,536,170,'Name')}area(1760,0,160,1080,'Title')}
 for(const a of pics){const img=await Kit.im('/'+a.src);layers.push({...a,img,f:a.src.split('/').pop().slice(0,-4)})}
 open('lineart',{base,layers,name:'Line-ups',sel:null,done})
}
async function saveLineArt(d){
 for(const b of d.saves)b.disabled=true;
 try{
  const pics=[];
  for(const a of d.layers){
   if(!a.f)a.f=await keepPic(d.K,a.img);
   const {x,y,w,h,r,o,n}=a;pics.push({x,y,w,h,r,o,n,src:'boards/'+a.f+'.png'})
  }
  close(d);d.done(pics)
 }catch{d.st.textContent='Could not save pictures. Check OBS and retry.';for(const b of d.saves)b.disabled=false}
}

async function editStats(v,done,addNow){
 const parts=await Groups.make(v),base=cv(1920,1080),ghost=cv(1920,1080),layers=[];
 function put(c,p){const x=c.getContext('2d');x.save();x.translate(p.x,p.y);p.paint(x);x.restore()}
 for(const p of parts){
   if(p.id==='bg')put(base,p);
   else if(['title','head','row','legend'].includes(p.id))put(ghost,p);
   else if(!v.own){
     const img=cv(p.w,p.h),x=img.getContext('2d');p.paint(x);
     layers.push({img,n:p.id==='left'?'Left logo':'Right logo',w:p.w,h:p.h,x:p.x+p.w/2,y:p.y+p.h/2,r:0,o:1})
   }
 }
 for(const a of v.own?.pics||[]){
   const img=await Kit.im('/'+a.src);layers.push({...a,img,n:a.n||'Picture',f:a.src.match(/^boards\/(lay-[\w-]+)\.png$/)?.[1]})
 }
 await cnLoad();
 if(!document.getElementById('stat-art'))return;
 open('stats',{base,ghost,savedBg:v.own?.bg,theme:v.theme,cn:v.own?.cn,layers,name:'Stats',sel:null,done});
 if(addNow)await addPic(addNow)
}
async function saveStats(d){
 for(const b of d.saves)b.disabled=true;
 d.st.textContent='Saving…';
 try{
   const pics=[];let cn=false;
   for(const a of d.layers){
     const {x,y,w,h,r,o,n}=a,q={x,y,w,h,r,o};
     if(a.cn){cn={...q,v:d.tone||'dark'};continue}
     if(!a.f)a.f=await keepPic(d.K,a.img);
     pics.push({...q,n,src:'boards/'+a.f+'.png'})
   }
   const bg=d.savedBg||'boards/'+await keepPic(d.K,d.base)+'.png';
   close(d);d.done({bg,pics,cn})
 }catch{d.st.textContent='Could not save. Your edits are still here.';for(const b of d.saves)b.disabled=false}
}

function open(k,doc){const K=KINDS[k],r=at(k);D=docs[k]={...doc,k,K,undo:[],guides:[],dirty:!doc.base&&!doc.own};const d0=D;r.replaceChildren();

 const bar=el('div','ebar'),add=btn('Add a picture',()=>ask(addPic)),un=btn('Undo',undo);D.un=un;
 const nl=el('label',null,'Save as'),nm=el('input');nm.id='en';nl.htmlFor='en';nm.maxLength=40;nm.value=D.name;nm.oninput=()=>D.name=nm.value;const nw=el('div','grow');nw.append(nl,nm);
 const go2=k=='group'||k=='sboard'?'use it':'put on stream',live=D.own&&using(k)==D.own,S2=D.own?[btn(live?k=='group'||k=='sboard'?'Save changes (in use)':'Save changes (on stream)':'Save changes',()=>store(live,1),'go'),...live?[]:[btn('Save changes and '+go2,()=>store(true,1))],btn('Save as a new one',()=>store(false))]:[btn('Save',()=>store(false),'go'),btn('Save and '+go2,()=>store(true))],x=btn('Cancel',()=>{if(D.dirty&&!x.dataset.sure){x.dataset.sure=1;x.textContent='Lose changes?';setTimeout(()=>{delete x.dataset.sure;x.textContent='Cancel'},3000);return}const done=D.done;close();if(done)done();else show(k)});D.saves=S2;
 if(k==='stats'||k==='lineart'){
   const saveButton=btn('Save changes',()=>k==='lineart'?saveLineArt(d0):saveStats(d0),'go');
   d0.saves=[saveButton,x];bar.append(add,un,saveButton,x)
 }else bar.append(add,un,nw,...S2,x);
 const wrap=el('div','estage '+(k==='stats'||k==='lineart'?'group':k)),c=cv(K.w,K.h);c.tabIndex=0;c.setAttribute('role','application');c.setAttribute('aria-label','Editor. Drag pictures to move them, or use the arrow keys.');wrap.append(c);D.c=c;D.x=c.getContext('2d');
 const side=el('div','eside');D.side=side;const st=el('p','ast');st.setAttribute('role','status');D.st=st;
 r.append(bar,st,wrap,side);st.textContent=D.own?'Drag any picture or the CN logo to move it. Save changes updates this one; Save as a new one keeps it as it was.':D.base?'Drag the CN logo to move it. Press Add a picture, or drag one in from a folder. Saving makes a new one, so the one you’re editing stays the same.':'Drag the picture to move it. Pull a corner to resize it.';

 if(k==='lineart')st.textContent='Drag, paste or add pictures. Resize with the corners. The layout guides are only shown here. Use Line-ups preview to check the final result.';
 if(k==='stats')st.textContent='Drag pictures or the CN logo to move them. Use the corners to resize. The tables update from Stats.';
 c.onpointerdown=down;c.onpointermove=move;c.onpointerup=c.onpointercancel=upEnd;c.onkeydown=keys;
 wrap.ondragover=e=>{e.preventDefault()};wrap.ondrop=e=>{e.preventDefault();for(const f of e.dataTransfer.files)if(f.type.startsWith('image/'))addPic(f,spot(e))};
 D.ro=new ResizeObserver(()=>{if(D&&D.c.clientWidth)paint()});D.ro.observe(c);panel();paint();if(k=='board'&&window.Groups)Groups.fonts().then(paint);if(k=='group')GroupTab.ghost(D.theme,D.look,under(D)).then(g=>{d0.ghost=g;if(D==d0)paint()}).catch(()=>{});cnLoad().then(()=>{if(hasCN(d0)&&d0.cn!==false)d0.layers.push(cnLayer(d0));if(D==d0){panel();paint()}}).catch(()=>{})}
const hasCN=d=>d.k!=="lineart"&&(d.k==="stats"||K2(d.k)||S.cn!==false),cnLayer=(d,fresh)=>({...cnSpot(d.k,fresh?{theme:d.theme}:d),img:CNP.pic,n:'CN logo',cn:true});
function close(d=D){if(d){d.ro.disconnect();delete docs[d.k];if(D==d)D=null}}
document.addEventListener('paste',e=>{if(!D||(!at(D.k)||at(D.k).closest('[hidden]')))return;const f=[...(e.clipboardData?.files||[])].find(f=>f.type.startsWith('image/'));if(f){e.preventDefault();addPic(f)}});
async function addPic(f,p,c){const d=D;if(!c)try{c=await pic(f)}catch{d.st.textContent=bad;return}if(D!=d)return;mark();const[ax,ay,mw,mh]=D.k=='banner'&&D.theme=='pcseuro'?[1515,110,208,138]:D.k=='group'||D.theme=='pcseuro'?D.K.pcs:D.K.at,z=Math.min(mw/c.width,mh/c.height);const L={img:c,x:p?p[0]:ax,y:p?p[1]:ay,w:c.width*z,h:c.height*z,r:0,o:1,n:(f.name||'Picture').replace(/\.\w+$/,'').replace(/[_-]+/g,' ').slice(0,30)};D.layers.push(L);D.sel=L;D.st.textContent=dark(c)?'This logo has dark parts. Press Dark to white if it’s hard to see.':'';panel();paint();D.c.focus({preventScroll:true})}
/* logos: most have a version in black, which disappears on a dark background */
const gloom=(r,g,b)=>{const l=.3*r+.59*g+.11*b,s=Math.max(r,g,b)-Math.min(r,g,b),q=v=>Math.max(0,Math.min(1,v));return q((85-l)/35)*q((150-s)/40)}; // 1 = black or navy, 0 = a colour that shows up
function dark(c){const t=cv(60,60),x=t.getContext('2d',{willReadFrequently:true});x.drawImage(c,0,0,60,60);const d=x.getImageData(0,0,60,60).data;let n=0,k=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>200){n++;if(gloom(d[i],d[i+1],d[i+2])>.5)k++}return n&&k/n>.12}
function white(L,every){const c=cv(L.img.width,L.img.height),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(L.img,0,0);const q=x.getImageData(0,0,c.width,c.height),d=q.data;for(let i=0;i<d.length;i+=4){const k=every?1:gloom(d[i],d[i+1],d[i+2]);for(let j=0;j<3;j++)d[i+j]+=(255-d[i+j])*k}x.putImageData(q,0,0);L.img=c;L.f=''}
/* undo keeps copies of where everything was */
function mark(){D.dirty=true;D.undo.push({l:D.layers.map(a=>({...a})),s:D.layers.indexOf(D.sel)});if(D.undo.length>60)D.undo.shift();D.un.disabled=false}
function undo(){const u=D.undo.pop();if(!u)return;D.layers=u.l;D.sel=u.l[u.s]||null;panel();paint()}

function draw(x,guide){const{w,h,wins}=D.K;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,w,h);x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';
 const lay=L=>{x.save();x.globalAlpha=L.o;x.translate(L.x,L.y);x.rotate(L.r);x.drawImage(L.img,-L.w/2,-L.h/2,L.w,L.h);x.restore()};
 if(D.base)x.drawImage(D.base,0,0,w,h);else{x.fillStyle=D.fill;if(D.cut!==false)x.fillRect(0,0,w,h)}
 D.layers.filter(L=>L.bg).forEach(lay);
 if(!D.base&&D.cut)for(const[a,b,c,d]of wins)x.clearRect(a,b,c,d);
 if(D.parts&&D.showParts)x.drawImage(D.parts,0,0);
 if(guide&&D.k=='board'){const i=D.theme=='pcseuro'?inkOf(D):inks(x);x.save();x.globalAlpha=.6;x.drawImage(sample(i),0,0);x.restore()}
 if(guide&&D.k=='sboard'&&x.canvas.width)x.drawImage(scSample({pcs:D.theme=='pcseuro',...scInk(x)}),0,0);
 if(guide&&wins.length){x.save();x.globalCompositeOperation='destination-over';for(const[a,b,c,d,t]of wins){x.fillStyle='#8FA3D6';x.font='600 '+(c>900?46:30)+'px BC,Arial';x.textAlign='center';x.fillText(t,a+c/2,b+d/2);x.fillStyle='#2A3A66';x.fillRect(a,b,c,d)}x.restore()}
 D.layers.filter(L=>!L.bg&&!L.cn&&!L.team).forEach(lay);

 if(guide&&D.ghost){x.save();x.globalAlpha=D.k==="stats"?1:.8;x.drawImage(D.ghost,0,0);x.restore()}
 const C=guide&&D.layers.find(L=>L.cn);if(C){if(!G||!D.tone)D.tone=cnTone(x,C);cnDraw(x,C,D.tone)}} // always on top, and saved beside the picture, not in it
const sc=()=>D.K.w/(D.c.clientWidth||D.K.w); // canvas pixels per screen pixel
const HS=[[-1,-1],[1,-1],[1,1],[-1,1],[0,-1],[1,0],[0,1],[-1,0]];
const toW=(L,u,v)=>{const c=Math.cos(L.r),s=Math.sin(L.r);return[L.x+u*c-v*s,L.y+u*s+v*c]},toL=(L,p)=>{const c=Math.cos(L.r),s=Math.sin(L.r),a=p[0]-L.x,b=p[1]-L.y;return[a*c+b*s,-a*s+b*c]};
const clampH=p=>{const m=9*sc();return[Math.max(m,Math.min(D.K.w-m,p[0])),Math.max(m,Math.min(D.K.h-m,p[1]))]}; // handles stay reachable when a picture is bigger than the strip
const handles=L=>{const z=sc();const a=HS.filter(([u,v])=>u&&v||(u?L.h:L.w)>70*z).map(([u,v])=>({u,v,p:clampH(toW(L,u*L.w/2,v*L.h/2))}));const t=toW(L,L.w/2+30*z,0);a.push({rot:1,p:clampH(t)});return a};
function paint(){if(!D)return;const x=D.x,z=sc(),L=D.sel;draw(x,true);x.setTransform(1,0,0,1,0,0);
 
 x.strokeStyle='#FF5A14';x.lineWidth=1.5*z;for(const[v,q]of D.guides){x.beginPath();v?(x.moveTo(q,0),x.lineTo(q,D.K.h)):(x.moveTo(0,q),x.lineTo(D.K.w,q));x.stroke()}
 if(!L)return;x.save();x.translate(L.x,L.y);x.rotate(L.r);for(const[c,w]of[['#06123A',4],['#fff',2]]){x.strokeStyle=c;x.lineWidth=w*z;x.strokeRect(-L.w/2,-L.h/2,L.w,L.h)}x.restore();
 for(const a of handles(L)){x.beginPath();a.rot?x.arc(a.p[0],a.p[1],8*z,0,7):x.rect(a.p[0]-6*z,a.p[1]-6*z,12*z,12*z);x.fillStyle=a.rot?'#12B57C':'#fff';x.fill();x.strokeStyle='#06123A';x.lineWidth=2*z;x.stroke()}}
const spot=e=>{const b=D.c.getBoundingClientRect();return[(e.clientX-b.left)*D.K.w/b.width,(e.clientY-b.top)*D.K.h/b.height]};
const over=p=>{if(D.sel){const z=sc();let best=null,bd=13*z;for(const a of handles(D.sel)){const d=Math.hypot(a.p[0]-p[0],a.p[1]-p[1]);if(d<bd){bd=d;best=a}}if(best)return{h:best}}
 const inn=L=>{if(L.team&&!L.img)return false;const q=toL(L,p);return Math.abs(q[0])<=L.w/2&&Math.abs(q[1])<=L.h/2};const l=stack().reverse().find(inn);return l?{l}:{}};
let G=null;
function down(e){if(e.button)return;e.preventDefault();D.c.focus({preventScroll:true});const p=spot(e),o=over(p);if(!o.h&&!o.l){D.sel=null;panel();paint();return}if(o.l)D.sel=o.l;D.c.setPointerCapture(e.pointerId);G={p,h:o.h,s:{...D.sel},moved:false};panel();paint()}
function move(e){const p=spot(e);if(!G){const o=over(p);D.c.style.cursor=o.h?(o.h.rot?'grab':!o.h.u?'ns-resize':!o.h.v?'ew-resize':o.h.u*o.h.v>0?'nwse-resize':'nesw-resize'):o.l?'move':'default';return}
 const L=D.sel,s=G.s,z=sc();if(!G.moved){if(Math.hypot(p[0]-G.p[0],p[1]-G.p[1])<3*z)return;G.moved=true;mark()}D.guides=[];
 if(!G.h){let x=s.x+p[0]-G.p[0],y=s.y+p[1]-G.p[1];if(e.shiftKey)Math.abs(p[0]-G.p[0])>Math.abs(p[1]-G.p[1])?y=s.y:x=s.x;
  if(!e.altKey){const near=(v,a)=>a.find(q=>Math.abs(q-v)<7*z),vx=[D.K.w/2],vy=[D.K.h/2];for(const o of D.layers)if(o!=L&&!o.bg){vx.push(o.x);vy.push(o.y)}for(const[a,b,c,d]of D.K.wins){vx.push(a+c/2);vy.push(b+d/2)}const gx=near(x,vx),gy=near(y,vy);if(gx!=null){x=gx;D.guides.push([1,gx])}if(gy!=null){y=gy;D.guides.push([0,gy])}}L.x=x;L.y=y}
 else if(G.h.rot){let a=Math.atan2(p[1]-L.y,p[0]-L.x)-Math.atan2(G.p[1]-L.y,G.p[0]-L.x)+s.r;const q=Math.PI/(e.shiftKey?12:4),n=Math.round(a/q)*q;if(e.shiftKey||Math.abs(n-a)<.05)a=n;L.r=Math.atan2(Math.sin(a),Math.cos(a))}
 else{const{u,v}=G.h,f=toL(s,p),g=toL(s,G.p),dx=(f[0]-g[0])*u,dy=(f[1]-g[1])*v;let w=s.w,h=s.h;if(u&&v&&!e.shiftKey){const k=Math.max(8/Math.min(s.w,s.h),1+(dx*s.w+dy*s.h)/(s.w*s.w+s.h*s.h));w=s.w*k;h=s.h*k}else{if(u)w=Math.max(8,s.w+dx);if(v)h=Math.max(8,s.h+dy)}
  const c=toW(s,u*(w-s.w)/2,v*(h-s.h)/2);L.w=w;L.h=h;L.x=c[0];L.y=c[1]}
 paint();nums()}
function upEnd(){if(!G)return;G=null;D.guides=[];panel();paint()}
function keys(e){const L=D.sel,m=e.shiftKey?10:1,A={ArrowLeft:[-m,0],ArrowRight:[m,0],ArrowUp:[0,-m],ArrowDown:[0,m]}[e.key];
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()=='z'){e.preventDefault();return undo()}if(!L)return;
 if(A){e.preventDefault();if(!e.repeat)mark();L.x+=A[0];L.y+=A[1];paint();nums()}else if(e.key=='Delete'||e.key=='Backspace'){e.preventDefault();drop(L)}else if(e.key=='Escape'){D.sel=null;panel();paint()}}
function drop(L){mark();D.layers=D.layers.filter(a=>a!=L);D.sel=null;panel();paint()}
const stack=()=>{const z=L=>L.bg?0:L.cn?3:L.team?2:1;return D.layers.slice().sort((a,b)=>z(a)-z(b))};
let N={};const nums=()=>{if(D.sel)for(const k in N)if(document.activeElement!=N[k].i)N[k].i.value=Math.round(N[k].g(D.sel))};
function panel(){const d=D.side,L=D.sel;D.un.disabled=!D.undo.length;d.replaceChildren();N={};
 const ls=el('div','elay');ls.append(el('h3',null,'Layers'));
 for(const a of stack().reverse()){const b=btn('',()=>{D.sel=a;panel();paint()});b.setAttribute('aria-pressed',a==L);const t=cv(44,32);
  if(a.img){const z=Math.min(44/a.img.width,32/a.img.height);t.getContext('2d').drawImage(a.img,(44-a.img.width*z)/2,(32-a.img.height*z)/2,a.img.width*z,a.img.height*z)}
  b.append(t,a.n+(a.team&&!a.img?' (set in Line-ups)':''));ls.append(b)}
 ls.append(el('p',null,D.base?`The ${D.K.one} itself is at the bottom.`:'')); if(!D.layers.some(a=>!a.cn))ls.append(el('p',null,'No pictures added yet.'));
 const pr=el('div','epro');
 if(L){pr.append(el('h3',null,L.n));const row=el('div','erow');
  const num=(t,g,f)=>{const w=el('div'),l=el('label',null,t),i=el('input');i.type='number';i.id='e'+t.replace(/\W/g,'');l.htmlFor=i.id;i.onfocus=()=>{i.was=i.value};i.oninput=()=>{const v=parseFloat(i.value);if(!isFinite(v))return;if(i.was!=null){mark();i.was=null}f(D.sel,v);paint();nums()};i.onblur=nums;w.append(l,i);row.append(w);N[t]={i,g}};
  num('Left',a=>a.x-a.w/2,(a,v)=>a.x=v+a.w/2);num('Top',a=>a.y-a.h/2,(a,v)=>a.y=v+a.h/2);num('Width',a=>a.w,(a,v)=>{if(v<8)return;a.h*=v/a.w;a.w=v});num('Height',a=>a.h,(a,v)=>{if(v<8)return;a.w*=v/a.h;a.h=v});num('Turn',a=>a.r*180/Math.PI,(a,v)=>a.r=v*Math.PI/180);
  const ow=el('div','grow'),ol=el('label',null,'Opacity'),o=el('input');o.type='range';o.min=10;o.max=100;o.value=L.o*100;o.id='eop';ol.htmlFor='eop';o.onpointerdown=o.onkeydown=()=>{if(!o.m){mark();o.m=1}};o.onchange=()=>o.m=0;o.oninput=()=>{L.o=o.value/100;paint()};ow.append(ol,o);row.append(ow);
  const ac=el('div','aa'),go=f=>()=>{mark();f();panel();paint()},i=D.layers.indexOf(L);
  ac.append(btn('Centre across',go(()=>L.x=D.K.w/2)),btn('Centre up and down',go(()=>L.y=D.K.h/2)));
  if(L.bg)ac.append(btn('Fill',go(()=>{const z=Math.max(D.K.w/L.img.width,D.K.h/L.img.height);Object.assign(L,{w:L.img.width*z,h:L.img.height*z,x:D.K.w/2,y:D.K.h/2,r:0})})),btn('Show all of it',go(()=>{const z=Math.min(D.K.w/L.img.width,D.K.h/L.img.height);Object.assign(L,{w:L.img.width*z,h:L.img.height*z,x:D.K.w/2,y:D.K.h/2,r:0})})));

  else if(L.cn)ac.append(btn('Back to its usual place',go(()=>Object.assign(L,cnSpot(D.k,{theme:D.theme})))));
  else{const f=btn('Forward',go(()=>{D.layers.splice(i,1);D.layers.splice(i+1,0,L)})),b=btn('Back',go(()=>{D.layers.splice(i,1);D.layers.splice(i-1,0,L)}));f.disabled=i==D.layers.length-1||!!D.layers[i+1]?.team||!!D.layers[i+1]?.cn;b.disabled=i==0||D.layers[i-1].bg;ac.append(btn('Duplicate',go(()=>{const n={...L,x:L.x+30,y:L.y+10};D.layers.splice(i+1,0,n);D.sel=n})),f,b)}
  if(!L.bg&&!L.cn&&!L.team)ac.append(btn('Dark to white',go(()=>white(L))),btn('All white',go(()=>white(L,1))));ac.append(btn('Remove',()=>drop(L)));pr.append(row,ac)}
 else pr.append(el('h3',null,'Nothing selected'),el('p',null,D.layers.length?'Click a picture or the CN logo to move, resize or turn it.':'Add a league logo or any other picture.'));

 if(CNP.pic&&hasCN(D)&&!D.layers.some(a=>a.cn)){const o=el('div','aa eo');o.append(btn('Put the CN logo back',()=>{mark();const c=cnLayer(D,1);D.layers.push(c);D.sel=c;panel();paint()}));pr.append(o)}
 if(!D.base){const o=el('div','aa eo'),w=el('label','chk','Colour behind the picture'),i=el('input');i.type='color';i.value=D.fill;i.style.width='70px';i.oninput=()=>{D.fill=i.value;paint()};w.append(i);o.append(w);if(D.hasParts){o.append(chk(D.K.partsName,D.showParts,async v=>{if(v&&!D.parts)D.parts=await Kit.im(D.K.parts).catch(()=>null);if(v)D.cut=true;D.showParts=v;paint()}))}pr.append(o)}
 d.append(pr,ls);nums()}

async function store(live,over){const d=D,k=d.k,K=d.K;for(const b of d.saves)b.disabled=true;d.st.textContent='Saving...';
 const out=cv(K.w,K.h);draw(out.getContext('2d'),false);const old=over&&list(k).find(x=>x.id==d.own),id=old?old.id:({banner:'b',skin:'r',board:'f',group:'g',sboard:'s'})[k]+Date.now().toString(36),was=old?filesOf(old):[];
 const a=old||{id},num=(L,q={})=>{for(const i of['x','y','w','h','r','o'])q[i]=Math.round(L[i]*1000)/1000;return q};let doc;
 try{for(const L of d.layers)if(!L.cn&&!L.team&&!L.f)L.f=await keepPic(K,L.img);
  // built on one of the ready ones: keep pointing at it. Built on a picture of the user's: keep a copy, so changing that one changes nothing here
  let from=d.base?d.from:'';if(from&&from!='original'&&!from.startsWith('lay-')&&!from.endsWith('pcseuro-bare')&&!READY.some(x=>x[0]==from))from=d.from=await keepPic(K,d.base);
  doc={from,fill:d.fill,cut:d.cut,parts:d.hasParts?1:0,show:d.showParts?1:0,L:d.layers.filter(L=>!L.cn&&!L.team).map(L=>num(L,{f:L.f,n:L.n,...L.bg?{bg:1}:{}}))};
  if(k=='group'){const u=under(d);a.ti=u.ti;a.li=u.li;if(d.base)a.bg=fileOf(k,from);else{a.bg=await keepPic(K,u.c);a.look=await fromPic(`/${K.dir}/${a.bg}.png`).catch(()=>null)}}
  await api(K.save+'?name='+id,{method:'POST',body:await toPng(out),ms:30000})}catch{d.st.textContent='Not saved. Is OBS open? Your work is still here.';for(const b of d.saves)b.disabled=false;return}
 let n=(d.name||'').trim()||'New '+K.one;if(!old&&d.own&&list(k).some(x=>x.n==n))n=(n+' copy').slice(0,40);

 Object.assign(a,{n,theme:d.theme,doc,v:Date.now()});if(k=='board')a.ink=inks(out.getContext('2d'));if(k=='sboard')a.ink=scInk(out.getContext('2d'));
 if(CNP.pic&&hasCN(d)){delete a.cn;const c=d.layers.find(L=>L.cn);if(!c)a.cn=false;else{const q=num(c),u=cnSpot(k,{theme:d.theme});if(k=='group'||['x','y','w','h','r','o'].some(i=>Math.abs(q[i]-u[i])>.01)){q.v=cnTone(out.getContext('2d'),q);a.cn=q}}}else if(d.cn!==undefined)a.cn=d.cn;
 if(!old)list(k).push(a);save();sweep(k,was);fresh=id;close(d);if(live)await use(k,a);else{note[k]=old?`“${n}” is saved.`:`“${n}” is saved as a new ${K.one}. Press Use this to ${k=='group'||k=='sboard'?'use it':'put it on stream'}.`;show(k)}}
function introThemes(){
 const choices=all("banner").map(a=>[a.id,a.n]);
 for(const [id,n] of [["original",KINDS.banner.first],...READY])if(!choices.some(pair=>pair[0]===id))choices.push([id,n]);
 return choices;
}
function introLook(id){
 const a=list("banner").find(v=>v.id===id);
 if(a)return {...(lookOf(a.theme)||a.look||{}),bg:"banners/"+a.id+".png",full:"banners/"+a.id+".png"};
 return lookOf(id);
}
return{editLineArt,resumeStats(){if(docs.stats){D=docs.stats;panel();paint()}},editStats,addStatsLogo:f=>ask(f),introThemes,introLook,syncBanner,open(k){D=docs[k]||null;if(D){panel();paint()}else show(k)},current:()=>D,look,lookOf,themes:()=>all('banner').filter(a=>a.base||LOOKS[a.id]).map(a=>[a.id,a.n]),logo:id=>logoOf('group',{ready:1,id})?logoUrl('group',{id}).slice(1):'',groupPic:id=>list('group').find(a=>a.id==id),groupPics:()=>list('group').map(a=>[a.id,a.n]),edit,dirty:k=>docs[k]&&docs[k].dirty,stop(k){if(docs[k])close(docs[k])},first,score:putScore}})();
