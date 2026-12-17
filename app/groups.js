/* Draws the group tables. The website uses it for the picture you see there, and show.html uses it on stream, so both always look the same. */
window.Groups=(()=>{
const FONTS=[['PM','fonts/pm-700.woff2'],['PA','fonts/pa-700.woff2']];let fr=null;
const fonts=()=>fr=fr||Promise.all([...FONTS.map(([n,u])=>{const f=new FontFace(n,`url(${new URL(u,document.baseURI)})`,{weight:'700'});document.fonts.add(f);return f.load().catch(()=>{})}),...[600,700,800].map(w=>document.fonts.load(w+' 20px BC').catch(()=>{}))]);
const WORDS={pt:{g:'Grupo',c:['J','SG','Pts'],q:'Classificados'},en:{g:'Group',c:['P','GD','Pts'],q:'Going through'}};
const pics=new Map,pic=u=>{if(!pics.has(u)){const p=new Promise((r,j)=>{const i=new Image;i.onload=()=>r(i);i.onerror=()=>{pics.delete(u);r(null)};i.src=u});pics.set(u,p)}return pics.get(u)};
const flagUrl=k=>window.FLAGS&&FLAGS[k]?'data:image/svg+xml,'+encodeURIComponent(FLAGS[k][1].replace(/<svg(?![^>]*\swidth=)/,'<svg width="640" height="480"')):'';
const GREEN='#25E06C';
/* what each look is made of */
function style(v){const L=v.look;if(v.theme=='pcseuro')return{bg:'banners/groups-pcseuro.png',head:'#151515',row:'#151515',line:'',hi:'#FF6000',ink:'#FFFFFF',dim:'#FFB27A',hf:'700 {}px PA',rf:'700 {}px PM',nf:'700 {}px PM',track:-.045,left:'banners/pcs-lockup.png',right:'banners/pcs-badge.png',title:['#FFFFFF','#FFC48F']};
 return{bg:L?L.full||'banners/groups-original.png':'banners/groups-original.png',shade:L?L.deep:'',head:L?L.deep:'#06123A',row:L?mid(L.base,L.b,.5):'#122B6C',line:L?L.line[0]:'#12B57C',hi:L?light(L.line[0],L.line[1]):'#FFFFFF',ink:'#FFFFFF',dim:'rgba(255,255,255,.72)',hf:'800 {}px BC',rf:'700 {}px BC',nf:'700 {}px BC',track:.02,left:v.logo||'',right:'',title:['#FFFFFF','#FFFFFF']}}
const mid=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.substr(i,2),16)*(1-t)+parseInt(b.substr(i,2),16)*t).toString(16).padStart(2,'0')).join('');
const lum=c=>{const v=[1,3,5].map(i=>parseInt(c.substr(i,2),16));return .3*v[0]+.59*v[1]+.11*v[2]};
const light=(a,b)=>lum(a)>110?a:b&&lum(b)>110?b:'#FFFFFF';
const F=(f,s)=>f.replace('{}',Math.round(s*10)/10);
function text(x,t,px,py,s,font,o={}){ // draws t, smaller if it doesn't fit; returns the width used
 x.font=F(font,s);x.letterSpacing=(o.track||0)*s+'px';let w=x.measureText(t).width;if(o.max&&w>o.max){s=Math.max(8,s*o.max/w);x.font=F(font,s);x.letterSpacing=(o.track||0)*s+'px';w=x.measureText(t).width}
 x.fillStyle=o.c||'#fff';x.textAlign=o.a||'left';x.textBaseline='alphabetic';const m=x.measureText('H');x.fillText(t,px,py+m.actualBoundingBoxAscent/2);x.letterSpacing='0px';return w}
function corner(x,a,b,w,h,r,q){x.beginPath();x.roundRect(a,b,w,h,[r,q,r,q])}
/* a flag in the league's leaf shape, or a club's crest */
function badge(x,i,flag,a,b,s){if(!i)return;x.imageSmoothingQuality='high';if(!flag){const z=Math.min(s/i.naturalWidth,s/i.naturalHeight),w=i.naturalWidth*z,h=i.naturalHeight*z;x.drawImage(i,a+(s-w)/2,b+(s-h)/2,w,h);return}
 const k=Math.max(1.5,s*.035);corner(x,a,b,s,s,s*.3,s*.08);x.fillStyle='#FFF3D6';x.fill();x.save();corner(x,a+k,b+k,s-2*k,s-2*k,s*.27,s*.05);x.clip();const iw=i.naturalWidth,ih=i.naturalHeight,m=Math.min(iw,ih),wide=flag=='pt'?.02:.5;x.drawImage(i,(iw-m)*wide,(ih-m)/2,m,m,a+k,b+k,s-2*k,s-2*k);x.restore()}
