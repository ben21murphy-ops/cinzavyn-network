/* the small scoreboard: its clock, showing it, and where it sits on the stream */
window.ScoreTab=(()=>{
const X={on:false,x:60,y:54,z:.66,run:false,base:0,t0:0,down:false,extra:0},st=()=>{const d=S.sbd=S.sbd||{};for(const k in X)if(d[k]===undefined)d[k]=X[k];return d}; // always the same object, so a change is never lost
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},btn=(t,f,c)=>{const b=el('button',c,t);b.type='button';b.onclick=f;return b};
const secs=()=>{const d=st(),e=d.run?(Date.now()-d.t0)/1000:0;return d.down?Math.max(0,d.base-e):d.base+e};
const text=()=>{const s=st().down?Math.ceil(secs()-.001):Math.floor(secs()+.001);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
const read=t=>{t=t.trim();const m=/^(\d{1,3})(?:[:.](\d{1,2}))?$/.exec(t);return m&&+(m[2]||0)<60?+m[1]*60+ +(m[2]||0):null};
const data=on=>{const d=st(),sb=S.sb||{},t=T=>({s:brief(T).short,c:T.color});return{on:on??d.on,x:d.x,y:d.y,z:d.z,extra:d.extra,src:sb.src||'boards/s-original.png',ink:sb.ink||'#FFFFFF',kink:sb.kink||'#10131A',sink:sb.sink||'#FFFFFF',sbg:sb.sbg||'#06123A',...sb.pcs?{pcs:1}:{},home:t(S.home),away:t(S.away),score:S.score,ck:{run:d.run,base:d.base,t0:d.t0,down:d.down}}};
let last='',old=false,why='';
async function send(force){const j=JSON.stringify(data());look();if(!force&&j==last)return;last=j;try{const r=await api('/score',{method:'POST',body:j});why=r.why||'';old=false}catch{last='';try{old=((await api('/status')).v||0)<3}catch{}}bar()}
// the clock is changed from where it is now, so nothing jumps
const set=f=>{const d=st(),n=secs();d.base=n;d.t0=Date.now();f(d);send();save();bar()};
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
  if(at>=0&&r.children[at])r.children[at].focus({preventScroll:true});if(old||why)r.append(el('p',null,old?'Close OBS and open it again to get the scoreboard.':why))}}
 const h=document.getElementById('sbs');if(h)h.replaceChildren(shows())}
setInterval(()=>{if(out&&out.isConnected){const t=text();if(out.textContent!=t)out.textContent=t}const d=st();if(d.run&&(d.down&&secs()<=0||Date.now()-d.t0>108e5))set(q=>{q.run=false;if(!q.down)q.base=0})},200);
let fr=null;function look(){if(fr&&fr.isConnected&&fr.contentWindow)fr.contentWindow.postMessage({cz:data(true)},location.origin)}
// a small 16:9 picture of the stream: drag the scoreboard where it should be
function place(){const r=el('div','plc'),v=el('div','plv'),side=el('div');fr=el('iframe');fr.src='/score.html#look';fr.title='Where the scoreboard is on the stream';fr.tabIndex=-1;fr.onload=look;const cover=el('i');v.append(fr,cover);const f0=fr;
 new ResizeObserver(()=>f0.style.transform=`scale(${v.clientWidth/1920})`).observe(v);
 const fit=d=>{d.x=Math.round(Math.max(0,Math.min(1920-1000*d.z,d.x)));d.y=Math.round(Math.max(0,Math.min(1080-88*d.z,d.y)))},moved=end=>{look();if(end){send();save()}};let g=null;
 v.onpointerdown=e=>{e.preventDefault();v.setPointerCapture(e.pointerId);const d=st();g={x:e.clientX,y:e.clientY,a:d.x,b:d.y}};v.onpointermove=e=>{if(!g)return;const d=st(),k=1920/v.clientWidth;d.x=g.a+(e.clientX-g.x)*k;d.y=g.b+(e.clientY-g.y)*k;if(Math.abs(d.x+500*d.z-960)<14)d.x=960-500*d.z;fit(d);moved()};v.onpointerup=v.onpointercancel=()=>{if(g){g=null;moved(1)}};
 const s=el('input'),sl=el('label',null,'Size');s.type='range';s.min=35;s.max=120;s.id='sbz';sl.htmlFor='sbz';s.value=st().z*100;s.oninput=()=>{const d=st();d.z=s.value/100;fit(d);moved()};s.onchange=()=>moved(1);s.style.width='100%';
 const to=(t,f)=>btn(t,()=>{const d=st();f(d);fit(d);moved(1)}),a=el('div','aa');a.append(to('Top left',d=>{d.x=60;d.y=54}),to('Top middle',d=>{d.x=960-500*d.z;d.y=54}),to('Top right',d=>{d.x=1860-1000*d.z;d.y=54}));
 const b=el('div','aa');b.id='sbs';b.append(shows());side.append(el('h3',null,'Where it goes'),b,el('p',null,'Drag the scoreboard on the picture to move it. The clock and the score are on the Match tab.'),sl,s,a);r.append(v,side);return r}
return{send,bar,place,pause,reset}})();
