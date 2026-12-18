/* One saved player list, shared by all the Stats leaderboards. */
window.StatsTab=(()=>{
 const labels={all:'All stats',goals:'Goals',assists:'Assists',clean:'Cleansheets',motm:'MOTM',mentions:'Mentions',
               yellow:'Yellow Cards',red:'Red Cards',total:'Total Cards'};
 const main=['goals','assists','clean','motm','mentions'],cards=['yellow','red','total'];
 const overview=[...main,'total'];
 const columns=k=>k==='all'?[...main,...cards]:k==='total'?cards:[k];
 const name=s=>s.trim().replace(/^@/,'');
 const key=s=>name(s).toLowerCase();
 // PCS Season 4, InternationalSquads, gid 1111524302. Local snapshot, 18 December 2026.
 const squads=[
   ['Albania','al','JFLEVOUBAN7D shikign XIX_Raposinhaff seehugo rtxxxxxxxxx1 NewJhzin feliipeecf zico_alt123 Weeratinho2 Robertinhowkk nayr0xp ZvzinOfc Cabelomps UmAlieNI'],
   ['Austria','at','kvbber pinguimmorningstar plaetini Iabubruno YutotosoBr xablauIpz kyniesta bobodadogo yoursunspoken Greninjayiu BrianFalc0n primedylz dinzeki m_llyn4'],
   ['Belgium','be','jalebzz vastoragecalvo smolksecundariocdt6 shevgng twirlyclack eikeaura2 blazeenyaa drikasragecalvo mmaktx dutt_110 blink_Du henriquebr232pc invictuseli'],
   ['Croatia','hr','NARUTOBOY67678 SADBOY_SASUKE2000 lewascrolled math090989087 brosimiwhwinerr heytorrr68 sousachiief tsugekii 4felipeeZ Cjsans56789 doouueee padoleoelipe andreliveq4 26vixxy'],
   ['Czechia','cz','Dismalbeni vrnpzz piloynaldo Frosttery Rhuanzada190 rocha90 RafaelGlico145 Tobiascraft321 vezuuro eRaaaaaz pret_oncio Ax7Shottz Rxxfaael veilwerr'],
   ['Denmark','dk','douguillot flashfinndido adriieIl Plug_ll roIIingtrax mxrqu5s LuizDoVasco_YK martin_nico18 nsoovan Layon_Gamer9 iiaywinn8 IneOBrb ie3ie7e3y8e mvluzur'],
   ['England','gb-eng','DanieIzoka arkhampecinha Ibvgooou justsonicc10 Vitin_auraego clockzawa h1nxxy yo5zi ZOKAZOKAZOKAZOK_A kauanCDT1 dariofelipe2 Derickalt111 matsugekii zgrezz'],
   ['France','fr','jessnaldo lxquimi Diip3r shockzadaaaa Gabriel_brocador Iop5nn rqfaeel meuovwo719 ttuxrv deideiBL BrazIx_Hexa2030 jucobala17 BaconTactico1'],
   ['Greece','gr','infectedbloodbf XIBenXI SkunkFailed leonardocp7 TutucaTokenRoads rnarquinhoss ttheek riickof Direzy3K uf0w v0zsless irradial davivlosV'],
   ['Germany','de','chiariXVI TutuzinxPro ArthurRBArthur JOAO_XDKAPAKAPA 7UndeaDdosparanaue hgprodigy gwgaz1nDDDD CAPIITAAOOO luizotavio76542 xkahzyfallcon M2banido llmancy lIsyncz irrynk'],
   ['Hungary','hu','trueplarium ceozinhoword shzkIll Faabriiciio inzacamus guiruzesnky braianyfui ContaMPS MelvezV rainlol65 jv1v1h 54XBN vytreaI vecenzii'],
   ['Iceland','is','Jouheki SamBlox_Xd buiderbear ZLuxHunter nandinthemonkey llpiiettro lIuckz graveyarddam M4_nickzt 17vval th7xzy rayan77cvrg Dzueky bryan_8793'],
   ['Italy','it','tottxii smottii MiguelCalebeGamer202 llriique PenzoLenzo frotacdd12 pIaatini Allan9919 DavidXssdf novaes_wc Dogao_alt11 mitchwzx7 Cantrevaa_xl'],
   ['Netherlands','nl','3qu XapokaZ xinguilinguiMPS destt_ro irineudosparanaue spinnyclack asap_yuri puyafon rayshford Irinparaense muzziogoatjk srwum yugikoph arctovii'],
   ['Norway','no','doomosoo eosvle emanvoel EmiBatatafrita hopeIessking gianzzvb 4IgorF naruto_uzumaki1al Camisa1MPS sheriiffy keoszu Seisback 4n1ma1_l0ver IgorArchanjo2'],
   ['Portugal','pt','veeznoo ruanxyb YeirCox llkauee poortilanoo clampedbyleo jojocascored t4llezs ksat GarganzoIIi ThwagoDosPrivado Thizztt dyvbaIa gatinho_c77'],
   ['Poland','pl','guigusline4 julioual210 ryannmosquito ScytheTT pxdrisk Manterob jubijr3 greemiistaa Iockzed bornfromsilence Kidzynzz joaogmm pvdrosantiago'],
   ['Scotland','gb-sct','homboloformega 21nnicoo josuejhki Raulito008NOOB21 arlnho moisstido_ofc ryanzxc112 DIEGOGLOKFF Kraken_p23 xKyunoo caue_doid 444yndr RelixMoon Miguelito62556br'],
   ['Serbia','rs','Gabrielgenius123 Alexguilherme1617 zLonxvoo k5uann natanbonitao4 a_rthvrr alaxtkzrf vaareIa ThunderXY43 suvinnic isaac_vich Isaquebr370 kauzetetefefe'],
   ['Spain','es','brvnofalcon FeliipeeF Tubers93_isbackdie ttrispil guto65 Franziini vnpthu om_ena RolonilsonShow iwontgetseen'],
   ['Sweden','se','lvan65q thunder65q nikinho561 brpolido25353314 jppsar Iuravzn passiini xenzloo swizp faitaooo teudoexercitobr MarceI0O SAMUEL92927E_COM yukihntw'],
   ['Switzerland','ch','8_xvi alyxdxx jonoc Bklevi124 adrianhenrique_26 17aIf fvzaro loyaIbound Ieebaio uphol_2ik nien0w creponhaa vxrtexzx HeartDrmz'],
   ['Türkiye','tr','beastsxc felioudelrey vpemu o_Floor 17cupxc Luccabs161010 bobbiosc_hnz picapaudelrey Izuman4336 5jaosen akaPIaat janeeatsfudge fosdel21 smellypoopoobumbum67'],
   ['Ukraine','ua','prayforleston limonculpa KIBI_YETES Soulaccount Ale_One Naczkaa10 bxzconn ItzRealNexus Enz0_343 goIicia jpjunes xlautty99XRY lazaros1152 prayforslatt']
 ];
 const teamList=squads.map(([team,flag])=>({team,flag}));
 const unassigned='Other players';
 const teamOf=p=>p.team||unassigned;
 function seedSquads(s){
   if(s.pcsRoster===1)return false;
   const byName=new Map(s.players.filter(p=>key(p.who)).map(p=>[key(p.who),p]));
   s.players=s.players.filter(p=>key(p.who)||Object.keys(p).some(k=>labels[k]&&p[k]));
   for(const [team,,names] of squads)for(const who of names.split(' ')){
     const old=byName.get(key(who));
     if(old)old.team||=team;
     else{s.players.push({who,team});byName.set(key(who),s.players.at(-1))}
   }
   s.pcsRoster=1;return true;
 }
 let filterTeam='',query='',portraits;
 const expanded=new Set();
 const countOf=n=>Math.min(99999,Math.max(0,Math.trunc(+n)||0));
 const value=(p,k)=>k==='total'?countOf(p.yellow)+countOf(p.red):countOf(p[k]);
 function rank(players,k){
   const seen=new Set(),list=[];
   for(const p of players){
     const id=key(p.who);
     if(!id||seen.has(id))continue;
     seen.add(id);list.push({p,value:value(p,k)});
   }
   list.sort((a,b)=>b.value-a.value);
   list.forEach((r,i)=>r.pos=i&&r.value===list[i-1].value?list[i-1].pos:i+1);
   return list;
 }
 function leaders(list){
   return Array.from({length:5},(_,i)=>{
     const r=list[i];
     return r?{id:key(r.p.who),pos:r.pos,n:name(r.p.who),value:r.value,img:r.p.img||''}:
       {id:'empty-'+i,n:'',pos:i+1};
   });
 }
 const current=()=>S.stats;
 function view(){
   const s=current(),all=s.cat==='all';
   const g=(all?overview:[s.cat]).map(k=>{
     const list=rank(s.players,k),rows=leaders(list);
     if(all&&k==='total')list.slice(0,5).forEach(({p},i)=>{
       rows[i].yellow=value(p,'yellow');rows[i].red=value(p,'red');
     });
     return {n:k,label:labels[k],rows};
   });
   return {stat:s.cat,title:all?'PLAYER STATS':labels[s.cat].toUpperCase(),...GroupTab.picOf(s.theme),g};
 }
 const button=(label,click,cls)=>{const b=mk('button',cls,label);b.type='button';b.onclick=click;return b};
 const root=()=>$('#stats'),note=t=>{const n=$('#stat-note');if(n)n.textContent=t};
 const liveKey=()=> 'stats:'+current().cat;
 const isLive=()=>window.gLive===liveKey();
 let paints=0,edits,onAirTimer;
 const fields=new Map(),jobs=new Map(),problems=new Map();
 function liveButton(){
   const b=$('#stat-live');if(!b)return;
   const on=isLive();b.textContent=on?'Take off stream':'Show '+labels[current().cat]+' on stream';
   b.setAttribute('aria-pressed',on);
 }
 async function broadcast(quiet=false,off=false){
   clearTimeout(onAirTimer);
   const s=current(),id=liveKey(),secs=s.secs;
   if(!off&&!rank(s.players,s.cat).length)return note('Enter a username first.');
   busyUntil=Date.now()+1500;
   try{
     const r=await api(off?'/hide':'/event',{method:'POST',body:off?'':(secs+.4).toFixed(1)+'\n'+
       JSON.stringify({type:'group',secs,quiet,view:view()})});
     setLive(r.on);if(!off&&r.on==='event'&&!r.why)window.gLive=id;
     note(r.why||'');
   }catch{note('Could not reach OBS. Check that it is open.')}
   liveButton();
 }
 async function paint(){
   const c=$('#stat-preview'),n=++paints;if(!c)return;
   const v=view(),tmp=mk('canvas');
   try{
     const parts=await Groups.make(v);
     await Groups.paint(tmp,v,true,parts.filter(i=>i.id!=='row'));
     if(n!==paints||!c.isConnected)return;
     c.getContext('2d').drawImage(tmp,0,0);
     const layer=c.parentElement.querySelector('.stat-motion');
     if(layer.theme!==current().theme){layer.replaceChildren();layer.tiles=[];layer.theme=current().theme}
     layer.tiles=Groups.statSwap(layer.tiles,parts.filter(i=>i.id==='row'),i=>{
       const tile=mk('canvas');tile.width=i.w;tile.height=i.h;tile.it=i;
       Object.assign(tile.style,{left:i.x/19.2+'%',top:i.y/10.8+'%',width:i.w/19.2+'%',height:i.h/10.8+'%'});
       i.paint(tile.getContext('2d'));layer.append(tile);return tile;
     });
     c.setAttribute('aria-label',v.g.map(g=>g.label+' top five. '+g.rows.filter(r=>r.n).map(r=>r.pos+'. '+r.n+' '+r.value).join(', ')).join('. '));
   }catch{note('Could not draw this look. Try another theme.')}
 }
 function refresh(){
   const s=current(),list=rank(s.players,s.cat),positions=new Map(list.map(r=>[r.p,r.pos]));
   for(const [p,f] of fields){
     const pos=positions.get(p),dup=!!key(p.who)&&!pos;
     f.pos.textContent=pos?'#'+pos:'–';
     f.pos.classList.toggle('top',!!pos&&list.slice(0,5).some(r=>r.p===p));
     f.user.setAttribute('aria-invalid',dup);
     f.user.title=dup?'This username is already listed. Edit the first entry.':'';
     f.hint.textContent=dup?'Already listed':problems.get(p)||'';
     if(f.sum)f.sum.textContent=value(p,'total');
     if(f.face.dataset.url!==(p.img||'')){
       f.face.dataset.url=p.img||'';f.face.textContent='';
       if(p.img){
         const pic=new Image();pic.alt='';pic.src=p.img;
         pic.onerror=()=>{if(pic.isConnected){p.img='';lookup(p,true)}};
         f.face.append(pic);
       }
     }
     if(!p.img)f.face.textContent=name(p.who).slice(0,2).toUpperCase()||'+';
   }
   $('#stat-n').textContent=list.length===1?'1 player':list.length+' players';
   $('#stat-live').disabled=!list.length&&!isLive();$('#stat-png').disabled=!list.length;
   liveButton();
 }
 function changed(){
   save();refresh();
   loadLeaders();
   clearTimeout(edits);edits=setTimeout(paint,75);
   clearTimeout(onAirTimer);
   if(isLive())onAirTimer=setTimeout(()=>{if(isLive())broadcast(true,!rank(current().players,current().cat).length)},400);
 }
 const roster=()=>[S.home,S.away].flatMap(t=>[...slots(t).map(a=>t.players[a.i]),...t.subs]).filter(p=>p.who);
 // Avoid hundreds of simultaneous avatar lookups. Prioritise the players who are on screen.
 function needPhoto(p){
   if(p&&key(p.who)&&!p.img&&!jobs.has(p)&&!problems.has(p))lookup(p);
 }
 function loadLeaders(){
   const s=current();
   for(const k of s.cat==='all'?overview:[s.cat])rank(s.players,k).slice(0,5).forEach(r=>needPhoto(r.p));
 }
 // Reuse line-up thumbnails when available. Store small local images so OBS and PNG exports work offline.
 function lookup(p,fresh=false){
   const who=name(p.who),token={};
   jobs.set(p,token);problems.delete(p);
   if(!who){jobs.delete(p);return}
   const valid=()=>jobs.get(p)===token&&key(p.who)===key(who)&&current().players.includes(p);
   problems.set(p,'Loading…');
   setTimeout(async()=>{
     if(!valid())return;
     try{
       let r=!fresh&&roster().find(a=>a.head&&key(a.user||a.who)===key(who));
       if(!r)for(let i=0;i<50;i++){
         if(!valid())return;
         r=await api('/lookup?who='+encodeURIComponent(who)+(fresh&&!i?'&fresh=1':''));
         if(r.state!=='wait')break;
         await new Promise(done=>setTimeout(done,400));
       }
       if(!valid())return;
       if(!r.head)throw Error(r.state==='missing'?'Not found':'No image');
       const pic=await Kit.im(r.head);
       if(!valid())return;
       const c=mk('canvas');c.width=c.height=200;
       const ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(pic,0,0,200,200);
       const body=await new Promise(done=>c.toBlob(done,'image/png'));
       if(!valid())return;
       const file=await api('/render?name=stats-'+r.id,{method:'POST',body});
       if(!valid())return;
       p.img=file.url;problems.delete(p);
     }catch(err){
       if(!valid())return;
       problems.set(p,err.message==='Not found'?'Not found':'No image');
     }
     jobs.delete(p);save();refresh();
     const s=current(),visible=(s.cat==='all'?overview:[s.cat]).some(k=>rank(s.players,k).slice(0,5).some(r=>r.p===p));
     if(visible&&p.img)changed();
   },fresh?0:550);
 }
 function playerRow(p){
   const s=current(),r=mk('div','stat-row'),pos=mk('b'),user=mk('input'),hint=mk('small'),
     face=button('',()=>{if(name(p.who)){lookup(p,true);refresh()}},'stat-face');
   face.title='Refresh headshot';face.setAttribute('aria-label',face.title);
   const f={pos,user,face,hint};fields.set(p,f);
   const wrap=mk('div','stat-user');wrap.append(user,hint);
   user.placeholder='Roblox username';user.maxLength=26;user.value=p.who;user.spellcheck=false;
   user.setAttribute('aria-label','Roblox username');user.autocomplete='off';
   user.oninput=()=>{
     if(key(user.value)!==key(p.who)){p.img='';p.who=user.value;lookup(p)}
     else p.who=user.value;
     changed();
   };
   user.onchange=()=>{user.value=p.who=name(user.value);changed()};
   if(s.cat!=='all')r.append(pos);
   r.append(face,wrap);
   for(const k of columns(s.cat)){
     if(k==='total'){f.sum=mk('b','stat-sum');r.append(f.sum);continue}
     const input=mk('input');input.type='number';input.min=0;input.max=99999;input.value=value(p,k);
     input.setAttribute('aria-label',labels[k]);input.onfocus=()=>input.select();
     input.oninput=()=>{p[k]=countOf(input.value);changed()};
     input.onchange=()=>input.value=value(p,k);
     r.append(input);
   }
   const del=button('×',()=>{
     if(name(p.who)&&!del.dataset.sure){
       del.textContent='✓';del.dataset.sure='1';note('Press ✓ to remove '+name(p.who)+' from every category.');
       setTimeout(()=>{del.textContent='×';delete del.dataset.sure;if(del.isConnected)note('')},3500);return;
     }
     jobs.delete(p);problems.delete(p);fields.delete(p);
     s.players.splice(s.players.indexOf(p),1);r.remove();note('');
     renderTeams();changed();
   },'stat-del');
   del.title='Remove from all categories';del.setAttribute('aria-label',del.title);
   r.append(del);r.onkeydown=e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();addPlayer(teamOf(p))}};
   return r;
 }
 function teamControls(){
   const bar=mk('div','stat-filter'),teams=mk('select'),search=mk('input');
   teams.id='stat-team';teams.setAttribute('aria-label','Filter by national team');
   teams.append(new Option('All teams',''));
   for(const {team} of teamList)teams.append(new Option(team,team));
   teams.append(new Option(unassigned,unassigned));teams.value=filterTeam;
   search.id='stat-search';search.type='search';search.placeholder='Find a player or team';
   search.setAttribute('aria-label',search.placeholder);search.value=query;
   teams.onchange=()=>{filterTeam=teams.value;query=search.value='';renderTeams(true)};
   search.oninput=()=>{query=search.value;filterTeam=teams.value='';renderTeams(true)};
   bar.append(teams,search);return bar;
 }
 function renderTeams(reset=false){
   const body=$('#stat-players'),s=current(),term=key(query);
   const grid=body.parentElement,scroll=reset?0:grid.scrollTop;
   portraits?.disconnect();
   portraits=new IntersectionObserver(entries=>{
     for(const e of entries)if(e.isIntersecting&&e.target.isConnected){
       needPhoto(e.target.player);portraits.unobserve(e.target);
     }
   },{root:grid,rootMargin:'80px'});
   fields.clear();body.replaceChildren();
   for(const {team,flag} of [...teamList,{team:unassigned}]){
     if(filterTeam&&filterTeam!==team)continue;
     const list=s.players.filter(p=>teamOf(p)===team);
     const matchTeam=key(team).includes(term);
     const visible=matchTeam?list:list.filter(p=>key(p.who).includes(term));
     if(!visible.length&&(term||team===unassigned&&!filterTeam))continue;
     const section=mk('section','stat-section'),bar=mk('div','stat-team-bar');
     const open=!!filterTeam||!!term||expanded.has(team);
     const toggle=button('',()=>{
       if(filterTeam||term){filterTeam=query='';$('#stat-team').value=$('#stat-search').value='';expanded.delete(team);renderTeams(true);return}
       if(expanded.has(team))expanded.delete(team);else expanded.add(team);
       renderTeams();
     },'stat-country');
     toggle.setAttribute('aria-expanded',open);
     if(flag){const img=new Image();img.src=Groups.flagUrl(flag);img.alt='';toggle.append(img)}
     const count=visible.length===list.length?list.length+(list.length===1?' player':' players'):visible.length+' / '+list.length;
     toggle.append(mk('strong',null,team),mk('span',null,count));
     const plus=button('+',()=>addPlayer(team),'stat-team-add');
     plus.title='Add player to '+team;plus.setAttribute('aria-label',plus.title);
     bar.append(toggle,plus);section.append(bar);body.append(section);
     if(open)for(const p of visible){
       const row=playerRow(p);row.player=p;section.append(row);portraits.observe(row);
     }
   }
   if(!body.children.length)body.append(mk('p',null,'No matching players or teams.'));
   grid.scrollTop=scroll;refresh();
 }
 function addPlayer(team=filterTeam||unassigned){
   const s=current();let p=s.players.find(a=>teamOf(a)===team&&!name(a.who));
   if(!p){p={who:'',team:team===unassigned?'':team};s.players.push(p)}
   query='';filterTeam=team;$('#stat-team').value=team;$('#stat-search').value='';
   renderTeams();
   fields.get(p).user.focus();refresh();
 }
 function importTeams(){
   const s=current(),seen=new Set(s.players.map(p=>key(p.who)));let n=0;
   for(const a of roster()){
     const who=a.user||a.who;if(seen.has(key(who)))continue;
     const lineTeam=S.home.players.includes(a)||S.home.subs.includes(a)?S.home:S.away;
     const team=teamList.find(t=>key(t.team)===key(lineTeam.name||''))?.team||'';
     seen.add(key(who));const p={who,team};s.players.push(p);lookup(p);n++;
   }
   s.players=s.players.filter(p=>name(p.who)||Object.keys(p).some(k=>labels[k]&&p[k]));
   render();changed();note(n?'Added '+n+' players. Existing totals kept.':'No new players in the line-ups.');
 }
 async function download(){
   try{
     const v=view(),c=await Groups.paint(mk('canvas'),v,true);
     const blob=await new Promise(done=>c.toBlob(done,'image/png'));
     const a=mk('a');a.download='Top 5 - '+labels[v.stat]+'.png';a.href=URL.createObjectURL(blob);
     a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
   }catch{note('Could not save this picture. Try refreshing the headshots.')}
 }
 function select(k){
   const s=current(),next=k==='cards'?(cards.includes(s.cat)?s.cat:'total'):k;
   if(next===s.cat)return;
   const was=isLive();s.cat=next;save();render();if(was)broadcast();
 }
 function preview(c,all){
   const stage=mk('div','stat-stage'),layer=mk('div','stat-motion');layer.setAttribute('aria-hidden','true');stage.append(c,layer);
   (all?overview:['all']).forEach((k,i)=>{
     const box=Groups.statBox(i,!all),b=button('',()=>select(k),'stat-zoom');
     b.title=all?'Zoom into '+labels[k]:'Back to all stats';
     b.setAttribute('aria-label',b.title);
     Object.assign(b.style,{left:box.x/19.2+'%',top:box.y/10.8+'%',width:box.w/19.2+'%',height:box.h/10.8+'%'});
     stage.append(b);
   });
   return stage;
 }
 function render(){
   const s=current(),inCards=cards.includes(s.cat);
   fields.clear();
   const layout=mk('div','gtop'),left=mk('div'),right=mk('div','stat-panel'),c=mk('canvas');
   c.width=1920;c.height=1080;c.id='stat-preview';c.setAttribute('role','img');
   const actions=mk('div','gs2'),live=button('',()=>broadcast(false,isLive()),'go'),png=button('Save picture',download);
   live.id='stat-live';png.id='stat-png';actions.append(live,png);
   const theme=mk('select'),secs=mk('input');
   for(const [id,label] of [['banner','Match current banner'],...Art.groupPics().reverse(),...Art.themes()])theme.append(new Option(label,id));
   theme.value=s.theme;
   if(!theme.value)theme.value=s.theme='banner';
   theme.onchange=()=>{s.theme=theme.value;changed()};
   secs.type='number';secs.min=5;secs.max=280;secs.value=s.secs;
   secs.onchange=()=>{secs.value=s.secs=Math.max(5,Math.min(280,Math.round(+secs.value)||15));save()};
   const settings=mk('div','stat-settings');
   for(const [label,input] of [['Look',theme],['Seconds on stream',secs]]){
     const l=mk('label',null,label);l.append(input);settings.append(l);
   }
   const all=s.cat==='all';
   settings.append(actions);left.append(preview(c,all),settings);
   function tabs(items){
     const bar=mk('div','gv');
     for(const k of items){
       const b=button(labels[k]||'Cards',()=>select(k));
       b.setAttribute('aria-pressed',k==='cards'?inCards:s.cat===k);bar.append(b);
     }
     return bar;
   }
   right.append(tabs(['all',...main,'cards']));if(inCards)right.append(tabs(cards));
   right.append(mk('p',null,all?'Click a table to zoom in. Cards are ranked by total.':'Click the table to return to all six categories.'));
   const tools=mk('div','stat-tools'),n=mk('span');n.id='stat-n';
   tools.append(n,button('Add line-ups',importTeams),button('+ Add player',()=>addPlayer(),'go'));
   const grid=mk('div','stat-grid'+(all?' stat-all':s.cat==='total'?' stat-total':'')),head=mk('div','stat-row stat-head'),body=mk('div');
   body.id='stat-players';
   const short={yellow:'Yellow',red:'Red',total:'Total'};
   if(!all)head.append(mk('span',null,'Rank'));
   for(const label of ['','Username',...columns(s.cat).map(k=>all||s.cat==='total'?short[k]||labels[k]:labels[k]),''])head.append(mk('span',null,label));
   const noteBox=mk('p');noteBox.id='stat-note';noteBox.setAttribute('role','status');
   grid.append(head,body);
   right.append(tools,teamControls(),grid,mk('p',null,'Teams filter the editor only. The top 5 cover all squads. Ties share rank, with earlier entries shown first.'),
     mk('p',null,'Totals are saved across matches. Click a portrait to refresh it.'),noteBox);
   layout.append(left,right);root().replaceChildren(layout);
   loadLeaders();renderTeams();paint();
 }
 function open(){
   if(!s0){root().textContent='Waiting for the match to load…';return}
   const group=S.groups?.find(g=>g.id===S.gsel)||S.groups?.[0];
   S.stats??={players:[],cat:'all',theme:group?.theme||'pcseuro',secs:15};
   if(!isLive())S.stats.cat='all';
   if(seedSquads(S.stats))save();
   render();
 }
 setInterval(()=>{if(current()&&!root().hidden)liveButton()},500);
 return {open,rank,leaders,view,seedSquads};
})();

