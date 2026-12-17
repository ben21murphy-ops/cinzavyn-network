/* Draws a clean, front-on Roblox player: their own head on a classic body, wearing a kit. */
window.Kit=(()=>{
const im=u=>new Promise((k,j)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>k(i);i.onerror=()=>j(Error('picture'));i.src=u});
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
/* Roblox's shop pictures always use the same camera, so these corners (on a 700px picture) fit every shirt and pair of pants */
const Q=q=>q.map(([x,y])=>[160+x/1.9531,190+y/1.9531]);
const QUAD={torso:Q([[168,60],[519,90],[497,455],[190,380]]),armR:Q([[23,47],[155,56],[183,378],[64,349]]),armL:Q([[537,92],[757,113],[694,507],[512,464]]),
 legR:Q([[196,402],[330,433],[332,684],[213,641]]),legL:Q([[343,436],[494,472],[482,740],[344,690]])};
function hom(q){const[[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=q,dx1=x1-x2,dx2=x3-x2,sx=x0-x1+x2-x3,dy1=y1-y2,dy2=y3-y2,sy=y0-y1+y2-y3,d=dx1*dy2-dx2*dy1,g=(sx*dy2-dx2*sy)/d,h=(dx1*sy-sx*dy1)/d;
 return(u,v)=>{const w=g*u+h*v+1;return[((x1-x0+g*x1)*u+(x3-x0+h*x3)*v+x0)/w,((y1-y0+g*y1)*u+(y3-y0+h*y3)*v+y0)/w]}}
const data=i=>{const c=cv(i.naturalWidth||i.width,i.naturalHeight||i.height),x=c.getContext('2d');x.drawImage(i,0,0);return x.getImageData(0,0,c.width,c.height)};
const GAIN=1.38;
function flat(D,quad,w,h,cover){ // flatten one side; rows that are bare mannequin become see-through
 const f=hom(quad),s=D.width/700,c=cv(w,h),x=c.getContext('2d'),o=x.createImageData(w,h);
 for(let j=0;j<h;j++){let n=0;for(let i=0;i<w;i++){const[X,Y]=f(.015+.97*(i+.5)/w,.012+.976*(j+.5)/h),a=X*s-.5,b=Y*s-.5,ix=Math.floor(a),iy=Math.floor(b),fx=a-ix,fy=b-iy,p=(j*w+i)*4;
  for(let k=0;k<3;k++){const g=(xx,yy)=>D.data[(yy*D.width+xx)*4+k];o.data[p+k]=(g(ix,iy)*(1-fx)+g(ix+1,iy)*fx)*(1-fy)+(g(ix,iy+1)*(1-fx)+g(ix+1,iy+1)*fx)*fy}
  o.data[p+3]=255;if(Math.abs(o.data[p]-172)<7&&Math.abs(o.data[p+1]-173)<7&&Math.abs(o.data[p+2]-168)<8)n++;
  for(let k=0;k<3;k++)o.data[p+k]=Math.min(255,o.data[p+k]*GAIN)}
  if(cover&&n/w>.8)for(let i=0;i<w;i++)o.data[(j*w+i)*4+3]=0}
 x.putImageData(o,0,0);return c}
const shirt=i=>{const D=data(i);return{torso:flat(D,QUAD.torso,224,224),armR:flat(D,QUAD.armR,112,224,1),armL:flat(D,QUAD.armL,112,224,1)}};
const pants=i=>{const D=data(i);return{legR:flat(D,QUAD.legR,112,224,1),legL:flat(D,QUAD.legL,112,224,1)}};
const light=c=>{const v=[1,3,5].map(i=>parseInt(c.substr(i,2),16));return .3*v[0]+.59*v[1]+.11*v[2]>150};
/* a plain kit in the team's colours */
function plain(main,shorts,badge){
 const trim=light(main)?'#16203F':'#FFFFFF',t=cv(224,224),x=t.getContext('2d');x.fillStyle=main;x.fillRect(0,0,224,224);
 x.fillStyle=trim;x.globalAlpha=.1;x.fillRect(0,0,20,224);x.fillRect(204,0,20,224);x.globalAlpha=1;
 x.lineWidth=9;x.strokeStyle=trim;x.beginPath();x.moveTo(70,-4);x.lineTo(112,44);x.lineTo(154,-4);x.stroke();
 if(badge){const s=44,k=Math.min(s/badge.naturalWidth,s/badge.naturalHeight);x.imageSmoothingQuality='high';x.drawImage(badge,166-badge.naturalWidth*k/2,70-badge.naturalHeight*k/2,badge.naturalWidth*k,badge.naturalHeight*k)}
 const arm=()=>{const a=cv(112,224),y=a.getContext('2d');y.fillStyle=main;y.fillRect(0,0,112,96);y.fillStyle=trim;y.fillRect(0,84,112,12);return a};
 const leg=()=>{const a=cv(112,224),y=a.getContext('2d');y.fillStyle=shorts;y.fillRect(0,0,112,92);y.fillStyle=main;y.fillRect(0,82,112,10);y.fillRect(0,122,112,84);y.fillStyle=trim;y.fillRect(0,130,112,7);y.fillRect(0,142,112,7);y.fillStyle='#14161C';y.fillRect(0,204,112,20);return a};
 return{torso:t,armR:arm(),armL:arm(),legR:leg(),legL:leg()}}
function head(i){ // cut the head, hat and hair off the shoulders
 const D=data(i),W=D.width,H=D.height,A=(x,y)=>D.data[(y*W+x)*4+3],wd=[];
 for(let y=0;y<H;y++){let a=W,b=-1;for(let x=0;x<W;x++)if(A(x,y)>128){if(x<a)a=x;b=x}wd.push([a,b,Math.max(0,b-a+1)])}
 let top=0;while(top<H&&wd[top][2]<3)top++;
 if(top>H*.9||(wd[4][2]>W*.97&&wd[H>>1][2]>W*.97))return null; // empty, or a "no picture" tile
 let ys=Math.round(H*.64),best=0;for(let y=Math.round(H*.45);y<H-12;y++){const j=wd[y+6][2]-wd[y-6][2];if(j>best){best=j;ys=y}}
 if(best<W*.06)ys=Math.round(H*.74);
 ys=Math.max(9,ys-5);
 let nk=ys;for(let y=ys;y>=Math.max(top,ys-Math.round(H*.06));y--)if(wd[y][2]<wd[nk][2])nk=y; // narrowest row: under the chin, above the shoulders
 const[a,b]=wd[nk];if(b<a)return null;
 const c=cv(W,H),x=c.getContext('2d'),max=Math.round(H*.085),dep=new Float32Array(W);
 for(let X=a;X<=b;X++){let m=[0,0,0],n=0;for(let y=ys-8;y<=ys;y++){const p=(y*W+X)*4;if(D.data[p+3]>128){n++;for(let k=0;k<3;k++)m[k]+=D.data[p+k]}}if(!n)continue;m=m.map(v=>v/n);
  let y=ys;while(y<ys+max&&y<H-1){const p=((y+1)*W+X)*4,d=Math.abs(D.data[p]-m[0])+Math.abs(D.data[p+1]-m[1])+Math.abs(D.data[p+2]-m[2]);if(D.data[p+3]<128||d>54)break;for(let k=0;k<3;k++)m[k]=m[k]*.8+D.data[p+k]*.2;y++}dep[X]=y-ys}
 const hit=dep.slice(a,b+1).filter(v=>v>=max-1).length/(b-a+1),mid=(a+b)/2,half=(b-a)/2||1,curve=X=>Math.max(0,1-((X-mid)/half)**2)*H*.03,sm=new Float32Array(W);
 for(let X=a;X<=b;X++){const L=[];for(let k=-9;k<=9;k++)L.push(dep[Math.min(b,Math.max(a,X+k))]);L.sort((p,q)=>p-q);sm[X]=hit>.25?curve(X):Math.min(L[9],curve(X)*2.4)}
 for(let y=nk;y<ys;y++)for(let X=0;X<W;X++)if(X<a||X>b)D.data[(y*W+X)*4+3]=0;
 for(let y=ys;y<H;y++)for(let X=0;X<W;X++){const p=(y*W+X)*4+3;if(X<a||X>b){D.data[p]=0;continue}const lim=ys+sm[X];D.data[p]=y<=lim?D.data[p]:y<lim+1?D.data[p]*(lim+1-y):0}
 x.putImageData(D,0,0);
 const ws=wd.slice(Math.max(top,ys-Math.round(H*.16)),Math.max(top+1,ys-Math.round(H*.03))).map(r=>r[2]).sort((p,q)=>p-q);
 return{c,ys,mid,face:ws[ws.length>>1]||W*.4,top}}
const U=112;
function block(x,X,Y,w,h,skin,tex){x.save();x.beginPath();x.roundRect(X,Y,w,h,9);x.clip();x.fillStyle=skin;x.fillRect(X,Y,w,h);if(tex)x.drawImage(tex,X,Y,w,h);
 let g=x.createLinearGradient(X,0,X+w,0);g.addColorStop(0,'rgba(255,255,255,.16)');g.addColorStop(.06,'rgba(255,255,255,0)');g.addColorStop(.9,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.3)');x.fillStyle=g;x.fillRect(X,Y,w,h);
 g=x.createLinearGradient(0,Y,0,Y+h);g.addColorStop(0,'rgba(255,255,255,.2)');g.addColorStop(.035,'rgba(255,255,255,.02)');g.addColorStop(.7,'rgba(0,0,0,0)');g.addColorStop(.965,'rgba(0,0,0,.14)');g.addColorStop(1,'rgba(0,0,0,.34)');x.fillStyle=g;x.fillRect(X,Y,w,h);x.restore()}
function player(hd,tex,skin){const W=640,H=900,c=cv(W,H),x=c.getContext('2d'),cx=W/2,Y=H-8-U*4;x.imageSmoothingQuality='high';
 block(x,cx-U,Y+2*U,U,2*U,skin.rightLeg,tex.legR);block(x,cx,Y+2*U,U,2*U,skin.leftLeg,tex.legL);block(x,cx-2*U,Y,U,2*U,skin.rightArm,tex.armR);block(x,cx+U,Y,U,2*U,skin.leftArm,tex.armL);block(x,cx-U,Y,2*U,2*U,skin.torso,tex.torso);
 if(hd){const k=Math.min(2*U*.74/hd.face,(Y-4)/(hd.ys-hd.top));x.save();x.shadowColor='rgba(0,0,0,.35)';x.shadowBlur=8;x.shadowOffsetY=3;x.drawImage(hd.c,cx-hd.mid*k,Y+3-hd.ys*k,hd.c.width*k,hd.c.height*k);x.restore()}
 else{block(x,cx-70,Y-124,140,126,skin.head);x.fillStyle='#15171C';x.fillRect(cx-28,Y-84,12,26);x.fillRect(cx+16,Y-84,12,26)}
 return c}
/* ---- posed player: filmed from the waist up, with the real head on top ----
   A pose is either a shape made in Blender (poses.js has the body in that pose) or
   angles for the standard body: each arm [forward, inward, roll], then how far the body turns */
const POSES={stand:['Standing'],cross:['Arms folded'],point:['Pointing at the camera'],chest:['Hand over chest, other behind'],behind:['Arms behind back'],lookup:['Arms by side, looking up'],muscle:['Pointing at his muscle'],armup:['Arm in the air, side on'],armsout:['Arms out wide'],lean:['Arms out, leaning forward'],boxing:['Guard up, boxing'],gk:['Goalkeeper, hands forward']};
const SHAPES=window.SHAPES||{},unpack=(t,A)=>new A(Uint8Array.from(atob(t),c=>c.charCodeAt(0)).buffer);
// turns the flat head picture: the middle of the face sticks out, so it moves further than the edges do
function turned(g,[fx,fy,roll]){const p=g.attributes.position,X0=3.2*(800/1024-.5),c=Math.cos(-roll),s=Math.sin(-roll),cx=Math.sqrt(1-fx*fx),cy=Math.sqrt(1-fy*fy);fy*=1.6;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i)+X0,X=x/.85,Y=(y-.72)/1.05,d=.5*Math.max(0,1-X*X)*Math.max(0,1-Y*Y),a=x*cx+d*fx,b=y*cy+d*fy;p.setXY(i,a*c-b*s,a*s+b*c-X0)}return g}
function shape(t,d){if(d.geo)return d.geo;const g=new t.BufferGeometry,p=Float32Array.from(unpack(d.p,Int16Array),v=>v/8000);
 g.setAttribute('position',new t.BufferAttribute(p,3));g.setAttribute('normal',new t.BufferAttribute(unpack(d.n,Int8Array),3,true));g.setAttribute('uv',new t.BufferAttribute(unpack(d.u,Uint16Array),2,true));
 g.setIndex(new t.BufferAttribute(unpack(d.i,Uint16Array),1));d.g.forEach(([a,n],i)=>g.addGroup(a,n,i));return d.geo=g}
// the picture: from just above the shorts to just over the hat, shot from chest height
const PW=1600,PH=1000,LOW=-.9,HIGH=2.92,FOV=30,CAMY=.45,DIST=(HIGH-LOW)/2/Math.tan(FOV*Math.PI/360)+.5;
let gl=null,old=[];
function stage(){if(gl)return gl;const t=window.THREE3,r=new t.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});r.setPixelRatio(1);r.setSize(PW*1.5,PH*1.5,false);r.setClearColor(0,0);r.shadowMap.enabled=true;r.shadowMap.type=2;
 const s=new t.Scene,c=new t.PerspectiveCamera(FOV,PW/PH,1,50);c.position.set(0,CAMY,DIST);c.updateProjectionMatrix();
 c.projectionMatrix.elements[9]=c.projectionMatrix.elements[5]*((HIGH+LOW)/2-CAMY)/(DIST-.5); // slide the lens up, so nothing leans
 s.add(new t.HemisphereLight(0xffffff,0x9aa4c4,2.05));const k=new t.DirectionalLight(0xffffff,1.95);k.position.set(-3.2,5.5,8);k.castShadow=true;k.shadow.mapSize.set(2048,2048);k.shadow.normalBias=.03;k.shadow.radius=7;Object.assign(k.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:1,far:25});s.add(k);
 const e=new t.DirectionalLight(0xbcd0ff,.9);e.position.set(6,2,-2);s.add(e);
 return gl={t,r,s,c}}
