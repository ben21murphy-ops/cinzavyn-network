/* Groups tab: group stages the user makes, their tables, and the buttons that put them on stream. groups.js draws them */
window.GroupTab=(()=>{
const AZ='ABCDEFGHIJKLMNOP',ID=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5),cl=(v,a,b,d)=>{v=Math.round(+v);return isFinite(v)?Math.max(a,Math.min(b,v)):d};
const btn=(t,f,c)=>{const b=mk('button',c,t);b.type='button';b.onclick=f;return b};
const t0=(n='',flag='')=>({n,flag,img:'',t:'',j:0,sg:0,p:0}),g0=()=>({T:[],R:[]});
const PT={turkiye:'tr',hungria:'hu',espanha:'es',alemanha:'de',franca:'fr',inglaterra:'gb-eng',italia:'it',escocia:'gb-sct',suecia:'se',noruega:'no',belgica:'be',holanda:'nl','paises baixos':'nl',ucrania:'ua',croacia:'hr',tchequia:'cz','republica tcheca':'cz','czech republic':'cz',islandia:'is',suica:'ch',polonia:'pl',grecia:'gr',servia:'rs',turquia:'tr',dinamarca:'dk',brasil:'br','pais de gales':'gb-wls','bosnia and herzegovina':'ba','republic of ireland':'ie',irlanda:'ie','united arab emirates':'ae',romenia:'ro',eslovaquia:'sk',eslovenia:'si',finlandia:'fi'};
let FN=null;const flagOf=n=>{if(!FN){FN=new Map(Object.entries(PT));for(const[k,v]of Object.entries(FLAGS))FN.set(Teams.fold(v[0]),k)}return FN.get(Teams.fold(n.trim()))||''};
const formats={table:'League table',groups:'Groups',ko:'Knockouts'};
const kind=s=>s?.format||'groups';
const league=s=>s.league||(/\bemf\b/i.test(s.name)?'EMF':'PCS');
const roundName=n=>({32:'Round of 32',16:'Round of 16',8:'Quarter-finals',4:'Semi-finals',2:'Final'})[n];
const sizes=[2,4,8,16,32];
function sizeControls(s,top){
 const fmt=kind(s),box=mk('div','gset');
 box.style.cssText='margin-left:auto;gap:12px;flex-wrap:wrap';
 function resize(key,value){
   const live=window.gLive===s.id+':'+S.gview;
   s[key]=value;fill(s);
   if(fmt==='ko'||S.gview!=='all'&&+S.gview>=s.n)S.gview='all';
   save();render();if(live)put(false)
 }
 function control(label,key,min,max){
   const group=mk('div','gset'),input=mk('input');
   input.type='number';input.min=min;input.max=max;input.value=s[key];
   input.setAttribute('aria-label',label);input.style.cssText='width:72px;text-align:center;height:42px';
   input.onchange=()=>{const v=input.value===''?s[key]:cl(input.value,min,max,s[key]);input.value=v;if(v!==s[key])resize(key,v)};
   input.onkeydown=e=>{if(e.key==='Enter')input.blur()};
   const step=d=>{const b=btn(d<0?'−':'+',()=>resize(key,s[key]+d));b.disabled=d<0?s[key]<=min:s[key]>=max;b.setAttribute('aria-label',(d<0?'Decrease ':'Increase ')+label);return b};
   group.append(mk('b',null,label),step(-1),input,step(1));box.append(group)
 }
 if(fmt==='ko'){
   const sel=mk('select');sel.setAttribute('aria-label','Starting round');
   for(const n of sizes.slice().reverse())sel.append(new Option(roundName(n)+' · '+n+' teams',n));
   sel.value=s.m;sel.onchange=()=>resize('m',+sel.value);box.append(mk('b',null,'Starting round'),sel);
 }else{
   if(fmt==='groups')control('Groups','n',1,16);
   control(fmt==='groups'?'Teams per group':'Teams','m',2,fmt==='groups'?12:32)
 }
 top.append(box)
}

function selectStage(l,f,id){
 const list=sets();
 let s=list.find(a=>a.id===id)||list.find(a=>league(a)===l&&kind(a)===f);
 if(!s){
   s=fill({id:ID(),league:l,format:f,name:l+' '+formats[f],title:l+' '+(f==='groups'?'GROUP STAGE':formats[f].toUpperCase()),lang:'en',theme:l==='PCS'?'pcseuro':'original',n:f==='groups'?4:1,m:f==='groups'?4:f==='ko'?8:10,q:f==='groups'?2:0,x:0,win:3,draw:1,secs:15,G:[]});
   list.push(s);
 }
 S.gsel=s.id;S.gview='all';openForm='';note='';save();render();
}
function nav(r,s){
 const l=s?league(s):'PCS',f=kind(s),bar=mk('div','standnav');
 function choices(label,items,selected,go){
   const box=mk('div','gset');box.setAttribute('role','group');box.setAttribute('aria-label',label);
   box.append(mk('b',null,label));
   for(const [k,t] of items){const b=btn(t,()=>go(k));b.setAttribute('aria-pressed',k===selected);box.append(b)}
   bar.append(box)
 }
 choices('League',[['EMF','EMF'],['PCS','PCS']],l,k=>selectStage(k,f));
 choices('Format',Object.entries(formats),f,k=>selectStage(l,k));
 r.append(bar)
}
function bandsFor(s){
 return (s.bands||[]).filter(b=>b.from<=s.m).map(b=>({...b,to:Math.min(b.to,s.m)})).sort((a,b)=>a.from-b.from)
}
function bandAt(bands,pos){return bands.find(b=>pos>=b.from&&pos<=b.to)}
function decorate(s,v){
 const bands=bandsFor(s);
 if(!bands.length)return v;
 v.bands=bands;
 v.ordinalKey=kind(s)==='table'&&s.ordinalKey!==false;
 for(const g of v.g)for(const r of g.rows){r.colour=bandAt(bands,r.pos)?.colour||'';r.q=0}
 return v
}
function colourEditor(s){
 const box=mk('div','gc'),head=mk('div','gch'),rows=mk('div'),msg=mk('p');
 box.style.marginTop='18px';msg.setAttribute('role','status');
 const list=s.bands??=[],palette=['#e0b633','#c1c7d0','#7765d4','#12b57c','#f16054','#36bfea'];
 const add=btn('Add colour',()=>{
   let from=1;while(from<=s.m&&bandAt(list,from))from++;
   if(from>s.m)return;
   let to=from;while(to<s.m&&to<from+3&&!bandAt(list,to+1))to++;
   const b={from,to,colour:palette[list.length%palette.length],label:''};
   list.push(b);draw();changed();rows.lastChild.querySelector('input[type=text]').focus()
 },'go');
 head.append(mk('h3',null,'Position colours'),add);
 box.append(head,mk('p',null,kind(s)==='groups'?'Set a range for each colour. The same positions are marked in every group.':'Set the first and last positions for each colour. Labels appear below the table.'),rows,msg);
 if(kind(s)==='table'){
   const label=mk('label','chk'),toggle=mk('input');
   toggle.type='checkbox';toggle.checked=s.ordinalKey!==false;toggle.id='ordinalKey';
   toggle.onchange=()=>{s.ordinalKey=toggle.checked;changed()};
   label.append(toggle,document.createTextNode(' Show 1⁰–4⁰ in the colour key'));
   box.insertBefore(label,rows)
 }
 function status(){
   const full=Array.from({length:s.m},(_,i)=>i+1).every(p=>bandAt(list,p));
   add.disabled=full;
   msg.textContent=full?'All positions have a colour. Shorten a range to add another.':list.some(b=>b.to>s.m)?'Positions outside the current team count are hidden.':''
 }
 function draw(){
   rows.replaceChildren();
   list.forEach((b,i)=>{
     const row=mk('div','gset'),colour=mk('input'),name=mk('input');
     row.style.cssText='margin-top:10px;gap:6px';
     colour.type='color';colour.style.width='48px';colour.value=b.colour;colour.setAttribute('aria-label','Colour '+(i+1));
     colour.oninput=()=>{b.colour=colour.value;changed()};
     name.type='text';name.value=b.label;name.placeholder='Label on stream';name.style.cssText='flex:1;min-width:110px';name.setAttribute('aria-label','Label '+(i+1));
     name.oninput=()=>{b.label=name.value;changed()};
     function number(k,title){
       const e=mk('input');e.type='number';e.min=1;e.max=Math.max(s.m,b.to);e.value=b[k];e.style.width='64px';e.setAttribute('aria-label',title+' '+(i+1));
       e.onchange=()=>{
         const n=e.value===''?b[k]:cl(e.value,1,+e.max,b[k]);
         const from=k==='from'?n:Math.min(b.from,n),to=k==='to'?n:Math.max(b.to,n);
         if(list.some(o=>o!==b&&from<=o.to&&to>=o.from)){e.value=b[k];msg.textContent='Choose positions that do not overlap another colour.';return}
         Object.assign(b,{from,to});first.value=from;last.value=to;status();changed()
       };return e
     }
     const first=number('from','First position'),last=number('to','Last position');
     row.append(colour,first,mk('span',null,'–'),last,name,btn('Remove',()=>{list.splice(i,1);draw();changed()}));rows.append(row)
   });status()
 }
 draw();return box
}
function totals(sc){
 const two=!!sc[3];
 if([0,1,...two?[4,5]:[]].some(i=>sc[i]==null||sc[i]===''))return null;
 return [0,1].map(j=>+sc[j]+(two?+sc[4+j]:0))
}

function rounds(s){
 const out=[];let teams=s.G[0].T.slice(0,s.m).map((t,i)=>({id:i,n:t.n,flag:t.flag,img:t.img}));
 s.matches??={};
 while(teams.length>1){
   const n=teams.length,rows=[],next=[];
   for(let i=0;i<n;i+=2){
     const pair=teams.slice(i,i+2),key=[s.m,n,i,pair[0].id,pair[1].id].join('-');
     const sc=s.matches[key]||['','',''],sum=totals(sc),ready=pair.every(t=>t.n)&&sum;
     const win=!ready?-1:sum[0]===sum[1]?(sc[2]===''?-1:+sc[2]):sum[0]>sum[1]?0:1;
     pair.forEach((t,j)=>rows.push({...t,score:sc[j],aggregate:sc[3]&&sum?sum[j]:null,won:j===win,key}));
     next.push(pair[win]||{id:'pending'+n+'_'+i,n:''});
   }
   out.push({n:roundName(n),rows});teams=next;
 }
 return out
}
function bracketEditor(s){
 const grid=mk('div','kogrid');
 const seed=mk('div','gc'),h=mk('div','gch');h.append(mk('h3',null,'First-round teams'),btn('Pick teams',()=>pick(0)));seed.append(h);
 for(let i=0;i<s.m;i++){
   const r=row(s,0,i);r.className='seed';r.removeAttribute('data-g');r.children[0].textContent=i+1;
   while(r.children.length>3)r.lastChild.remove();
   r.children[2].onchange=()=>{changed();refresh()};seed.append(r)
 }
 grid.append(seed);
 function refresh(){
   const fields=()=>[...grid.querySelectorAll('.kopair input,.kopair select')];
   const focus=fields().indexOf(document.activeElement);
   while(grid.children.length>1)grid.lastChild.remove();
   for(const round of rounds(s)){
     const col=mk('div','gc');col.append(mk('h3',null,round.n));
     for(let i=0;i<round.rows.length;i+=2){
       const pair=round.rows.slice(i,i+2),k=pair[0].key,box=mk('div','kopair');
       const get=()=>s.matches[k]??=['','',''];
       const two=!!s.matches[k]?.[3];
       const toggle=btn(two?'Two legs ✓':'Two legs',()=>{
         const sc=get();sc[3]=!two;sc[2]='';changed();refresh()
       });
       toggle.setAttribute('aria-pressed',two);toggle.style.cssText='min-height:30px;padding:4px 10px;font-size:15px;margin-bottom:6px';
       box.append(toggle);
       if(two)box.append(mk('p',null,'Leg 1  /  Leg 2  (aggregate)'));
       const totalsOut=[];
       pair.forEach((t,j)=>{
         const line=mk('div'),label=mk('span',null,t.n||'TBD');
         line.style.cssText='display:flex;align-items:center;gap:5px;margin:5px 0';
         label.style.cssText='flex:1;min-width:0;overflow-wrap:anywhere';if(t.won)label.style.color='#55efb0';line.append(label);
         function score(idx,leg){
           const e=mk('input');e.type='number';e.min=0;e.max=99;e.value=s.matches[k]?.[idx]??'';e.disabled=!pair.every(p=>p.n);e.style.cssText='width:58px;padding:4px';
           e.setAttribute('aria-label',(t.n||'TBD')+' '+leg);
           e.oninput=()=>{const sc=get();sc[idx]=e.value===''?'':String(cl(e.value,0,99,0));e.value=sc[idx];sc[2]='';update();changed(false)};
           e.onchange=()=>changed();return e
         }
         if(two)line.append(score(j+4,'leg 1'));
         line.append(score(j,two?'leg 2':'score'));
         const out=mk('b');totalsOut.push(out);if(two){out.style.minWidth='32px';line.append(out)}
         box.append(line)
       });
       const tie=mk('select');tie.setAttribute('aria-label','Winner on penalties');tie.append(new Option('Winner on penalties',''),...pair.map((t,j)=>new Option(t.n,String(j))));
       tie.onchange=()=>{get()[2]=tie.value;changed();refresh()};
       function update(){
         const a=s.matches[k]||[],sum=totals(a);
         tie.hidden=!sum||sum[0]!==sum[1];tie.value=a[2]??'';
         totalsOut.forEach((o,j)=>o.textContent=sum?'('+sum[j]+')':'(–)')
       }
       update();
       box.onfocusout=()=>setTimeout(()=>{if(box.isConnected&&!box.contains(document.activeElement))refresh()},0);

       box.append(tie);col.append(box)
     }
     grid.append(col)
   }
   if(focus>=0)fields()[focus]?.focus({preventScroll:true})
 }
 refresh();return grid
}

const sets=()=>{if(!S.groups){const n='Italy,Sweden,Croatia,Scotland|Netherlands,Ukraine,Austria,Albania|Spain,Norway,Czechia,Belgium|Iceland,England,Germany,Hungria|Portugal,Switzerland,France,Poland|Greece,Serbia,Turkiye,Denmark';
  S.groups=[{id:'pcs4',name:'PCS S4 euros',title:'GROUP STAGE',lang:'pt',n:6,m:4,q:2,x:4,win:3,draw:1,secs:15,theme:'pcseuro',G:n.split('|').map(g=>({T:g.split(',').map(x=>t0(x,flagOf(x))),R:[]}))}];S.gsel='pcs4';S.gview='all'}return S.groups};
const cur=()=>sets().find(s=>s.id==S.gsel)||sets()[0];
const fill=s=>{while(s.G.length<s.n)s.G.push(g0());for(const g of s.G)while(g.T.length<s.m)g.T.push(t0());return s};
const word=s=>Groups.WORDS[s.lang].g,gname=(s,i)=>kind(s)!=="groups"?formats[kind(s)]:`${word(s)} ${AZ[i]}`;
/* ---- the table: numbers typed by hand plus the results that were added */
function add(s,g){const o=g.T.slice(0,s.m).map(()=>({j:0,sg:0,p:0,gf:0}));for(const[a,b,x,y]of g.R){const A=o[a],B=o[b];if(!A||!B)continue;A.j++;B.j++;A.sg+=x-y;B.sg+=y-x;A.gf+=x;B.gf+=y;A.p+=x>y?s.win:x==y?s.draw:0;B.p+=y>x?s.win:x==y?s.draw:0}return o}
const better=(a,b)=>b.p-a.p||b.sg-a.sg||b.gf-a.gf;
function tables(s){fill(s);const all=s.G.slice(0,s.n).map((g,gi)=>{const o=add(s,g);return g.T.slice(0,s.m).map((t,i)=>({i,gi,n:t.n,flag:t.flag,img:t.img,j:t.j+o[i].j,sg:t.sg+o[i].sg,p:t.p+o[i].p,gf:o[i].gf})).sort((a,b)=>better(a,b)||a.i-b.i)});
 const on=all.map(r=>r.some(t=>t.j>0));all.forEach((r,gi)=>r.forEach((t,k)=>{t.pos=k+1;t.q=on[gi]&&k<Math.min(s.q,s.m)?1:0}));
 if(s.x&&s.q<s.m&&on.every(Boolean))all.map(r=>r[s.q]).sort((a,b)=>better(a,b)||a.gi-b.gi).slice(0,s.x).forEach(t=>t.q=1);return all}
// the picture behind it: one the user made, one of the ready ones, or whatever goes with the banner
function picOf(th){const a=Art.groupPic(th);if(a){const u=f=>`boards/${f}.png`;return{theme:a.look?'own':a.theme||'original',look:a.look||Art.lookOf(a.theme),logo:'',own:{bg:u(a.bg),pics:a.doc.L.filter(L=>!L.bg).map(({f,x,y,w,h,r,o})=>({src:u(f),x,y,w,h,r,o})),cn:a.cn,ti:a.ti,li:a.li}}}
 const t=/^g/.test(th)?'banner':th,L=t=='banner'?Art.look():Art.lookOf(t),id=(t=='banner'?(L&&L.full||'').replace(/^.*full-|\.png$/g,''):t)||'original';return{theme:id,look:L,logo:Art.logo(id)}}
function view(s,w=S.gview,th=s.theme){if(kind(s)==='ko'){
 const all=rounds(s),focus=all.find(a=>a.rows.length===+w);
 return {title:s.title,...picOf(th),lang:s.lang,format:'ko',focus:!!focus,g:focus?[focus]:all}
 }
 if(kind(s)==='table'){
 const rows=tables(s)[0].map(t=>{
 const rec={w:0,d:0,l:0,ga:0};
 for(const [a,b,x,y] of s.G[0].R){if(a>=s.m||b>=s.m||a!==t.i&&b!==t.i)continue;const f=a===t.i?x:y,h=a===t.i?y:x;rec.ga+=h;rec[f>h?'w':f===h?'d':'l']++}
 return {...t,...rec,id:t.i}
 });
 return decorate(s,{title:s.title,...picOf(th),lang:s.lang,format:'table',g:[{n:league(s),rows}]})
 }
 const all=tables(s),one=w!='all'&&+w<s.n;
 const g=all.map((r,i)=>({n:AZ[i],rows:r.map(({i:id,pos,n,flag,img,j,sg,p,q})=>({id,pos,n,flag,img,j,sg,p,q}))}));
 return decorate(s,{title:s.title,...picOf(th),lang:s.lang,g:one?[g[+w]]:g})}
/* ---- on stream */
let note='';const key=s=>s.id+':'+S.gview;
async function put(quiet){const s=cur();if(!s)return;const secs=s.secs;busyUntil=Date.now()+1500;
 try{const r=await api('/event',{method:'POST',body:(secs+.4).toFixed(1)+'\n'+JSON.stringify({type:'group',secs,quiet:!!quiet,view:view(s)})});setLive(r.on);if(r.on=='event'&&!r.why)window.gLive=key(s);if(!quiet||r.why)say2(r.why||'')}catch{say2('Can’t reach OBS. Is it open?')}liveBtn()}
async function off(){setLive('');busyUntil=Date.now()+1500;liveBtn();api('/hide',{method:'POST'}).catch(()=>{})}
const say2=t=>{note=t;const e=$('#gr .ast');if(e)e.textContent=t};
function liveBtn(){const b=$('#glive'),s=cur();if(!b||!s)return;const on=window.gLive==key(s),nm=kind(s)==='ko'&&S.gview!=='all'?roundName(+S.gview):kind(s)!=='groups'?formats[kind(s)]:S.gview=='all'?'all groups':gname(s,+S.gview);b.textContent=on?'Take off stream':`Show ${nm} on stream`;b.setAttribute('aria-pressed',on)}
setInterval(()=>{if(!$('#gr').hidden)liveBtn()},500);
/* ---- picture and numbers follow every change */
let pT,seq=0;function changed(live=true){save();marks();clearTimeout(pT);pT=setTimeout(()=>{paint();if(live&&window.gLive&&cur()&&window.gLive==key(cur()))put(true)},120)}
async function paint(){const c=$('#gcv'),s=cur(),n=++seq;if(!c||!s)return;const t=document.createElement('canvas');await Groups.paint(t,view(s),true);if(n!=seq||!c.isConnected)return;c.width=1920;c.height=1080;c.getContext('2d').drawImage(t,0,0)}
function marks(){const s=cur();if(!s)return;const all=tables(s);document.querySelectorAll('#gr .gr[data-g]').forEach(e=>{const t=all[+e.dataset.g].find(x=>x.i==+e.dataset.i);if(!t)return;const p=e.querySelector('.pos');p.textContent=t.pos;const bands=bandsFor(s),band=bandAt(bands,t.pos);p.classList.toggle('q',!bands.length&&!!t.q);p.style.boxShadow=band?'inset 0 -4px '+band.colour:'';p.title=band?.label||'';for(const k of['j','sg','p']){const i=e.querySelector('.n'+k);if(document.activeElement!=i)i.value=t[k]}})}
/* ---- a row of the editor */
function crest(t,f,label){const b=btn('',f,'gcr');b.setAttribute('aria-label',label);b.title=label;const u=t.flag?Groups.flagUrl(t.flag):t.img;if(u)b.append(Object.assign(new Image,{src:u,alt:''}));else b.textContent='+';return b}
function row(s,gi,i){const g=s.G[gi],t=g.T[i],r=mk('div','gr'),who=`${gname(s,gi)} team ${i+1}`;r.dataset.g=gi;r.dataset.i=i;
 const n=mk('input','gn');n.maxLength=26;n.value=t.n;n.placeholder='Team '+(i+1);n.setAttribute('aria-label',who+' name');n.oninput=()=>{t.n=n.value;const k=flagOf(n.value);if(k&&!t.img||!n.value.trim()){t.flag=k;if(!n.value.trim())t.img='';r.replaceChild(crest(t,()=>pick(gi,i),'Choose '+who),r.children[1])}names(gi);changed(false)};n.onchange=()=>changed();
 const num=(k,l)=>{const e=mk('input','n'+k);e.type='number';e.setAttribute('aria-label',`${who} ${l}`);e.onchange=()=>{const o=add(s,g)[i][k];t[k]=cl(e.value,k=='sg'?-999:0,999,o)-o;changed()};return e};
 r.append(mk('span','pos'),crest(t,()=>pick(gi,i),'Choose '+who),n,num('j','games played'),num('sg','goal difference'),num('p','points'));return r}
const tn=(s,gi,i)=>s.G[gi].T[i].n||'Team '+(i+1);
function names(gi){const s=cur(),e=$(`#gr .gc[data-c="${gi}"]`);if(!e)return;e.querySelectorAll('select').forEach(q=>[...q.options].forEach((o,i)=>o.textContent=tn(s,gi,i)));results(gi)}
function results(gi){const s=cur(),g=s.G[gi],l=$(`#gr .gc[data-c="${gi}"] .glog`);if(!l)return;l.replaceChildren(...g.R.map((r,k)=>({r,k})).filter(({r})=>r[0]<s.m&&r[1]<s.m).map(({r,k})=>{const e=mk('li',null,`${tn(s,gi,r[0])} ${r[2]} – ${r[3]} ${tn(s,gi,r[1])}`);e.append(btn('Remove',()=>{g.R.splice(k,1);results(gi);changed()}));return e}))}
function card(s,gi){const e=mk('div','gc');e.dataset.c=gi;const h=mk('div','gch');h.append(mk('h3',null,gname(s,gi)),btn('Pick teams',()=>pick(gi)));const hd=mk('div','gr hd'),W=Groups.WORDS[s.lang].c;for(const x of['','','',...W])hd.append(mk('span',null,x));e.append(h,hd);for(let i=0;i<s.m;i++)e.append(row(s,gi,i));
 const f=mk('form','gres'),sel=(d,l)=>{const q=mk('select');q.setAttribute('aria-label',l);for(let i=0;i<s.m;i++)q.append(new Option(tn(s,gi,i),i));q.value=d;return q},sc=l=>{const i=mk('input');i.inputMode='numeric';i.maxLength=2;i.placeholder='0';i.setAttribute('aria-label',l);i.oninput=()=>i.value=i.value.replace(/\D/g,'');return i};
 const a=sel(0,'First team'),b=sel(1,'Second team'),x=sc('First team goals'),y=sc('Second team goals'),ok=mk('button',null,'Add result');f.append(a,x,y,b,ok);f.onsubmit=v=>{v.preventDefault();if(a.value==b.value)return say2('Pick two different teams.');s.G[gi].R.push([+a.value,+b.value,+x.value||0,+y.value||0]);x.value=y.value='';say2('');results(gi);changed();x.focus()};
 e.append(f,mk('ul','glog'));if(kind(s)==='table'){for(const field of e.querySelectorAll('.nj,.nsg,.np'))field.readOnly=true}return e}
/* ---- settings of a group stage */
function form(s,isNew){const fmt=kind(s),f=mk('form','gform'),d=s||{name:'',title:'GROUP STAGE',lang:'pt',n:4,m:4,q:2,x:0,win:3,draw:1,secs:15,theme:'banner'};
 const w=(l,e,c)=>{const b=mk('div',c),t=mk('label',null,l);e.id='gf'+f.children.length;t.htmlFor=e.id;b.append(t,e);f.append(b);return e},tx=(v,m)=>{const i=mk('input');i.value=v;i.maxLength=m;return i},nu=(v,a,b)=>{const i=mk('input');i.type='number';i.min=a;i.max=b;i.value=v;return i},se=(o,v)=>{const q=mk('select');for(const[k,t]of o)q.append(new Option(t,k));q.value=v;if(!q.value)q.selectedIndex=0;return q};
 const nm=w('Name',tx(d.name,40),'w2');nm.placeholder='PCS S4 euros';const ti=w('Title on the picture',tx(d.title,40)),n=w('How many groups',nu(d.n,1,16)),m=fmt==='ko'?w('Starting round',se(sizes.map(n=>[n,roundName(n)+' · '+n+' teams']),d.m)):w(fmt==='table'?'Teams':'Teams in each group',nu(d.m,2,fmt==='table'?32:12)),q=w(fmt==='table'?'Qualifying places':'Go through from each group',nu(d.q,0,32)),x=w('Best next-placed teams that also go through',nu(d.x,0,16)),wi=w('Points for a win',nu(d.win,1,9)),dr=w('Points for a draw',nu(d.draw,0,9)),la=w('Words on the picture',se([['pt','Português: J, SG, Pts'],['en','English: P, GD, Pts']],d.lang)),th=w('Look',se([['banner','Match the banner that’s on'],...Art.groupPics().reverse(),...Art.themes()],d.theme)),sc=w('Seconds on stream',nu(d.secs,5,280));
 if(fmt!=='groups')for(const e of fmt==='ko'?[n,q,x,wi,dr,la]:[n,x,la])e.parentElement.remove();
 const lg=w('League',se([['PCS','PCS'],['EMF','EMF']],s?league(s):cur()?league(cur()):'PCS'));lg.id='gfLeague';lg.parentElement.firstChild.htmlFor=lg.id;
 const a=mk('div','aa'),go=mk('button','go',isNew?'Make the groups':'Save settings');a.append(go,btn('Cancel',()=>{openForm='';render()}));
 if(!isNew){const del=btn('Delete standings',()=>{if(!del.dataset.sure){del.dataset.sure=1;del.textContent='Press again to delete';setTimeout(()=>{delete del.dataset.sure;del.textContent='Delete standings'},3000);return}for(const g of s.G)for(const t of g.T)drop(t);S.groups=S.groups.filter(g=>g!=s);S.gsel=(S.groups.find(a=>league(a)===league(s))||S.groups[0])?.id||'';S.gview='all';openForm='';save();render()});a.append(del)}
 f.append(a);f.onsubmit=e=>{e.preventDefault();if(!nm.value.trim())return nm.focus();const o=s||{id:ID(),G:[]};Object.assign(o,{league:lg.value,name:nm.value.trim(),title:ti.value.trim(),lang:la.value,n:cl(n.value,1,16,4),m:cl(m.value,2,fmt==="groups"?12:32,4),win:cl(wi.value,1,9,3),draw:cl(dr.value,0,9,1),secs:cl(sc.value,5,280,15),theme:th.value});o.q=cl(q.value,0,o.m,2);o.x=o.q<o.m?cl(x.value,0,o.n,0):0;fill(o);
  if(isNew){S.groups.push(o);S.gsel=o.id;S.gview='all';note='Now press Pick teams in each group.'}else note='Saved.';if(kind(o)==='ko'||S.gview!='all'&&+S.gview>=o.n)S.gview='all';openForm='';save();render()};return f}
/* ---- the pictures behind the tables: the same list and editor as banners, replays and boards */
let mode='';
function pictures(now){mode='pics';const r=$('#gr'),top=mk('div','gset'),box=mk('div');box.id='gp';const back=btn('Back to Standings',()=>{if(Art.dirty('group')&&!back.dataset.sure){back.dataset.sure=1;back.textContent='Lose changes?';setTimeout(()=>{delete back.dataset.sure;back.textContent='Back to Standings'},3000);return}Art.stop('group');mode='';render()});const n=mk('b',null,`Picture for “${cur().name}”`);n.style.fontSize='22px';top.append(back,n);box.style.marginTop='16px';r.replaceChildren(top,box);
 if(now){const id=using(),a=Art.groupPic(id)||{id,ready:1,theme:id,n:(Art.themes().find(t=>t[0]==id)||[0,'New picture'])[1]};Art.edit('group',a)}else Art.open('group')}
const using=()=>{const s=cur();if(!s)return'original';return Art.groupPic(s.theme)?s.theme:picOf(s.theme).theme};
const usePic=id=>{const s=cur();if(!s)return;s.theme=id;fresh()},fresh=()=>{save();if(window.gLive&&cur()&&window.gLive==key(cur()))put(true)};
let openForm='';
function render(){const r=$('#gr'),s=cur();if(s&&(kind(s)==='table'||kind(s)==='ko'&&(!sizes.includes(+S.gview)||+S.gview>s.m)))S.gview='all';r.replaceChildren();nav(r,s);const top=mk('div','gset');for(const g of sets().filter(a=>s&&league(a)===league(s)&&kind(a)===kind(s))){const b=btn(g.name,()=>{S.gsel=g.id;S.gview='all';openForm='';note='';save();render()});b.setAttribute('aria-pressed',g==s);top.append(b)}if(kind(s)==='groups')top.append(btn('New groups',()=>{openForm='new';render();$('#gf0').focus()},'go'));if(s&&!openForm)sizeControls(s,top);r.append(top);
 if(openForm=='new'||!s){r.append(form(null,true));const st=mk('p','ast',note);st.setAttribute('role','status');r.append(st);return}
 fill(s);if(openForm=='set')r.append(form(s));const st=mk('p','ast',note);st.setAttribute('role','status');r.append(st);note='';
 const v=mk('div','gv');v.setAttribute('role','group');v.setAttribute('aria-label','Standings view');if(kind(s)!=='table')for(const[k,t]of kind(s)==='ko'?[['all','Full bracket'],...sizes.filter(n=>n<=s.m).reverse().map(n=>[String(n),roundName(n)])]:[['all','All groups'],...Array.from({length:s.n},(_,i)=>[String(i),gname(s,i)])]){const b=btn(t,()=>{S.gview=k;save();[...v.children].forEach(x=>x.setAttribute('aria-pressed',x==b));sel();liveBtn();paint()});b.setAttribute('aria-pressed',String(S.gview)==k);v.append(b)}
 const box=mk('div','gtop'),c=mk('canvas');c.id='gcv';c.width=1920;c.height=1080;c.setAttribute('role','img');c.setAttribute('aria-label','Standings preview');const side=mk('div'),ac=mk('div','gs2'),lv=btn('',()=>window.gLive==key(cur())?off():put(),'go');lv.id='glive';
 ac.append(lv,btn('Save picture',async()=>{const n=document.createElement('canvas');await Groups.paint(n,view(s),true);n.toBlob(b=>{const a=mk('a');a.href=URL.createObjectURL(b);a.download=`${s.name} ${kind(s)==='ko'&&S.gview!=='all'?roundName(+S.gview):kind(s)!=='groups'?formats[kind(s)]:S.gview=='all'?'all groups':gname(s,+S.gview)}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)},'image/png')}),btn('Edit picture',()=>pictures(1)),btn('All pictures',()=>pictures()),btn('Settings',()=>{openForm=openForm=='set'?'':'set';render()}));
 side.append(v,ac,mk('p',null,kind(s)==='table'?'Add results below to rank teams by points, goal difference and goals scored. Use the team count above to resize the table.':kind(s)==='ko'?'Pick teams in match order. Scores advance winners automatically. For a draw, choose the winner on penalties. For two legs, enter both scores beside each team. The total appears in brackets.':'Pick one group or all of them, then show it. Press another one while it’s on stream and it changes over smoothly.'));side.lastChild.style.marginTop='14px';if(kind(s)!=='ko')side.append(colourEditor(s));box.append(c,side);r.append(box);
 if(kind(s)==='ko'){r.append(bracketEditor(s));liveBtn();paint();return}
 const cs=mk('div','gcards');if(kind(s)==='table')cs.style.gridTemplateColumns='minmax(0,820px)';for(let i=0;i<s.n;i++)cs.append(card(s,i));r.append(cs);for(let i=0;i<s.n;i++)results(i);sel();marks();liveBtn();paint()}
function sel(){const s=cur();document.querySelectorAll('#gr .gc').forEach(e=>e.classList.toggle('on',S.gview==e.dataset.c));}
/* ---- picking clubs and countries in the Teams tab */
function pick(gi,i){const s=cur();fill(s);if(i==null){i=s.G[gi].T.slice(0,s.m).findIndex(t=>!t.n);if(i<0)i=0}P.grp={id:s.id,gi,i};$('#t3').click();scrollTo(0,0)}
function slots(e){const s=sets().find(x=>x.id==P.grp.id),{gi}=P.grp;if(!s){P.grp=null;return slotsUI()}const h=mk('div','gh'),full=s.G[gi].T.slice(0,s.m).every(t=>t.n);h.append(mk('b',null,`${s.name}: teams for ${gname(s,gi)}`));
 if(gi+1<s.n){const b=btn(`Next: ${gname(s,gi+1)}`,()=>{P.grp.gi++;const k=s.G[P.grp.gi].T.slice(0,s.m).findIndex(t=>!t.n);P.grp.i=k<0?0:k;slotsUI();tiles()},full?'go':'');h.append(b)}h.append(btn('Back to Standings',()=>$('#t7').click(),full&&gi+1==s.n?'go':''));
 const l=mk('div','gs');s.G[gi].T.slice(0,s.m).forEach((t,i)=>{const d=mk('div','slot'+(P.grp.i==i?' on':'')),c=mk('button','cr'),m=mk('div'),n=mk('input');c.setAttribute('aria-label',`Choose team ${i+1}`);const u=t.flag?Groups.flagUrl(t.flag):t.img;if(u)c.append(Object.assign(new Image,{src:u,alt:''}));else c.textContent='+';n.value=t.n;n.maxLength=26;n.placeholder='Click a team below';n.setAttribute('aria-label',`Team ${i+1} name`);n.oninput=()=>{t.n=n.value;const k=flagOf(n.value);if(k&&!t.img||!n.value.trim()){t.flag=k;if(!n.value.trim())t.img='';const u=t.flag?Groups.flagUrl(t.flag):t.img;c.replaceChildren(u?Object.assign(new Image,{src:u,alt:''}):'+')}save()};m.append(n);d.append(c,m);d.onclick=v=>{if(v.target==n||P.grp.i==i)return;P.grp.i=i;slotsUI()};l.append(d)});e.replaceChildren(h,l)}
const tiles=()=>{const s=sets().find(x=>x.id==P.grp.id),h=new Set(s.G[P.grp.gi].T.slice(0,s.m).map(t=>t.t));document.querySelectorAll('#tg .tt').forEach(b=>b.setAttribute('aria-pressed',h.has(b.dataset.t)))};
const drop=t=>{const m=(t.img||'').match(/crests\/(my-g\w+)\.png/);if(m)api('/crest?name='+m[1],{method:'POST',body:''}).catch(()=>{})};
async function take(a){const s=sets().find(x=>x.id==P.grp.id),T=s.G[P.grp.gi].T,t=T[P.grp.i];drop(t);const v=t.v=ID();Object.assign(t,{n:a.n,t:a.t,flag:a.l=='National team'?flagOf(a.n):'',img:''});const k=T.slice(0,s.m).findIndex(x=>!x.n);if(k>=0)P.grp.i=k;save();slotsUI();tiles();
 if(t.flag)return;try{const src=await Teams.forStream(a);if(!src)throw 0;const im=await Kit.im(src),c=document.createElement('canvas'),z=Math.min(1,300/Math.max(im.naturalWidth,im.naturalHeight));c.width=Math.round(im.naturalWidth*z);c.height=Math.round(im.naturalHeight*z);const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,0,0,c.width,c.height);const id='my-g'+v;await api('/crest?name='+id,{method:'POST',body:await new Promise(r=>c.toBlob(r,'image/png')),ms:15000});if(t.v!=v){api('/crest?name='+id,{method:'POST',body:''}).catch(()=>{});return}t.img=`crests/${id}.png`;save();if(P.grp)slotsUI();else if(!$('#gr').hidden)render()}catch{$('#tn').textContent=`The crest for ${a.n} didn’t load. The name is in the group.`}}
async function open(){const r=$('#gr');try{const s=await api('/status');if(!(s.v>1)){r.replaceChildren(mk('p',null,'Close OBS and open it again to finish the update.'));return}}catch{r.replaceChildren(mk('p',null,'Can’t reach OBS. Is it open?'));return}if(mode=='pics'&&$('#gp')&&cur())return Art.open('group');mode='';render()}
return{open,slots,take,view,tables,picOf,using,usePic,fresh,auto:()=>!!cur()&&cur().theme=='banner',setName:()=>(cur()||{}).name||'',busy:id=>sets().some(s=>s.theme==id),picture:id=>Groups.paint(document.createElement('canvas'),view(cur(),'all',id),true),ghost:(th,look,u)=>Groups.words({...view(cur(),'all'),theme:look?'own':th||'original',look:look||Art.lookOf(th),logo:'',own:{bg:'',pics:[],cn:false,ti:u.ti,li:u.li}})}})();
