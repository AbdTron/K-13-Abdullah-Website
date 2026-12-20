// Generate the share image locally from the selected plan and current public listing.
window.shareListing = async function({info,space,directory,model,sheet,icon,heading,download}){
  const listing=directory.levels[info.id];
  const live=/^https?:$/.test(location.protocol);
  sheet.innerHTML=heading('Share this floor')+
    '<canvas class="flyer" width="1080" height="1350" role="img" aria-label="'+info.name+' listing with plan"></canvas>'+
    '<div class="share-options"><button class="primary" disabled id="saveImage">Save image '+icon('download')+'</button>'+
    '<button class="secondary" id="saveDrawing">Save plan '+icon('plan')+'</button></div>'+
    (live?'<button class="secondary" id="copyLink">'+icon('copy')+' Copy floor link</button>':'')+
    '<p id="shareStatus" role="status">Preparing the floor image…</p>';
  const canvas=sheet.querySelector('canvas'),save=sheet.querySelector('#saveImage');
  const status=sheet.querySelector('#shareStatus');
  sheet.querySelector('#saveDrawing').onclick=download;
  if(live){
    const link=new URL(document.querySelector('link[rel=canonical]').href);
    if(info.id==='B'||(space.parts.length>1&&['G','M'].includes(info.id))){
      link.pathname=info.id==='B'?'/basement/':'/ground-mezzanine/';
    }else link.hash=info.id;
    sheet.querySelector('#copyLink').onclick=async()=>{
      try{await navigator.clipboard.writeText(link.href);status.textContent='Floor link copied.'}
      catch{const linkBox=document.createElement('input');linkBox.readOnly=true;linkBox.value=link.href;
        status.replaceChildren(linkBox);linkBox.select()}
    };
  }
  const c=canvas.getContext('2d'),green='#173f35',ink='#162f28',muted='#596c63',paper='#f7f5ee';
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  function text(t,x,y,size,weight=600,color=ink,family='Manrope',max=990){
    c.font=weight+' '+size+'px '+family+', sans-serif';
    c.fillStyle=color;c.fillText(t,x,y,max);
  }
  function lines(t,x,y,width,size,weight=550,color=muted){
    c.font=weight+' '+size+'px Manrope, sans-serif';
    const pieces=[];let row='';
    for(const word of t.split(/\s+/)){
      if(row&&c.measureText(row+' '+word).width>width){pieces.push(row);row=''}
      row+=(row?' ':'')+word;
    }
    if(row)pieces.push(row);
    for(const part of pieces){text(part,x,y,size,weight,color,'Manrope',width);y+=size*1.38}
    return y;
  }
  function rule(y){rect(59,y,962,1.5,'#c9cec3')}
  function loadSvg(markup,w,h){
    const url=URL.createObjectURL(new Blob([markup.replace('<svg ','<svg width="'+w+'" height="'+h+'" ')],{type:'image/svg+xml;charset=utf-8'}));
    const img=new Image();
    img.src=url;
    return img.decode().then(()=>img).finally(()=>URL.revokeObjectURL(url));
  }
  try{
    const image=model?.floorImage();
    const [drawing,elevation]=await Promise.all([
      loadSvg(PlazaPlans.plan(info.id),860,1440),
      image?null:loadSvg(PlazaPlans.elevation(),552,1176),
      document.fonts.load('400 90px Newsreader'),document.fonts.load('650 26px Manrope')
    ]);
    rect(0,0,1080,1350,paper);
    c.save();c.translate(59,40);c.scale(1.24,1.24);c.strokeStyle=green;c.lineWidth=2.7;
    c.stroke(new Path2D('M3 45V18l12-7v34m7 0V9l11-6v42m0-41 11 7v34M9 45V19m18 26V12m12 33V14'));
    c.restore();
    c.letterSpacing='2.8px';
    text('ABDULLAH PLAZA K13',140,82,25,800,green);
    c.letterSpacing='0px';
    c.textAlign='right';text('Central Square, DHA Multan',1021,82,24,600,muted);c.textAlign='left';
    rule(134);
    text(info.name,55,265,102,400,ink,'Newsreader',692);
    const available=listing.status==='available',occupied=listing.status==='occupied';
    const pair=space.parts.length>1;
    const tag=available?(pair?'Available together':'Available to lease'):occupied?'Occupied':'Enquire for availability';
    c.font='700 23px Manrope';const tw=c.measureText(tag).width+52;
    c.beginPath();c.roundRect(1021-tw,195,tw,59,32);
    c.fillStyle=available?green:'#e2e9df';c.fill();
    text(tag,1047-tw,233,23,700,available?'#fff':green);
    const stats=[[info.area+' sq ft','Covered area'],[info.height,info.id==='G'?'Rear ceiling height':'Ceiling height'],pair?[space.area+' sq ft','G + M covered']:['30 ft','Plot frontage']];
    for(const [i,[v,k]] of stats.entries()){
      const x=[60,408,750][i];
      if(i>0)rect(x-52,321,1.5,82,'#c9cec3');
      text(v,x,354,39,700,ink);text(k,x,397,23,550,muted);
    }
    rule(451);
    if(image)c.drawImage(image,23,490,603,550);
    else c.drawImage(elevation,177,470,284,605);
    c.drawImage(drawing,646,472,357,598);
    const details=[pair?'Ground floor and mezzanine offered as one lease.':'',listing.tenant,listing.note||info.features].filter(Boolean).join('  ');
    lines(details,60,1100,960,details.length>165?16:details.length>104?19:23,650,ink);
    text('Illustrative layout. Covered area includes common and service space.',60,1198,20,500,muted);
    rect(0,1222,1080,128,green);
    text(occupied?'Abdullah Plaza K13':'Arrange a visit on WhatsApp',59,1296,29,650,'#fff');
    c.textAlign='right';text('k13plaza.atrons.net',880,1296,25,550,'#dde9df');c.textAlign='left';
    // Render the verified matrix directly to keep local canvas exports origin-clean.
    const matrix=window.plazaQR?.[info.id==='B'?'B':pair?'GM':'home'];
    if(matrix){
      const cell=Math.floor(124/(matrix.length+8)),size=(matrix.length+8)*cell;
      const left=1024-size,top=1286-Math.floor(size/2);
      rect(left,top,size,size,'#fff');
      matrix.forEach((row,y)=>[...row].forEach((bit,x)=>{
        if(bit==='1')rect(left+(4+x)*cell,top+(4+y)*cell,cell,cell,green);
      }));
    }
    const file=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!file)throw Error('Image not available');
    save.disabled=false;
    save.onclick=()=>{
      const url=URL.createObjectURL(file),a=document.createElement('a');
      a.href=url;a.download='K13-Abdullah-Plaza-'+info.name.replace(' ','-')+'.png';
      a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
      status.textContent='Image prepared for download. Nothing has been sent.';
    };
    status.textContent='Save this image to share on WhatsApp. Confirm dimensions and availability before sharing.';
  }catch(error){
    canvas.hidden=true;save.hidden=true;
    status.textContent='The preview could not be created. You can still download the floor plan.';
    console.warn(error);
  }
};
