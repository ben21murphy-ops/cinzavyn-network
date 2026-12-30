/* Thumbnail tab: YouTube thumbnails for a live match and for match highlights.
   A small layer editor: move, resize, turn, hide, order, add and delete pictures, words, shapes and players.
   Designs are kept in S.thumb, so they are saved with everything else in OBS. */
window.ThumbTab=(()=>{
const W=1920,H=1080,$t=s=>document.querySelector('#th '+s);
const TEXT={en:['MATCH','HIGHLIGHTS'],es:['MEJORES','MOMENTOS'],pt:['MELHORES','MOMENTOS']};
const DAY={en:'MATCHDAY',es:'DÍA DE PARTIDO',pt:'DIA DE JOGO'},POD={en:['EPISODE','THE INTERVIEW'],es:['EPISODIO','LA ENTREVISTA'],pt:['EPISÓDIO','A ENTREVISTA']};
/* every template comes in a few styles, so two videos never have to look the same */
const STYLES={live:[['side','Side panel'],['centre','Centre'],['split','Split'],['strip','Matchday'],['tall','Big names']],hl:[['panel','Highlights']],
 pod:[['armchair','Armchair'],['close','Close-up'],['sofa','On the sofa'],['corner','Big name'],['onair','On air'],['mic','At the table'],['window','Studio window'],['chat','2, chair and sofa'],['couch','2 on the sofa'],['duo','2 at the table'],['trio','3 at the table']]};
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
function pic(src){if(!src)return null;if(src.startsWith('shot:')&&!pics.has(src)){const p={ok:false,img:null},[,k,w]=src.split(':');pics.set(src,p);lib().then(()=>Kit.im(PODSHOTS[k][w])).then(i=>{p.img=i;p.ok=true;paint();previews()}).catch(e=>{p.bad=true;say(e.message||'');paint()})}let p=pics.get(src);if(!p){p={ok:false,img:null};pics.set(src,p);Kit.im(src).then(i=>{p.img=i;p.ok=true;paint();previews()}).catch(()=>{p.bad=true;paint()})}return p.ok?p.img:null}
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
const newGuest=()=>({who:'',id:'',user:'',name:'',head:'',skin:{},shirt:'',pants:'',items:null,state:''}),guests=()=>{S.thumb=S.thumb||{};if(!S.thumb.people?.length)S.thumb.people=[newGuest()];return S.thumb.people};
const T=k=>k=='pod'?{name:'',people:guests(),ids:{},color:'#081126'}:S[k];
const teamOf=k=>{const t=T(k);return{name:t.name||(k=='home'?'Home':'Away'),short:(typeof short=='function'?short(t):(t.name||k).slice(0,3).toUpperCase())||(k=='home'?'HOM':'AWY'),crest:t.badge?'/'+t.badge:'',color:t.color||'#17347F'}};
function people(){const o=[];if(tpl=='pod')guests().forEach((p,i)=>{if(p.id&&p.state=='ok')o.push({k:'pod',list:'people',i,p,label:'Podcast · '+(p.name||p.user)})});for(const k of['home','away'])for(const list of['players','subs'])(T(k)[list]||[]).forEach((p,i)=>{if(p&&p.id&&p.state=='ok')o.push({k,list,i,p,label:`${teamOf(k).short} · ${p.name||p.user||p.who}${p.pos?' ('+p.pos+')':''}`})});return o}
function bestOf(k,skip){const L=people().filter(q=>q.k==k&&q.list=='players'&&!(skip&&skip.i==q.i&&skip.k==q.k));return L.length?L[L.length-1]:null}

/* ---------- templates */
function fields(){const s=S.score||[0,0];return{home:teamOf('home'),away:teamOf('away'),comp:(S.title||'Competition').toUpperCase(),brand:'CINZAVYN NETWORK',lang:'en',head:DAY.en,t1:TEXT.en[0],t2:TEXT.en[1],s1:String(s[0]??0),s2:String(s[1]??0)}}
const text=(n,bind,x,y,w,h,o={})=>({id:uid(),type:'text',n,bind,x,y,w,h,r:0,o:1,t:'',font:'BC',weight:800,size:Math.round(h*.86),color:'#FFFFFF',stroke:'',sw:0,align:'center',italic:false,shadow:true,ls:0,...o});
const img=(n,bind,x,y,w,h,src='',o={})=>({id:uid(),type:'img',n,bind,x,y,w,h,r:0,o:1,src,fit:true,...o});
const shape=(n,role,x,y,w,h,kind,slant,o={})=>({id:uid(),type:'shape',n,role,x,y,w,h,r:0,o:1,kind,slant,color:'#06123A',...o});
/* players are placed by the middle of their box, its top and their height; the width follows the picture */
const player=(n,mid,y,h,pl)=>({id:uid(),type:'player',n,x:Math.round(mid-h*.35),y,w:Math.round(h*.7),h,r:0,o:1,src:'',fit:true,pl});
/* picks for a new design: the players already chosen in the old one, or the ones the line-ups suggest */
function picks(from){const L=from?from.L.filter(q=>q.type=='player'&&q.pl):[],get=k=>L.find(q=>q.pl.k==k&&q.pl.i>=0)?.pl;
 return k=>{const g=get(k),b=g?null:bestOf(k);return g?{...g}:b?{k:b.k,list:b.list,i:b.i,kit:k}:{k,list:'players',i:-1,kit:k}}}
const plate=(n,role,x,y,w,h,o={})=>shape(n,role,x,y,w,h,'rect',0,o);
const LIVE={
 side(L,p){L.push(player('Away player',830,300,800,{...p('away'),pose:'cross'}),player('Home player',390,190,910,{...p('home'),pose:'point'}),
   shape('Side panel','panel',1150,0,770,H,'slantL',.18),shape('Side line','accent',1134,0,155,H,'bandL',139/155),
   img('CN logo','logo',1336,46,90,102,'/banners/cn-dark.png'),text('Network name','brand',1440,58,440,76,{align:'left',size:62,weight:800,ls:2}),
   img('Home crest','home.crest',1300,236,200,200),text('Home name','home.short',1530,236,350,200,{size:190}),
   text('Versus','vs',1600,446,200,80,{t:'×',size:80,weight:600,shadow:false,color:'#CFE3FF'}),
   img('Away crest','away.crest',1300,536,200,200),text('Away name','away.short',1530,536,350,200,{size:190}),
   img('Competition logo','theme.logo',1300,790,140,140,''),text('Competition','comp',1460,820,440,84,{align:'left',size:64,weight:700}))},
 /* a leaning CN column down the middle, each team on its own colour */
 centre(L,p){L.push(plate('Home side','home',0,0,860,H,{tex:'smoke'}),plate('Away side','away',1060,0,860,H,{tex:'smoke'}),
   player('Home player',300,190,900,{...p('home'),pose:'cross'}),player('Away player',1640,190,900,{...p('away'),pose:'point'}),
   shape('Home name plate','panel',-60,722,760,150,'slantR',.09,{o:.94}),shape('Away name plate','panel',1220,722,760,150,'slantL',.09,{o:.94}),
   shape('Middle','panel',520,-10,880,H+20,'bandL',.17,{tex:'stripes',po:1}),
   shape('Middle line left','accent',508,-10,162,H+20,'bandL',149/162),shape('Middle line right','accent',1250,-10,162,H+20,'bandL',149/162),
   img('CN logo','logo',930,48,110,124,'/banners/cn-dark.png'),text('Network name','brand',760,184,460,50,{size:42,weight:700,ls:5}),
   text('Headline','head',690,262,560,300,{size:210,wrap:true}),
   img('Home crest','home.crest',660,600,210,210),text('Versus','vs',890,650,100,100,{t:'×',size:96,weight:600,shadow:false,color:'#CFE3FF'}),img('Away crest','away.crest',1010,600,210,210),
   text('Competition','comp',610,900,660,84,{size:64,weight:700,shrink:true}),
   text('Home name','home.name',24,734,510,126,{size:112,shrink:true}),text('Away name','away.name',1386,734,510,126,{size:112,shrink:true}))},
 /* the whole picture cut in two by one line */
 split(L,p){L.push(plate('Home side','home',0,0,W,H,{tex:'stripes'}),shape('Away side','away',780,0,1140,H,'slantL',360/1140,{tex:'stripes'}),
   shape('Middle line','accent',766,0,388,H,'bandL',360/388),
   player('Home player',440,110,900,{...p('home'),pose:'point'}),player('Away player',1480,110,900,{...p('away'),pose:'cross'}),
   shape('Middle badge','panel',850,270,250,250,'circle',0,{po:1}),shape('Badge ring','accent',850,270,250,250,'ring',.05),img('CN logo','logo',908,322,134,146,'/banners/cn-dark.png'),
   plate('Bottom bar','panel',0,698,W,382,{po:1}),plate('Bottom line','accent',0,690,W,10),
   img('Home crest','home.crest',60,718,170,170),text('Home name','home.name',250,722,570,164,{size:164,align:'left',shrink:true}),
   text('Versus','vs',880,740,160,130,{t:'VS',size:104,weight:700,color:'#8FB2E8',shadow:false}),
   text('Away name','away.name',1100,722,570,164,{size:164,align:'right',shrink:true}),img('Away crest','away.crest',1690,718,170,170),
   text('Competition','comp',560,930,800,72,{size:60,weight:600,ls:4,shrink:true,color:'#CFE3FF'}))},
 /* the big word behind the players, both names on a broadcast bar */
 strip(L,p){L.push(text('Headline','head',50,60,1820,470,{size:560,squash:true,shadow:false,theme2:true}),
   shape('Home glow','home',-300,330,1200,1000,'glow',0),shape('Away glow','away',1020,330,1200,1000,'glow',0),
   player('Home player',520,200,900,{...p('home'),pose:'cross'}),player('Away player',1400,200,900,{...p('away'),pose:'cross'}),
   shape('Home plate','home',60,720,860,170,'slantR',.07,{tex:'shine'}),shape('Away plate','away',1000,720,860,170,'slantL',.07,{tex:'shine'}),
   shape('Middle plate','panel',838,696,244,218,'rect',0,{po:1}),plate('Middle plate line','accent',838,696,244,8),img('CN logo','logo',892,732,136,150,'/banners/cn-dark.png'),
   img('Home crest','home.crest',84,726,158,158),text('Home name','home.name',262,732,530,146,{size:138,align:'left',shrink:true,on:'home'}),
   text('Away name','away.name',1128,732,530,146,{size:138,align:'right',shrink:true,on:'away'}),img('Away crest','away.crest',1678,726,158,158),
   text('Competition','comp',560,940,800,76,{size:64,weight:700,ls:4,shrink:true}))},
 /* names turned on their side down both edges */
 tall(L,p){L.push(player('Home player',680,280,820,{...p('home'),pose:'cross'}),player('Away player',1240,280,820,{...p('away'),pose:'cross'}),
   plate('Home side','home',0,0,330,H,{tex:'stripes'}),plate('Away side','away',1590,0,330,H,{tex:'stripes'}),
   plate('Home line','accent',330,0,10,H),plate('Away line','accent',1580,0,10,H),
   text('Home name','home.name',-175,415,680,250,{size:260,r:-90,shrink:true,on:'home'}),text('Away name','away.name',1415,415,680,250,{size:260,r:90,shrink:true,on:'away'}),
   text('Headline','head',420,56,1080,190,{size:190,shrink:true}),
   shape('Bottom plate','panel',340,850,1240,230,'rect',0,{po:1}),plate('Bottom line','accent',340,846,1240,8),
   img('Home crest','home.crest',690,866,150,150),img('Away crest','away.crest',1080,866,150,150),
   img('CN logo','logo',909,864,102,114,'/banners/cn-dark.png'),text('Competition','comp',560,992,800,66,{size:56,weight:700,ls:3,shrink:true}))}};
/* podcast: every style is a real camera position in the studio. seats: where people sit, as filmed */
const SEATED={armchair:1,close:1,sofa:1,corner:1,onair:1,mic:1,window:1,chat:2,couch:2,duo:2,trio:3};
const CREAM='#F5F0E4',seatP=(shot,i,pose,o={})=>({...player('Person '+(i+1),960,0,1080,{k:'pod',list:'people',i,kit:'own',seat:i,shot,pose}),...o});
const front=shot=>({...img('In front','',0,0,W,H,'shot:'+shot+':fg'),fit:false,lock:true});
const leak=(n,x,y,w,h,color,o=1)=>shape(n,'',x,y,w,h,'leak',0,{own:true,color,o});
const vig=()=>({...shape('Dark edges','',0,0,W,H,'vignette',0,{own:true,color:'#04050A',o:.75}),lock:true});
const big=(n,bind,x,y,w,h,o={})=>text(n,bind,x,y,w,h,{font:'OS',weight:700,color:CREAM,align:'left',size:h,wrap:true,lh:1.08,...o});
const small=(n,bind,x,y,w,o={})=>text(n,bind,x,y,w,44,{font:'OS',weight:500,size:40,ls:3,align:'left',color:CREAM,shrink:true,...o});
const rule=(x,y,w)=>plate('Line','accent',x,y,w,6);
const PODS={
 armchair(L){L.push(leak('Warm light',-420,-380,1300,1150,'#FF9A3C',.55),seatP('armchair',0,'talk'),front('armchair'),leak('Warm light 2',1180,-260,900,800,'#FF7A1F',.35),vig(),
   small('Show','show',1290,300,560,{color:'',theme2:true}),big('Name','name0',1290,352,560,240),rule(1290,618,120),small('Title','title',1290,650,560,{size:44,ls:1}),small('Episode','ep',1290,712,560,{size:36,ls:2,o:.8}))},
 close(L){L.push(seatP('close',0,'lean'),front('close'),leak('Warm light',-500,-420,1200,1200,'#FF8A2C',.45),leak('Warm light 2',1200,-420,1100,1000,'#FFB05A',.35),vig(),
   small('Episode','ep',96,330,560,{color:'',theme2:true}),big('Name','name0',96,384,600,250),rule(96,660,120),small('Title','title',96,692,560,{size:44,ls:1}))},
 onair(L){L.push(leak('Red light',420,-520,1300,900,'#FF2A1C',.35),seatP('onair',0,'talk2'),front('onair'),leak('Blue light',-520,-200,1000,1100,'#1C8DFF',.28),vig(),
   small('Episode','ep',1250,262,590,{color:'',theme2:true}),big('Name','name0',1250,312,590,240),rule(1250,578,120),small('Title','title',1250,610,590,{size:44,ls:1}))},
 window(L){L.push(leak('Blue light',-300,-420,1500,1200,'#1C8DFF',.4),seatP('window',0,'point'),front('window'),leak('Warm light',1330,-380,1000,1000,'#FFA24A',.35),vig(),
   small('Name','name0',290,256,640,{color:'',theme2:true,size:46,ls:2}),big('Quote','quote',286,330,690,232))},
 chat(L){L.push(leak('Warm light',1150,-460,1300,1200,'#FF9A3C',.5),seatP('chat',1,'laugh'),seatP('chat',0,'explain'),front('chat'),vig(),shape('Bottom shade','',0,640,W,440,'fadeUp',0,{own:true,color:'#0A0503',o:.85}),
   small('Names','names',84,748,1300,{size:44,ls:2,color:'',theme2:true}),big('Title','title',80,820,1500,190))},
 sofa(L){L.push(leak('Warm light',1250,-420,1200,1100,'#FFA24A',.5),seatP('sofa',0,'explain'),front('sofa'),vig(),shape('Bottom shade','',0,620,W,460,'fadeUp',0,{own:true,color:'#0A0503',o:.8}),
   small('Episode','ep',84,662,800,{color:'',theme2:true}),big('Name','name0',80,736,1080,210),small('Title','title',84,962,1000,{size:44,ls:1}))},
 mic(L){L.push(leak('Blue light',-460,-300,1200,1100,'#1C8DFF',.4),seatP('mic',0,'talk2',{nod:-22}),front('mic'),leak('Warm light',1330,-380,1000,1000,'#FFA24A',.45),vig(),shape('Bottom shade','',0,560,W,520,'fadeUp',0,{own:true,color:'#02040A',o:.45}),
   small('Episode','ep',84,560,600,{color:'',theme2:true}),big('Quote','quote',80,612,600,300),rule(84,936,120),small('Name','name0',84,964,600,{size:44,ls:1}))},
 corner(L){L.push(leak('Warm light',-420,-420,1200,1100,'#FFA24A',.45),big('Name','name0',60,40,1800,470,{size:470,align:'center',squash:false,behind:true}),seatP('corner',0,'relaxed'),front('corner'),vig(),shape('Bottom shade','',0,760,W,320,'fadeUp',0,{own:true,color:'#060302',o:.8}),
   small('Title','title',84,930,1000,{size:50,ls:1}),small('Episode','ep',84,990,800,{color:'',theme2:true}))},
 couch(L){L.push(leak('Warm light',1250,-420,1200,1100,'#FFA24A',.5),seatP('couch',1,'talk2'),seatP('couch',0,'laugh'),front('couch'),vig(),shape('Bottom shade','',0,640,W,440,'fadeUp',0,{own:true,color:'#0A0503',o:.85}),
   small('Episode','ep',84,722,700,{color:'',theme2:true}),big('Title','title',80,786,1400,170),small('Names','names',84,972,1300,{size:50,ls:1}))},
 duo(L){L.push(leak('Blue light',-460,-300,1200,1100,'#1C8DFF',.35),seatP('duo',0,'talk'),seatP('duo',1,'relaxed'),front('duo'),leak('Warm light',1330,-380,1000,1000,'#FFA24A',.4),vig(),
   small('Episode','ep',1400,528,440,{color:'',theme2:true}),big('Title','title',1396,580,460,280),rule(1400,884,120),small('Names','names',1400,912,440,{size:40,ls:1}))},
 trio(L){L.push(leak('Blue light',-460,-300,1200,1100,'#1C8DFF',.4),seatP('trio',2,'relaxed'),seatP('trio',1,'talk2'),seatP('trio',0,'lean'),front('trio'),leak('Warm light',1330,-380,1000,1000,'#FFA24A',.4),vig(),shape('Bottom shade','',0,700,W,380,'fadeUp',0,{own:true,color:'#02040A',o:.8}),
   small('Episode','ep',84,770,700,{color:'',theme2:true}),big('Title','title',80,832,1400,150),small('Names','names',84,994,1300,{size:42,ls:2}))}};
function podFields(){return{v:2,lang:'en',show:'EXTRA TIME',ep:'EPISODE 1',title:POD.en[1],quote:'“YOUR QUOTE HERE”',accent:''}}
function build(which,theme='cn',style,from){
 style=style||STYLES[which][0][0];
 const f=from?clone(from.f):which=='pod'?podFields():fields(),L=[{id:uid(),type:'bg',n:'Background',x:0,y:0,w:W,h:H,r:0,o:1,theme,src:'',lock:true}];
 if(which=='pod'){Object.assign(L[0],{theme:'shot',shot:style});(PODS[style]||PODS.armchair)(L)}
 else if(which=='live')(LIVE[style]||LIVE.side)(L,picks(from));
 else{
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
 return{tpl:which,style,f,L,theme}}
/* designs made before the styles came are filled in here */
function fill(d){d.tpl=d.tpl||tpl;d.style=d.style||STYLES[d.tpl][0][0];if(d.tpl!='pod'){for(const k of['home','away']){const t=d.f[k];if(!t.color)t.color=S[k].color||'#17347F'}if(!d.f.head)d.f.head=DAY[d.f.lang]||DAY.en}return d}
function cur(){S.thumb=S.thumb||{};if(S.thumb.pod&&S.thumb.pod.f?.v!=2){delete S.thumb.pod;for(const k in S.thumb.old||{})if(k.startsWith('pod.'))delete S.thumb.old[k];if(S.thumb.saved)S.thumb.saved=S.thumb.saved.filter(q=>q.doc.tpl!='pod')}if(!S.thumb[tpl])S.thumb[tpl]=build(tpl);return fill(S.thumb[tpl])}
/* another style: the one you leave is kept, with its own changes, and comes back when you pick it again */
function restyle(st){if(doc.style==st)return;const old=S.thumb.old=S.thumb.old||{},from=doc,n=guests().length;old[tpl+'.'+doc.style]=doc;
 let d=old[tpl+'.'+st];
 if(d){d=clone(d);d.f=clone(from.f);if(tpl!='pod'){const p=picks(from);for(const L of d.L)if(L.type=='player'&&L.pl){const q=p(L.pl.k);if(q.i>=0&&(q.i!=L.pl.i||q.list!=L.pl.list)){Object.assign(L.pl,{list:q.list,i:q.i});L.src='';L.key=''}}}}
 else d=build(tpl,from.theme,st,from);
 if(tpl=='pod')while(guests().length<SEATED[st])guests().push(newGuest());
 delete old[tpl+'.'+st];doc=d;doc.n=n;S.thumb[tpl]=doc;sel=null;undo=[];redo=[];store();page();refreshAll()}
function refreshAll(){paint();layersUI();propsUI();fieldsUI();drawAll();previews()}

/* ---------- drawing */
function bound(L){const f=doc.f;switch(L.bind){case'home.short':return f.home.short;case'away.short':return f.away.short;case'comp':return f.comp;case'brand':return f.brand;case't1':return f.t1;case't2':return f.t2;case's1':return f.s1;case's2':return f.s2;case'home.name':case'away.name':{const t=f[L.bind.slice(0,4)];return String(t.name||t.short).toUpperCase()}case'head':case'show':case'ep':case'title':case'quote':return f[L.bind];case'names':{const n=guests().map(gname);return n.length>2?n.slice(0,-1).join(', ')+' & '+n.at(-1):n.join(' & ')}default:if(/^name\d$/.test(L.bind||''))return gname(guests()[+L.bind[4]]||{});return L.t}}
const gname=p=>String(p.name||p.user||p.who||'GUEST').toUpperCase();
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
 else if(th=='shot'){const i=pic('shot:'+(L.shot||doc.style)+':bg');if(i)x.drawImage(i,0,0,W,H);else{x.fillStyle='#120A06';x.fillRect(0,0,W,H)}}
 else{ /* cn */
  x.fillStyle=lin([0,0],[W,H],[[0,'#0B1A3E'],[.5,'#070F27'],[1,'#03060F']]);x.fillRect(0,0,W,H);
  const r=x.createRadialGradient(560,520,40,560,520,900);r.addColorStop(0,'rgba(25,195,255,.30)');r.addColorStop(1,'rgba(25,195,255,0)');x.fillStyle=r;x.fillRect(0,0,W,H);
  poly([[300,0],[520,0],[120,H],[-100,H]],'rgba(25,195,255,.08)');poly([[640,0],[700,0],[300,H],[240,H]],'rgba(25,195,255,.16)');poly([[980,0],[1010,0],[610,H],[580,H]],'rgba(255,255,255,.06)');
  x.save();x.globalAlpha=.07;x.strokeStyle='#9FDFFF';x.lineWidth=1;for(let i=0;i<W;i+=60){x.beginPath();x.moveTo(i,0);x.lineTo(i,H);x.stroke()}for(let j=0;j<H;j+=60){x.beginPath();x.moveTo(0,j);x.lineTo(W,j);x.stroke()}x.restore();
  x.fillStyle=lin([0,H*.6],[0,H],[[0,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,.45)']]);x.fillRect(0,H*.6,W,H*.4)
 }}
/* colours */
const hex=c=>[1,3,5].map(i=>parseInt(String(c).substr(i,2),16)||0),rgba=(c,a)=>`rgba(${hex(c).join()},${a})`,mix=(a,b,t)=>{const p=hex(a),q=hex(b);return'#'+p.map((v,i)=>Math.round(v+(q[i]-v)*t).toString(16).padStart(2,'0')).join('')};
const lum=c=>{const[r,g,b]=hex(c);return(.299*r+.587*g+.114*b)/255},inkOn=c=>lum(c)>.55?'#081126':'#FFFFFF';
const COOL={onair:1,mic:1,corner:1,window:1,duo:1,trio:1};
const accent=()=>doc.f.accent||(SEATED[doc.style]?COOL[doc.style]?'#41CFFF':'#F5B21F':'')||(THEMES[doc.theme]||THEMES.cn).accent;
/* smoke, made once from layered noise */
let smokeC;function smoke(){if(smokeC)return smokeC;const w=480,h=270,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),d=x.createImageData(w,h);let q=7;const rnd=()=>(q=(q*16807)%2147483647)/2147483647,G=Array.from({length:65*65},rnd),g=(a,b)=>G[(b&63)*65+(a&63)],sm=t=>t*t*(3-2*t);
 const n=(a,b)=>{const i=Math.floor(a),j=Math.floor(b),u=sm(a-i),v=sm(b-j);return(g(i,j)*(1-u)+g(i+1,j)*u)*(1-v)+(g(i,j+1)*(1-u)+g(i+1,j+1)*u)*v};
 for(let y=0;y<h;y++)for(let i=0;i<w;i++){let v=0,a=.5,f=1/70;const wx=n(i/60+9,y/60)*40,wy=n(i/60,y/60+17)*40;for(let o=0;o<5;o++){v+=a*n((i+wx)*f+o*11,(y+wy)*f+o*5);a*=.5;f*=2.1}v=Math.max(0,Math.min(1,(v-.3)*2.3));const k=(y*w+i)*4;d.data[k]=d.data[k+1]=d.data[k+2]=v>.5?255:0;d.data[k+3]=Math.abs(v-.5)*2*(v>.5?70:190)}
 x.putImageData(d,0,0);return smokeC=c}
function texture(x,L,c){const{w,h}=L;x.save();x.clip();
 if(L.tex=='smoke'){x.imageSmoothingQuality='high';const z=Math.max(w/480,h/270);x.drawImage(smoke(),(w-480*z)/2,(h-270*z)/2,480*z,270*z)}
 else if(L.tex=='dots'){x.fillStyle=lum(c)>.5?'rgba(6,18,58,.30)':'rgba(255,255,255,.20)';for(let j=0,r=0;j<h+30;j+=30,r++)for(let i=(r%2)*15;i<w+30;i+=30){const z=13*Math.max(0,(j/h)*1.15-.25);if(z>.6){x.beginPath();x.arc(i,j,z,0,7);x.fill()}}}
 else if(L.tex=='stripes'){for(let i=-h,k=0;i<w+h;i+=130,k++){x.fillStyle=k%2?'rgba(255,255,255,.05)':'rgba(0,0,0,.07)';x.beginPath();x.moveTo(i+h*.34,0);x.lineTo(i+h*.34+130,0);x.lineTo(i+130,h);x.lineTo(i,h);x.fill()}}
 else if(L.tex=='shine'){const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(255,255,255,.22)');g.addColorStop(.48,'rgba(255,255,255,.04)');g.addColorStop(.5,'rgba(0,0,0,.05)');g.addColorStop(1,'rgba(0,0,0,.28)');x.fillStyle=g;x.fillRect(0,0,w,h)}
 x.restore()}
function path(x,L){const{w,h}=L,s=Math.max(0,Math.min(1,L.slant??0))*w;x.beginPath();
 if(L.kind=='slantR'){x.moveTo(0,0);x.lineTo(w,0);x.lineTo(w-s,h);x.lineTo(0,h)}
 else if(L.kind=='slantL'){x.moveTo(s,0);x.lineTo(w,0);x.lineTo(w,h);x.lineTo(0,h)}
 else if(L.kind=='bandL'){x.moveTo(s,0);x.lineTo(w,0);x.lineTo(w-s,h);x.lineTo(0,h)}
 else if(L.kind=='bandR'){x.moveTo(0,0);x.lineTo(w-s,0);x.lineTo(w,h);x.lineTo(s,h)}
 else if(L.kind=='trap'){x.moveTo(s,0);x.lineTo(w-s,0);x.lineTo(w,h);x.lineTo(0,h)}
 else if(L.kind=='ring'){x.ellipse(w/2,h/2,w/2,h/2,0,0,Math.PI*2);x.closePath();x.moveTo(w-s,h/2);x.ellipse(w/2,h/2,Math.max(1,w/2-s),Math.max(1,h/2-s),0,Math.PI*2,0,true)}
 else if(L.kind=='circle')x.ellipse(w/2,h/2,w/2,h/2,0,0,Math.PI*2);
 else x.rect(0,0,w,h);x.closePath()}
function shapeColour(L){const th=THEMES[doc.theme]||THEMES.cn;if(L.own)return L.color;if(L.role=='panel')return th.panel;if(L.role=='home'||L.role=='away')return doc.f[L.role]?.color||'#17347F';if(L.role=='accent'){return doc.f.accent||(doc.tpl=='pod'||SEATED[doc.style])&&accent()||(th.accent==th.accent2?th.accent:null)}return L.color}
/* a sticker edge round a cut-out picture */
const edges=new Map;function outlined(src,i,r,c,p){const k=[src,i.width,r.toFixed(1),c].join('|');let o=edges.get(k);if(o)return o;if(edges.size>24)edges.delete(edges.keys().next().value);
 o=document.createElement('canvas');o.width=i.width+p*2;o.height=i.height+p*2;const x=o.getContext('2d');for(let a=0;a<32;a++)x.drawImage(i,p+Math.cos(a*Math.PI/16)*r,p+Math.sin(a*Math.PI/16)*r);x.globalCompositeOperation='source-in';x.fillStyle=c;x.fillRect(0,0,o.width,o.height);x.globalCompositeOperation='source-over';x.drawImage(i,p,p);edges.set(k,o);return o}
/* words that wrap: the biggest size, up to the one asked for, that fits the box */
function wrapped(x,L,t){const cut=z=>{x.font=`${L.italic?'italic ':''}${L.weight||800} ${z}px ${L.font||'BC'},Arial`;const out=[];for(const p of t.split('\n')){let l='';for(const w of p.split(/\s+/)){const n=l?l+' '+w:w;if(l&&x.measureText(n).width>L.w){out.push(l);l=w}else l=n}out.push(l)}return out};
 let z=L.size,ls;for(;;z-=4){ls=cut(z);if(z<=16||ls.length*z*(L.lh||.94)<=L.h*1.12&&ls.every(l=>x.measureText(l).width<=L.w))break}return[z,ls]}
function drawLayer(x,L,edit){
 if(L.hide)return;x.save();x.globalAlpha=L.o??1;if(L.role=='panel'&&!L.own&&L.type=='shape')x.globalAlpha*=L.po??THEMES[doc.theme]?.po??1;
 if(L.type=='bg'){background(x,L);x.restore();return}
 x.translate(L.x+L.w/2,L.y+L.h/2);x.rotate((L.r||0)*Math.PI/180);if(L.flip)x.scale(-1,1);x.translate(-L.w/2,-L.h/2);
 if(L.type=='shape'){path(x,L);const c=shapeColour(L);
  if(L.kind=='leak'||L.kind=='beam'||L.kind=='vignette'){const k=c||'#FFA24A';x.save();
   if(L.kind=='vignette'){x.scale(L.w,L.h);const g=x.createRadialGradient(.5,.47,.32,.5,.5,.82);g.addColorStop(0,rgba(k,0));g.addColorStop(.6,rgba(k,.35));g.addColorStop(1,rgba(k,.95));x.fillStyle=g;x.fillRect(0,0,1,1)}
   else{x.globalCompositeOperation='screen';if(L.kind=='leak'){x.scale(L.w,L.h);const g=x.createRadialGradient(.5,.5,0,.5,.5,.5);for(const[p,a]of[[0,.95],[.2,.72],[.45,.34],[.7,.11],[1,0]])g.addColorStop(p,rgba(p<.15?mix(k,'#FFFFFF',.35):k,a));x.fillStyle=g;x.fillRect(0,0,1,1)}
    else{const g=x.createLinearGradient(0,0,0,L.h);g.addColorStop(0,rgba(k,.6));g.addColorStop(1,rgba(k,0));x.filter='blur('+Math.round(L.w*.05)+'px)';x.fillStyle=g;x.beginPath();x.moveTo(L.w*.42,0);x.lineTo(L.w*.58,0);x.lineTo(L.w,L.h);x.lineTo(0,L.h);x.fill()}}
   x.restore()}
  else if(/^(fade|fadeUp|glow)$/.test(L.kind)){const k=c||accent(),g=L.kind=='fade'?x.createLinearGradient(0,0,L.w,0):L.kind=='fadeUp'?x.createLinearGradient(0,L.h,0,0):x.createRadialGradient(.5,.5,0,.5,.5,.5);
   if(L.kind=='glow'){x.scale(L.w,L.h);x.beginPath();x.rect(0,0,1,1);g.addColorStop(0,rgba(k,.85));g.addColorStop(.5,rgba(k,.35));g.addColorStop(1,rgba(k,0))}else{g.addColorStop(0,rgba(k,1));g.addColorStop(.45,rgba(k,.9));g.addColorStop(1,rgba(k,0))}x.fillStyle=g;x.fill()}
  else{if(c&&(L.role=='home'||L.role=='away')&&!L.own&&L.tex!='shine'){const g=x.createLinearGradient(0,0,0,L.h);g.addColorStop(0,mix(c,'#FFFFFF',.06));g.addColorStop(1,mix(c,'#050A1C',.5));x.fillStyle=g}
   else if(c)x.fillStyle=c;else{const th=THEMES[doc.theme];const g=x.createLinearGradient(0,0,0,L.h);g.addColorStop(0,th.accent);g.addColorStop(.5,th.accent);g.addColorStop(.5,th.accent2);g.addColorStop(1,th.accent2);x.fillStyle=g}
   x.fill();if(L.tex)texture(x,L,c||'#19C3FF')}}
 else if(L.type=='img'||L.type=='player'){const src=srcOf(L),i=pic(src);
  if(i){let w=L.w,h=L.h,ox=0,oy=0;if(L.fit){const z=Math.min(L.w/i.width,L.h/i.height);w=i.width*z;h=i.height*z;ox=(L.w-w)/2;oy=L.anchor=='bottom'?L.h-h:(L.h-h)/2}
   if(L.type=='player'||L.bind){x.shadowColor='rgba(0,0,0,.45)';x.shadowBlur=30;x.shadowOffsetY=10}
   if((L.br??100)!=100||(L.sat??100)!=100||(L.con??100)!=100)x.filter=`brightness(${L.br??100}%) contrast(${L.con??100}%) saturate(${L.sat??100}%)`;
   if(L.ow>0){const m=w/i.width,p=Math.ceil(L.ow/m)+2,o=outlined(src,i,L.ow/m,L.oc=='accent'?accent():L.oc||'#FFFFFF',p);x.drawImage(o,ox-p*m,oy-p*m,o.width*m,o.height*m)}else x.drawImage(i,ox,oy,w,h)}
  else if(edit){if(L.type=='player'&&L.pl&&L.pl.i>=0&&src&&pics.get(src)?.bad&&!busy.has(L.id)&&!L.retried){L.retried=1;setTimeout(()=>drawPlayer(L,true))}x.setLineDash([16,12]);x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=3;x.strokeRect(0,0,L.w,L.h);x.fillStyle='rgba(255,255,255,.75)';x.font='600 34px BC,Arial';x.textAlign='center';
   x.fillText(busy.has(L.id)?'Drawing player...':L.type=='player'&&!(L.pl&&L.pl.i>=0)?'Pick a player':src&&pics.get(src)?.bad?'Picture missing':src?'Loading...':'Add a picture',L.w/2,L.h/2,L.w-20)}}
 else if(L.type=='text'){const t=String(bound(L)??'');try{x.letterSpacing=(L.ls||0)+'px'}catch{}
  let z=L.size,lines=t.split('\n');if(L.wrap)[z,lines]=wrapped(x,L,t);x.font=`${L.italic?'italic ':''}${L.weight||800} ${z}px ${L.font||'BC'},Arial`;
  x.textBaseline='middle';const lh=z*(L.lh||(L.wrap?.94:1)),tot=lh*lines.length,own=L.ownc?L.color:L.on?inkOn(L.on=='accent'?accent():doc.f[L.on]?.color||'#17347F'):L.theme2?accent():L.color||'#fff';
  lines.forEach((s,n)=>{const mw=x.measureText(s).width,sq=mw>L.w?L.w/mw:L.squash&&mw?L.w/mw:1,yy=L.h/2-tot/2+lh*(n+.5)+z*.04;let xx=L.align=='left'?0:L.align=='right'?L.w:L.w/2;
   x.save();x.translate(xx,yy);x.scale(sq,L.shrink?sq:1);x.textAlign=L.align||'center';
   if(L.shadow){x.shadowColor='rgba(0,0,0,.5)';x.shadowBlur=z*.12;x.shadowOffsetY=z*.04}
   if(L.hollow){x.lineJoin='round';x.strokeStyle=own;x.lineWidth=(L.sw||4)*2;x.strokeText(s,0,0);x.shadowColor='transparent';x.fillStyle='rgba(4,7,15,.92)';x.fillText(s,0,0)}
   else{if(L.stroke&&L.sw>0){x.lineJoin='round';x.strokeStyle=L.stroke;x.lineWidth=L.sw*2;x.strokeText(s,0,0);x.shadowColor='transparent'}
   x.fillStyle=own;x.fillText(s,0,0)}x.restore()})}
 x.restore()}
function render(x,edit){x.clearRect(0,0,W,H);for(const L of doc.L)drawLayer(x,L,edit)}
function corners(L){const c=Math.cos((L.r||0)*Math.PI/180),s=Math.sin((L.r||0)*Math.PI/180),cx0=L.x+L.w/2,cy0=L.y+L.h/2;return[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[cx0+a*L.w/2*c-b*L.h/2*s,cy0+a*L.w/2*s+b*L.h/2*c])}
function paint(){if(!cx||!doc)return;render(cx,true);if(badges)drawBadges(cx);const L=doc.L.find(q=>q.id==sel);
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
function changed(noSnap){if(!noSnap)snap();store();paint();layersUI();propsUI();fieldsUI();previews()}
function back(){if(!undo.length)return;redo.push(JSON.stringify(doc));doc=JSON.parse(undo.pop());S.thumb[tpl]=doc;if(!doc.L.some(q=>q.id==sel))sel=null;store();paint();layersUI();propsUI();fieldsUI()}
function fwd(){if(!redo.length)return;undo.push(JSON.stringify(doc));doc=JSON.parse(redo.pop());S.thumb[tpl]=doc;store();paint();layersUI();propsUI();fieldsUI()}

/* ---------- players */
async function drawPlayer(L,force){if(L.pl?.shot)return drawSeated(L,force);
 const pl=L.pl;if(!pl||pl.i<0)return;const q=(T(pl.k)?.[pl.list]||[])[pl.i];if(!q||!q.id||q.state!='ok'){say('That player isn’t in the line-ups any more. Pick another one.');return}
 const kitT=T(pl.kit=='own'?pl.k:String(pl.kit||pl.k).startsWith('away')?'away':'home'),opt={pose:Kit.POSES[pl.pose]?pl.pose:'stand',gk:/gk$/.test(pl.kit||''),own:pl.kit=='own'};
 const key='th'+hash(JSON.stringify([q.id,q.items,q.head,q.skin,opt,pl.kit=='own'?[q.shirt,q.pants]:[kitT.ids,kitT.color,kitT.shorts,kitT.gk,kitT.badge,kitT.kit]]));
 if(!force&&L.src&&L.key==key)return;if(busy.has(L.id))return;
 /* the same pose may be drawn already in another style */
 const same=!force&&[S.thumb.live,S.thumb.hl,S.thumb.pod,...Object.values(S.thumb.old||{})].flatMap(d=>d?d.L:[]).find(z=>z.key==key&&z.src&&!pics.get(z.src)?.bad);
 if(same)try{const t=await Kit.im(same.src),mid=L.x+L.w/2;L.w=Math.round(L.h*t.width/t.height);L.x=Math.round(mid-L.w/2);L.src=same.src;L.key=key;store();paint();previews();return}catch{}busy.add(L.id);paint();say('Drawing '+(q.name||q.user||'the player')+'...');
 try{const job=jobs.then(()=>picture(kitT,{...q},opt,key));jobs=job.catch(()=>{});const r=await job;if(!r)throw Error('none');
  const im=await Kit.im(r.url+(r.url.includes('?')?'&':'?')+Date.now()),src=await keep(trim(im));
  const D=S.thumb[tpl]?.L.find(z=>z.id==L.id)||L,t=pics.get(src)?.img;if(t&&D.type=='player'){const mid=D.x+D.w/2,w=Math.round(D.h*t.width/t.height);D.w=w;D.x=Math.round(mid-w/2)}D.src=src;D.key=key;delete D.retried;store();if(D.id==sel)propsUI();say('');previews()}
 catch(e){say(e&&e.message&&e.message!='none'?e.message:'Couldn’t draw that player. Try again.')}
 finally{busy.delete(L.id);paint();propsUI()}}
function drawAll(){for(const L of doc.L)if(L.type=='player'&&L.pl&&L.pl.i>=0&&!L.src)drawPlayer(L)}

/* ---------- podcast people, by Roblox username */
const asks=new Map;
async function lookGuest(i,fresh){const p=guests()[i];if(!p)return;const who=p.who.trim().replace(/^@/,''),me={};asks.set(p,me);const now=()=>asks.get(p)===me;
 if(!who){Object.assign(p,newGuest());store();guestDone(p);return}
 p.state='wait';guestNote(i);let r,first=true,bad=0;
 for(;;){try{r=await api(`/lookup?who=${encodeURIComponent(who)}${fresh&&first?'&fresh=1':''}`)}catch{r={state:++bad>3?'error':'wait'}}first=false;if(!now())return;if(r.state!='wait')break;await new Promise(z=>setTimeout(z,350))}
 p.state=r.state;if(r.state=='ok')Object.assign(p,{id:r.id,user:r.user,name:p.name||r.name,head:r.head,skin:r.skin,shirt:r.shirt,pants:r.pants,items:r.items||null});else Object.assign(p,{id:'',user:''});
 store();guestDone(p,fresh)}
function guestNote(i){const e=$t('#thG'+i),p=guests()[i];if(e)e.textContent=!p?'':{wait:'Finding...',missing:'No Roblox player called that',error:'Roblox didn’t answer. Try again.'}[p.state]||''}
function guestDone(p,force){const i=guests().indexOf(p);if(i<0)return;guestNote(i);const n=$t('#thGn'+i);if(n&&document.activeElement!=n)n.value=p.name||'';if(tpl!='pod')return;for(const L of doc.L)if(L.type=='player'&&L.pl?.k=='pod'&&L.pl.i==i){if(p.state=='ok')drawPlayer(L,force);else{L.src='';L.key=''}}paint();propsUI();previews()}
/* one more or one fewer person: move to a camera with that many seats */
function recast(){const n=guests().length,to=SEATED[doc.style]==n?doc.style:{1:'armchair',2:'couch',3:'trio'}[n];if(to!=doc.style){restyle(to);say(n==1?'One seat.':`${n} seats.`)}else{store();page();refreshAll()}return}
function recastAll(){const from=doc;S.thumb.old=Object.fromEntries(Object.entries(S.thumb.old||{}).filter(([k])=>!k.startsWith('pod.')));doc=build('pod',from.theme,from.style,from);doc.n=guests().length;S.thumb.pod=doc;sel=null;undo=[];redo=[];store();page();refreshAll();say(doc.n==1?'Laid out for one person.':`Laid out for ${doc.n} people.`)}
/* the little pictures of each style */
let pvT;function previews(){clearTimeout(pvT);pvT=setTimeout(()=>{const box=$t('#thStyles');if(!box||!doc)return;const real=doc;for(const b of box.children){const c=b.querySelector('canvas'),st=b.dataset.st;let d=st==real.style?real:S.thumb.old?.[tpl+'.'+st]||build(tpl,real.theme,st,real);
  d={...d,f:real.f};if(st!=real.style){const src={};for(const L of real.L)if(L.type=='player'&&L.src)src[L.pl?.k+(L.pl?.i??'')]=L.src;d.L=d.L.map(L=>{const q=L.type=='player'&&!L.src&&src[L.pl?.k+(L.pl?.i??'')];return q?{...L,src:q}:L})}
  doc=d;try{const x=c.getContext('2d');x.save();x.scale(c.width/W,c.height/H);render(x,false);x.restore()}catch(e){console.warn(e)}finally{doc=real}}},350)}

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
  L.w=Math.round(w);L.h=Math.round(h);L.x=Math.round(cx0-w/2);L.y=Math.round(cy0-h/2);if(L.type=='text'&&sy&&(!L.wrap||n<4))L.size=Math.max(8,Math.round(o.size*h/o.h))}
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
  box.append(sel_('Background',[['cn','CN'],['pcs','PCS'],['emf','EMF'],...(tpl=='pod'?[['shot','Podcast room']]:[]),['plain','One colour'],['custom','Your picture']],L.theme,v=>{L.theme=v;if(v=='cn'||v=='pcs'||v=='emf')doc.theme=v}));
  if(L.theme=='plain')box.append(col('Colour',L.color||'#0A1C4D',v=>L.color=v));
  box.append(btn('Use your own picture...',async()=>{const i=await pickFile();if(!i)return;const s=await keep(i);snap();L.theme='custom';L.src=s;changed(true)}));
  box.append(num('Opacity %',(L.o??1)*100,v=>L.o=Math.max(0,Math.min(1,v/100)),{min:0,max:100}));return}
 const geo=mk('div',{class:'thGeo'});geo.append(num('X',L.x,v=>L.x=v),num('Y',L.y,v=>L.y=v),num('Width',L.w,v=>{if(L.type=='text')L.size=Math.max(8,L.size);L.w=Math.max(10,v)}),num('Height',L.h,v=>{if(L.type=='text'&&!L.wrap)L.size=Math.max(8,Math.round(L.size*v/L.h));L.h=Math.max(10,v)}),num('Turn °',L.r||0,v=>L.r=v,{step:1}));box.append(geo);
 const op=mk('input',{type:'range',min:0,max:100,value:Math.round((L.o??1)*100)});op.oninput=()=>{L.o=op.value/100;paint()};op.onchange=()=>{changed()};box.append(mk('label',{class:'thF wide'},mk('span',{textContent:'Opacity'}),op));
 if(L.type=='text'){
  const ta=mk('textarea',{rows:2,value:bound(L)});ta.oninput=()=>{setText(L,ta.value);store();paint();fieldsUI()};ta.onchange=()=>changed();box.append(mk('label',{class:'thF wide'},mk('span',{textContent:'Words'}),ta));
  box.append(sel_('Font',[['OS','Oswald'],['BC','Barlow Condensed'],['OF','Outfit']],L.font,v=>L.font=v),sel_('Weight',[['500','Medium'],['600','Semi bold'],['700','Bold'],['800','Extra bold']],String(L.weight),v=>L.weight=+v),
   num('Size',L.size,v=>{const z=v/L.size;L.size=Math.max(8,v);if(!L.wrap)L.h=Math.round(L.h*z)}),sel_('Line up',[['left','Left'],['center','Middle'],['right','Right']],L.align,v=>L.align=v),
   num('Letter space',L.ls||0,v=>L.ls=v),col('Colour',L.color,v=>{L.color=v;L.ownc=true}),col('Outline',L.stroke||'#000000',v=>{L.stroke=v;if(!L.sw)L.sw=4}),num('Outline width',L.sw||0,v=>{L.sw=Math.max(0,v);if(!L.stroke)L.stroke='#000000'},{min:0}));
  const ck=(t,k)=>{const i=mk('input',{type:'checkbox',checked:!!L[k]});i.onchange=()=>{snap();L[k]=i.checked;changed(true)};return mk('label',{class:'thChk'},i,t)};box.append(ck('Italic','italic'),ck('Shadow','shadow'),ck('Wrap to fit the box','wrap'),ck('Outline only','hollow'));if(L.ownc&&(L.on||L.theme2))box.append(btn('Use the style’s colour',()=>{snap();L.ownc=false;changed(true)}))}
 if(L.type=='shape'){box.append(sel_('Shape',[['rect','Box'],['slantR','Slanted right edge'],['slantL','Slanted left edge'],['bandL','Slanted stripe /'],['bandR','Slanted stripe \\'],['trap','Desk'],['circle','Circle'],['ring','Ring'],['fade','Fade to the right'],['fadeUp','Fade upwards'],['glow','Glow'],['leak','Light'],['beam','Light beam'],['vignette','Dark edges']],L.kind,v=>L.kind=v),num('Slant %',Math.round((L.slant||0)*100),v=>L.slant=Math.max(0,Math.min(100,v))/100,{min:0,max:100}),
   col('Colour',shapeColour(L)||L.color,v=>{L.color=v;L.own=true}));box.append(sel_('Pattern',[['','None'],['smoke','Smoke'],['dots','Dots'],['stripes','Stripes'],['shine','Shine']],L.tex||'',v=>L.tex=v));if(L.own&&L.role)box.append(btn('Use the theme colour',()=>{snap();L.own=false;changed(true)}))}
 if(L.type=='img'){
  box.append(btn('Change picture...',async()=>{const i=await pickFile();if(!i)return;const s=await keep(i);snap();setSrc(L,s);changed(true)}));
  const fit=mk('input',{type:'checkbox',checked:!!L.fit});fit.onchange=()=>{snap();L.fit=fit.checked;changed(true)};box.append(mk('label',{class:'thChk'},fit,'Keep its shape'))}
 if(L.type=='player'){
  const ppl=people(),opts=[['-1','Pick a player'],...ppl.map(q=>[`${q.k}|${q.list}|${q.i}`,q.label])],cur=L.pl&&L.pl.i>=0?`${L.pl.k}|${L.pl.list}|${L.pl.i}`:'-1';
  box.append(sel_('Player',opts,opts.some(o=>o[0]==cur)?cur:'-1',v=>{if(v=='-1')return;const[k,list,i]=v.split('|');L.pl={...L.pl,k,list,i:+i};if(k=='pod')L.pl.kit='own';if(!L.pl.kit)L.pl.kit=k;L.src='';L.key='';setTimeout(()=>drawPlayer(L))}));
  if(!ppl.length)box.append(mk('p',{class:'thHint',textContent:tpl=='pod'?'Type their Roblox username in Details first, or use a picture of your own.':'Players come from Line-ups. Add them there first, or use a picture of your own.'}));
  box.append(sel_('Kit',[['home','Home kit'],['homegk','Home goalkeeper kit'],['away','Away kit'],['awaygk','Away goalkeeper kit'],['own','Their own clothes']],L.pl?.kit||'home',v=>{L.pl.kit=v;L.key='';setTimeout(()=>drawPlayer(L))}),
   sel_('Pose',L.pl?.shot?Object.entries(window.Seat?Seat.POSES:{[L.pl.pose]:[L.pl.pose]}).map(([k,v])=>[k,v[0]]):Object.entries(Kit.POSES).map(([k,v])=>[k,v[0]]),L.pl?.pose||'stand',v=>{L.pl.pose=v;L.key='';setTimeout(()=>drawPlayer(L))}));if(L.pl?.shot&&window.Seat&&window.PODSHOTS){const o=seatOf(L,PODSHOTS[L.pl.shot]);box.append(num('Head turn °',o.turn,v=>{L.pl.turn=Math.max(-80,Math.min(80,v));L.key='';setTimeout(()=>drawPlayer(L))},{step:5}),num('Head up/down °',-o.nod,v=>{L.pl.nod=-Math.max(-35,Math.min(35,v));L.key='';setTimeout(()=>drawPlayer(L))},{step:5}))}
  box.append(btn(busy.has(L.id)?'Drawing...':'Draw again',()=>L.pl?.k=='pod'?lookGuest(L.pl.i,true):drawPlayer(L,true)),btn('Use a picture instead...',async()=>{const i=await pickFile();if(!i)return;const s=await keep(i);snap();L.type='img';L.src=s;delete L.pl;changed(true)}))}
 if(L.type=='img'||L.type=='player')box.append(...[['Brightness %','br'],['Contrast %','con'],['Colour %','sat']].map(([t,k])=>num(t,L[k]??100,v=>L[k]=Math.max(0,Math.min(300,v)),{min:0,max:300,step:5})),num('Sticker edge',L.ow||0,v=>{L.ow=Math.max(0,Math.min(60,v));L.oc=L.oc||'#FFFFFF'},{min:0,max:60}),col('Edge colour',L.oc=='accent'?accent():L.oc||'#FFFFFF',v=>{L.oc=v;if(!L.ow)L.ow=10}));
 const row=mk('div',{class:'thBtns'});const fl=mk('input',{type:'checkbox',checked:!!L.flip});fl.onchange=()=>{snap();L.flip=fl.checked;changed(true)};
 row.append(mk('label',{class:'thChk'},fl,'Flip'),btn('Forward',()=>order(L,1)),btn('Back',()=>order(L,-1)),btn('Copy',()=>dup(L)),btn('Delete',()=>del(L),'thDel'));box.append(row)}
function setText(L,v){const f=doc.f;switch(L.bind){case'home.short':f.home.short=v;break;case'away.short':f.away.short=v;break;case'comp':f.comp=v;break;case'brand':f.brand=v;break;case't1':f.t1=v;break;case't2':f.t2=v;break;case's1':f.s1=v;break;case's2':f.s2=v;break;case'home.name':case'away.name':f[L.bind.slice(0,4)].name=v;break;case'head':case'show':case'ep':case'title':case'quote':f[L.bind]=v;break;case'names':L.t=v;delete L.bind;break;default:if(/^name\d$/.test(L.bind||'')){const p=guests()[+L.bind[4]];if(p)p.name=v}else L.t=v}}
function setSrc(L,s){if(L.bind=='home.crest')doc.f.home.crest=s;else if(L.bind=='away.crest')doc.f.away.crest=s;else L.src=s}

/* the quick details: teams, score, words */
function fieldsUI(){const box=$t('#thFields'),a=document.activeElement;if(!box||box.contains(a)&&a.tagName=='INPUT')return;box.replaceChildren();const f=doc.f;
 const inp=(lab,v,set,o={})=>{const i=mk('input',{value:v,maxLength:o.max||40,...(o.w?{style:'width:'+o.w}:{})});i.oninput=()=>{set(i.value);store();paint()};i.onchange=()=>changed();return mk('label',{class:'thF'},mk('span',{textContent:lab}),i)};
 const seg=(opts,on,set,lab)=>{const g=mk('div',{class:'thSeg',role:'group','aria-label':lab});for(const[k,n]of opts)g.append(btn(n,()=>{snap();set(k);changed(true)},on==k?'on':''));return g},LANG=[['en','English'],['es','Español'],['pt','Português']];
 if(tpl=='pod'){const G=guests();G.forEach((p,i)=>{const w=mk('input',{value:p.who,maxLength:40,placeholder:'Roblox username'}),n=mk('input',{id:'thGn'+i,value:p.name||'',maxLength:40,placeholder:'Name on screen'});
   w.onchange=()=>{p.who=w.value;p.name='';lookGuest(G.indexOf(p),true)};w.onkeydown=e=>{if(e.key=='Enter')w.blur()};n.oninput=()=>{p.name=n.value;store();paint()};n.onchange=()=>previews();
   const x=mk('button',{class:'thIco',title:'Remove','aria-label':'Remove person '+(i+1),textContent:'✕',disabled:G.length<2});x.onclick=()=>{G.splice(i,1);recast()};
   box.append(mk('div',{class:'thGuest'},mk('label',{class:'thF'},mk('span',{textContent:i?'Person '+(i+1):'Person 1 (main)'}),w),mk('label',{class:'thF'},mk('span',{textContent:'Name on screen'}),n),x,mk('small',{id:'thG'+i})));guestNote(i)});
  const more=btn('Add a guest',()=>{G.push(newGuest());recast()});more.disabled=G.length>2;
  box.append(more,inp('Show name',f.show,v=>f.show=v),inp('Episode',f.ep,v=>f.ep=v,{max:24}),inp('Title',f.title,v=>f.title=v,{max:60}),inp('Quote',f.quote,v=>f.quote=v,{max:120}),
   seg(LANG,f.lang,k=>{const was=POD[f.lang]||POD.en,num=(f.ep.match(/\d+/)||[''])[0];if(f.title==was[1])f.title=POD[k][1];if(f.ep.toUpperCase().startsWith(was[0]))f.ep=POD[k][0]+(num?' '+num:'');f.lang=k},'Language'));
  const c=mk('input',{type:'color',value:accent()});c.oninput=()=>{f.accent=c.value;store();paint()};c.onchange=()=>changed();box.append(mk('label',{class:'thF'},mk('span',{textContent:'Accent colour'}),c));return}
 for(const k of['home','away']){const t=f[k],c=mk('button',{class:'thCrest',title:'Change the crest','aria-label':'Change the '+k+' crest'});if(t.crest){const i=mk('img',{src:t.crest,alt:''});i.onerror=()=>{c.textContent='+'};c.append(i)}else c.textContent='+';c.onclick=()=>teamPicker(k);
  box.append(mk('div',{class:'thTeam'},c,doc.L.some(q=>/\.name$/.test(q.bind||''))?inp(k=='home'?'Home team':'Away team',t.name,v=>t.name=v,{max:30}):inp(k=='home'?'Home team':'Away team',t.short,v=>t.short=v.toUpperCase(),{max:12}),
   (()=>{const i=mk('input',{type:'color',value:/^#[0-9a-f]{6}$/i.test(t.color||'')?t.color:'#17347F'});i.oninput=()=>{t.color=i.value;store();paint()};i.onchange=()=>changed();return mk('label',{class:'thF thCol'},mk('span',{textContent:'Colour'}),i)})()))}
 if(tpl=='hl'){box.append(mk('div',{class:'thScore'},inp('Home score',f.s1,v=>f.s1=v,{max:3,w:'60px'}),inp('Away score',f.s2,v=>f.s2=v,{max:3,w:'60px'})));
  box.append(inp('Title line 1',f.t1,v=>f.t1=v),inp('Title line 2',f.t2,v=>f.t2=v));
  const lg=mk('div',{class:'thSeg',role:'group','aria-label':'Title language'});for(const[k,n]of[['en','English'],['es','Español'],['pt','Português']])lg.append(btn(n,()=>{snap();f.lang=k;[f.t1,f.t2]=TEXT[k];changed(true)},f.lang==k?'on':''));box.append(lg)}
 else{if(doc.L.some(q=>q.bind=='head'))box.append(inp('Headline',f.head,v=>f.head=v,{max:30}),seg(LANG,f.lang,k=>{f.lang=k;f.head=DAY[k]},'Headline language'));if(doc.L.some(q=>q.bind=='brand'))box.append(inp('Network name',f.brand,v=>f.brand=v))}
 box.append(inp('Competition',f.comp,v=>f.comp=v,{max:48}),btn('Use the match teams and score',()=>{snap();const m=fields();f.home=m.home;f.away=m.away;f.s1=m.s1;f.s2=m.s2;changed(true);say('Teams and score copied from the match.')}))}
function crestColour(i){try{const c=document.createElement('canvas');c.width=c.height=96;c.getContext('2d').drawImage(i,0,0,96,96);return Kit.mainColour(c)}catch{return''}}
function teamPicker(k){const d=$t('#thPick');d.replaceChildren();const q=mk('input',{placeholder:'Search for a team',maxLength:40}),list=mk('div',{class:'thPickList'}),st=mk('p',{class:'thHint'});
 const close=()=>d.close();
 d.append(mk('h3',{textContent:k=='home'?'Home team':'Away team'}),q,list,st,mk('div',{class:'thBtns'},btn('Use the match team',()=>{snap();doc.f[k]=teamOf(k);changed(true);close()}),btn('Upload a crest...',async()=>{const i=await pickFile();if(!i)return;const s=await keep(i);snap();doc.f[k].crest=s;changed(true);close()}),btn('No crest',()=>{snap();doc.f[k].crest='';changed(true);close()}),btn('Close',close)));
 let tm;q.oninput=()=>{clearTimeout(tm);const v=q.value.trim();list.replaceChildren();if(!v)return;const L=Teams.local(v,typeof mine=='function'?mine():[]).slice(0,18);show(L);tm=setTimeout(async()=>{if(v.length<3)return;try{const more=await Teams.online(v);if(q.value.trim()!=v)return;const have=new Set(L.map(a=>a.t));show(L.concat(more.filter(a=>!have.has(a.t))).slice(0,24))}catch{}},500)};
 function show(L){list.replaceChildren();for(const a of L){const c=mk('span',{class:'thPc'}),b=mk('button',{class:'thPt'},c,mk('span',{textContent:a.n}));if(typeof crestInto=='function')crestInto(c,a);
   b.onclick=async()=>{st.textContent='Getting the crest...';try{const src=await Teams.forStream(a);const im=await Kit.im(src),s=await keep(im);snap();doc.f[k]={name:a.n,short:a.n.replace(/[^\p{L}\p{N}]/gu,'').slice(0,3).toUpperCase(),crest:s,color:crestColour(im)||doc.f[k].color};changed(true);close()}catch{st.textContent='That crest didn’t load. Try another one, or upload it.'}};list.append(b)}}
 d.showModal();q.focus()}

/* ---------- adding */
async function addMenu(kind){
 const cx0=W/2,cy0=H/2;
 if(kind=='text')add(text('Words','',cx0-300,cy0-60,600,120,{t:'NEW TEXT',size:100,bind:''}));
 else if(kind=='image'){const i=await pickFile();if(!i)return;const s=await keep(i),z=Math.min(1,700/Math.max(i.width,i.height));add(img('Picture','',cx0-i.width*z/2,cy0-i.height*z/2,Math.round(i.width*z),Math.round(i.height*z),s))}
 else if(kind=='light')add(shape('Light','',cx0-450,cy0-450,900,900,'leak',0,{own:true,color:'#FFA24A',o:.6}));
 else if(kind=='shape')add(shape('Box','',cx0-250,cy0-150,500,300,'rect',0,{color:'#06123A',own:true,o:.85}));
 else if(kind=='player')add(player('Player',cx0,200,880,tpl=='pod'?{k:'pod',list:'people',i:-1,kit:'own',pose:'stand'}:{k:'home',list:'players',i:-1,kit:'home',pose:'stand'}));
 else if(kind.startsWith('logo:')){const v=kind.slice(5),src={mic:'/banners/pod-mic.png',cn:'/banners/cn-dark.png',cnb:'/banners/cn-light.png',pcs:'/banners/pcs-badge.png',euro:'/banners/pcs-lockup.png',emf:'/banners/emf-ball.png'}[v];
  if(v=='home'||v=='away'){add(img((v=='home'?'Home':'Away')+' crest',v+'.crest',cx0-110,cy0-110,220,220));return}
  try{const i=await Kit.im(src),z=Math.min(260/i.width,260/i.height);add(img({mic:'Microphone',cn:'CN logo',cnb:'CN logo',pcs:'PCS logo',euro:'Euro S4',emf:'EMF logo'}[v],'',Math.round(cx0-i.width*z/2),Math.round(cy0-i.height*z/2),Math.round(i.width*z),Math.round(i.height*z),src))}catch{say('That logo didn’t load.')}}}

/* ---------- the real podcast rooms: loaded the first time the tab is opened */
let libP;const lib=()=>libP||(libP=Promise.all(['/seat.js','/pod-shots.js'].map(u=>new Promise((k,j)=>{const e=document.createElement('script');e.src=u;e.onload=k;e.onerror=()=>j(Error('Close OBS and open it again to finish the update.'));document.head.append(e)}))).catch(e=>{libP=null;throw e}));
/* what one person looks like, ready to be seated */
async function cast(L){const pl=L.pl,q=(T(pl.k)?.[pl.list]||[])[pl.i];if(!q||!q.id||q.state!='ok')return null;const kitT=pl.kit=='own'?T(pl.k):T(String(pl.kit||pl.k).startsWith('away')?'away':'home'),opt={gk:/gk$/.test(pl.kit||''),own:pl.kit=='own'};
 if(Kit.ready)await Kit.ready;let av=null,cl=null;if(K3.on&&!K3.problem&&q.items)try{av=await avatar3(q.items);cl=await clothes3(kitT,q,opt)}catch(e){console.warn('3D avatar',e)}
 const tex=cl?{}:await outfit(kitT,q,opt).catch(()=>({}));let hd=null;if(!av&&q.head)try{hd=Kit.head(await Kit.im(q.head))}catch{}
 const d='#C9A27E';return{av,cl,tex,hd,glove:opt.gk,skin:{head:d,torso:d,rightArm:d,leftArm:d,rightLeg:d,leftLeg:d,...q.skin}}}
const seatOf=(L,s)=>({seat:s.seats[L.pl.seat]||s.seats[0],pose:L.pl.pose,turn:(L.pl.turn??Math.round(Seat.towards(s.seats[L.pl.seat]||s.seats[0],s.cam))),nod:L.pl.nod||0});
async function drawSeated(L,force){const pl=L.pl;if(busy.has(L.id))return;const q=(T(pl.k)?.[pl.list]||[])[pl.i];if(!q||!q.id||q.state!='ok')return;
 busy.add(L.id);paint();say('Seating '+(q.name||q.user)+'...');
 try{await lib();const s=PODSHOTS[pl.shot],key='st'+hash(JSON.stringify([s.v,pl.shot,pl.seat,pl.pose,pl.turn,pl.nod,pl.kit,q.id,q.items,q.skin,q.shirt,q.pants,K3.on&&!K3.problem,pl.kit=='own'?0:T(String(pl.kit).startsWith('away')?'away':'home').ids]));
  if(!force&&L.src&&L.key==key&&!pics.get(L.src)?.bad)return;
  const job=jobs.then(async()=>{const p=await cast(L);if(!p)return null;const rest=[];for(const o of doc.L)if(o!==L&&o.type=='player'&&o.pl?.shot==pl.shot&&o.pl.seat!=pl.seat){const c=await cast(o).catch(()=>null);if(c)rest.push({p:c,o:seatOf(o,s)})}return Seat.draw(pl.shot,s,{p,o:seatOf(L,s)},rest)});jobs=job.catch(()=>{});
  const r=await job;if(!r)throw Error('none');const src=await keep(r.c),D=S.thumb[tpl]?.L.find(z=>z.id==L.id)||L,a=D.auto||{x:D.x,y:D.y,w:D.w,h:D.h};
  /* if they were moved or resized by hand, the new picture goes to the same place */
  const kx=D.auto?D.w/a.w:1,ky=D.auto?D.h/a.h:1,dx=D.auto?D.x-a.x*kx:0,dy=D.auto?D.y-a.y*ky:0;Object.assign(D,{x:Math.round(r.x*kx+dx),y:Math.round(r.y*ky+dy),w:Math.round(r.w*kx),h:Math.round(r.h*ky),auto:{x:r.x,y:r.y,w:r.w,h:r.h},src,key,fit:false});store();if(D.id==sel)propsUI();say('');previews()}
 catch(e){console.warn(e);say(e&&e.message&&e.message!='none'?e.message:'Couldn’t seat that person. Try again.')}finally{busy.delete(L.id);paint();propsUI()}}
/* ---------- designs kept by name */
function mini(d,w=320){const c=mk('canvas',{width:w,height:Math.round(w*9/16)}),real=doc,t=tpl;doc=d;tpl=d.tpl;try{const x=c.getContext('2d');x.scale(w/W,w/W);render(x,false)}catch{}finally{doc=real;tpl=t}return c}
function designs(){const d=$t('#thPick'),list=mk('div',{class:'thPickList thSaves'}),keepT=tpl;d.replaceChildren();const all=()=>S.thumb.saved=S.thumb.saved||[];
 const n=mk('input',{placeholder:'Name this design',maxLength:40,value:tpl=='pod'?doc.f.ep:tpl=='live'?`${doc.f.home.short} v ${doc.f.away.short}`:'Highlights '+doc.f.home.short}),st=mk('p',{class:'thHint'});
 const draw=()=>{list.replaceChildren();const L=all().filter(q=>q.doc.tpl==keepT);if(!L.length)list.append(mk('p',{class:'thHint',textContent:'Nothing saved yet. Save this one and it shows here, ready to open for the next video.'}));
  for(const q of[...L].reverse()){const o=mk('button',{class:'thPt',title:'Open '+q.name},mini(q.doc),mk('span',{textContent:q.name}));
   o.onclick=()=>{doc=clone(q.doc);if(tpl=='pod'&&q.people?.length)S.thumb.people=clone(q.people);S.thumb[tpl]=fill(doc);undo=[];redo=[];sel=null;store();d.close();page();refreshAll();say(`Opened ${q.name}.`)};
   const x=btn('Delete',()=>{if(x.dataset.sure){S.thumb.saved=all().filter(z=>z!==q);store();draw()}else{x.dataset.sure=1;x.textContent='Delete it?'}});x.className='thDel';list.append(mk('div',{class:'thSave'},o,x))}};
 d.append(mk('h3',{textContent:'My designs'}),mk('div',{class:'thSaveRow'},n,btn('Save this design',()=>{const name=n.value.trim();if(!name){st.textContent='Give it a name first.';return}const q={name,doc:clone(doc),...(tpl=='pod'?{people:clone(guests())}:{})},i=all().findIndex(z=>z.name==name&&z.doc.tpl==tpl);if(i>=0)all()[i]=q;else all().push(q);if(all().length>40)all().shift();store();st.textContent=i>=0?`${name} is updated.`:`${name} is saved.`;draw()})),st,list,mk('div',{class:'thBtns'},btn('Close',()=>d.close())));
 draw();d.showModal()}
/* the next video: number up by one, words back to the start, and the next style along */
function nextEpisode(){const f=doc.f,num=(f.ep.match(/\d+/)||[0])[0],L=STYLES.pod.map(q=>q[0]);f.ep=num?f.ep.replace(/\d+/,+num+1):f.ep;f.quote='“YOUR QUOTE HERE”';f.title=(POD[f.lang]||POD.en)[1];guests().length=1;S.thumb.old=Object.fromEntries(Object.entries(S.thumb.old||{}).filter(([k])=>!k.startsWith('pod.')));
 const solo=L.filter(k=>SEATED[k]==1),st=solo[(solo.indexOf(doc.style)+1)%solo.length],from=doc;doc=build('pod','cn',st,from);doc.n=1;S.thumb.pod=doc;sel=null;undo=[];redo=[];store();page();refreshAll();say(`Ready for ${f.ep}. Change who’s on it, the title and the quote.`)}
/* where Twitch and YouTube put their own badges */
let badges=false;function drawBadges(x){const b=(t,a,c,w,h,col)=>{x.fillStyle=col;x.beginPath();x.roundRect(a,c,w,h,12);x.fill();x.fillStyle='#fff';x.font='700 62px BC,Arial';x.textAlign='center';x.textBaseline='middle';x.fillText(t,a+w/2,c+h/2+4)};x.save();x.globalAlpha=.88;if(tpl=='live'){b('LIVE',54,54,190,104,'#E91916');b('485 viewers',54,H-158,400,104,'rgba(0,0,0,.75)')}b(tpl=='live'?'LIVE':'22:46',W-250,H-140,210,96,tpl=='live'?'#CC0000':'rgba(0,0,0,.8)');x.restore()}
/* pictures dropped on the page or pasted with Ctrl+V */
async function takeFile(f,at){if(!f||!/^image\//.test(f.type))return;const u=URL.createObjectURL(f);try{const i=await Kit.im(u),s=await keep(i),z=Math.min(1,700/Math.max(i.width,i.height)),[a,b]=at||[W/2,H/2];add(img('Picture','',Math.round(a-i.width*z/2),Math.round(b-i.height*z/2),Math.round(i.width*z),Math.round(i.height*z),s))}catch{say('That file isn’t a picture.')}finally{URL.revokeObjectURL(u)}}
function paste(e){if($('#th').hidden||/^(INPUT|TEXTAREA)$/.test(e.target?.tagName||''))return;const f=[...(e.clipboardData?.files||[])].find(q=>/^image\//.test(q.type));if(f){e.preventDefault();takeFile(f)}}

/* ---------- download */
async function out(w){const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');render(x,false);if(w==W)return c;const t=document.createElement('canvas');t.width=w;t.height=Math.round(w*9/16);const y=t.getContext('2d');y.imageSmoothingQuality='high';y.drawImage(c,0,0,t.width,t.height);return t}
async function download(w){const c=await out(w);let b=await blob(c),ext='png';if(b.size>1.95e6){for(const q of[.95,.9,.82]){b=await new Promise(r=>c.toBlob(r,'image/jpeg',q));ext='jpg';if(b.size<1.95e6)break}}
 const n=(tpl=='pod'?`podcast-${doc.f.ep}-${gname(guests()[0])}`:`thumbnail-${tpl=='live'?'live':'highlights'}-${doc.f.home.short}-${doc.f.away.short}`).replace(/[^\p{L}\p{N}_.\- ]/gu,''),a=mk('a',{href:URL.createObjectURL(b),download:n+'.'+ext});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);say(`Saved ${c.width} x ${c.height}, ${(b.size/1e6).toFixed(1)} MB. Check your Downloads folder.`)}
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
#th #thStyles{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;padding-bottom:4px}#th #thStyles:empty{display:none}#th .thSt{flex:0 0 156px;height:auto;min-height:0;padding:4px 4px 6px;display:flex;flex-direction:column;gap:4px;align-items:center;font-size:14px;border:2px solid transparent}#th .thSt.on{border-color:var(--green)}#th .thSt canvas{flex:none;height:auto;border-radius:3px;box-shadow:none;cursor:pointer;pointer-events:none}
#th .thGuest{display:grid;grid-template-columns:1fr 1fr 28px;gap:6px;align-items:end}#th .thGuest small{grid-column:1/-1;color:#FFB27A;font-size:12px}#th .thGuest small:empty{display:none}#th .thGuest .thIco{height:36px}#th .thTeam .thCol{flex:0 0 48px}#th .thTeam .thCol input{padding:2px;height:36px}#th input[type=color]{min-height:32px}
#th dialog{padding:18px}#th .thPt{height:auto;min-height:0}#th .thChk input{width:18px;height:18px;min-height:0;flex:none;margin:0}#th .thChk{white-space:nowrap}#th .thSaveRow{display:flex;gap:8px}#th .thSaveRow input{flex:1}#th .thSaves{grid-template-columns:repeat(auto-fill,minmax(170px,1fr))}#th .thSave{display:flex;flex-direction:column;gap:4px}#th .thSave canvas{height:auto;flex:none;box-shadow:none;cursor:pointer}
#th .thScore{display:flex;gap:10px}#th #thSay{min-height:1.3em;margin:8px 0 0;color:var(--soft)}
#th dialog{background:var(--navy);color:#fff;border:1px solid var(--line);border-radius:8px;width:min(620px,92vw)}#th dialog input{width:100%;box-sizing:border-box}
#th .thPickList{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:6px;max-height:340px;overflow:auto;margin:10px 0}
#th .thPt{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px;font-size:13px}#th .thPc{width:56px;height:56px;display:grid;place-items:center}#th .thPc img{max-width:100%;max-height:100%}
@media (max-width:1100px){#th .thMain{grid-template-columns:1fr}}`}))}
function page(){css();const root=$('#th');root.replaceChildren();
 const tplSeg=mk('div',{class:'thSeg',role:'group','aria-label':'Template'});for(const[k,n]of[['live','Live match'],['hl','Match highlights']])tplSeg.append(btn(n,()=>{tpl=k;sel=null;undo=[];redo=[];open()},tpl==k?'on':''));
 const thSeg=mk('div',{class:'thSeg',role:'group','aria-label':'Background'});for(const k of['cn','pcs','emf'])thSeg.append(btn(THEMES[k].n,()=>{snap();doc.theme=k;const b=doc.L.find(q=>q.type=='bg');if(b){b.theme=k}changed(true)},doc.theme==k&&doc.L.find(q=>q.type=='bg')?.theme==k?'on':''));
 thSeg.append(btn('Your picture',async()=>{const i=await pickFile();if(!i)return;const s=await keep(i);snap();const b=doc.L.find(q=>q.type=='bg');b.theme='custom';b.src=s;changed(true)},doc.L.find(q=>q.type=='bg')?.theme=='custom'?'on':''));
 if(tpl=='pod'){tplSeg.hidden=true;tplSeg.style.display='none';for(const b of[...thSeg.children].slice(0,3))b.remove();const b=doc.L.find(q=>q.type=='bg');for(const[k,n]of[['shot','Podcast room'],['cn','Plain']].reverse())thSeg.prepend(btn(n,()=>{snap();b.theme=k;page();changed(true)},b?.theme==k?'on':''))}
 root.append(mk('div',{class:'thTop'},tplSeg,mk('span',{textContent:'Background'}),thSeg,btn('Undo',back),btn('Redo',fwd),
  btn('Start again',()=>{if(!confirm('Start this thumbnail again? Your changes to it are lost.'))return;snap();doc=build(tpl,doc.theme,doc.style,tpl=='hl'?null:doc);doc.n=guests().length;S.thumb[tpl]=doc;sel=null;changed(true);drawAll()}),
  btn('Download 1280 x 720',()=>download(1280)),btn('Download 1920 x 1080',()=>download(W)),btn('Copy',copy),btn('My designs',designs),...(tpl=='pod'?[btn('Next episode',nextEpisode)]:[]),(()=>{const i=mk('input',{type:'checkbox',checked:badges});i.onchange=()=>{badges=i.checked;paint()};return mk('label',{class:'thChk',title:'These never end up in the picture you download'},i,'Show where the site’s badges go')})()));
 cv=mk('canvas',{id:'thCanvas',width:W,height:H,'aria-label':'Thumbnail editor'});cx=cv.getContext('2d');cv.addEventListener('pointerdown',down);cv.addEventListener('pointermove',move);cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('dragover',e=>e.preventDefault());cv.addEventListener('drop',e=>{e.preventDefault();takeFile(e.dataTransfer.files[0],at(e))});
 cv.addEventListener('dblclick',()=>{const t=$t('#thProps textarea');if(t){t.focus();t.select()}});
 const lg=mk('select',{'aria-label':'Add a logo'});lg.append(new Option('Add a logo...',''),new Option('CN logo (for dark)','cn'),new Option('CN logo (for light)','cnb'),new Option('PCS logo','pcs'),new Option('Euro S4','euro'),new Option('EMF logo','emf'),new Option('Microphone','mic'),new Option('Home crest','home'),new Option('Away crest','away'));lg.onchange=()=>{const v=lg.value;lg.value='';if(v)addMenu('logo:'+v)};
 const stl=mk('div',{id:'thStyles',role:'group','aria-label':'Style'});if(STYLES[tpl].length>1)for(const[k,n]of STYLES[tpl]){const b=mk('button',{class:'thSt'+(doc.style==k?' on':''),'aria-pressed':doc.style==k,on:{click:()=>restyle(k)}},mk('canvas',{width:320,height:180}),mk('span',{textContent:n}));b.dataset.st=k;stl.append(b)}
 const stage=mk('div',{},stl,mk('div',{class:'thStage'},cv),mk('div',{class:'thAdd'},mk('strong',{textContent:'Add'}),btn('Words',()=>addMenu('text')),btn('Picture...',()=>addMenu('image')),lg,btn('Shape',()=>addMenu('shape')),btn('Light',()=>addMenu('light')),btn('Player',()=>addMenu('player'))),mk('p',{id:'thSay',role:'status'}));
 const side=mk('div',{class:'thSide'},mk('div',{class:'thBox'},mk('h3',{textContent:'Details'}),mk('div',{id:'thFields'})),mk('div',{class:'thBox'},mk('h3',{textContent:'Selected'}),mk('div',{id:'thProps'})),mk('div',{class:'thBox'},mk('h3',{textContent:'Layers'}),mk('div',{id:'thLayers'})));
 root.append(mk('div',{class:'thMain'},stage,side),mk('dialog',{id:'thPick'}));
 const z=()=>{zoom=cv.getBoundingClientRect().width/W||.5};new ResizeObserver(()=>{z();paint()}).observe(cv);z()}
let lastTpl='live';
/* mode: 'th' and 'pod' are the two tabs; without one, the page changed its own template */
function open(mode){if(mode)tpl=mode=='pod'?'pod':lastTpl;if(tpl!='pod')lastTpl=tpl;if(mode){sel=null;undo=[];redo=[]}doc=cur();if(tpl=='pod')doc.n=doc.n||guests().length;page();paint();layersUI();propsUI();fieldsUI();previews();document.fonts?.load('800 100px BC').then(paint,()=>{});document.fonts?.load('700 100px BC').then(paint,()=>{});for(const f of['700 100px OS','500 100px OS'])document.fonts?.load(f).then(()=>{paint();previews()},()=>{});drawAll();if(!built){built=true;addEventListener('keydown',key);addEventListener('paste',paste)}}
return{open,_doc:()=>doc}})();