function skinned(tex,skin,w,h,glove,side){const c=cv(w,h),x=c.getContext('2d');x.fillStyle=skin;x.fillRect(0,0,w,h);if(tex)x.drawImage(tex,0,0,w,h);
 if(glove){x.fillStyle='#F4F6FA';x.fillRect(0,h*.62,w,h);x.fillStyle='#15171C';x.fillRect(0,h*.6,w,h*.07);if(!side){x.fillStyle='#AEB7C8';for(const i of[1,2,3]){x.beginPath();x.roundRect(w*i/4-4,h*.8,8,h,4);x.fill()}}}return c}
const tips=up=>{const c=cv(224,224),x=c.getContext('2d');x.fillStyle='#F4F6FA';x.fillRect(0,0,224,224);x.fillStyle='#AEB7C8';for(const i of[1,2,3])up?x.fillRect(0,56*i-4,224,8):x.fillRect(56*i-4,0,8,224);return c};
const edge=(c,y)=>{const d=c.getContext('2d').getImageData(c.width>>1,Math.min(c.height-1,Math.round(y*c.height)),1,1).data;return`rgb(${d[0]},${d[1]},${d[2]})`};
/* where each side of the body is on a Roblox shirt or pants drawing: left of the body, right, top, bottom, front, back */
const SHEET={torso:[[361,74,64,128],[165,74,64,128],[231,8,128,64],[231,204,128,64],[231,74,128,128],[427,74,128,128]],armR:[[19,355,64,128],[151,355,64,128],[217,289,64,64],[217,485,64,64],[217,355,64,128],[85,355,64,128]],armL:[[374,355,64,128],[506,355,64,128],[308,289,64,64],[308,485,64,64],[308,355,64,128],[440,355,64,128]]};
function sides(part,cl,skin,glove,up){return SHEET[part].map(([X,Y,W,H],i)=>{const c=cv(W*4,H*4),x=c.getContext('2d');x.imageSmoothingQuality='high';x.fillStyle=skin;x.fillRect(0,0,c.width,c.height);if(i==2){x.translate(0,c.height);x.scale(1,-1)} // seen from above, the front is at the bottom
  for(const im of part=='torso'?[cl.pants,cl.tshirt,cl.shirt]:[cl.shirt])if(im){if(im==cl.tshirt){if(i==4)x.drawImage(im,0,0,c.width,c.height)}else{const k=im.naturalWidth/585,q=im.naturalHeight/559;x.drawImage(im,X*k,Y*q,W*k,H*q,0,0,c.width,c.height)}}
  if(glove&&part!='torso'){if(i==3)x.drawImage(tips(up),0,0,c.width,c.height);else if(i!=2){const g=skinned(null,'#000',224,448,1,i<2);x.drawImage(g,0,448*.6,224,448*.4,0,c.height*.6,c.width,c.height*.4)}}return c})}
