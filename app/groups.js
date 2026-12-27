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
// The dashboard uses the same bounds for its clickable tables as OBS uses to draw them.
function statBox(i,solo){
 return solo?{x:242,y:163,w:1436,h:815}:{x:70+(i%3)*600,y:158+Math.floor(i/3)*425,w:580,h:399};
}
function statGrid(v,st,images,add,pieces){
 const center={a:'center'},accent=st.hi;
 v.g.forEach((table,i)=>{
   const {x,y,w}=statBox(i,false),cards=table.n==='total';
   const part=(k,top,h,data,draw)=>{
     add(k?'row':'head',x,top,w,h,draw);
     const key='stat-'+table.n+'-'+(k?data.id:'header');
     Object.assign(pieces[pieces.length-1],{g:i,solo:false,k,key,data:JSON.stringify(data)});
   };
   part(0,y,54,table.label,ctx=>{
     ctx.fillStyle=st.head;ctx.fillRect(0,0,w,54);
     text(ctx,table.label.toUpperCase(),18,27,39,st.hf,{c:accent,track:st.track,max:cards?334:445});
     if(cards){
       for(const [px,colour] of [[393,'#ffcf32'],[451,'#f43142']]){
         ctx.fillStyle=colour;ctx.beginPath();ctx.roundRect(px-10,12,21,30,3);ctx.fill();
       }
     }
     text(ctx, cards?'ALL':'TOP 5',530,27,29,st.nf,{...center,c:st.dim,max:84});
   });
   table.rows.slice(0,5).forEach((r,j)=>{
     part(j+1,y+58+69*j,65,r,ctx=>{
       const lead=r.pos===1&&r.n;
       ctx.fillStyle=st.row;ctx.fillRect(0,0,w,65);
       if(lead){ctx.fillStyle=accent;ctx.fillRect(0,0,6,65)}
       text(ctx,String(r.pos),30,32,32,st.nf,{...center,c:lead?accent:st.dim});
       ctx.save();ctx.translate(87,32.5);ctx.scale(.445,.445);
       statPortrait(ctx,r,images.get(r),lead?accent:'#ffffff90',st);
       ctx.restore();
       if(r.n)text(ctx,r.n,130,32,35,st.rf,{max:cards?227:340,c:st.ink});
       else{ctx.fillStyle='#ffffff22';ctx.fillRect(130,30,130,4)}
       if(cards&&r.n){
         text(ctx,String(r.yellow),393,32,30,st.nf,{...center,max:50,c:st.ink});
         text(ctx,String(r.red),451,32,30,st.nf,{...center,max:50,c:st.ink});
       }
       ctx.fillStyle='#ffffff33';ctx.fillRect(488,11,2,43);
       text(ctx,r.n?String(r.value):'-',530,32,39,st.nf,{...center,c:r.n?accent:st.dim,max:72});
     });
   });
 });
}
function statPortrait(x,r,photo,ring,st){
 x.beginPath();x.arc(0,0,57,0,Math.PI*2);
 x.fillStyle=photo?'#eaf0fa':'#ffffff20';x.fill();
 x.strokeStyle=ring;x.lineWidth=5;x.stroke();x.clip();
 if(photo){x.imageSmoothingQuality='high';x.drawImage(photo,-57,-57,114,114)}
 else if(r.n)text(x,r.n.slice(0,2).toUpperCase(),0,0,48,st.rf,{a:'center'});
 else{
   x.fillStyle='#ffffff55';x.beginPath();x.arc(0,-12,21,0,Math.PI*2);x.fill();
   x.beginPath();x.arc(0,60,42,0,Math.PI*2);x.fill();
 }
}
// Keep the Groups branding and its independent animated pieces for the top five.
function statRows(v,st,images,add,pieces){
 if(v.stat==='all')return statGrid(v,st,images,add,pieces);
 const rows=v.g[0].rows,{x:left,w:width,y:top}=statBox(0,true),h=139,step=149;
 const part=(id,y,height,k,key,data,draw)=>{
   add(id,left,y,width,height,draw);
   Object.assign(pieces[pieces.length-1],{g:0,solo:true,k,key,data});
 };
 const centre={a:'center'},accent=st.hi;
 part('head',top,70,0,'stats-head',v.phase||v.stat,x=>{
   x.fillStyle=st.head;x.fillRect(0,0,width,70);
   text(x,v.phase||'TOP 5',40,35,42,st.hf,{c:accent,track:st.track});
   text(x,v.playerLabel||'PLAYER',326,35,36,st.hf,{c:st.dim,track:st.track});
   text(x,'TOTAL',width-128,35,36,st.hf,{...centre,c:st.dim,track:st.track});
 });
 rows.slice(0,5).forEach((r,k)=>{
  part('row',top+80+k*step,h,k+1,'stat-'+r.id,JSON.stringify(r),x=>{
   const mid=h/2,leader=r.pos===1&&r.n,photo=images.get(r);
   x.fillStyle=st.row;x.fillRect(0,0,width,h);
   if(leader){
     const wash=x.createLinearGradient(0,0,560,0);
     wash.addColorStop(0,accent);wash.addColorStop(1,st.row);
     x.fillStyle=wash;x.globalAlpha=.17;x.fillRect(0,0,560,h);x.globalAlpha=1;
     x.fillStyle=accent;x.fillRect(0,0,10,h);
   }
   text(x,String(r.pos),85,mid,66,st.nf,{...centre,c:leader?accent:st.dim});
   x.save();x.translate(225,mid);
   statPortrait(x,r,photo,leader?accent:'#ffffff90',st);
   x.restore();
   if(r.n)text(x,r.n,326,mid,63,st.rf,{max:834,c:st.ink});
   else{x.fillStyle='#ffffff22';x.fillRect(326,mid-3,225,6)}
   x.fillStyle='#ffffff32';x.fillRect(width-254,26,2,h-52);
   text(x,r.n?String(r.value):'–',width-128,mid,79,st.nf,{...centre,c:r.n?accent:st.dim,max:216});
  });
 });
}

