/* Shared by the OBS source and the Line-ups editor. No network requests except local art. */
window.MatchIntro = (() => {
  const languages = ['en','pt','es'];
  const times = ['day','afternoon','evening','night'];
  const skies = ['clear','partly','cloudy','rain','storm','snow','fog','wind'];
  const words = {
    day:['Day','Dia','Día'], afternoon:['Afternoon','Tarde','Tarde'],
    evening:['Evening','Entardecer','Atardecer'], night:['Night','Noite','Noche'],
    clear:['Clear','Céu limpo','Despejado'], partly:['Partly cloudy','Parcialmente nublado','Parcialmente nublado'],
    cloudy:['Cloudy','Nublado','Nublado'], rain:['Rainy','Chuvoso','Lluvioso'], storm:['Thunderstorm','Trovoada','Tormenta'],
    snow:['Snowy','Neve','Nieve'], fog:['Foggy','Neblina','Niebla'], wind:['Windy','Ventania','Ventoso'],
    weather:['Match conditions','Condições do jogo','Condiciones del partido'],
    home:['Home','Casa','Local'],away:['Away','Visitante','Visitante'],stadium:['Stadium','Estádio','Estadio'],
    game:['Matchday','Dia de jogo','Día de partido'],versus:['VS','X','VS']
  };
  const defaults = {enabled:false, language:'en', theme:'auto', tournament:'', round:'', stadium:'', city:'', country:'',
    when:'day', sky:'clear', temp:20, background:'', logo:'', teamSec:5, venueSec:4, weatherSec:4};
  const term = (lang,key) => words[key][Math.max(0,languages.indexOf(lang))];
  const seconds = d => d.teamSec + d.venueSec + d.weatherSec;
  const local = path => typeof path==='string' && /^(?:boards|banners|match|crests)\/[a-zA-Z0-9_-]+\.(?:png|webp|jpe?g)(?:\?\d+)?$/.test(path) ? path : '';
  const el = (parent,cls,text) => {
    const node=document.createElement('div'); node.className='mi-'+cls;
    if(text!=null) node.textContent=text;
    parent.append(node); return node;
  };
  const picture = (parent,path) => {
    const img=new Image(); img.alt=''; img.src=path; img.onerror=()=>img.remove(); parent.append(img); return img;
  };
  const fit=(node,px,min=20)=>{
    node.style.fontSize=px+'px';
    if(node.scrollWidth>node.clientWidth && node.clientWidth)
      node.style.fontSize=Math.max(min,Math.floor(px*node.clientWidth/node.scrollWidth)-1)+'px';
  };
  function icon(sky,when) {
    const cloud='<path fill="#fff" stroke="none" d="M29 78a18 18 0 0 1-1-36 28 28 0 0 1 53-3 20 20 0 0 1 8 39Z"/>';
    const sun=when==='night'?'<path stroke="none" fill="#ffedbc" d="M66 16A40 40 0 1 0 106 69 36 36 0 0 1 66 16"/>' :
      when==='evening'&&sky==='clear'?
      '<path fill="#ffdc75" stroke="none" d="M30 70a30 30 0 0 1 60 0Z"/>'+
      '<path stroke="#ffebad" d="M60 17v10M25 32l7 7M95 32l-7 7M12 55l9 3M108 55l-9 3"/>'+
      '<path d="M11 71h98M26 85h68M46 99h28"/>' :
      '<g class="mi-spin" stroke="#ffcf47"><circle cx="60" cy="60" r="26" fill="#ffca40"/>'+
      Array.from({length:12},(_,i)=>'<path d="M60 14v8" transform="rotate('+i*30+' 60 60)"/>').join('')+'</g>';
    const wind='<path d="M10 47h60a13 13 0 1 0-13-13M20 65h76a12 12 0 1 0-10-19M33 83h33a11 11 0 1 1-11 11"/>';
    const fog='<path d="M14 70h79M25 87h78M41 104h45"/>';
    const effect=sky==='rain'?'<g class="mi-drops" stroke="#8ee0ff"><path d="M34 85l-9 18m32-18-9 18m32-18-9 18m31-18-9 18"/></g>':
      sky==='storm'?'<path class="mi-flash" stroke="none" fill="#ffcd35" d="M60 57h20L64 81h15l-39 37 12-29H38Z"/>':
      sky==='snow'?'<g class="mi-drops" fill="white"><circle cx="32" cy="91" r="2"/><circle cx="58" cy="99" r="2"/><circle cx="86" cy="91" r="2"/></g>':'';
    return '<svg viewBox="0 0 120 120" aria-hidden="true" fill="none" stroke="white" stroke-width="6" stroke-linecap="round">'+
      (sky==='clear'?sun:sky==='wind'?wind:sky==='fog'?'<g transform="translate(14,-1) scale(.78)">'+cloud+'</g>'+fog:
      (sky==='partly'?'<g transform="translate(36,-8) scale(.78)">'+sun+'</g>':sky==='cloudy'?'<g opacity=".56" transform="translate(22,-7) scale(.84)">'+cloud+'</g>':'')+'<g class="mi-cloud" transform="translate(0,6)">'+cloud+'</g>'+effect)+'</svg>';
  }
  // Use the same 1920 x 1080 coordinates for OBS and the scaled editor.
  function place(card,p={}){
    const w=card.offsetWidth,h=card.offsetHeight;
    if(!w||!h)return null;
    const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
    const width=clamp(Math.round(w*(p.sx||1)),Math.round(w*.25),1920);
    const height=clamp(Math.round(h*(p.sy||1)),Math.round(h*.25),1080);
    const left=clamp(Math.round((p.cx??(card.offsetLeft+w/2))-width/2),0,1920-width);
    const top=clamp(Math.round((p.cy??(card.offsetTop+h/2))-height/2),0,1080-height);
    const layer=card.parentElement;
    layer.style.transformOrigin=card.offsetLeft+'px '+card.offsetTop+'px';
    layer.style.transform='translate('+(left-card.offsetLeft)+'px,'+(top-card.offsetTop)+'px) scale('+(width/w)+','+(height/h)+')';
    return {left,top,width,height,w,h};
  }
  function draw(target,m,step,animate=false) {
    const d=m.intro,t=k=>term(d.language,k),look=d.look||{};
    target.replaceChildren();
    const root=el(target,'stage');root.lang=d.language;
    const colors=look.line||['#12B57C','#ff5a14'];
    const accent=look.a||'#12B57C',deep=look.deep||'#06123a';
    for(const [k,v] of Object.entries({deep,accent,base:look.base||'#0a1c4d',light:colors[0],
      rule:'linear-gradient(90deg,'+colors.map((c,i)=>c+' '+i*100/colors.length+'% '+(i+1)*100/colors.length+'%').join(',')+')'}))
      root.style.setProperty('--mi-'+k,v);
    const card=el(root,'card');card.dataset.step=step;
    const location=[d.city,d.country].map(v=>v.trim()).filter(Boolean).join(', ');
    const title=d.tournament.trim()||m.title.trim()||t('game');
    const venue=d.stadium.trim()||m.venue.trim();
    const bg=local(d.background)||local(look.full)||local(look.bg)||'banners/original.png';
    const logo=local(d.logo)||local(d.defaultLogo);
    const art=el(card,'art');art.style.backgroundImage='url("'+bg+'")';
    if(d.background)art.classList.add('mi-custom');
    if(step!==2){
      const header=el(card,'header');
      if(logo)picture(header,logo);
      const h=el(header,'heading',step===1&&d.round.trim()?[d.round.trim(),title].join('  ·  '):title);
      fit(h,step===0?48:32,19);
    }
    if(step===0){
      if(d.round.trim())fit(el(card,'round',d.round.trim()),30);
      const row=el(card,'pair');
      for(const k of ['home','away']){
        const team=m[k],side=el(row,'team'),badge=el(side,'badge');
        const name=team.name||t(k);
        const fallback=()=>{
          const shield=el(badge,'shield',team.short||name.slice(0,3));
          shield.style.backgroundColor=team.color;
          fit(shield,team.short?.length>3?54:68);
        };
        if(local(team.badge)){const img=picture(badge,team.badge);img.onerror=()=>{img.remove();fallback()}}else fallback();
        const text=el(side,'name',name);fit(text,44,19);
        const line=el(side,'line');line.style.backgroundColor=team.color;
        if(k==='home')el(row,'vs',t('versus'));
      }
      if(location||venue)fit(el(card,'foot',location||venue),30);
    }else if(step===1){
      const box=el(card,'venue');
      fit(el(box,'ground',venue||location||t('stadium')),49,22);
      if(venue&&location)fit(el(box,'city',location),34);
    }else{
      const body=el(card,'conditions');
      const sky=el(body,'sky');sky.dataset.when=d.when;sky.innerHTML=icon(d.sky,d.when);
      const desc=el(body,'desc');el(desc,'time',t(d.when));fit(el(desc,'word',t(d.sky)),45,29);
      const temperature=el(body,'temp',new Intl.NumberFormat(d.language,{maximumFractionDigits:1}).format(d.temp)+'°');
      temperature.append(Object.assign(document.createElement('small'),{textContent:'C'}));
    }
    place(card,d.layout?.[step]);
    if(animate) {
      card.animate([{opacity:0,clipPath:'inset(0 49.9%)',transform:'translateY(24px)'},{opacity:1,clipPath:'inset(0 0%)',transform:'none'}],{duration:500,easing:'cubic-bezier(.2,.78,.22,1)',fill:'backwards'});
      const parts=[...card.querySelectorAll('.mi-team,.mi-vs,.mi-venue,.mi-sky,.mi-desc,.mi-temp,.mi-foot')];
      parts.forEach((p,i)=>p.animate([{opacity:0,transform:'translateY(28px)'},{opacity:1,transform:'none'}],
        {duration:440,delay:180+i*65,fill:'backwards',easing:'cubic-bezier(.2,.82,.24,1)'}));
    }
    return card;
  }
  async function play(target,m,wait,onStep=()=>{}) {
    const d=m.intro, durations=[d.teamSec,d.venueSec,d.weatherSec];
    for(let i=0;i<3;i++){
      onStep(i);
      const card=draw(target,m,i,true);
      await wait(durations[i]*1000-390);
      card.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(16px)',clipPath:'inset(48% 0)'}],
        {duration:310,easing:'ease-in',fill:'forwards'});
      await wait(390);
      card.parentElement?.remove();
    }
  }
  return {defaults,seconds,term,times,skies,draw,play,place};
})();