// one real piece of the avatar (head, hair, hat...) as a 3D object in the right place for this pose
function piece(t,d,B,neck,skin,junk){const{m,scale:sc,off,f}=d,n=m.pos.length/3,P=new Float32Array(n*3),N=new Float32Array(n*3),R=f.r,T=B.m[d.part],C=d.part=='head'?[0,neck,0]:d.part=='armR'?[-1.5,0,0]:d.part=='armL'?[1.5,0,0]:[0,0,0];let top=-9;
 for(let i=0;i<n;i++){const a=[0,1,2].map(k=>(m.pos[i*3+k]||0)*sc[k]+off[k]),b=[0,1,2].map(k=>(m.nor[i*3+k]||0)/(sc[k]||1)),q=[0,3,6].map((k,j)=>R[k]*a[0]+R[k+1]*a[1]+R[k+2]*a[2]+f.p[j]),w=[0,3,6].map(k=>R[k]*b[0]+R[k+1]*b[1]+R[k+2]*b[2]),
   g=[C[0]-q[0],C[1]+q[1],C[2]-q[2]],h=[-w[0],w[1],-w[2]],l=Math.hypot(...h)||1;for(let j=0;j<3;j++){P[i*3+j]=T[j*3]*g[0]+T[j*3+1]*g[1]+T[j*3+2]*g[2]+T[9+j];N[i*3+j]=(T[j*3]*h[0]+T[j*3+1]*h[1]+T[j*3+2]*h[2])/l}if(P[i*3+1]>top)top=P[i*3+1]}
 const g=new t.BufferGeometry;g.setAttribute('position',new t.BufferAttribute(P,3));g.setAttribute('normal',new t.BufferAttribute(N,3));g.setAttribute('uv',new t.BufferAttribute(m.uv,2));g.setIndex(new t.BufferAttribute(m.idx,1));
 const tint='rgb('+d.tint.map(x=>Math.round(Math.min(1,x)*255))+')',o={side:2};if(d.tex){let im=d.tex;if(d.overlay||d.skin){const w=Math.min(1024,im.naturalWidth),h=Math.min(1024,im.naturalHeight),c=cv(w,h),x=c.getContext('2d');x.fillStyle=d.skin?skin.head:tint;x.fillRect(0,0,w,h);x.drawImage(im,0,0,w,h);im=c}else{o.alphaTest=.35;o.color=new t.Color(tint)}
   const q=new t.CanvasTexture(im);q.colorSpace=t.SRGBColorSpace;q.anisotropy=8;q.wrapS=q.wrapT=1000;o.map=q;junk.push(q)}else o.color=new t.Color(d.skin?skin.head:tint);
 const mt=new t.MeshLambertMaterial(o),e=new t.Mesh(g,mt);e.castShadow=e.receiveShadow=true;junk.push(g,mt);return[e,top]}