/* v: {title,theme,look,logo,lang,legend,g:[{n,rows:[{pos,n,flag,img,j,sg,p,q}]}]} -> the pieces of the picture, so each one can move on its own */
async function make(v){
 await fonts();const C=v.own,dk=c=>c&&c!='#FFFFFF',st=C?{...style(v),bg:C.bg,shade:'',left:'',right:'',...dk(C.ti)?{title:[C.ti,C.ti]}:{}}:style(v),W=WORDS[v.lang]||WORDS.pt,n=v.g.length,one=n==1,P=[];
 const bgp=st.bg&&await pic(st.bg),lp=st.left&&await pic(st.left),rp=st.right&&await pic(st.right),im=new Map;
 await Promise.all(v.g.flatMap(g=>g.rows).map(async r=>{const u=r.flag?flagUrl(r.flag):r.img;if(u)im.set(r,await pic(u))}));
 const add=(id,x,y,w,h,paint)=>P.push({id,x:Math.round(x),y:Math.round(y),w:Math.ceil(w),h:Math.ceil(h),paint});
 add('bg',0,0,1920,1080,x=>{x.fillStyle=st.row;x.fillRect(0,0,1920,1080);if(bgp){x.imageSmoothingQuality='high';x.drawImage(bgp,0,0,1920,1080)}if(st.shade){x.globalAlpha=.4;x.fillStyle=st.shade;x.fillRect(0,0,1920,1080);x.globalAlpha=1}});
 // pictures the user put on it: each one is a piece too, so it comes on and goes off like the logos
 if(C)(await Promise.all(C.pics.map(q=>pic(q.src)))).forEach((i,n)=>{if(!i)return;const q=C.pics[n],c=Math.abs(Math.cos(q.r)),s=Math.abs(Math.sin(q.r)),w=q.w*c+q.h*s+2,h=q.w*s+q.h*c+2;add(q.y<160?q.x<700?'left':q.x>1220?'right':'up':q.y>980?'down':'flat',q.x-w/2,q.y-h/2,w,h,x=>{x.translate(w/2,h/2);x.rotate(q.r);x.globalAlpha=q.o;x.imageSmoothingQuality='high';x.drawImage(i,-q.w/2,-q.h/2,q.w,q.h);x.globalAlpha=1})});
 const tw=C?1060:1920-2*(lp||rp?430:80);
 add('title',960-tw/2,22,tw,116,x=>{const g=x.createLinearGradient(0,30,0,90);g.addColorStop(.3,st.title[0]);g.addColorStop(1,st.title[1]);text(x,v.title,tw/2,58,84,st.hf,{c:g,a:'center',max:tw,track:st.track})});
 if(lp){const h=Math.min(104,330*lp.naturalHeight/lp.naturalWidth),w=h*lp.naturalWidth/lp.naturalHeight;add('left',70,80-h/2,w,h,x=>{x.imageSmoothingQuality='high';x.drawImage(lp,0,0,w,h)})}
 if(rp){const h=112,w=h*rp.naturalWidth/rp.naturalHeight;add('right',1850-w,24,w,h,x=>{x.imageSmoothingQuality='high';x.drawImage(rp,0,0,w,h)})}
 const m=Math.max(...v.g.map(g=>g.rows.length)),cols=one?1:n<=2?2:n==4?2:n<=6?3:n<=8?4:n==9?3:n<=12?4:5,lines=Math.ceil(n/cols),gx=20,gy=one?0:26,X0=70,Y0=158,AH=824;
 const cw=one?1320:Math.min(860,(1780-(cols-1)*gx)/cols),ch=Math.min((AH-(lines-1)*gy)/lines,one?AH:m*112+64),gap=Math.min(5,ch/m*.06),hh=one?88:Math.min(58,ch*.15),rh=Math.min((ch-hh)/m,one?170:112)-gap,ah=hh+m*(rh+gap),top=Y0+(AH-(lines*ah+(lines-1)*gy))/2;
 v.g.forEach((g,gi)=>{const li=Math.floor(gi/cols),inl=Math.min(cols,n-li*cols),cx=960-(inl*cw+(inl-1)*gx)/2+(gi%cols)*(cw+gx),cy=top+li*(ah+gy);
  const u=Math.min(one?rh/96:rh/84,cw/(one?1000:580)),nw=[62*u,78*u,78*u],pad=(one?30:18)*u,right=cw-pad-4*u,xs=[right-nw[1]-nw[2]-nw[0]/2,right-nw[2]-nw[1]/2,right-nw[2]/2];
  const head=x=>{x.fillStyle=st.head;x.fillRect(0,0,cw,hh);if(st.line){x.fillStyle=st.line;x.fillRect(0,hh-4,cw,4)}const mid=(hh-(st.line?4:0))/2;text(x,(W.g+' '+g.n).toUpperCase(),pad,mid,Math.min(hh*.74,54*Math.max(u,.8)),st.hf,{c:st.hi,max:xs[0]-nw[0]/2-pad-10,track:st.track});W.c.forEach((t,i)=>text(x,t,xs[i],mid,Math.min(hh*.6,36*u),st.nf,{c:st.dim,a:'center'}))};
  const row=(x,r,k)=>{const y=k*0;x.fillStyle=st.row;x.globalAlpha=st.line?.93:1;x.fillRect(0,y,cw,rh);x.globalAlpha=1;if(r.q){x.fillStyle=GREEN;x.fillRect(0,y,Math.max(6,9*u),rh)}
   const mid=rh/2,fs=Math.min(rh*.78,66*u),p0=pad+(one?22:15)*u;text(x,String(r.pos),p0+4*u,mid,34*u,st.nf,{c:st.dim,a:'center'});const fx=p0+(one?38:27)*u;badge(x,im.get(r),r.flag,fx,mid-fs/2,fs);const nx=im.get(r)?fx+fs+16*u:fx+4*u;
   if(r.n)text(x,r.n.toUpperCase(),nx,mid,43*u,st.rf,{c:st.ink,max:xs[0]-nw[0]/2-nx-6*u});
   if(r.n)[r.j,r.sg,r.p].forEach((t,i)=>text(x,String(t),xs[i],mid,(i==2?42:38)*u,st.nf,{c:i==2?st.hi:st.ink,a:'center',max:nw[i]-4*u}))};
  // every row is a piece of its own, so a team can move past another one; g says which group it is in, key which team it is
  add('head',cx,cy,cw,hh,head);Object.assign(P[P.length-1],{g:gi,solo:one,k:0,key:'h'+g.n,data:g.n});g.rows.forEach((r,k)=>{add('row',cx,cy+hh+gap+k*(rh+gap),cw,rh,x=>row(x,r,k));Object.assign(P[P.length-1],{g:gi,solo:one,k:k+1,key:g.n+'-'+(r.id??r.n),data:JSON.stringify(r)})})});
 if(v.g.some(g=>g.rows.some(r=>r.q)))add('legend',70,1006,700,44,x=>{x.fillStyle=GREEN;x.beginPath();x.roundRect(0,6,32,32,4);x.fill();text(x,W.q,46,22,34,st.nf,{c:C&&dk(C.li)?C.li:'#fff',max:640})});
 return P}
async function paint(c,v,cn){const P=await make(v);c.width=1920;c.height=1080;const x=c.getContext('2d');for(const p of P){x.save();x.translate(p.x,p.y);p.paint(x);x.restore()}const q=v.own?v.own.cn:null;if(cn&&q!==false){const i=await pic(`banners/cn-${q&&q.v||'dark'}.png`);if(i){const h=72,w=h*i.naturalWidth/i.naturalHeight;if(q){x.save();x.globalAlpha=q.o;x.translate(q.x,q.y);x.rotate(q.r);x.imageSmoothingQuality='high';x.drawImage(i,-q.w/2,-q.h/2,q.w,q.h);x.restore()}else x.drawImage(i,1850-w,992,w,h)}}return c}
// only the title and the tables, to show in the editor
async function words(v){const c=document.createElement('canvas');c.width=1920;c.height=1080;const x=c.getContext('2d');for(const p of await make(v))if(/^(title|head|row|legend)$/.test(p.id)){x.save();x.translate(p.x,p.y);p.paint(x);x.restore()}return c}
return{make,paint,words,fonts,WORDS,flagUrl,pic}})();
