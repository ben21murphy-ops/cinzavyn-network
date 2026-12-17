/* Real 3D avatar parts. Reads Roblox's own files (models, meshes) and works out where every
   hat, hair and head sits on a classic R6 body. Nothing here talks to Roblox: the files come from OBS. */
window.Avatar=(()=>{
const td=new TextDecoder;
/* ---- unpacking */
function lz4(s,n){const o=new Uint8Array(n);let i=0,j=0;while(i<s.length){const t=s[i++];let l=t>>4;if(l==15){let b;do{b=s[i++];l+=b}while(b==255)}
 o.set(s.subarray(i,i+l),j);i+=l;j+=l;if(i>=s.length)break;const f=s[i]|s[i+1]<<8;i+=2;l=t&15;if(l==15){let b;do{b=s[i++];l+=b}while(b==255)}l+=4;for(let k=0;k<l;k++,j++)o[j]=o[j-f]}return o}
async function plainBytes(b){let u=new Uint8Array(b);if(u[0]==0x1f&&u[1]==0x8b)u=new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());return u}
/* ---- models: a flat list of {cls, p:{properties}, kids} */
const AX=[[1,0,0],[0,1,0],[0,0,1],[-1,0,0],[0,-1,0],[0,0,-1]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function binary(u){
 const all=new Map,classes={};let at=32;const dv0=new DataView(u.buffer,u.byteOffset);
 while(at<u.length){const name=td.decode(u.subarray(at,at+4)),c=dv0.getUint32(at+4,true),n=dv0.getUint32(at+8,true);at+=16;let d=u.subarray(at,at+(c||n));at+=c||n;
  if(name=='END\0')break;if(c)d=d[0]==0x28&&d[1]==0xB5&&d[2]==0x2F&&d[3]==0xFD?window.fzstd.decompress(d):lz4(d,n);
  const v=new DataView(d.buffer,d.byteOffset,d.length);let i=0;const u32=()=>(i+=4,v.getUint32(i-4,true)),str=()=>{const l=u32();i+=l;return td.decode(d.subarray(i-l,i))};
  const inter=(k,f)=>{const o=Array(k);for(let a=0;a<k;a++)o[a]=f((d[i+a]<<24|d[i+k+a]<<16|d[i+2*k+a]<<8|d[i+3*k+a])>>>0);i+=4*k;return o};
  const fb=new DataView(new ArrayBuffer(4)),ints=k=>inter(k,x=>(x>>>1)^-(x&1)),floats=k=>inter(k,x=>{fb.setUint32(0,(x>>>1|(x&1)<<31)>>>0);return fb.getFloat32(0)}),refs=k=>{let s=0;return ints(k).map(x=>s+=x)},v3=k=>{const a=floats(k),b=floats(k),c=floats(k);return a.map((x,q)=>[x,b[q],c[q]])};
  if(name=='INST'){const id=u32(),cls=str();i++;const r=refs(u32());classes[id]=r;for(const x of r)all.set(x,{cls,p:{},kids:[],id:x})}
  else if(name=='PROP'){const r=classes[u32()],key=str(),ty=d[i++],k=r?r.length:0;if(!k)continue;let o=null;
   if(ty==1)o=r.map(str);else if(ty==2)o=r.map(()=>!!d[i++]);else if(ty==3)o=ints(k);else if(ty==4)o=floats(k);else if(ty==0x0C||ty==0x0E)o=v3(k);
   else if(ty==0x10||ty==0x1E){if(ty==0x1E)i++;const m=r.map(()=>{const id=d[i++];if(!id){const a=[];for(let q=0;q<9;q++,i+=4)a.push(v.getFloat32(i,true));return a}const X=AX[(id-1)/6|0],Y=AX[(id-1)%6],Z=cross(X,Y);return[X[0],Y[0],Z[0],X[1],Y[1],Z[1],X[2],Y[2],Z[2]]});o=v3(k).map((p,q)=>({p,r:m[q]}))}
   else if(ty==0x12)o=inter(k,x=>x);else if(ty==0x13)o=refs(k);else if(ty==0x1A)o=r.map((_,q)=>[d[i+q]/255,d[i+k+q]/255,d[i+2*k+q]/255]);
   else if(ty==0x22){const src=ints(k),m=u32(),uris=[];for(let q=0;q<m;q++)uris.push(str());let q=0;o=src.map(s=>s==1?uris[q++]:'')}
   if(o)r.forEach((x,q)=>all.get(x).p[key]=o[q])}
  else if(name=='PRNT'){i++;const k=u32(),a=refs(k),b=refs(k);a.forEach((x,q)=>{const c=all.get(x),p=all.get(b[q]);if(c&&p){p.kids.push(c);c.parent=p}})}}
 return[...all.values()]}
function xml(t){const D=new DOMParser().parseFromString(t,'text/xml'),out=[];
 const val=e=>{const g=n=>{const c=[...e.children].find(x=>x.tagName==n);return c?+c.textContent:0};switch(e.tagName){case'Vector3':return[g('X'),g('Y'),g('Z')];case'CoordinateFrame':return{p:[g('X'),g('Y'),g('Z')],r:['R00','R01','R02','R10','R11','R12','R20','R21','R22'].map(g)};
  case'Content':case'ContentId':return(e.querySelector('url,uri')||{textContent:''}).textContent.trim();case'bool':return e.textContent.trim()=='true';case'float':case'double':case'int':case'int64':case'token':return+e.textContent;case'Color3':return e.children.length?[g('R'),g('G'),g('B')]:rgb(+e.textContent);case'Color3uint8':return rgb(+e.textContent);default:return e.textContent}},rgb=n=>[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];
 const walk=(e,par)=>{const o={cls:e.getAttribute('class'),p:{},kids:[],parent:par};out.push(o);if(par)par.kids.push(o);for(const c of e.children){if(c.tagName=='Properties')for(const q of c.children)o.p[q.getAttribute('name')]=val(q);else if(c.tagName=='Item')walk(c,o)}};
 for(const e of D.documentElement.children)if(e.tagName=='Item')walk(e,null);return out}
function model(u){const h=td.decode(u.subarray(0,8));if(h=='<roblox!')return binary(u);if(h.startsWith('<roblox')||h.includes('<'))return xml(td.decode(u));throw Error('not a model')}
/* ---- meshes: {pos, nor, uv, idx} */
let dracoP;const dracoLib=()=>dracoP||(dracoP=new Promise((k,j)=>{const s=document.createElement('script');s.src='/draco.js';s.onload=()=>k(window.DracoDecoderModule());s.onerror=()=>j(Error('draco'));document.head.append(s)}));
async function mesh(u){
 const head=td.decode(u.subarray(0,12)),ver=head.slice(8),v=new DataView(u.buffer,u.byteOffset,u.length);
 if(!head.startsWith('version '))throw Error('not a mesh');
 const M=(nv,nf)=>({pos:new Float32Array(nv*3),nor:new Float32Array(nv*3),uv:new Float32Array(nv*2),idx:new Uint32Array(nf*3)});
 const verts=(m,at,n,sz)=>{for(let i=0;i<n;i++){const a=at+i*sz;for(let k=0;k<3;k++){m.pos[i*3+k]=v.getFloat32(a+k*4,true);m.nor[i*3+k]=v.getFloat32(a+12+k*4,true)}m.uv[i*2]=v.getFloat32(a+24,true);m.uv[i*2+1]=1-v.getFloat32(a+28,true)}return at+n*sz},faces=(m,at,n)=>{for(let i=0;i<n*3;i++)m.idx[i]=v.getUint32(at+i*4,true);return at+n*12};
 const lod=(m,o)=>{if(o.length>1&&o[1]>o[0]&&o[1]*3<=m.idx.length)m.idx=m.idx.slice(o[0]*3,o[1]*3);return m};
 if(ver[0]=='1'){const t=td.decode(u),L=t.split(/\r?\n/),n=+L[1],f=(L.slice(2).join('').match(/-?[\d.]+(?:e[-+]?\d+)?/gi)||[]).map(Number),m=M(n*3,n),s=ver=='1.00'?.5:1;for(let i=0;i<n*3;i++){for(let k=0;k<3;k++){m.pos[i*3+k]=f[i*9+k]*s;m.nor[i*3+k]=f[i*9+3+k]}m.uv[i*2]=f[i*9+6];m.uv[i*2+1]=f[i*9+7];m.idx[i]=i}return m}
 const H=13;
 if(ver[0]=='2'){const hs=v.getUint16(H,true),vs=u[H+2],nv=v.getUint32(H+4,true),nf=v.getUint32(H+8,true),m=M(nv,nf);faces(m,verts(m,H+hs,nv,vs),nf);return m}
 if(ver[0]=='3'){const hs=v.getUint16(H,true),vs=u[H+2],nl=v.getUint16(H+6,true),nv=v.getUint32(H+8,true),nf=v.getUint32(H+12,true),m=M(nv,nf),e=faces(m,verts(m,H+hs,nv,vs),nf);return lod(m,Array.from({length:nl},(_,i)=>v.getUint32(e+i*4,true)))}
 if(ver[0]=='4'||ver[0]=='5'){const hs=v.getUint16(H,true),nv=v.getUint32(H+4,true),nf=v.getUint32(H+8,true),nl=v.getUint16(H+12,true),nb=v.getUint16(H+14,true),m=M(nv,nf);let a=verts(m,H+hs,nv,40);if(nb)a+=nv*8;a=faces(m,a,nf);return lod(m,Array.from({length:nl},(_,i)=>v.getUint32(a+i*4,true)))}
 let a=H,m=null,lods=[];
 while(a+16<=u.length){const n=td.decode(u.subarray(a,a+8)).replace(/\0+$/,''),cv=v.getUint32(a+8,true),sz=v.getUint32(a+12,true);a+=16;
  if(n=='COREMESH'&&cv==1){const nv=v.getUint32(a,true),nf=v.getUint32(a+4+nv*40,true);m=M(nv,nf);verts(m,a+4,nv,40);faces(m,a+8+nv*40,nf)}
  else if(n=='COREMESH'){const D=await dracoLib(),n=v.getUint32(a,true),b=u.slice(a+4,a+4+n),dec=new D.Decoder,buf=new D.DecoderBuffer,g=new D.Mesh;buf.Init(new Int8Array(b.buffer),b.length);const st=dec.DecodeBufferToMesh(buf,g);if(!st.ok())throw Error('mesh: '+st.error_msg());
   const nv=g.num_points(),nf=g.num_faces();m=M(nv,nf);const at=(id,k)=>{const t=dec.GetAttributeByUniqueId(g,id);if(!t||!t.ptr)return null;const f=new D.DracoFloat32Array;dec.GetAttributeFloatForAllPoints(g,t,f);const o=new Float32Array(nv*k);for(let i=0;i<o.length;i++)o[i]=f.GetValue(i);D.destroy(f);return o};
   m.pos=at(0,3);m.nor=at(1,3)||m.nor;const uv=at(2,2);if(uv){for(let i=1;i<uv.length;i+=2)uv[i]=1-uv[i];m.uv=uv}const ia=new D.DracoInt32Array;for(let i=0;i<nf;i++){dec.GetFaceFromMesh(g,i,ia);for(let k=0;k<3;k++)m.idx[i*3+k]=ia.GetValue(k)}D.destroy(ia);D.destroy(g);D.destroy(buf);D.destroy(dec)}
  else if(n=='LODS'){const c=v.getUint32(a+3,true);lods=Array.from({length:c},(_,i)=>v.getUint32(a+7+i*4,true))}
  a+=sz}
 if(!m)throw Error('empty mesh');return lod(m,lods)}
/* ---- frames: {p:[x,y,z], r:[9 numbers, row by row]} */
const ID={p:[0,0,0],r:[1,0,0,0,1,0,0,0,1]},rot=(r,p)=>[0,3,6].map(i=>r[i]*p[0]+r[i+1]*p[1]+r[i+2]*p[2]),mul=(a,b)=>({p:rot(a.r,b.p).map((x,i)=>x+a.p[i]),r:[0,3,6].flatMap(i=>[0,1,2].map(j=>a.r[i]*b.r[j]+a.r[i+1]*b.r[3+j]+a.r[i+2]*b.r[6+j]))}),inv=a=>{const r=[a.r[0],a.r[3],a.r[6],a.r[1],a.r[4],a.r[7],a.r[2],a.r[5],a.r[8]];return{p:rot(r,a.p).map(x=>-x),r}},at=(x,y,z)=>({p:[x,y,z],r:ID.r});
// the attachment points of a classic body, measured from the middle of each part
const SPOT={HatAttachment:['head',at(0,.6,0)],HairAttachment:['head',at(0,.6,0)],FaceFrontAttachment:['head',at(0,0,-.6)],FaceCenterAttachment:['head',at(0,0,0)],
 NeckAttachment:['torso',at(0,1,0)],BodyFrontAttachment:['torso',at(0,0,-.5)],BodyBackAttachment:['torso',at(0,0,.5)],LeftCollarAttachment:['torso',at(-1,1,0)],RightCollarAttachment:['torso',at(1,1,0)],WaistFrontAttachment:['torso',at(0,-1,-.5)],WaistCenterAttachment:['torso',at(0,-1,0)],WaistBackAttachment:['torso',at(0,-1,.5)],
 LeftShoulderAttachment:['armL',at(0,1,0)],RightShoulderAttachment:['armR',at(0,1,0)],LeftGripAttachment:['armL',at(0,-1,0)],RightGripAttachment:['armR',at(0,-1,0)]};
const idOf=s=>{const m=String(s||'').match(/(?:id=|rbxassetid:\/\/)\s*(\d+)/i);return m?m[1]:''},first=(l,...c)=>l.find(o=>c.includes(o.cls)),isPart=o=>['Part','MeshPart','UnionOperation','WedgePart'].includes(o.cls);
/* turns one part into something drawable. get(id) -> bytes, pic(id) -> picture */
async function drawable(part,get,pic){
 const sm=part.kids.find(k=>k.cls=='SpecialMesh'||k.cls=='FileMesh'),sa=part.kids.find(k=>k.cls=='SurfaceAppearance'),size=part.p.size||part.p.Size||[1,1,1];let mid,tid,scale=[1,1,1],off=[0,0,0],tint=part.p.Color3uint8||part.p.Color||[1,1,1];
 if(sm){mid=idOf(sm.p.MeshId||sm.p.MeshContent);tid=idOf(sm.p.TextureId||sm.p.TextureContent);scale=sm.p.Scale||scale;off=sm.p.Offset||off;if(tid)tint=sm.p.VertexColor||[1,1,1]}
 else{mid=idOf(part.p.MeshId||part.p.MeshContent);tid=idOf(part.p.TextureID||part.p.TextureContent);if(tid&&!sa)tint=[1,1,1]}
 if(!mid)return null;const m=await mesh(await get(mid)),pos=m.pos;
 if(!sm){const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<pos.length;i++){const k=i%3;if(pos[i]<lo[k])lo[k]=pos[i];if(pos[i]>hi[k])hi[k]=pos[i]}const is=part.p.InitialSize;scale=size.map((s,k)=>{const d=is&&is[k]>0?is[k]:hi[k]-lo[k];return d>1e-5?s/d:1})}
 let overlay=false;if(sa){const c=idOf(sa.p.ColorMap||sa.p.ColorMapContent);if(c)tid=c;overlay=(sa.p.AlphaMode||0)==0}else if(!sm)overlay=true;
 let tex=null;if(tid)try{tex=await pic(tid)}catch{}
 return{m,scale,off,tex,tint,overlay}}
async function accessory(id,get,pic,headSpots){
 const all=model(await get(id)),acc=first(all,'Accessory','Hat','Accoutrement')||{p:{},kids:[]},h=all.find(o=>o.p.Name=='Handle'&&isPart(o))||all.find(isPart);if(!h)return null;
 const d=await drawable(h,get,pic);if(!d)return null;
 const a=h.kids.find(k=>k.cls=='Attachment'&&SPOT[k.p.Name]);
 if(a){const[part,spot]=SPOT[a.p.Name],f=part=='head'&&headSpots[a.p.Name]||spot;d.part=part;d.f=mul(f,inv(a.p.CFrame||ID))}
 else{d.part='head';d.f=mul(at(0,.5,0),inv(acc.p.AttachmentPoint||ID))}
 return d}
/* the head: modern heads are a mesh with a face painted on; their own hat and hair spots win */
async function headPart(id,get,pic){const all=model(await get(id)),spots={};let h=all.find(o=>o.p.Name=='Head'&&o.cls=='MeshPart')||all.find(isPart),d=null,neck=-.5;
 if(h)d=await drawable(h,get,pic);else{const sm=first(all,'SpecialMesh');if(sm&&idOf(sm.p.MeshId))d=await drawable({p:{},kids:[sm]},get,pic)}
 if(!d)return null;
 const face=all.find(o=>o.cls=='Decal'&&/^face$/i.test(o.p.Name||''));
 for(const k of h?h.kids:[])if(k.cls=='Attachment'){if(k.p.Name=='NeckRigAttachment')neck=(k.p.CFrame||ID).p[1];else if(SPOT[k.p.Name])spots[k.p.Name]=k.p.CFrame||ID}
 d.f=ID;d.part='head';d.skin=true;return{d,spots,neck:neck<-.45&&neck>-.75?1.5:1-neck-.08}}
/* items: [[asset id, kind number]...] -> everything that has to be drawn on top of the body */
const WEAR=[8,41,42,43,44,45,46,47],HEADS=[79,17];
async function build(items,get,pic){const out={pieces:[],head:null,neck:1.5,face:null,missed:0};let spots={};
 const hd=items.find(i=>HEADS.includes(i[1]));if(hd)try{const h=await headPart(hd[0],get,pic);if(h){out.head=h.d;out.neck=h.neck;spots=h.spots}}catch(e){if(e.key)throw e;out.missed++}
 const fc=items.find(i=>i[1]==18);if(fc)try{const t=first(model(await get(fc[0])),'Decal'),i=t&&idOf(t.p.Texture||t.p.TextureContent);if(i)out.face=await pic(i)}catch(e){if(e.key)throw e;out.missed++}
 await Promise.all(items.filter(i=>WEAR.includes(i[1])).map(async i=>{try{const d=await accessory(i[0],get,pic,spots);if(d)out.pieces.push(d);else out.missed++}catch(e){if(e.key)throw e;out.missed++;console.warn('item',i[0],e.message)}}));
 return out}
/* shirts and pants: the flat drawing everyone uploads, 585 x 559 */
async function clothing(id,kind,get,pic){const all=model(await get(id)),o=first(all,kind=='shirt'?'Shirt':kind=='pants'?'Pants':'ShirtGraphic'),n=kind=='shirt'?'ShirtTemplate':kind=='pants'?'PantsTemplate':'Graphic';if(!o)return null;const t=idOf(o.p[n]||o.p[n+'Content']);return t?pic(t):null}
return{build,clothing,model,mesh,plainBytes,drawable,SPOT,mul,inv}})();