function bandKey(v,st,add,P){
 if(!v.bands?.length)return;
 const count=v.bands.length,lines=Math.ceil(count/5),cols=Math.ceil(count/lines),width=1640/cols,h=78/lines;
 add('legend',70,994,1640,78,x=>{
   v.bands.forEach((b,i)=>{
     const a=(i%cols)*width,y=Math.floor(i/cols)*h,size=Math.min(32,h*.68);
     x.fillStyle=st.head;x.fillRect(a,y+1,width-6,h-2);
     x.fillStyle=b.colour;x.fillRect(a+10,y+(h-size)/2,size,size);
     const rank=n=>String(n)+(v.ordinalKey?'⁰':'');
     const span=b.from===b.to?rank(b.from):rank(b.from)+'–'+rank(b.to);
     const name=v.ordinalKey?(span+' '+b.label.trim()).trim():b.label.trim()?b.label+' ('+span+')':span;
     text(x,name,a+size+22,y+h/2,Math.min(32,h*.72),st.nf,{c:st.ink,max:width-size-40})
   })
 });
 P[P.length-1].data=JSON.stringify([v.ordinalKey,v.bands])
}
function scoreText(r){
 return (r.score===''?'–':r.score)+(r.aggregate==null?'':' ('+r.aggregate+')')
}

