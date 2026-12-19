// Feet. In plan coordinates the street is at z = 60. Frontage 30', rear 32'3".
// The left edge is held straight for the service core. Locations are schematic.
window.PlazaPlans = (() => {
  const ids = ['B','G','M','01','02','03','04','05'];
  const names = ['Basement','Ground floor','Mezzanine','First floor','Second floor','Third floor','Fourth floor','Fifth floor'];
  const levels = ids.map((id,n) => ({
    id, name:names[n], hall:['19′ 5″ × 52′ 6″','19′ 8″ × 52′ 6″','19′ 8″ × 35′'][n]||'19′ 5″ × 58′ 6″', area:n===2?'1,255':'1,817', height:['10′ 3″','9′','9′'][n] || '10′',
    features:['Open hall, two stores, lift and stairs.', 'Double-height shopfront, kitchen and lift lobby. The rear stairs go up to the mezzanine and down to the basement.',
      'Open hall overlooking the ground floor. Take the rear stairs down to ground or the front stairs up to the first floor.'][n] || 'Open hall, kitchen, washroom and lift access.'
  }));
  const width = z => 32.25 - 2.25*z/60;
  // The same two flights connect the adjoining slabs. The return is shorter.
  const rear={start:20.25,turn:28.15,end:22.05,edge:31.32,back:.55,middle:3.57,front:6.59,first:9,second:7};
  const rises=[11,9.7,9.7,10.6,10.6,10.6,10.6,10.6];
  function layout(id) {
    const basement = id==='B', ground = id==='G', mezz = id==='M', typical=!(basement||ground||mezz);
    const walls=[], doors=[], labels=[], stairs=[], rails=[], columns=[];
    const wall=(x,z,X,Z,t=.44)=>walls.push([x,z,X,Z,t]);
    const door=(x,z,X,Z)=>doors.push([x,z,X,Z]);
    const label=(x,z,str,size=1.4)=>labels.push([x,z,str,size]);
    const front=basement?60:ground?54:mezz?36:60;
    const floor=[[0,0],[width(0),0],[width(front),front]];
    if(mezz) floor.push([9,36],[9,54],[0,54]);
    else floor.push([0,front]);
    const vent=[[.55,10.25],[10.25,10.25],[10.25,15],[.55,15]];
    wall(0,0,width(0),0,.75);
    wall(0,0,0,mezz?54:front,.75);
    wall(width(0),0,width(front),front,.75);
    if(!basement){
      wall(0,5.5,6.5,5.5);wall(6.5,5.5,6.5,6.9);wall(6.5,9.5,6.5,10);
      door(6.5,9.5,6.5,6.9);label(3.3,8,'WC');
    }
    wall(0,10,10.55,10);wall(0,15.25,10.55,15.25);
    wall(10.55,10,10.55,19.6);door(10.55,19.6,10.55,22.5);
    wall(0,22.5,7.4,22.5,.65);wall(7.4,22.5,7.4,30,.65);
    wall(7.4,30,5.2,30,.65);wall(2.2,30,0,30,.65);
    label(5.3,12.88,'Lightwell',1.2);label(5.1,19,basement?'Store':'Kitchen');
    label(3.7,26.5,'Lift');
    if(ground){
      wall(7.4,22.5,11.55,22.5);wall(11.55,22.5,11.55,31.4);
      wall(7.4,27,8.35,27);wall(10.8,27,11.55,27);door(10.8,27,8.35,27);
      wall(11.55,34.6,9,34.6);door(11.55,34.6,11.55,31.4);
      label(9.5,23.65,'WC',1.08);
    }else{
      wall(7.4,30,10.1,30);
      if(typical){wall(10.1,30,10.1,53.5);door(10.1,53.5,10.1,57.7);wall(10.1,57.7,10.1,60)}
    }
    label(4.65,33,'Lobby',1.2);
    const openings=[];
    const r=rear;
    if(ground)openings.push([[r.end,r.middle],[r.edge,r.middle],[r.edge,r.front],[r.end,r.front]]);
    if(mezz){
      openings.push([[r.start,r.back],[r.edge,r.back],[r.edge,r.front],[r.end,r.front],[r.end,r.middle],[r.start,r.middle]]);
      openings.push([[4.8,46],[8.78,46],[8.78,53.48],[.55,53.48],[.55,49],[4.8,49]]);
    }
    // Front stair, with a separate short downward return beside the mezzanine flight.
    stairs.push([.6,ground||mezz?37:36,4.2,typical?17:12,false]);
    if(typical){label(7.5,45,'Passage',.95);label(5.2,56.8,'Stairs',1.15)}
    if(ground){
      label(6.9,42.5,'Ramp',1);wall(9,35,9,49);
      label(2.6,35.85,'UP to M',.97);
      label(16,57.4,'Entrance arcade');label(20,45,'Double height',1.3);
    }
    if(mezz){
      rails.push([9,36,width(36),36],[9,36,9,54],[9,54,0,54]);
      label(20,46,'Open to below',1.4);label(3,35.85,'UP to 01',1.02);
      label(6.75,44.6,'DN to G',.97);
    }
    if(basement){
      wall(0,54,10.6,54);wall(13.3,54,width(54),54);door(10.6,54,13.3,54);
      wall(9,54,9,60);wall(23,54,23,60);wall(0,60,30,60,.75);
      label(16,57.4,'Store');label(4.5,57.4,'Tank');label(26.5,57.4,'Tank');
    }
    label(20.3,mezz?21:28,'Open hall',1.9);
    for(const z of [.5,15.25,35.6,53.7]){
      if(mezz&&z>36)continue;
      columns.push([.35,z],[width(z)-.35,z],[z<36?10.45:9.4,z]);
    }
    return {basement,ground,mezz,typical,walls,doors,columns,rails,stairs,labels,front,floor,vent,openings};
  }
  function plan(id){
    const l=layout(id),level=levels[ids.indexOf(id)];
    const line=([x,y,X,Y,t])=>'<line x1="'+x+'" y1="'+y+'" x2="'+X+'" y2="'+Y+'" stroke-width="'+(t||.19)+'"/>';
    const poly=(p,fill)=>'<polygon fill="'+fill+'" points="'+p.map(a=>a.join(',')).join(' ')+'"/>';
    let s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -5 43 72" role="img" aria-label="'+level.name+' schematic plan" font-family="Manrope,Arial,sans-serif" text-anchor="middle" fill="#1a453e">';
    s+='<rect x="-6" y="-5" width="43" height="72" rx="1" fill="#fffef9"/><defs><pattern id="hatch" patternUnits="userSpaceOnUse" width="1" height="1"><path d="M0 1L1 0" stroke="#a9b3a6" stroke-width=".08"/></pattern></defs>';
    s+='<path d="M0 0H32.25L30 60H0Z" fill="url(#hatch)" stroke="#66877d" stroke-width=".11" stroke-dasharray=".5 .4"/>';
    s+=poly(l.floor,'#f7f3e8')+poly(l.vent,'#dbe8e3');
    s+='<path d="M.3 15.5H10.35V22.4H7.2V29.9H.3Z" fill="#e6e9df"/>';
    if(!l.basement)s+='<path d="M.3 5.5H6.5V10H.3Z" fill="#e6e9df"/>';
    s+='<g stroke="#37564f" stroke-width=".1" fill="none">';
    for(const [x,y,w,d,horizontal] of l.stairs){
      s+='<g transform="translate('+x+' '+y+') '+(horizontal?'matrix(0,1,1,0,0,0)':'')+'"><rect width="'+w+'" height="'+d+'" fill="#e2e8de"/>';
      for(let i=1;i<Math.round(d);i++)s+=line([0,i,w,i,.09]);
      const arrow=l.mezz?'M'+w/2+' 1V'+(d-1)+'l-.7 -1m.7 1 .7 -1':'M'+w/2+' '+(d-1)+'V1l-.7 1m.7-1 .7 1';
      s+='<path d="'+arrow+'" stroke-width=".17"/></g>';
    }
    if(!l.typical){
      const r=rear;
      const flight=(start,y,count)=>{
        const w=r.turn-start;
        s+='<rect x="'+start+'" y="'+y+'" width="'+w+'" height="3.02" fill="#e7ebe0"/>';
        for(let i=1;i<count;i++)s+=line([start+w*i/count,y,start+w*i/count,y+3.02,.095]);
      };
      flight(r.start,r.back,r.first);flight(r.end,r.middle,r.second);
      s+='<path d="M28.15 .55h3.17v6.04h-3.17" fill="#ede6d7"/>';
      if(l.mezz||l.basement){
        s+='<path stroke="#ede6d7" stroke-width=".22" d="M28.15 3.57h1.4"/>';
        const path=l.mezz?'M22.1 5.08H29.72V2.06H21.1l1.1 -.63m-1.1 .63 1.1 .63':
          'M20.4 2.06H29.72V5.08H22.7l1.1 -.63m-1.1 .63 1.1 .63';
        s+='<path d="'+path+'" stroke="#215347" stroke-width=".23"/>';
        l.labels.push(l.mezz?[17.95,5.08,'DN to G',1.23]:[16.3,2.06,'UP to G',1.23]);
      }else{
        s+='<path d="M20.25 2.06H27.4l-1 -.61m1 .61-1 .61M22.05 5.08H27.4l-1 -.61m1 .61-1 .61" stroke-width=".2"/>';
        l.labels.push([16.2,2.06,'UP to M',1.2],[17.9,5.08,'DN to B',1.2]);
      }
    }
    if(l.ground) s+='<path d="M5 37h4v12H5z M5 40l2-2 2 2 M5 47l2-2 2 2"/>';
    if(l.mezz)s+='<rect x=".55" y="49" width="8.23" height="4.48" fill="#ede6d7"/><path d="M4.8 49v-3h3.98v3M4.8 47h3.98m-3.98 1h3.98"/><path d="M6.8 46v5l-.6-1m.6 1 .6-1" stroke-width=".19"/>';
    for(const [x,y,X,Y] of l.doors){
      const d=Math.hypot(X-x,Y-y);
      s+='<path d="M'+x+' '+y+'l'+(y-Y)+' '+(X-x)+'A'+d+' '+d+' 0 0 0 '+X+' '+Y+'"/>';
    }
    s+='</g><g stroke="#274940" stroke-linecap="square">'+l.walls.map(line).join('')+l.rails.map(line).join('')+'</g>';
    if(!l.basement&&!l.mezz)s+='<path d="M0 '+l.front+'h'+width(l.front)+'m0 -.38H0" stroke="#528b87" stroke-width=".15"/>';
    s+=l.columns.map(([x,y])=>'<rect x="'+(x-.64)+'" y="'+(y-.64)+'" width="1.28" height="1.28"/>').join('');
    s+='<text x="20.3" y="'+(l.mezz?24:31)+'" font-size="1.3" font-weight="600">'+level.hall+'</text>';
    s+=l.labels.map(([x,y,text,size])=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="600" dominant-baseline="middle">'+text+'</text>').join('');
    s+='<g fill="none" stroke="#49665d" stroke-width=".09"><path d="M0 -1v-2m0 1h32.25m0 -1v2M0 61v2m0 -1h30m0 -1v2M-1 0h-2m1 0v60m-1 0h2"/></g>';
    s+='<g font-size="1.3" font-weight="600"><text x="16" y="-2.55">32′ 3″</text><text x="15" y="63.7">30′</text><text transform="translate(-2.65 30) rotate(-90)">60′</text><text x="15" y="65.75" font-size="1.05" letter-spacing=".22">STREET FRONT</text></g></svg>';
    return s;
  }
  function elevation(staticCopy=false){
    const opening=(x,y,w,h,panes=1)=>{
      let s='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="url(#glass)" stroke="#384d50" stroke-width=".14"/>';
      for(let j=1;j<panes;j++)s+='<path d="M'+(x+w*j/panes)+' '+y+'v'+h+'" stroke="#c1b9a9" stroke-width=".13"/>';
      return s;
    };
    let svg='<svg viewBox="0 0 46 98" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Abdullah Plaza front elevation" font-family="Arial, sans-serif"><defs><linearGradient id="glass" x2="0%" y2="100%"><stop stop-color="#2c4656"/><stop offset="1" stop-color="#92a8b0"/></linearGradient></defs>';
    if(staticCopy)svg+='<rect width="46" height="98" fill="#fffdf7"/>';
    svg+='<path fill="#d3c6af" d="M5 6h9v6H5z"/>'+opening(7,7,4.2,2.3,2)+'<path fill="#e3d6c1" d="M4 10h30v74H4z"/><path d="M4 10h30" stroke="#817868" stroke-width=".25"/>';
    for(let n=0;n<7;n++){
      const y=74-n*10,id=ids[n+1];
      svg+=staticCopy?'<g>':'<a href="#'+id+'">';
      svg+='<rect x="4" y="'+y+'" width="30" height="10" fill="transparent" stroke="#9a917f" stroke-width=".07"/>';
      if(n===0)svg+=opening(5.35,y+.6,7.35,9.2,3)+opening(14.25,y+.6,4.64,9.2,2)+opening(20.1,y+.6,12.55,8.7,4);
      else{
        svg+=opening(7,y+1.75,1.32,6.45)+opening(10,y+1.75,1.32,6.45);
        svg+=n===6?opening(14,y+2,3.6,5.8)+opening(19.1,y+2,3.6,5.8)+opening(24.3,y+2,7.9,5.8,3):opening(14,y+(n===1?.92:1.75),18.3,n===1?8.55:6.45,6);
      }
      svg+='<text x="37" y="'+(y+5.75)+'" fill="#617468" font-size="1.8">'+id+'</text>'+(staticCopy?'</g>':'</a>');
    }
    svg+='<path d="M4 64h30 M4 84h30m-30 .55h30m-30 .55h30m-30 .55h30" stroke="#817868" stroke-width=".26"/><text x="16" y="12.9" text-anchor="middle" letter-spacing=".25" font-size="1.45" fill="#374d44">ABDULLAH PLAZA</text>'+opening(26,11.25,5,1.6,4);
    if(staticCopy)svg+='<g fill="#274940" text-anchor="middle"><text x="23" y="90" font-size="1.6" font-weight="bold">K13 · Front elevation</text><text x="23" y="93" font-size="1.06">Illustrative frontage. Basement below street level.</text></g>';
    return svg+'</svg>';
  }
  // Diagram through the shop hall. Rear stairs shown in projection.
  function section(entries){
    const h=rises.reduce((a,n)=>a+n,0), ground=h-rises[0];
    let y=h;
    let svg='<svg xmlns="http://www.w3.org/2000/svg" class="section" viewBox="-1 -6 72 98" font-family="Manrope,Arial,sans-serif" font-size="2.25" fill="currentColor" role="group" aria-label="Illustrative section. Choose a floor.">';
    svg+='<text x="3" y="-2.8" letter-spacing=".32" font-size="1.7">REAR</text><text x="66" y="-2.8" text-anchor="end" letter-spacing=".32" font-size="1.7">PARK FRONT</text>';
    svg+='<path d="M0 '+ground+'H70V'+(h+2)+'H0Z" fill="#96815f" opacity=".16"/>';
    svg+='<path d="M0 '+ground+'H70" stroke="currentColor" stroke-width=".34"/>';
    for(const [i,f] of levels.entries()){
      const rise=rises[i],end=f.id==='M'?40:f.id==='G'?58:64,mid=y-rise/2;
      const vacant=entries[f.id].status==='available';
      svg+='<a href="#'+f.id+'" aria-label="Open '+f.name+'"><rect class="room" x="4" y="'+(y-rise)+'" width="'+(end-4)+'" height="'+rise+'" fill="'+(vacant?'#d6eddb':'#f4f1e9')+'"/>';
      svg+='<path d="M4 '+(y-rise)+'V'+y+'H'+end+'" stroke="#324f48" stroke-width=".72" fill="none"/>';
      if(i>2)svg+='<path d="M63.5 '+y+'v-'+rise+'m-1.1 0v'+rise+'" stroke="#65928f" stroke-width=".45"/>';
      if(i===0||i===1){
        svg+='<path d="M5 '+y+('v-'+rise/12+'h.87').repeat(12)+'" fill="none" stroke="#52776f" stroke-width=".28"/>';
      }
      if(i===2)svg+='<path d="M40 '+y+'v-3.4" stroke="#324f48" stroke-width=".38"/>';
      svg+='<g fill="#213f37" font-weight="700"><text x="17" y="'+(mid+.58)+'" text-anchor="middle">'+f.id+'</text><text x="20.5" y="'+(mid+.58)+'">'+f.name+'</text></g>';
      if(vacant)svg+='<circle cx="37.7" cy="'+(mid-.18)+'" r=".85" fill="#318558"/>';
      svg+='</a>';y-=rise;
    }
    svg+='<path d="M4 0H64M64 '+ground+'v'+rises[0]+'" stroke="#324f48" stroke-width=".72"/>';
    svg+='<a href="#G"><rect class="room" x="40.4" y="'+(ground-rises[1]-rises[2]+.4)+'" width="17.6" height="'+(rises[1]+rises[2]-.8)+'" fill="#e1eeee"/>'+
      '<text x="49" y="'+(ground-rises[1]-.6)+'" fill="#33564d" text-anchor="middle" font-size="1.9">Double<tspan x="49" dy="2.5">height</tspan></text></a>'+
      '<text x="35" y="'+(h+5.7)+'" text-anchor="middle" font-size="1.87">Illustrative section · Select a level</text></svg>';
    return svg;
  }
  function mapsLink(value){
    if(!value)return '';
    try{
      const u=new URL(value);
      if(u.protocol!=='https:'||u.username||u.password||u.port)return '';
      if(['maps.app.goo.gl','maps.google.com','maps.google.com.pk'].includes(u.hostname)&&u.href.length>u.origin.length+1)return u.href;
      if(['www.google.com','google.com','www.google.com.pk','google.com.pk','goo.gl'].includes(u.hostname)&&u.pathname.startsWith('/maps/'))return u.href;
    }catch{}
    return '';
  }
  return {ids,names,levels,layout,plan,elevation,section,width,mapsLink,rear,rises};
})();
