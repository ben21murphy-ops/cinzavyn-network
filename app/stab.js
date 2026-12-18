/* the small scoreboard: its clock, showing it, and where it sits on the stream */
window.ScoreTab=(()=>{
const X={on:false,x:60,y:54,z:.66,run:false,base:0,t0:0,down:false,extra:0,secondsPerMinute:60},st=()=>{const d=S.sbd=S.sbd||{};for(const k in X)if(d[k]===undefined)d[k]=X[k];return d}; // always the same object, so a change is never lost
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},btn=(t,f,c)=>{const b=el('button',c,t);b.type='button';b.onclick=f;return b};
// base is in game seconds. Keep the real-time anchor in sync with score.html.
const secs=(now=Date.now())=>{const d=st(),e=d.run?Math.max(0,now-d.t0)/1000*60/d.secondsPerMinute:0;return d.down?Math.max(0,d.base-e):d.base+e};
const speed=d=>Number((60/d.secondsPerMinute).toPrecision(4))+'×';
const text=()=>{const s=st().down?Math.ceil(secs()-.001):Math.floor(secs()+.001);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
const read=t=>{t=t.trim();const m=/^(\d{1,3})(?:[:.](\d{1,2}))?$/.exec(t);return m&&+(m[2]||0)<60?+m[1]*60+ +(m[2]||0):null};
function dismissals(side){
 const unique=new Set();
 for(const e of S.log||[])if(e.type==='red'&&e.team===side)unique.add(e.player||e.name||e);
 return unique.size;
}
function fit(d){
 const z=d.z;
 d.x=Math.max(0,Math.min(Math.floor(1920-1000*z),Math.round(d.x)));
 d.y=Math.max(Math.ceil(38*z),Math.min(Math.floor(1080-(d.extra?140:88)*z),Math.round(d.y)));
 return d;
}
const data=on=>{const d=fit(st()),sb=S.sb||{},t=T=>({s:brief(T).short,c:T.color});return{on:on??d.on,x:d.x,y:d.y,z:d.z,extra:d.extra,src:sb.src||'boards/s-original.png',ink:sb.ink||'#FFFFFF',kink:sb.kink||'#10131A',sink:sb.sink||'#FFFFFF',sbg:sb.sbg||'#06123A',...sb.pcs?{pcs:1}:{},home:t(S.home),away:t(S.away),score:S.score,reds:[dismissals('home'),dismissals('away')],ck:{run:d.run,base:d.base,t0:d.t0,down:d.down,secondsPerMinute:d.secondsPerMinute}}};
let last='',old=false,why='';
async function send(force){const j=JSON.stringify(data());look();if(!force&&j==last)return;last=j;try{const r=await api('/score',{method:'POST',body:j});why=r.why||'';old=false}catch{last='';try{old=((await api('/status')).v||0)<3}catch{}}bar()}
// the clock is changed from where it is now, so nothing jumps
const set=f=>{const d=st(),now=Date.now();d.base=secs(now);d.t0=now;f(d);send();save();bar()};
const toggle=()=>{const d=st();d.on=!d.on;send();save();bar()},run=()=>set(d=>{if(!d.run&&d.down&&d.base<=0)return;d.run=!d.run}),pause=()=>{if(st().run)set(d=>d.run=false)},reset=()=>set(d=>{d.run=false;d.base=d.down?d.len||0:0;d.extra=0});
const shows=()=>{const d=st(),b=btn(d.on?'Hide scoreboard':'Show scoreboard',toggle,d.on?'':'go');b.setAttribute('aria-pressed',d.on);b.disabled=old;return b};
let out=null,typed='';
function bar(){const r=document.getElementById('sbc');if(r){const d=st(),f=document.activeElement&&r.contains(document.activeElement)&&document.activeElement.tagName=='INPUT'&&document.activeElement.type=='text';if(!f){const at=r.contains(document.activeElement)?[...r.children].indexOf(document.activeElement):-1;r.replaceChildren();out=el('output',null,text());out.setAttribute('aria-label','Match clock');
  const i=el('input');i.type='text';i.placeholder='45:00';i.value=typed;i.id='sbt';i.maxLength=6;i.autocomplete='off';i.setAttribute('aria-label','Time to set');const go=()=>{const v=read(i.value);if(v==null){i.setAttribute('aria-invalid','true');return}i.blur();typed='';i.value='';set(q=>{q.base=v;if(q.down)q.len=v})};i.oninput=()=>{typed=i.value;i.removeAttribute('aria-invalid')};i.onkeydown=e=>{if(e.key=='Enter')go()};
  const a=el('select');a.id='sbx';for(let n=0;n<16;n++){const o=el('option',null,n?'+'+n:'None');o.value=n;a.append(o)}a.value=d.extra;a.onchange=()=>{st().extra=+a.value;send();save()};const al=el('label','sp','Added time');al.htmlFor='sbx';
  const c=el('label','chk sp'),ci=el('input');ci.type='checkbox';ci.checked=d.down;ci.onchange=()=>set(q=>{q.down=ci.checked;q.run=false;if(q.down)q.len=q.base});c.append(ci,'Count down');
  const go1=btn(d.run?'Pause clock':'Start clock',run,d.run?'':'go');
  const m=btn('−1 sec',()=>set(q=>q.base=Math.max(0,q.base-1))),p=btn('+1 sec',()=>set(q=>q.base++));
  r.append(shows(),out,go1,m,p,i,btn('Set time',go),btn('Back to 00:00',()=>{set(q=>{q.run=false;q.base=0;q.extra=0})}),al,a,c);
  if(d.secondsPerMinute!==60)r.append(el('span','sb-rate',speed(d)+' speed'));
  if(at>=0&&r.children[at])r.children[at].focus({preventScroll:true});if(old||why)r.append(el('p',null,old?'Close OBS and open it again to get the scoreboard.':why))}}
 const h=document.getElementById('sbs');if(h)h.replaceChildren(shows())}
setInterval(()=>{const d=st();if(!d.run)return;
 if(out&&out.isConnected){const t=text();if(out.textContent!=t)out.textContent=t}
 if(d.down&&secs()<=0||Date.now()-d.t0>108e5*Math.max(1,d.secondsPerMinute/60))set(q=>{q.run=false;if(!q.down)q.base=0})
},33);
let fr=null;function look(){if(fr&&fr.isConnected&&fr.contentWindow)fr.contentWindow.postMessage({cz:data(true)},location.origin)}
function clockSettings(){
 const section=el('div','sb-clock'),row=el('div','sb-options'),input=el('input');
 const label=el('label',null,'Real seconds per game minute'),info=el('output','sb-rate');
 input.type='number';input.id='sb-minute';input.min='0.1';input.step='any';input.inputMode='decimal';
 label.htmlFor=input.id;info.id='sb-duration';input.setAttribute('aria-describedby',info.id);
 const presets=[5,10,15,30,60];
 const choices=presets.map(n=>btn(n===60?'60s · Real time':n+'s',()=>apply(n)));
 function draw(){
   const d=st(),n=d.secondsPerMinute,half=Math.round(45*n*10);
   input.value=n;
   choices.forEach((b,i)=>b.setAttribute('aria-pressed',n===presets[i]));
   const duration=[half>=600?Math.floor(half/600)+'m':'',half%600?(half%600)/10+'s':''].filter(Boolean).join(' ');
   info.textContent=speed(d)+' speed · A 45-minute half takes '+duration+' in real time.';
 }
 function apply(n){
   if(!Number.isFinite(n)||n<0.1){
     draw();info.textContent='Enter at least 0.1 seconds. Still using '+st().secondsPerMinute+' seconds per game minute.';return;
   }
   if(n!==st().secondsPerMinute)set(d=>d.secondsPerMinute=n);
   draw();
 }
 input.onchange=()=>apply(input.valueAsNumber);
 input.onkeydown=e=>{if(e.key==='Enter')input.blur();if(e.key==='Escape'){draw();input.blur()}};
 row.append(label,input,...choices);section.append(el('h3',null,'Clock speed'),row,info);
 draw();return section;
}
// a small 16:9 picture of the stream: drag the scoreboard where it should be
function place(){const r=el('div','plc'),v=el('div','plv'),side=el('div');fr=el('iframe');fr.src='/score.html#look';fr.title='Where the scoreboard is on the stream';fr.tabIndex=-1;fr.onload=look;const cover=el('i');v.append(fr,cover);const f0=fr;
 new ResizeObserver(()=>f0.style.transform=`scale(${v.clientWidth/1920})`).observe(v);
 const s=el('input'),sl=el('label','sb-size','Size'),pct=el('output'),pos=el('p','sb-pos');
 s.type='range';s.min=35;s.max=120;s.id='sbz';sl.htmlFor=s.id;s.value=Math.round(st().z*100);sl.append(pct);s.style.width='100%';
 cover.tabIndex=0;cover.setAttribute('role','application');
 cover.setAttribute('aria-label','Move scoreboard. Drag or use the arrow keys. Hold Shift for larger steps.');
 function moved(end){
   const d=fit(st());
   Object.assign(cover.style,{left:d.x/19.2+'%',top:d.y/10.8+'%',width:1000*d.z/19.2+'%',height:88*d.z/10.8+'%'});
   pos.textContent='Left '+d.x+' px   ·   Top '+d.y+' px';
   pct.textContent=Math.round(d.z*100)+'%';
   if(end){send();save()}else look();
 }
 let drag=null;
 const point=e=>{const r=v.getBoundingClientRect();return [(e.clientX-r.left)*1920/r.width,(e.clientY-r.top)*1080/r.height]};
 v.onpointerdown=e=>{
   if(e.button!==0||drag)return;
   e.preventDefault();cover.focus({preventScroll:true});
   const d=st(),[x,y]=point(e);
   const hit=x>=d.x-15&&x<=d.x+1000*d.z+15&&y>=d.y-15&&y<=d.y+88*d.z+15;
   drag={id:e.pointerId,dx:hit?x-d.x:500*d.z,dy:hit?y-d.y:44*d.z};
   v.setPointerCapture(e.pointerId);v.onpointermove(e);
 };
 v.onpointermove=e=>{
   if(drag?.id!==e.pointerId)return;
   const d=st(),[x,y]=point(e);
   d.x=x-drag.dx;d.y=y-drag.dy;moved(false);
 };
 v.onpointerup=v.onpointercancel=v.onlostpointercapture=e=>{if(drag&&drag.id===e.pointerId){drag=null;moved(true)}};
 cover.onkeydown=e=>{
   const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
   if(!dir)return;
   e.preventDefault();const d=st(),amount=e.shiftKey?10:1;
   d.x+=dir[0]*amount;d.y+=dir[1]*amount;moved(true);
 };
 s.oninput=()=>{const d=st();d.z=s.value/100;moved(false)};s.onchange=()=>moved(true);
 const b=el('div','aa');b.id='sbs';b.append(shows());
 side.append(el('h3',null,'Position and size'),b,el('p',null,'Drag the scoreboard or click anywhere on the pitch. Release to update OBS. Use the arrow keys for fine adjustments.'),sl,s,pos);
 side.append(clockSettings());
 r.append(v,side);moved(false);return r}
return{send,bar,place,pause,reset}})();
