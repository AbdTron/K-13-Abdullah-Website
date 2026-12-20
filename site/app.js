const $=selector=>document.querySelector(selector);
const icons={
  chat:'<path d="M3.8 17.1a9.6 9.6 0 1 1 3.4 3.2L2.4 21.6Z"/><path stroke-width="1.45" d="M8.9 7.1c.5-.2.9 0 1.1.5l.9 2.1c.1.4 0 .7-.3 1l-.8.8a8 8 0 0 0 3 3l.9-1c.3-.3.6-.4 1-.2l2 .9c.5.2.7.6.5 1.1-.4 1.3-1.6 2.1-3 1.8a10.3 10.3 0 0 1-7.1-7.3c-.2-1.2.6-2.3 1.8-2.7Z"/>',
  controls:'<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="17" r="2"/>',
  cube:'<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5"/>',
  section:'<path d="M3 21h18M5 21V3h14v18M5 8h14M5 13h9M5 17h14M10 3v18"/>',
  layers:'<path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
  moon:'<path d="M20.8 13.1A9 9 0 0 1 10.9 3.2a9 9 0 1 0 9.9 9.9Z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  diagonal:'<path d="M6 18 18 6M6 6h12v12"/>',
  arrow:'<path d="M3 12h17m-7-7 7 7-7 7"/>',
  back:'<path d="M21 12H4m7-7-7 7 7 7"/>',
  pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.65"/>',
  drag:'<path d="M7.4 12V6.3a1.6 1.6 0 1 1 3.2 0V11 4.4a1.6 1.6 0 1 1 3.2 0V11 6.2a1.6 1.6 0 0 1 3.2 0V12 9a1.65 1.65 0 0 1 3.3 0v5.2c0 4.5-2.9 7.5-7 7.5-3.8 0-5.5-1.9-7.7-4.9l-2.3-3.1c-1.4-2.1.6-3.5 2.2-2.3l1.9 1.7z"/>',
  mouse:'<rect x="5.5" y="2" width="13" height="20" rx="6.5"/><path d="M12 6v4"/>',
  minus:'<path d="M5 12h14"/>',plus:'<path d="M5 12h14M12 5v14"/>',
  reset:'<path d="M3 10a9 9 0 1 1 1 7M3 4v6h6"/>',
  expand:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5"/>',
  collapse:'<path d="M4 9h5V4m11 5h-5V4M9 20v-5H4m16 0h-5v5"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  menu:'<path d="M3 7h18M3 12h18M3 17h18"/>',
  plan:'<path d="M3 3h18v18H3zM3 12h8m-1-1V3m4 12h7M9 18v3"/>',
  download:'<path d="M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  share:'<circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><circle cx="6" cy="12" r="3"/><path d="m8.6 10.5 6.8-4m-6.8 7 6.8 4"/>',
  copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M4 16V4h12"/>',
  move:'<path d="M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3"/>'
};
const icon=name=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">'+icons[name]+'</svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const P=PlazaPlans, {levels,ids}=P, data=window.plazaDirectory;
const statusNames={available:'Available',occupied:'Occupied',enquire:'Enquire'};
const level=code=>levels[ids.indexOf(code)];
const safe=text=>String(text||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const chip=code=>'<span class="chip '+safe(data.levels[code].status)+'">'+(data.levels[code].status==='available'&&spaceFor(code).parts.length>1?'Available together':statusNames[data.levels[code].status]||'Enquire')+'</span>';
const app=$('#app'),viewport=$('#viewport'),art=$('#illustration'),panel=$('#panel'),sheet=$('#sheet'),pop=$('#popup');
let code=null,together=false,split=false,surroundings=false,section=false,plan=false,enlarged=false,model,artZoom=1,panX=0,panY=0,timer;
const rail=$('.rail');
// The viewer always has eight levels. One lease may cover more than one level.
const combined=data.combined&&data.levels.G.status===data.levels.M.status;
const spaces=levels.filter(f=>!(combined&&f.id==='M')).map(f=>{
  const group=combined&&f.id==='G',parts=group?['G','M']:[f.id];
  const area=parts.reduce((sum,id)=>sum+Number(level(id).area.replaceAll(',','')),0).toLocaleString('en-US');
  return {id:f.id,name:group?'Ground floor + mezzanine':f.name,parts,area,status:data.levels[f.id].status};
});
const spaceFor=id=>spaces.find(s=>s.parts.includes(id));
const available=spaces.filter(s=>s.status==='available');
const vacantLevels=available.flatMap(s=>s.parts);
const availableArea=vacantLevels.reduce((sum,id)=>sum+Number(level(id).area.replaceAll(',','')),0).toLocaleString('en-US');
const phone=(data.whatsapp||'').replace(/\D/g,'');
function chatLink(label,message,style){
  const url='https://wa.me/'+phone+'?text='+encodeURIComponent(message);
  return '<a class="chat '+style+'" href="'+url+'" target="_blank" rel="noopener noreferrer">'+icon('chat')+label+icon('diagonal')+'</a>';
}
if(available.length){
  const cta=$('#vacancies');
  cta.hidden=false;
  cta.innerHTML='<span>View '+available.length+' available '+(available.length===1?'space':'spaces')+'</span><span>'+available.length+' available</span>'+icon('arrow');
  $('#explore').className='explore';
}
function stairButtons(id){
  const link=$('#stairLink');
  const targets={G:['M','B'],M:['G'],B:['G']}[id];
  link.hidden=!model||plan||!targets;
  if(link.hidden)return;
  link.innerHTML=targets.map(to=>{
    const up=ids.indexOf(to)>ids.indexOf(id);
    return '<button class="'+(up?'up':'down')+'" data-to="'+to+'" aria-label="'+(up?'Up':'Down')+' to the '+level(to).name.toLowerCase()+'">'+icon('arrow')+level(to).name+'</button>';
  }).join('');
  link.querySelectorAll('button').forEach(b=>b.onclick=()=>goto(b.dataset.to));
}
function fitPlans(){
  const top=$('main').getBoundingClientRect().bottom+10;
  app.style.setProperty('--plan-top',top+'px');
}
const measureContent=new ResizeObserver(fitPlans);
measureContent.observe($('main'));measureContent.observe(app);
const tags=$('#tags');
for(const f of levels){
  const btn=document.createElement('button'),d=data.levels[f.id];
  btn.innerHTML=f.id+' <small>'+safe(d.tenant||(d.status==='available'?(spaceFor(f.id).parts.length>1?'G + M':'Available'):f.name))+'</small>';
  btn.dataset.code=f.id;btn.setAttribute('aria-label',btn.textContent+' · Open '+f.name.toLowerCase());
  btn.onclick=()=>goto(f.id);btn.onpointerenter=()=>hover(f.id);btn.onpointerleave=()=>hover(null);
  tags.append(btn);
}
const floorButtons=[null,...ids.slice().reverse()].map(id=>{
  const title=id?level(id).name:'All floors',b=document.createElement('button');
  b.setAttribute('aria-label',title);b.dataset.level=id||'';
  if(id&&data.levels[id].status==='available'){
    b.classList.add('vacant');b.setAttribute('aria-label',title+(spaceFor(id).parts.length>1?', available together as ground and mezzanine':', available'));
  }
  b.innerHTML=(id||icon('layers'))+' <span>'+title+'</span>';
  if(id)b.setAttribute('aria-label',id+' '+b.getAttribute('aria-label'));
  b.onclick=()=>{if(!id&&!code&&!split&&!section&&!surroundings)reset();else goto(id,plan)};
  b.onpointerenter=e=>{if(e.pointerType==='mouse'&&!code)hover(id)};
  b.onpointerleave=()=>hover(null);
  rail.append(b);return b;
});
function hover(id,e){
  if(!code&&!surroundings)model?.highlight(id);
  floorButtons.forEach(btn=>btn.classList.toggle('hot',!!id&&btn.dataset.level===id));
  Array.from(tags.children).forEach(btn=>btn.classList.toggle('hot',btn.dataset.code===id));
  pop.hidden=!(id&&e);
  if(!pop.hidden){
    const d=data.levels[id],summary=d.tenant||(d.status==='enquire'?'':spaceFor(id).parts.length>1&&d.status==='available'?'Available with '+(id==='G'?'mezzanine':'ground'):statusNames[d.status]);
    pop.textContent=level(id).name+(summary?' · '+summary:'');
    pop.style.left=Math.min(e.clientX,innerWidth-pop.offsetWidth-22)+'px';pop.style.top=e.clientY+'px';
  }
}
function toast(text){
  const n=$('#notice');n.textContent=text;n.hidden=false;
  clearTimeout(timer);timer=setTimeout(()=>n.hidden=true,3500);
}
try{model=createPlaza(viewport,goto,hover)}catch(err){
  console.warn('Using the 2D plaza view.',err);app.classList.add('no3d');
  viewport.querySelector('canvas')?.remove();
  toast('3D unavailable in this browser. Explore the 2D plans instead.');
}
function showLocation(){
  model?.cancelTour();
  if(!model){openPanel('location');return}
  goto('surroundings');
}
function goto(id,asPlan=false){
  if(panel.open)panel.close();
  const next=(id||'')+(asPlan&&id?'/plan':'');
  if(location.hash.slice(1)!==next)location.hash=next;
}
function navigate(){
  const [part,sub]=location.hash.slice(1).split('/');
  const previousFloor=together?'GM':code;
  const wasArea=surroundings,enterFloor=!code&&!section&&!wasArea;
  closeTools();
  hover(null);
  together=!!(model&&combined&&part==='GM');
  code=part==='GM'?'G':ids.includes(part)?part:null;
  plan=!!code&&!together&&(sub==='plan'||!model);
  surroundings=!!model&&part==='surroundings';
  section=part==='section';
  split=!!model&&part==='split';
  if(code||surroundings)enlarged=false;
  update();
  const selectedFloor=together?'GM':code;
  if(selectedFloor && selectedFloor!==previousFloor){
    window.trackPlaza('floor_select',{
      floor_id:selectedFloor,
      floor_name:together?'Ground floor + mezzanine':level(code).name,
      view_mode:plan?'plan':together?'combined':'3d'
    });
  }
  if(surroundings && !wasArea)window.trackPlaza('central_square_view');
  if(part==='available')openPanel('available');
  if(code&&sub==='enquire')openPanel('lease',code);
  if(!model&&part==='surroundings')openPanel('location');
  if((wasArea!==surroundings||enterFloor&&code&&!plan)&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const block=$(surroundings?'#areaIntro':code?'#detail':'#intro');
    block.getAnimations().forEach(animation=>animation.cancel());
    block.animate([{opacity:0,translate:'0 10px'},{opacity:1,translate:'0 0'}],
      {duration:420,easing:'cubic-bezier(.22,.7,.22,1)'});
  }
}
window.addEventListener('hashchange',navigate);
function activeNav(dialog){
  const active=dialog==='directory'||dialog==='available'?'directory':dialog==='location'||surroundings?'location':'explore';
  for(const link of document.querySelectorAll('nav>*')){
    const current=(link.dataset.destination||link.dataset.panel||'explore')===active;
    link.classList.toggle('current',current);
    if(current)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
  }
}
function update(){
  activeNav();
  $('#modelHint').hidden=!model||!!code||section||split||surroundings||enlarged;
  $('#locationMode').hidden=!!code;
  $('#locationMode').setAttribute('aria-pressed',surroundings);
  app.classList.toggle('overview',!code);
  const info=level(code),entry=data.levels[code];
  tags.hidden=!split;
  stairButtons(together?null:code);
  document.title='Abdullah Plaza K13';
  $('#intro').hidden=!!code||surroundings;
  $('#areaIntro').hidden=!surroundings;
  $('#landmarks').hidden=!surroundings;
  $('#floors').hidden=surroundings;
  app.classList.toggle('area',surroundings);
  const detail=$('#detail');
  detail.hidden=!code;
  detail.classList.toggle('duplex',together);
  if(together){
    const occupied=entry.status==='occupied';
    detail.innerHTML='<a href="#" class="back">'+icon('back')+' All floors</a><h1>Ground + mezzanine</h1>'+
      '<div class="stats"><div>'+spaceFor('G').area+' <span>Sq ft covered</span></div><div>2 <span>Levels</span></div></div>'+
      chip('G')+'<p>One lease across two levels. The rear stairs connect the ground floor to the mezzanine overlooking the double-height shopfront.</p>'+
      '<div><button class="primary" data-panel="'+(occupied?'directory':'lease')+'">'+(occupied?'Directory':'Enquire for both')+icon('diagonal')+'</button></div>'+
      '<div class="planLinks"><a href="#G/plan">Ground plan</a><a href="#M/plan">Mezzanine plan</a><button id="inspectStairs" aria-pressed="false">Rear stairs</button></div>'+
      '<button class="facts" data-panel="details">Property details '+icon('plus')+'</button>';
    $('#inspectStairs').onclick=()=>model.inspectStairs();
  }else if(code){
    const occupied=entry.status==='occupied',space=spaceFor(code);
    const pair=space.parts.length===2;
    const bundle=pair?'<button title="View '+(code==='G'?'mezzanine':'ground floor')+'" class="pair" data-code="'+(code==='G'?'M':'G')+'">G + M · '+space.area+' sq ft covered · One lease '+icon('arrow')+'</button>':'';
    detail.innerHTML='<a href="#" class="back">'+icon('back')+' All floors</a><h1>'+info.name+'</h1>'+
      '<div class="stats"><div>'+info.area+' <span>Sq ft covered</span></div><div>'+info.height+' <span>'+(code==='G'?'Rear ceiling':'Ceiling')+'</span></div></div>'+
      chip(code)+(entry.tenant?'<h3>'+safe(entry.tenant)+'</h3>':'')+
      bundle+'<p>'+info.features+'</p>'+(entry.note?'<p class="note">'+safe(entry.note)+'</p>':'')+
      '<div><button class="primary" data-panel="'+(occupied?'directory':'lease')+'">'+(occupied?'Directory':pair?'Enquire for both':'Enquire now')+icon('diagonal')+'</button></div>'+
      '<div class="floor-actions"><button id="shareFloor" aria-label="Share floor" title="Share floor" class="secondary" data-panel="share">'+icon('share')+' Share floor</button>'+
      (plan?'<button id="download" aria-label="Save plan" title="Save plan" class="secondary">'+icon('download')+' Save plan</button>':'')+'</div>';
    if(pair)$('#detail .pair').onclick=e=>goto(e.currentTarget.dataset.code,plan);
    if(plan)$('#download').onclick=()=>savePlan(code);
  }
  floorButtons.forEach(b=>{
    const active=together?['G','M'].includes(b.dataset.level):b.dataset.level===(code||'')&&!section&&!split&&!surroundings;
    b.classList.toggle('selected',active);b.setAttribute('aria-pressed',active);
  });
  const a=$('#viewA'),b=$('#viewB');
  a.innerHTML=icon('cube')+(code?'3D view':'Building');
  b.innerHTML=code?icon('plan')+'Floor plan':icon('layers')+'Split view';
  $('#both').hidden=!model||!combined||!['G','M'].includes(code);
  $('#both').setAttribute('aria-pressed',together);
  if(together){a.innerHTML=icon('cube')+'Ground';b.innerHTML=icon('cube')+'Mezzanine'}
  $('#sectionView').hidden=!!code;
  b.hidden=!model;
  if(!model&&!code){
    a.innerHTML=icon('section')+'Elevation';
    $('#locationMode').title='Map and directions';
  }
  $('#sectionView').setAttribute('aria-pressed',section);
  a.setAttribute('aria-pressed',!together&&!(code?plan:split||section||surroundings));b.setAttribute('aria-pressed',code?plan:split);
  app.classList.toggle('expanded',enlarged);
  const flat=plan||section||!model;
  app.classList.toggle('flat',flat);
  $('#expand').innerHTML=icon(enlarged?'collapse':'expand');
  $('#expand').title=enlarged?'Exit expanded view':'Expand viewer';
  $('#expand').setAttribute('aria-label',$('#expand').title);
  $('.guide').innerHTML=flat?'<span>'+icon('move')+' Drag to pan</span><span>'+(section?'Select a level':'Illustrative plan')+'</span>':
    '<span>'+icon('drag')+' Drag to rotate</span><span>'+icon('mouse')+' Scroll to zoom</span>';
  if(flat){art.innerHTML=section?P.section(data.levels):code?P.plan(code):P.elevation();artZoom=1;panX=panY=0;artTransform()}
  art.hidden=!flat;
  model?.select(together?'GM':code,split,flat,enlarged,surroundings);
}
function savePlan(code){
  const label='Abdullah Plaza K13 · '+level(code).name+' · '+level(code).area+' sq ft covered';
  const drawing=P.plan(code).replace('viewBox="-6 -5 43 72"','viewBox="-6 -10 43 81" width="860" height="1620"')
    .replace('<rect x="-6"','<rect x="-6" y="-10" width="43" height="81" fill="#fffef9"/><text x="15.5" y="-6.8" font-weight="bold" font-size="1.29">'+label+'</text><rect x="-6"')
    .replace('</svg>','<text x="15.5" y="69.2" font-size="1.04">Illustrative layout only. Confirm all dimensions on site.</text></svg>');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([drawing],{type:'image/svg+xml;charset=utf-8'}));
  a.download='Abdullah-Plaza-K13-'+code+'.svg';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
function artTransform(){art.style.transform='translate('+panX+'px,'+panY+'px) scale('+artZoom+')'}
function zoom(f){
  if(art.hidden)return model.zoomBy(f);
  artZoom=Math.max(.65,Math.min(4,artZoom*f));artTransform();
}
function reset(){
  if(art.hidden)model?.reset();
  else{artZoom=1;panX=panY=0;artTransform()}
}
let held;
art.onpointerdown=e=>{if(e.target.closest('a'))return;held=e;art.setPointerCapture(e.pointerId)};
art.onpointermove=e=>{if(held){panX+=e.clientX-held.clientX;panY+=e.clientY-held.clientY;held=e;artTransform()}};
art.onlostpointercapture=()=>held=null;
art.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?1.12:1/1.12)};
const toolToggle=$('#toolToggle');
function closeTools(){toolToggle.setAttribute('aria-expanded','false')}
toolToggle.onclick=()=>toolToggle.setAttribute('aria-expanded',toolToggle.getAttribute('aria-expanded')!=='true');
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('#tools,#toolToggle'))closeTools();
});
document.addEventListener('focusin',e=>{if(!e.target.closest('#tools,#toolToggle'))closeTools()});
$('#more').onclick=()=>zoom(1.2);
$('#less').onclick=()=>zoom(1/1.2);
$('#reset').onclick=reset;
$('#expand').onclick=()=>{closeTools();enlarged=!enlarged;update()};
$('#viewA').onclick=()=>goto(code);
$('#viewB').onclick=()=>together?goto('M'):code?goto(code,true):goto('split');
$('#both').onclick=()=>goto('GM');
$('#sectionView').onclick=()=>goto('section');
$('#theme').onclick=e=>{
  const dark=document.body.classList.toggle('night');
  model?.theme(dark);const btn=e.currentTarget;
  btn.innerHTML=icon(dark?'sun':'moon');btn.title=dark?'Switch to daylight':'Switch to evening';
  btn.setAttribute('aria-label',btn.title);
};
document.addEventListener('keydown',e=>{
  if(panel.open||e.altKey||e.metaKey||e.ctrlKey)return;
  if(e.key==='Escape'&&toolToggle.getAttribute('aria-expanded')==='true'){closeTools();toolToggle.focus();return}
  if(e.key==='Escape'){if(enlarged){enlarged=false;update()}else if(code||split||section||surroundings)goto(null)}
  if(e.key==='+'||e.key==='=')zoom(1.15);
  if(e.key==='-')zoom(1/1.15);
  if(e.key==='0')reset();
  if(e.key?.startsWith('Arrow')&&art.hidden){
    const dx=+(e.key==='ArrowRight')-+(e.key==='ArrowLeft'),dy=+(e.key==='ArrowUp')-+(e.key==='ArrowDown');
    model?.rotate(dx*.2,dy*.1);e.preventDefault();
  }
});
function heading(title){return '<p class="kicker">Abdullah Plaza K13</p><h2 class="title" id="dialogTitle">'+title+'</h2>'}
function spaceCards(list){
  return list.map(s=>'<article class="offer"><h3>'+s.name+'</h3>'+
    '<div>'+s.area+' sq ft covered'+(s.parts.length>1?' · One lease':'')+'</div>'+
    '<div class="parts">'+s.parts.map(id=>'<button data-code="'+id+'">'+icon('cube')+level(id).name+'</button>').join('')+
    (model&&s.parts.length>1?'<button data-code="GM">'+icon('layers')+' Both levels</button>':'')+
    '<button data-panel="lease" data-interest="'+s.id+'">Enquire '+icon('diagonal')+'</button></div></article>').join('');
}
function bindFloors(){
  sheet.querySelectorAll('[data-code]').forEach(b=>b.onclick=()=>goto(b.dataset.code));
}
function vacancies(){
  sheet.innerHTML=heading('Available spaces')+
    '<div class="availability">'+available.length+' listing'+(available.length===1?'':'s')+' · '+vacantLevels.length+' level'+(vacantLevels.length===1?'':'s')+' · '+availableArea+' sq ft covered</div>'+
    '<p>Facing Central Square Park with parking in front. Select a level to explore its layout or enquire about a viewing.</p>'+
    spaceCards(available)+'<p class="disclaimer">Covered areas include shared and service space. Confirm usable area and rent with management.</p>'+
    '<div class="contactRow"><button class="secondary" data-panel="directory">Explore all floors '+icon('arrow')+'</button></div>';
  bindFloors();
}
function directory(initial='all'){
  sheet.innerHTML=heading('Floor directory')+'<input type="search" aria-label="Search floors and tenants" id="search" placeholder="Search by floor or tenant">'+
  '<div class="filters">'+[['all','All floors'],['available','Available'],['occupied','Occupied'],['enquire','Enquire']].filter(([key])=>key==='all'||spaces.some(s=>s.status===key)).map(([key,text])=>
    '<button data-filter="'+key+'">'+text+'</button>').join('')+'</div><div class="rows" aria-live="polite"></div>'+
    '<button class="secondary" data-panel="lease">Enquire about space '+icon('diagonal')+'</button>';
  let filter=initial;
  function render(){
    const term=$('#search').value.toLowerCase().trim();
    sheet.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===filter));
    const matches=levels.slice().reverse().filter(f=>{
      const d=data.levels[f.id];
      return (filter==='all'||filter===d.status)&&[f.id,f.name,d.tenant,d.note,spaceFor(f.id).name].join(' ').toLowerCase().includes(term);
    });
    if(filter==='available'&&matches.length){
      $('.rows').innerHTML=spaceCards(available.filter(s=>matches.some(f=>s.parts.includes(f.id))));
      bindFloors();return;
    }
    $('.rows').innerHTML=matches.map(f=>{
      const d=data.levels[f.id];
      return '<button data-code="'+f.id+'"><strong>'+f.id+'</strong><div class="name">'+f.name+
        '<small>'+(d.tenant?safe(d.tenant)+' · ':'')+f.area+' sq ft'+(spaceFor(f.id).parts.length>1?' · G + M together':'')+'</small></div>'+chip(f.id)+icon('diagonal')+'</button>';
    }).join('')||'<p>'+(term?'No matching floors or tenants.':filter==='available'?'No vacancies are listed yet. Enquire to confirm current availability.':'No floors listed in this category.')+'</p>';
    sheet.querySelectorAll('[data-code]').forEach(b=>b.onclick=()=>goto(b.dataset.code));
  }
  $('#search').oninput=render;
  sheet.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;render()});
  render();
}