function standings(v,st,im,add,P){
 const piece=(key,g,k,x,y,w,h,data,draw)=>{
   add(k?'row':'head',x,y,w,h,draw);
   Object.assign(P[P.length-1],{key,g,k,solo:false,data:JSON.stringify(data)})
 };
 const rect=(x,c,w,h)=>{x.fillStyle=c;x.fillRect(0,0,w,h)};
 const label=(x,t,a,y,size,font,c,max,align='left')=>text(x,String(t),a,y,size,font,{c,max,a:align});
 const team=(x,r,a,y,h,w,c)=>{
   const sz=h*.76;
   if(im.get(r))badge(x,im.get(r),r.flag,a,y-sz/2,sz);
   label(x,(r.n||'TBD').toUpperCase(),a+sz+12,y,Math.min(44,h*.61),st.rf,r.n?c:st.dim,w-sz-12)
 };
 if(v.format==='table'){
   const rows=v.g[0].rows,split=rows.length>16,count=split?Math.ceil(rows.length/2):rows.length,w=split?876:1640,h=Math.min(92,Math.floor(766/count)),top=158+(766-h*count)/2;
   const left=i=>split?70+904*Math.floor(i/count):140;
   function cells(x,values,fs,header){
     values.forEach((val,i)=>label(x,val,split?406+i*61:680+i*118,header?32:(h-3)/2,fs,st.nf,i===7?st.hi:header?st.dim:st.ink,split?56:108,'center'))
   }
   for(let i=0;i<rows.length;i+=count)piece('table-head'+i,0,0,left(i),top,w,64,v.title,x=>{
     rect(x,st.head,w,64);label(x,'TEAM',100,32,36,st.hf,st.hi,460);
     cells(x,['P','W','D','L','GF','GA','GD','PTS'],split?25:34,true)
   });
   rows.forEach((r,i)=>piece('table-'+r.id,Math.floor(i/3),i+1,left(i),top+66+h*(i%count),w,h-3,r,x=>{
     rect(x,st.row,w,h-3);if(r.colour)rect(x,r.colour,16,h-3);else if(r.q)rect(x,GREEN,8,h-3);
     const y=(h-3)/2,fs=Math.min(split?28:44,h*.59);
     label(x,i+1,48,y,fs,st.nf,st.dim,64,'center');team(x,r,split?76:100,y,split?Math.min(h-4,48):h-4,split?295:500,st.ink);
     if(r.n)cells(x,[r.j,r.w,r.d,r.l,r.gf,r.ga,r.sg>0?'+'+r.sg:r.sg,r.p],fs,false)
   }));return
 }
  if(v.focus){
   const {n,rows}=v.g[0],matches=rows.length/2,cols=matches>=16?4:matches>=4?2:1,lines=matches/cols;
   const width=Math.min(1080,Math.floor((1780-24*(cols-1))/cols)),left=960-(cols*width+24*(cols-1))/2;
   const h=Math.min(108,Math.floor((732/lines-18)/2)),gap=18,step=2*h+gap,top=238+(732-lines*step)/2;
   piece('round-title',0,0,left,158,1920-2*left,66,n,x=>{
     rect(x,st.head,1920-2*left,66);label(x,n.toUpperCase(),960-left,33,40,st.hf,st.hi,900,'center')
   });
   for(let j=0;j<matches;j++){
     const pair=rows.slice(j*2,j*2+2);
     piece('game-'+rows.length+'-'+j,j%lines,j+1,left+Math.floor(j/lines)*(width+24),top+(j%lines)*step,width,2*h+2,pair,x=>{
       pair.forEach((r,b)=>{
         x.save();x.translate(0,b*(h+2));rect(x,st.row,width,h);
         if(r.won)rect(x,GREEN,8,h);
         team(x,r,18,h/2,h,width-(r.aggregate==null?110:185),r.won?st.hi:st.ink);
         label(x,scoreText(r),width-(r.aggregate==null?44:82),h/2,Math.min(56,h*.62),st.nf,r.won?st.hi:st.dim,r.aggregate==null?70:150,'center');x.restore()
       })
     })
   }
   return
 }

 const cols=v.g.length,gap=52,w=Math.min(620,Math.floor((1780-gap*(cols-1))/cols)),left=960-(cols*w+(cols-1)*gap)/2;
 v.g.forEach(({n,rows},i)=>{
   const a=left+i*(w+gap),slot=754/(rows.length/2),h=Math.min(76,Math.floor((slot-(rows.length===32?5:12))/2));
   piece('round-'+i,i,0,a,160,w,62,n,x=>{
     rect(x,st.head,w,62);label(x,n.toUpperCase(),w/2,31,34,st.hf,st.hi,w-24,'center')
   });
   for(let j=0;j<rows.length;j+=2){
     const pair=rows.slice(j,j+2),cy=234+slot*(j/2+.5),ext=i?gap:0;
     piece('match-'+i+'-'+j,i,j+1,a-ext,cy-h,w+ext,2*h+2,pair,x=>{
       x.translate(ext,0);
       pair.forEach((r,b)=>{
         x.save();x.translate(0,b*(h+2));rect(x,st.row,w,h);
         if(r.won)rect(x,GREEN,7,h);
         team(x,r,16,h/2,h,w-(r.aggregate==null?86:137),r.won?st.hi:st.ink);
         label(x,scoreText(r),w-(r.aggregate==null?34:60),h/2,h*.65,st.nf,r.won?st.hi:st.dim,r.aggregate==null?54:106,'center');x.restore()
       })
     });
     if(i)piece('link-'+i+'-'+j,i,j+1,a-gap,cy-slot/4-3,gap,slot/2+6,slot,x=>{
       x.lineWidth=4;x.strokeStyle=st.ink;x.beginPath();x.moveTo(0,3);x.lineTo(gap/2,3);x.lineTo(gap/2,slot/2+3);x.lineTo(0,slot/2+3);x.moveTo(gap/2,slot/4+3);x.lineTo(gap,slot/4+3);x.stroke()
     })
   }
 })
}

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
 bandKey(v,st,add,P);
 if(v.format){standings(v,st,im,add,P);return P}
 if(v.stat){
   const items=(v.artwork||[]).filter(a=>/^boards\/stat-[a-f0-9]{32}\.png$/.test(a.src));
   const pictures=await Promise.all(items.map(a=>pic(a.src)));
   function drawImages(back){
     items.forEach((a,i)=>{
       if(!pictures[i]||!!a.back!==back)return;
       add('flat',a.x,a.y,a.w,a.h,x=>{x.globalAlpha=a.o;x.imageSmoothingQuality='high';x.drawImage(pictures[i],0,0,a.w,a.h)});
       P[P.length-1].foreground=!back;
     })
   }
   drawImages(true);statRows(v,st,im,add,P);drawImages(false);return P
 }
 const m=Math.max(...v.g.map(g=>g.rows.length)),cols=one?1:n<=2?2:n==4?2:n<=6?3:n<=8?4:n==9?3:n<=16?4:5,lines=Math.ceil(n/cols),gx=20,gy=one?0:26,X0=70,Y0=158,AH=824;
 const cw=one?1320:Math.min(860,(1780-(cols-1)*gx)/cols),ch=Math.min((AH-(lines-1)*gy)/lines,one?AH:m*112+64),gap=Math.min(5,ch/m*.06),hh=one?88:Math.min(58,ch*.15),rh=Math.min((ch-hh)/m,one?170:112)-gap,ah=hh+m*(rh+gap),top=Y0+(AH-(lines*ah+(lines-1)*gy))/2;
 v.g.forEach((g,gi)=>{const li=Math.floor(gi/cols),inl=Math.min(cols,n-li*cols),cx=960-(inl*cw+(inl-1)*gx)/2+(gi%cols)*(cw+gx),cy=top+li*(ah+gy);
  const u=Math.min(one?rh/96:rh/84,cw/(one?1000:580)),nw=[62*u,78*u,78*u],pad=(one?30:18)*u,right=cw-pad-4*u,xs=[right-nw[1]-nw[2]-nw[0]/2,right-nw[2]-nw[1]/2,right-nw[2]/2];
  const head=x=>{x.fillStyle=st.head;x.fillRect(0,0,cw,hh);if(st.line){x.fillStyle=st.line;x.fillRect(0,hh-4,cw,4)}const mid=(hh-(st.line?4:0))/2;text(x,(W.g+' '+g.n).toUpperCase(),pad,mid,Math.min(hh*.74,54*Math.max(u,.8)),st.hf,{c:st.hi,max:xs[0]-nw[0]/2-pad-10,track:st.track});W.c.forEach((t,i)=>text(x,t,xs[i],mid,Math.min(hh*.6,36*u),st.nf,{c:st.dim,a:'center'}))};
  const row=(x,r,k)=>{const y=k*0;x.fillStyle=st.row;x.globalAlpha=st.line?.93:1;x.fillRect(0,y,cw,rh);x.globalAlpha=1;if(r.colour){x.fillStyle=r.colour;x.fillRect(0,y,Math.max(6,14*u),rh)}else if(r.q){x.fillStyle=GREEN;x.fillRect(0,y,Math.max(6,9*u),rh)}
   const mid=rh/2,fs=Math.min(rh*.78,66*u),p0=pad+(one?22:15)*u;text(x,String(r.pos),p0+4*u,mid,34*u,st.nf,{c:st.dim,a:'center'});const fx=p0+(one?38:27)*u;badge(x,im.get(r),r.flag,fx,mid-fs/2,fs);const nx=im.get(r)?fx+fs+16*u:fx+4*u;
   if(r.n)text(x,r.n.toUpperCase(),nx,mid,43*u,st.rf,{c:st.ink,max:xs[0]-nw[0]/2-nx-6*u});
   if(r.n)[r.j,r.sg,r.p].forEach((t,i)=>text(x,String(t),xs[i],mid,(i==2?42:38)*u,st.nf,{c:i==2?st.hi:st.ink,a:'center',max:nw[i]-4*u}))};
  // every row is a piece of its own, so a team can move past another one; g says which group it is in, key which team it is
  add('head',cx,cy,cw,hh,head);Object.assign(P[P.length-1],{g:gi,solo:one,k:0,key:'h'+g.n,data:g.n});g.rows.forEach((r,k)=>{add('row',cx,cy+hh+gap+k*(rh+gap),cw,rh,x=>row(x,r,k));Object.assign(P[P.length-1],{g:gi,solo:one,k:k+1,key:g.n+'-'+(r.id??r.n),data:JSON.stringify(r)})})});
 if(v.g.some(g=>g.rows.some(r=>r.q)))add('legend',70,1006,700,44,x=>{x.fillStyle=GREEN;x.beginPath();x.roundRect(0,6,32,32,4);x.fill();text(x,W.q,46,22,34,st.nf,{c:C&&dk(C.li)?C.li:'#fff',max:640})});
 return P}
