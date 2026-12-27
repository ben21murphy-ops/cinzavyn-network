/* The Line-ups editor owns intro presets. Only the resolved active design goes to OBS. */
window.IntroEditor=(()=>{
  const fx=window.MatchIntro;
  const copy={
    left:['Left','Esquerda','Izquierda'],top:['Top','Topo','Arriba'],width:['Width','Largura','Ancho'],height:['Height','Altura','Altura'],
    resetBox:['Reset card','Restaurar quadro','Restablecer tarjeta'],
    moveBox:['Drag to move. Pull an edge to resize or a corner to keep proportions.','Arraste para mover. Use a borda para redimensionar ou o canto para manter a proporção.','Arrastra para mover. Usa el borde para cambiar el tamaño o la esquina para mantener la proporción.'],
    intro:['Match intro','Abertura do jogo','Presentación del partido'],
    enable:['Play before line-ups','Exibir antes das escalações','Mostrar antes de las alineaciones'],
    edit:['Configure','Configurar','Configurar'],collapse:['Collapse','Recolher','Contraer'],
    lang:['Intro language','Idioma da abertura','Idioma de la presentación'],
    title:['Tournament','Torneio','Torneo'],round:['Round / stage','Fase / rodada','Fase / jornada'],
    stadium:['Stadium','Estádio','Estadio'],city:['City','Cidade','Ciudad'],country:['Country','País','País'],
    time:['Time of day','Período do dia','Momento del día'],conditions:['Weather','Clima','Tiempo'],temp:['Temperature (°C)','Temperatura (°C)','Temperatura (°C)'],
    teams:['Teams','Equipes','Equipos'],venue:['Venue','Estádio','Estadio'],weather:['Weather','Clima','Tiempo'],
    duration:['Seconds per card','Segundos por quadro','Segundos por tarjeta'],
    only:['Show intro only','Exibir só a abertura','Mostrar solo la presentación'],
    takeOff:['Stop intro','Parar abertura','Detener presentación'],
    play:['Preview intro','Prévia da abertura','Ver presentación'],stop:['Stop preview','Parar prévia','Detener vista previa'],
    name:['Preset name','Nome do modelo','Nombre de plantilla'],preset:['Saved presets','Modelos salvos','Plantillas guardadas'],
    select:['Choose a preset','Escolha um modelo','Elige una plantilla'],save:['Save as new','Salvar como novo','Guardar como nueva'],
    update:['Update preset','Atualizar modelo','Actualizar plantilla'],remove:['Delete preset','Excluir modelo','Eliminar plantilla'],
    sure:['Delete this preset?','Excluir este modelo?','¿Eliminar esta plantilla?'],
    saved:['Preset saved','Modelo salvo','Plantilla guardada'],applied:['Preset applied','Modelo aplicado','Plantilla aplicada'],
    deleted:['Preset deleted','Modelo excluído','Plantilla eliminada'],named:['Enter a preset name.','Digite o nome do modelo.','Escribe un nombre.'],
    taken:['Choose a different name.','Escolha outro nome.','Elige otro nombre.'],
    theme:['Theme','Tema','Tema'],follow:['Match current banner','Usar o banner atual','Usar el banner actual'],
    backdrop:['Background','Fundo','Fondo'],logo:['Tournament logo','Logo do torneio','Logo del torneo'],
    add:['Import image','Importar imagem','Importar imagen'],clear:['Remove','Remover','Quitar'],
    images:['PNG, JPG or WebP','PNG, JPG ou WebP','PNG, JPG o WebP'],
    busy:['Saving image…','Salvando imagem…','Guardando imagen…'],
    error:['Image not saved. Check the file and OBS.','Imagem não salva. Confira o arquivo e o OBS.','No se guardó la imagen. Revisa el archivo y OBS.'],
    hint:['Team names and badges come from the line-up below. Presets keep the intro settings and images.','Os nomes e escudos vêm da escalação abaixo. Os modelos guardam os ajustes e as imagens da abertura.','Los nombres y escudos vienen de la alineación de abajo. Las plantillas guardan los ajustes e imágenes de la presentación.'],
    placeholder:['Use match title','Usar título do jogo','Usar título del partido'],eg:['Final','Final','Final'],
    usevenue:['Use venue above','Usar estádio acima','Usar estadio de arriba'],
    sample:['Preview only','Apenas prévia','Solo vista previa']
  };
  let root,d,step=0,token=0,playing=false,selected='',uploading=false,active=false,frame=0;
  const q=id=>document.getElementById('mi-'+id),tr=key=>copy[key][0];
  const presets=()=>S.introPresets;
  const val=(n,def,min,max)=>Number.isFinite(n)?Math.min(max,Math.max(min,n)):def;
  function normal(raw){
    const o={...fx.defaults,...raw};
    for(const k of ['teamSec','venueSec','weatherSec'])o[k]=Math.round(val(o[k],fx.defaults[k],2,12));
    o.temp=val(o.temp,20,-99,99);
    if(!['en','pt','es'].includes(o.language))o.language='en';
    if(!fx.times.includes(o.when))o.when='day';
    if(!fx.skies.includes(o.sky))o.sky='clear';
    return o;
  }
  function data(){
    const a=d||normal(S.intro),look=a.theme==='auto'?Art.look():Art.introLook(a.theme);
    const key=look?.full?.match(/full-([\w-]+)\.png$/)?.[1]||a.theme;
    return {...a,look,defaultLogo:key==='pcseuro'?'banners/pcs-badge.png':Art.logo(key)||''};
  }
  const teamData=k=>({name:S[k].name,short:short(S[k])||fx.term(d.language,k).slice(0,3).toUpperCase(),color:S[k].color,badge:S[k].badge});
  function model(){return {intro:data(),lineArt:S.lineArt,home:teamData('home'),away:teamData('away'),title:S.title,venue:S.venue}}
  const label=(id,key)=>'<label for="mi-'+id+'" data-i="'+key+'"></label>';
  const field=(id,key,html)=>'<div>'+label(id,key)+html+'</div>';
  const input=(id,key,limit,ph='')=>field(id,key,'<input id="mi-'+id+'" maxlength="'+limit+'" autocomplete="off" '+(ph?'data-ph="'+ph+'"':'')+'>');
  const select=(id,key)=>field(id,key,'<select id="mi-'+id+'"></select>');
  const button=(id,key,cls='')=>'<button type="button" id="mi-'+id+'" class="'+cls+'" data-i="'+key+'"></button>';
  const upload=(id,key)=>'<div class="mi-file"><span data-i="'+key+'"></span><img hidden alt="" id="mi-thumb-'+id+'">'+
    '<input type="file" id="mi-file-'+id+'" hidden accept="image/png,image/jpeg,image/webp">'+button('add-'+id,'add')+button('clear-'+id,'clear')+'</div>';
  const coords=['left','top','width','height'];
  function build(){
    root.innerHTML='<div class="mi-top"><strong data-i="intro"></strong><label class="chk"><input id="mi-enabled" type="checkbox"><span data-i="enable"></span></label>'+
      '<span id="mi-summary"></span>'+button('only','only','go')+button('expand','edit')+'</div>'+
      '<div id="mi-body" hidden><div class="mi-editgrid"><div class="mi-controls">'+
      '<div class="mi-grid">'+select('theme','theme')+input('tournament','title',60,'placeholder')+input('round','round',40,'eg')+'</div>'+
      '<div class="mi-grid place">'+input('stadium','stadium',70,'usevenue')+input('city','city',36)+input('country','country',36)+'</div>'+
      '<div class="mi-grid climate">'+select('when','time')+select('sky','conditions')+field('temp','temp','<input id="mi-temp" type="number" min="-99" max="99" step="0.1">')+'</div>'+
      '<div class="mi-seconds"><span>Show on stream</span>'+fx.cards.map(([key,,title])=>'<label class="chk"><input type="checkbox" style="width:22px" id="mi-'+key+'">'+title+'</label>').join('')+'</div>'+
      '<div class="mi-seconds"><span data-i="duration"></span>'+[['teamSec','teams'],['venueSec','venue'],['weatherSec','weather']].map(([id,k])=>field(id,k,'<input id="mi-'+id+'" type="number" min="2" max="12" step="1">')).join('')+'</div>'+
      '<div class="mi-imports">'+upload('background','backdrop')+upload('logo','logo')+'<small data-i="images"></small></div></div>'+
      '<div class="mi-monitor"><div class="mi-monitorbar"><div class="seg">'+['teams','venue','weather'].map((k,i)=>button('step'+i,k)).join('')+'</div>'+button('play','play','go')+'</div>'+
      '<div id="mi-view"><div id="mi-surface"></div><span data-i="sample"></span>'+
      '<div id="mi-box" tabindex="0" role="application" hidden>'+['nw','n','ne','w','e','sw','s','se'].map(k=>'<i data-grip="'+k+'"></i>').join('')+'</div></div>'+
      '<div id="mi-adjust">'+coords.map(k=>field(k,k,'<input id="mi-'+k+'" type="number" min="0" step="1">')).join('')+button('resetBox','resetBox')+'</div>'+
      '<p class="mi-help" data-i="moveBox"></p></div></div>'+
      '<div class="mi-presets">'+select('preset','preset')+input('name','name',48)+button('save','save','go')+button('update','update')+button('remove','remove')+'</div>'+
      '<div class="mi-notes"><span data-i="hint"></span><strong id="mi-notice" role="status"></strong></div></div>';
  }
  function options(id,rows,value){
    const e=q(id);e.replaceChildren(...rows.map(([v,n])=>new Option(n,v)));e.value=value;
  }
  let output='',pending=false;
  function setOutput(state=output){
    output=state;
    if(!root)return;
    const b=q('only'),on=state==='intro';
    b.setAttribute('aria-pressed',on);
    b.textContent=tr(on?'takeOff':'only');
    b.disabled=pending||(!on&&(!fx.seconds(d)||uploading||state==='lineup'||state==='event'));
  }
  async function toggleOnly(){
    if(pending||q('only').disabled)return;
    const stop=output==='intro',m=model();
    pending=true;setOutput();busyUntil=Date.now()+6500;
    try{
      const duration=fx.seconds(m.intro)+.5;
      const send=secs=>api('/intro',{method:'POST',body:secs.toFixed(1)+'\n'+JSON.stringify(m)});
      const r=stop?await api('/intro-off',{method:'POST'}):await send(duration).catch(err=>{
        // OBS sessions loaded before per-card switches require a six-second slot.
        if(duration<6&&err.message==='400')return send(6);
        throw err;
      });
      setLive(r.on||'');
      if(r.why)say(r.why);
    }catch{say("Can't reach OBS. Is it open?")}
    finally{busyUntil=Date.now()+250;pending=false;setOutput()}
  }
  function refreshPresets(){
    setOutput();
    options('preset',[['',tr('select')],...presets().map(p=>[p.id,p.name])],selected);
    q('update').disabled=q('remove').disabled=!selected||uploading;
    q('save').disabled=q('preset').disabled=uploading;
  }
  function text(){
    root.lang='en';
    root.querySelectorAll('[data-i]').forEach(e=>e.textContent=tr(e.dataset.i));
    root.querySelectorAll('[data-ph]').forEach(e=>e.placeholder=tr(e.dataset.ph));
    options('language',[['en','English'],['pt','Português'],['es','Español']],d.language);
    options('theme',[['auto',tr('follow')],...Art.introThemes()],d.theme);
    if(!q('theme').value)q('theme').value=d.theme='auto';
    for(const [id,list] of [['when',fx.times],['sky',fx.skies]])options(id,list.map(v=>[v,fx.term('en',v)]),d[id]);
    for(const k of ['tournament','round','stadium','city','country','temp','teamSec','venueSec','weatherSec'])q(k).value=d[k];
    for(const k of ['background','logo']){
      const thumb=q('thumb-'+k);thumb.hidden=q('clear-'+k).hidden=!d[k];
      if(d[k])thumb.src='/'+d[k];else thumb.removeAttribute('src');
      q('add-'+k).setAttribute('aria-label',tr('add')+' · '+tr(k==='logo'?k:'backdrop'));
      q('clear-'+k).setAttribute('aria-label',tr('clear')+' · '+tr(k==='logo'?k:'backdrop'));
    }
    refreshPresets();summary();
  }
  function summary(){
    q('enabled').checked=d.enabled;
    for(const [key,sec] of fx.cards){
      q(key).checked=d[key]!==false;
      q(sec).disabled=!q(key).checked;
    }
    q('play').disabled=!fx.seconds(d);
    setOutput();
    q('expand').textContent=tr(q('body').hidden?'edit':'collapse');
    q('expand').setAttribute('aria-expanded',!q('body').hidden);
    q('summary').textContent=[q('theme').selectedOptions[0]?.text,d.language.toUpperCase(),fx.seconds(d)?fx.seconds(d)+' s':'No cards selected'].join('   ·   ');
    q('box').setAttribute('aria-label',tr('moveBox'));
    q('box').hidden=playing||!rect;
    for(const key of [...coords,'resetBox'])q(key).disabled=playing;
    q('play').textContent=tr(playing?'stop':'play');
    for(let i=0;i<3;i++)q('step'+i).setAttribute('aria-pressed',i===step);
  }
  let rect=null,drag=null;
  function updateBox(card){
    rect=fx.place(card,d.layout?.[step]);
    if(!rect)return;
    const b=q('box');
    b.hidden=playing;
    for(const k of coords){
      b.style[k]=rect[k]/(['width','left'].includes(k)?19.2:10.8)+'%';
      const e=q(k);
      if(document.activeElement!==e)e.value=rect[k];
      e.max=['width','left'].includes(k)?1920:1080;
      if(k==='width'||k==='height')e.min=Math.round(rect[k==='width'?'w':'h']*.25);
    }
  }
  function adjust(r){
    const card=q('surface').querySelector('.mi-card');
    if(!card||playing)return;
    // Copy on each change so a preset is untouched until Update preset.
    d.layout={...d.layout,[step]:{cx:r.left+r.width/2,cy:r.top+r.height/2,sx:r.width/r.w,sy:r.height/r.h}};
    updateBox(card);
    const t=d.layout[step];
    t.cx=rect.left+rect.width/2;t.cy=rect.top+rect.height/2;t.sx=rect.width/rect.w;t.sy=rect.height/rect.h;
  }
  function setupBox(){
    const b=q('box');
    b.onpointerdown=e=>{
      if(e.button!==0||!rect||playing||drag)return;
      e.preventDefault();b.focus({preventScroll:true});b.setPointerCapture(e.pointerId);
      drag={r:rect,id:e.pointerId,x:e.clientX,y:e.clientY,edge:e.target.dataset.grip||'',scale:1920/q('view').getBoundingClientRect().width};
    };
    b.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const {r,edge,scale}=drag,dx=(e.clientX-drag.x)*scale,dy=(e.clientY-drag.y)*scale;
      if(!edge)return adjust({...r,left:r.left+dx,top:r.top+dy});
      const u=edge.includes('w')?-1:edge.includes('e')?1:0,v=edge.includes('n')?-1:edge.includes('s')?1:0;
      const xmax=u<0?r.left+r.width:1920-r.left,ymax=v<0?r.top+r.height:1080-r.top;
      let width=val(r.width+u*dx,r.width,r.w*.25,xmax),height=val(r.height+v*dy,r.height,r.h*.25,ymax);
      if(u&&v){
        const k=val(1+(u*dx*r.width+v*dy*r.height)/(r.width**2+r.height**2),1,
          Math.max(.25*r.w/r.width,.25*r.h/r.height),Math.min(xmax/r.width,ymax/r.height));
        width=r.width*k;height=r.height*k;
      }
      adjust({...r,width,height,left:r.left+(u<0?r.width-width:0),top:r.top+(v<0?r.height-height:0)});
    };
    b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{if(drag&&drag.id===e.pointerId){drag=null;save()}};
    b.onkeydown=e=>{
      const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      if(!dir||!rect)return;
      e.preventDefault();const k=e.shiftKey?10:1;
      adjust({...rect,left:rect.left+k*dir[0],top:rect.top+k*dir[1]});save();
    };
    for(const key of coords){
      const e=q(key);
      e.oninput=()=>{
        if(!rect||!Number.isFinite(e.valueAsNumber))return;
        adjust({...rect,[key]:val(e.valueAsNumber,rect[key],+e.min,+e.max)});save();
      };
      e.onchange=e.onblur=()=>{if(rect)e.value=rect[key]};
    }
    q('resetBox').onclick=()=>{d.layout={...d.layout};delete d.layout[step];show();save()};
  }
  function show(i=step){
    if(!active)return;
    ++token;playing=false;step=i;summary();
    cancelAnimationFrame(frame);
    if(!q('body').hidden)frame=requestAnimationFrame(()=>{
      if(!playing&&q('view').clientWidth)updateBox(fx.draw(q('surface'),model(),step));
    });
  }
  function resize(){
    const w=q('view').clientWidth;
    if(w){q('surface').style.transform='scale('+w/1920+')';if(!playing)show()}
  }
  async function play(){
    if(playing)return show(fx.steps(d)[0]??0);
    playing=true;
    const id=++token,stop={};
    const wait=ms=>new Promise((res,rej)=>setTimeout(()=>id===token?res():rej(stop),ms));
    try{await fx.play(q('surface'),model(),wait,i=>{step=i;summary()})}
    catch(e){if(e!==stop)throw e}
    finally{if(id===token)show(fx.steps(d)[0]??0)}
  }
  const uid=()=>crypto.randomUUID().replace(/-/g,'').slice(0,20);
  const notice=key=>q('notice').textContent=key?tr(key):'';
  function savePreset(update){
    const name=q('name').value.trim();
    if(!name){q('name').focus();return notice('named')}
    const old=update&&presets().find(p=>p.id===selected);
    if(presets().some(p=>p!==old&&p.name.toLowerCase()===name.toLowerCase()))return notice('taken');
    const {enabled,...settings}=d;
    const preset={id:old?old.id:uid(),name,settings};
    if(old)Object.assign(old,preset);else presets().push(preset);
    selected=preset.id;refreshPresets();save();notice('saved');
  }
  function applyPreset(){
    selected=q('preset').value;
    const p=presets().find(x=>x.id===selected);
    if(!p){q('name').value='';refreshPresets();notice('');return}
    d=S.intro=normal({...p.settings,enabled:d.enabled});
    q('name').value=p.name;text();show(fx.steps(d)[0]??0);save();notice('applied');
  }
  function removePreset(){
    if(!selected||!confirm(tr('sure')))return;
    S.introPresets=presets().filter(p=>p.id!==selected);
    selected='';q('name').value='';refreshPresets();save();notice('deleted');
  }
  async function importImage(k,file){
    if(!file||uploading)return;
    uploading=true;refreshPresets();notice('busy');
    root.querySelectorAll('.mi-file button').forEach(b=>b.disabled=true);
    let img;
    try{
      if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('type');
      img=await createImageBitmap(file);
      const canvas=document.createElement('canvas');
      const scale=Math.min(1,(k==='logo'?480:1400)/Math.max(img.width,img.height));
      canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
      canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
      const body=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if(!body||body.size>8700000)throw Error('size');
      const id='intro-'+uid();
      await api('/board?name='+id,{method:'POST',body,ms:30000});
      d[k]='boards/'+id+'.png';save();notice('');text();show();
    }catch{notice('error')}
    finally{img?.close();uploading=false;root.querySelectorAll('.mi-file button').forEach(b=>b.disabled=false);refreshPresets()}
  }
  function open(on){q('body').hidden=!on;show();if(on)resize()}
  function mount(){
    root=document.getElementById('match-intro');
    d=S.intro=normal(S.intro);step=fx.steps(d)[0]??0;
    if(!Array.isArray(S.introPresets))S.introPresets=[];
    build();setupBox();active=true;text();open(d.enabled);
    q('expand').setAttribute('aria-controls','mi-body');
    q('expand').onclick=()=>open(q('body').hidden);
    q('enabled').onchange=e=>{d.enabled=e.target.checked;if(d.enabled)open(true);save()};
    for(const [i,[key]] of fx.cards.entries())q(key).onchange=e=>{
      d[key]=e.target.checked;
      show(d[key]?i:fx.steps(d)[0]??0);save();
    };
    q('play').onclick=play;
    q('only').onclick=toggleOnly;
    for(let i=0;i<3;i++)q('step'+i).onclick=()=>show(i);
    for(const k of ['language','theme','when','sky','stadium','city','country','round','tournament','teamSec','venueSec','weatherSec','temp']){
      const e=q(k),num=e.type==='number';
      const change=()=>{
        if(num&&e.value==='')return;
        d[k]=num?normal({[k]:e.valueAsNumber})[k]:e.value;
        if(k==='language')text();
        notice('');
        show(['when','sky','temp','weatherSec'].includes(k)?2:['stadium','city','country','venueSec'].includes(k)?1:['tournament','round','teamSec'].includes(k)?0:step);
        save();
      };
      if(e.tagName==='SELECT')e.onchange=change;else e.oninput=change;
      if(num)e.onchange=()=>e.value=d[k];
    }
    for(const k of ['background','logo']){
      const f=q('file-'+k);
      q('add-'+k).onclick=()=>f.click();
      f.onchange=()=>{const file=f.files[0];f.value='';importImage(k,file)};
      q('clear-'+k).onclick=()=>{d[k]='';text();show();save()};
    }
    q('preset').onchange=applyPreset;
    q('save').onclick=()=>savePreset(false);
    q('update').onclick=()=>savePreset(true);
    q('remove').onclick=removePreset;
    new ResizeObserver(resize).observe(q('view'));
    document.fonts.ready.then(resize);
  }
  return {mount,data,setOutput,refresh:()=>{if(active&&!playing&&!drag&&!q('body').hidden)show()},
    returnTo:()=>{if(active){text();resize()}},leave:()=>{if(playing)show(fx.steps(d)[0]??0)}};
})();