// Roblox's own default smile, for avatars that have no face of their own. OBS finds it in the copy of Roblox on this PC; without it, one of the same shape is drawn
const FACE=new Image,ready=new Promise(r=>{FACE.onload=FACE.onerror=r});FACE.src='/face.png';let FACE2=null;
function stock(){if(FACE2)return FACE2;const c=cv(1024,1024),x=c.getContext('2d',{willReadFrequently:true});if(!FACE.naturalWidth){for(const a of[421,609]){x.beginPath();x.ellipse(a,285,31,71,0,0,7);x.fill()}x.lineWidth=50;x.lineCap='round';x.stroke(new Path2D('M357 628C425 725 455 778 517 778S609 725 677 628'));return FACE2=c}x.imageSmoothingQuality='high';x.drawImage(FACE,0,0,1024,1024);const q=x.getImageData(0,0,1024,1024),d=q.data;for(let i=3;i<d.length;i+=4)d[i]=Math.max(0,Math.min(255,(d[i]-128)*3.2+128));x.putImageData(q,0,0);return FACE2=c}
function smile(skin,face){const c=cv(1024,1024),x=c.getContext('2d');x.fillStyle=skin;x.fillRect(0,0,1024,1024);const f=face||stock();if(f)x.drawImage(f,0,0,1024,1024);return c}
function pose(hd,tex,skin,name,glove,av,cl){
 const{t,r,s,c}=stage(),B=SHAPES[name]||SHAPES.stand,P=['',0,0,0],root=new t.Group,junk=[];
 const box=(w,h,d,pic,top,bot,side,end,part)=>{const g=part?shape(t,part):new t.RoundedBoxGeometry(w,h,d,4,.075),T=c=>{const m=new t.CanvasTexture(c);m.colorSpace=t.SRGBColorSpace;m.anisotropy=8;junk.push(m);return m},m=T(pic),n=side?T(side):m,f=(q=m)=>new t.MeshLambertMaterial({map:q}),p=q=>new t.MeshLambertMaterial({color:new t.Color(q)}),ms=[f(n),f(n),p(top),end?f(T(end)):p(bot),f(),f()];junk.push(...ms);if(!part)junk.push(g);const b=new t.Mesh(g,ms);b.castShadow=b.receiveShadow=true;return b};
 const T0=skinned(tex.torso,skin.torso,448,448);const wrap=part=>{const ms=sides(part,cl,skin[part=='torso'?'torso':part=='armR'?'rightArm':'leftArm'],glove,name=='gk').map(c=>{const q=new t.CanvasTexture(c);q.colorSpace=t.SRGBColorSpace;q.anisotropy=8;junk.push(q);return new t.MeshLambertMaterial({map:q})});junk.push(...ms);const b=new t.Mesh(shape(t,B[part]),ms);b.castShadow=b.receiveShadow=true;root.add(b)};
 if(cl)['torso','armR','armL'].forEach(wrap);else root.add(box(2,2,1,T0,edge(T0,.02),edge(T0,.98),0,0,B.torso));
 if(!cl)for(const[tx,sk,sx,A]of[[tex.armR,skin.rightArm,-1,P[1]],[tex.armL,skin.leftArm,1,P[2]]]){const q=skinned(tx,sk,224,448,glove),a=box(.99,2,.99,q,edge(q,.02),sk,glove&&skinned(tx,sk,224,448,1,1),glove&&tips(name=='gk'),sx<0?B.armR:B.armL);root.add(a)}
 s.add(root);let top=0;
 if(av){if(av.head){const[e,y]=piece(t,av.head,B,av.neck,skin,junk);root.add(e);top=y}
  else{const q=new t.CanvasTexture(smile(skin.head,av.face)),mt=new t.MeshLambertMaterial({map:q}),e=new t.Mesh(shape(t,SHAPES._head),mt),M=B.m.head;q.colorSpace=t.SRGBColorSpace;e.matrixAutoUpdate=false;e.matrix.set(M[0],M[1],M[2],M[1]*1.5+M[9],M[3],M[4],M[5],M[4]*1.5+M[10],M[6],M[7],M[8],M[7]*1.5+M[11],0,0,0,1);e.castShadow=e.receiveShadow=true;junk.push(q,mt);root.add(e);top=2.1}
  for(const d of av.pieces){const[e,y]=piece(t,d,B,av.neck,skin,junk);root.add(e);if(y>top)top=y}
  const z=Math.max(.68,Math.min(1,(HIGH-.05-LOW)/(top-LOW)));root.scale.setScalar(z);root.position.y=LOW*(1-z)} // tall hats: everyone steps back a little
 if(!av){ // no 3D head: a flat picture standing on the front of the shoulders, so raised hands can pass in front of it
 const pic=cv(1024,1024),y=pic.getContext('2d'),S=1024/3.2;y.imageSmoothingQuality='high';y.translate(512,800);y.shadowColor='rgba(0,0,0,.45)';y.shadowBlur=20;y.shadowOffsetY=9;
 if(hd){const k=Math.min(1.5*S/hd.face,1.74*S/(hd.ys-hd.top));y.drawImage(hd.c,-hd.mid*k,-hd.ys*k,hd.c.width*k,hd.c.height*k)}
 else{block(y,-S*.62,-S*1.12,S*1.24,S*1.14,skin.head);y.shadowColor='transparent';y.fillStyle='#15171C';y.fillRect(-S*.26,-S*.76,S*.11,S*.24);y.fillRect(S*.15,-S*.76,S*.11,S*.24)}
 const hm=new t.CanvasTexture(pic);hm.colorSpace=t.SRGBColorSpace;hm.anisotropy=8;const H=B.m.head,hg=turned(new t.PlaneGeometry(3.2,3.2,48,48),[H[2],H[5],Math.atan2(H[1],H[4])]),hb=new t.MeshBasicMaterial({map:hm,transparent:true,depthWrite:false}),hp=new t.Mesh(hg,hb);hp.position.set(0,.985+3.2*(800/1024-.5),.72);junk.push(hm,hg,hb);s.add(hp);junk.hp=hp}
 r.render(s,c);s.remove(root);if(junk.hp)s.remove(junk.hp);
 const o=cv(PW,PH),x=o.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(r.domElement,0,0,PW,PH);old.forEach(j=>j.dispose());old=junk;return o} // kept until the next one is drawn, so the graphics card doesn't start from nothing each time
// the colour people would call a shirt by: its most common one, strong colours counting for more than black, white and grey
function mainColour(c){const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,m=new Map;
 for(let i=0;i<d.length;i+=16){if(d[i+3]<200)continue;const v=[d[i],d[i+1],d[i+2]],hi=Math.max(...v),lo=Math.min(...v),w=hi<40?.5:.5+2*(hi-lo)/(hi||1),k=v.map(x=>x>>5).join(),o=m.get(k)||[0,0,0,0,0];o[0]+=w;o[1]++;v.forEach((x,j)=>o[2+j]+=x);m.set(k,o)}
 const b=[...m.values()].sort((p,q)=>q[0]-p[0])[0];return b&&'#'+b.slice(2).map(x=>Math.round(x/b[1]).toString(16).padStart(2,'0')).join('')}
return{ready,im,shirt,pants,plain,head,player,pose,POSES,mainColour}})();