async function paint(c,v,cn,parts){const P=parts||await make(v);c.width=1920;c.height=1080;const x=c.getContext('2d');for(const p of P){x.save();x.translate(p.x,p.y);p.paint(x);x.restore()}const q=v.own?v.own.cn:null;if(cn&&q!==false){const i=await pic(`banners/cn-${q&&q.v||'dark'}.png`);if(i){const h=72,w=h*i.naturalWidth/i.naturalHeight;if(q){x.save();x.globalAlpha=q.o;x.translate(q.x,q.y);x.rotate(q.r);x.imageSmoothingQuality='high';x.drawImage(i,-q.w/2,-q.h/2,q.w,q.h);x.restore()}else x.drawImage(i,1850-w,992,w,h)}}return c}
// only the title and the tables, to show in the editor
async function words(v){const c=document.createElement('canvas');c.width=1920;c.height=1080;const x=c.getContext('2d');for(const p of await make(v))if(/^(title|head|row|legend)$/.test(p.id)){x.save();x.translate(p.x,p.y);p.paint(x);x.restore()}return c}
// Same row transitions in the scaled dashboard preview and in the 1920 x 1080 OBS source.
function statSwap(old,parts,add){
 const prior=new Map(old.map(c=>[c.it.key,c])),next=[];
 const motion=old.length&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const rise='cubic-bezier(.25,.76,.23,1)',settle='cubic-bezier(.38,0,.18,1)';
 const vanish=c=>{
   c.dead=1;c.style.zIndex='0';
   if(!motion)return c.remove();
   c.animate([{opacity:1},{opacity:0,transform:'translateX(-5%) scale(.95)'}],
     {duration:290,easing:'ease-out',fill:'forwards'}).finished.then(()=>c.remove(),()=>c.remove());
 };
 for(const i of parts){
   const prev=prior.get(i.key);prior.delete(i.key);
   if(prev&&prev.it.data===i.data&&prev.it.y===i.y){next.push(prev);continue}
   // A late headshot should update an already moving tile without restarting the race.
   if(prev&&prev.it.y===i.y&&i.id==='row'){
     const a=JSON.parse(prev.it.data),b=JSON.parse(i.data);
     if(a.img!==b.img&&a.value===b.value&&a.pos===b.pos&&a.n===b.n&&a.red===b.red&&a.yellow===b.yellow){
       const x=prev.getContext('2d');x.save();i.paint(x);x.restore();prev.it=i;next.push(prev);continue;
     }
   }
   const c=add(i);next.push(c);
   if(!motion||i.id!=='row'){prev?.remove();continue}
   const delta=prev?prev.it.y-i.y:0;
   const up=delta>0||!prev;
   const glow='0 7px 16px #0009, inset 0 0 0 2px #fff8';
   let frames,ms;
   if(!prev){
     ms=710;
     frames=[{transform:'translateX(7%) scale(.96)',opacity:0,clipPath:'inset(0 95% 0 0)'},
       {offset:.58,transform:'translateX(-.6%) scale(1.018)',opacity:1,clipPath:'inset(0)',filter:'brightness(1.4)',boxShadow:glow},
       {transform:'none',opacity:1,clipPath:'inset(0)',filter:'brightness(1)',boxShadow:'none'}];
   }else if(delta){
     const y=100*delta/i.h;
     ms=840;
     frames=[{transform:'translateY('+y+'%)',filter:'brightness(1)',boxShadow:'none'},
       {offset:.32,transform:'translateY('+(y*.76)+'%) scale('+(up?1.032:.975)+')',filter:up?'brightness(1.32)':'brightness(.75)',boxShadow:up?glow:'none'},
       {offset:.82,transform:'translateY('+(up?-3:2)+'%) scale('+(up?1.008:1)+')',filter:up?'brightness(1.18)':'brightness(.96)'},
       {transform:'none',filter:'brightness(1)',boxShadow:'none'}];
   }else{
     ms=380;frames=[{filter:'brightness(1.28)'},{filter:'brightness(1)'}];
   }
   prev?.remove();
   c.style.zIndex=up?'4':'1';
   const done=()=>{c.style.zIndex=''};
   c.animate(frames,{duration:ms,easing:up?rise:settle}).finished.then(done,done);
 }
 prior.forEach(vanish);
 return next;
}
return{make,paint,words,fonts,WORDS,flagUrl,pic,statBox,statSwap}})();