function lease(interest){
  const email=data.email||'',chosen=spaceFor(interest||code);
  const options=spaces.filter(s=>s.status!=='occupied');
  sheet.innerHTML=heading('Leasing enquiry')+
    '<label for="pick">Space of interest</label><select id="pick"><option value="">'+(options.length?'Any available space':'Future availability')+'</option>'+
    options.map(f=>'<option value="'+f.id+'" '+(chosen===f?'selected':'')+'>'+f.name+'</option>').join('')+'</select>'+
    '<label for="message">Your message</label><textarea id="message" rows="6"></textarea>'+
    (phone||email?'<div id="links"></div>':'<p>Copy this message to share with plaza management. Online contact details are pending.</p>')+
    '<button id="copy" class="'+(phone||email?'secondary':'primary')+'">'+icon('copy')+' Copy enquiry</button><p role="status" id="feedback"></p>';
  const pick=$('#pick'),message=$('#message');
  function links(){
    const text=encodeURIComponent(message.value);
    if($('#links'))$('#links').innerHTML=(phone?chatLink('Open WhatsApp',message.value,'primary'):'')+
     (email?'<a class="secondary" href="mailto:'+safe(email)+'?subject=Abdullah%20Plaza%20K13%20leasing&amp;body='+text+'">Email management '+icon('diagonal')+'</a>':'');
    $('#feedback').textContent='';
  }
  pick.onchange=()=>{
    const s=spaceFor(pick.value);
    const subject=s?'the '+s.name.toLowerCase().replace(' + ',' and ')+' ('+s.area+' sq ft covered'+(s.parts.length>1?', one lease':'')+')':'commercial space';
    message.value='Hello, I’m interested in leasing '+subject+' at Abdullah Plaza K13, Central Square, DHA Multan. '+
      (options.length?'Could you confirm the rent and usable area, and let me know when I can visit?':'Please let me know when a space becomes available.');
    links();
  };
  message.oninput=links;pick.onchange();
  $('#copy').onclick=async()=>{
    try{await navigator.clipboard.writeText(message.value);$('#feedback').textContent='Enquiry copied. No message was sent.'}
    catch{
      message.focus();message.select();
      $('#feedback').textContent=document.execCommand('copy')?'Enquiry copied. No message was sent.':'Select Copy to copy the highlighted enquiry.';
    }
  };
}
// Both URLs come from the public Share > Embed a map control in Google Maps.
const maps={
  place:'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3445.098534442511!2d71.5537939!3d30.2912564!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x393b352d15009993%3A0x5b89f1647627abfc!2sAbdullah%20Plaza%20K13!5e0!3m2!1sen!2s!4v1797698490494!5m2!1sen!2s',
  approach:'https://www.google.com/maps/embed?pb=!4v1797698566022!6m8!1m7!1sCAoSFkNJSE0wb2dLRUlDQWdJRHEwb0huZGc.!2m2!1d30.29036390593959!2d71.55573628638818!3f298!4f4!5f0.4000000000000002',
  panorama:'https://www.google.com/maps/@30.2903639,71.5557363,0a,97.3y,298h,94t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgIDq0oHndg!2e10?source=apiv3',
  query:'Abdullah+Plaza+K13%2C+Central+Square%2C+DHA+Multan%2C+Pakistan'
};
function locationSheet(){
  const pin=P.mapsLink(data.mapPin);
  const dest=pin||'https://www.google.com/maps/search/?api=1&query='+maps.query;
  const directions='https://www.google.com/maps/dir/?api=1&destination='+maps.query;
  const link=(url,label,style)=>'<a class="'+style+'" href="'+safe(url)+'" target="_blank" rel="noopener noreferrer">'+label+' '+icon('diagonal')+'</a>';
  sheet.innerHTML=heading('Visit the plaza')+
    '<p>K13, Central Square, DHA Phase 1, Multan, Pakistan</p>'+
    '<div class="mapChoices"><button id="areaMap" aria-pressed="true">Map</button><button id="street" aria-pressed="false">Street View</button>'+
    (model&&!surroundings?'<button id="locality">'+icon('cube')+' View surroundings</button>':'')+'</div>'+
    '<div id="mapFrame"></div><p id="mapCaption" lang="en" dir="ltr" aria-live="polite"></p>'+
    '<div class="mapActions">'+link(directions,'Directions to K13','primary')+link(dest,'Open in Google Maps','external')+'</div>'+
    '<div class="contactRow">'+(phone?chatLink('Chat on WhatsApp','Hello, I would like to arrange a visit to Abdullah Plaza K13, Central Square, DHA Multan.','secondary'):
      '<button class="secondary" data-panel="lease">Arrange a visit '+icon('arrow')+'</button>')+'</div>';
  function loadMap(street){
    $('#areaMap').setAttribute('aria-pressed',!street);
    $('#street').setAttribute('aria-pressed',street);
    const frame=document.createElement('iframe');
    frame.title=street?'Nearby road · Central Square roundabout, July 2021':'Google Maps · Abdullah Plaza K13';
    frame.allowFullscreen=true;
    frame.loading='lazy';
    frame.referrerPolicy='strict-origin-when-cross-origin';
    frame.src=street?maps.approach:maps.place;
    $('#mapFrame').replaceChildren(frame);
    $('#mapCaption').innerHTML=street?
      'Central Square roundabout · July 2021. Nearby road view only. The K13 entrance is not shown. '+link(maps.panorama,'Open Street View','external'):
      'K13 faces Central Square Park (<bdi lang="ur" dir="rtl">سنٹرل اسکوائر پارک</bdi>). Parking is in front of the plaza. '+
      (pin?link(pin,'Entrance pin','external'):'The map pin may sit slightly ahead of the entrance.');
  }
  $('#areaMap').onclick=()=>loadMap(false);
  $('#street').onclick=()=>loadMap(true);
  if($('#locality'))$('#locality').onclick=showLocation;
  loadMap(false);
}
function propertySheet(){
  const facts=rows=>rows.filter(([,value])=>String(value??'').trim()).map(([key,value])=>'<dt>'+safe(key)+'</dt><dd>'+safe(value)+'</dd>').join('');
  const block=(name,rows,open=false)=>{
    const list=facts(rows);
    return list?'<details'+(open?' open':'')+'><summary>'+name+'</summary><dl>'+list+'</dl></details>':'';
  };
  sheet.innerHTML=heading('Property details')+'<p>K13 faces Central Square Park in DHA Multan, with parking in front of the plaza.</p>'+
    block('Building &amp; access',[['Plot','8 marla'],['Frontage × depth','30′ × 60′'],['Levels','8 including basement'],['Total covered area','14,124 sq ft'],['Access','Lift and stairs']],true)+
    block('Hall dimensions from the plans',[level('B'),level('G'),level('M'),level('01')].map(f=>[f.id==='01'?'Floors 1–5':f.name,f.hall]))+
    block('Available spaces',available.map(s=>[s.name,s.area+' sq ft covered']))+
    '<p class="spaceLinks"><a href="/basement/">Basement</a> · <a href="/ground-mezzanine/">Ground floor + mezzanine</a></p>'+
    '<p class="footnote">Covered area includes shared and service areas, including 150 sq ft of rooftop service space. Hall dimensions are from the proposed drawings. Verify usable areas, layout and finishes on site.</p>'+
    '<button class="primary" data-panel="location">'+icon('pin')+' Location &amp; parking</button>';
  if(location.protocol==='file:'){
    for(const link of sheet.querySelectorAll('.spaceLinks a')){
      link.href=link.getAttribute('href').slice(1)+'index.html';
    }
  }
}
function openPanel(type,interest){
  closeTools();model?.cancelTour();activeNav(type);
  if(type==='directory')directory();
  if(type==='available')vacancies();
  if(type==='lease')lease(interest);
  if(type==='share'&&code){
    const current=code;
    shareListing({info:level(current),space:spaceFor(current),directory:data,model,sheet,icon,heading,download:()=>savePlan(current)});
  }
  if(type==='location')locationSheet();
  if(type==='details')propertySheet();
  panel.classList.toggle('location',type==='location');
  if(type==='menu')sheet.innerHTML=heading('Explore')+
    '<button class="menuLink" id="all">View building '+icon('cube')+'</button>'+
    (available.length?'<button class="menuLink" data-panel="available">Available spaces '+icon('arrow')+'</button>':'')+
    ['directory','location','lease'].map((t,i)=>'<button class="menuLink" '+(t==='location'?'data-destination':'data-panel')+'="'+t+'">'+['Floor directory','Location','Leasing enquiry'][i]+icon('arrow')+'</button>').join('');
  if($('#all'))$('#all').onclick=()=>goto(null);
  panel.classList.toggle('listing',type==='directory'||type==='available');
  if(!panel.open)panel.showModal();
  else panel.querySelector('.close').focus({preventScroll:true});
  panel.scrollTop=0;
}
document.addEventListener('click',e=>{
  const chat=e.target.closest?.('a.chat');
  if(chat){
    const visit=!!chat.closest('.contactRow');
    const interest=visit?'':$('#pick')?.value;
    const selected=interest?spaceFor(interest):null;
    let space='general';
    if(selected)space=selected.parts.length>1?'ground-mezzanine':selected.id==='B'?'basement':selected.id;
    window.trackPlaza('whatsapp_click',{
      page_context:visit?'location':'leasing',
      space_interest:visit?'visit':space
    });
  }
  if(e.target.closest?.('[data-destination="location"]')){showLocation();return}
  const trigger=e.target.closest?.('[data-panel]');
  if(trigger)openPanel(trigger.dataset.panel,trigger.dataset.interest);
});
panel.addEventListener('close',()=>{if(!panel.open){activeNav();$('#mapFrame')?.replaceChildren()}});
$('.close').onclick=()=>panel.close();
panel.onclick=e=>{if(e.target===panel)panel.close()};
document.querySelectorAll('header a').forEach(a=>a.onclick=e=>{e.preventDefault();goto(null)});
navigate();
model?.welcome();
