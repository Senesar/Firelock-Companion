function initializeMaps() {
  let m=blankMap(), selected=-1, past=[], future=[], drag=null;
  let tracing=null;
  const panel=control('map-controls'), tools=control('terrain-tools'), picture=control('map-preview');
  const status=control('map-message'), fields={};
  const say=s=>{status.textContent=s;};
  const alignTrace=initializeTracing(()=>mapSize(m));
  const side=()=>fields.view.value;
  const metric=()=>fields.units.value==='mm'?25.4:1;
  const rounded=n=>Math.round(n*10000)/10000;
  const snap=n=>m.snap?rounded(Math.round(n/m.snap)*m.snap):rounded(n);
  function field(parent,key,title,value,choices) {
    const label=element('label','',title);
    const f=fields[key]=element(choices?'select':'input');
    if(choices) for(const option of choices) f.add(new Option(option,option));
    else if(typeof value==='number') {f.type='number'; f.step='any';}
    else f.maxLength=100;
    f.value=String(value);
    label.append(f);
    parent.append(label);
    return f;
  }
  const dimensions={width:'Width',height:'Depth',margin:'Margin',zone:'Deployment per end',mark:'Infiltration from ends',snap:'Snap interval'};
  field(panel,'title','Map name',m.title);
  let previousUnit=1;
  field(panel,'units','Units','in',['in','mm']).addEventListener('change',()=>{
    for(const k of Object.keys(geometry)) fields[k].value=rounded(Number(fields[k].value)*metric()/previousUnit);
    previousUnit=metric();
    render();
  });
  for(const [key,title] of Object.entries(dimensions)) field(panel,key,title,m[key]);
  field(panel,'view','Visible layers','Public',mapSides).addEventListener('change',()=>{tracing=null;selected=-1;render();});
  field(tools,'type','Terrain','Forest',Object.keys(terrainTypes)).addEventListener('change',()=>{
    fields.h.value=terrainTypes[fields.type.value].heights[0];
    terrainHelp();
  });
  const geometry={x:'Center X',y:'Center Y',w:'Width',d:'Depth'};
  for(const [key,title] of Object.entries(geometry)) field(tools,key,title,{x:36,y:24,w:6,d:4}[key]);
  field(tools,'h','Height class',2);
  field(tools,'angle','Rotation °',0);
  field(tools,'opacity','Opacity (0.1–1)',1);
  field(tools,'label','Caption','');
  field(tools,'shape','Shape','Oval',['Oval','Rectangle','Polygon']);
  field(tools,'side','Visibility','Public',mapSides);
  field(tools,'locked','Position','Free',['Free','Locked']);
  function terrainHelp() {
    const t=terrainTypes[fields.type.value];
    control('terrain-info').textContent=t.page?'FM 1-8X p. '+t.page+' · Height '+t.heights.join(', ')+' · Cover '+t.cover+' (Inf / Vec or structure)':'Workshop marker';
  }
  function render() {
    const o=m.items[selected];
    fields.title.value=m.title;
    for(const k in dimensions) fields[k].value=rounded(m[k]*metric());
    if(o) {
      for(const k in geometry) fields[k].value=rounded(o[k]*metric());
      for(const k of ['type','angle','opacity','label','side','h']) fields[k].value=o[k];
      fields.shape.value=o.vertices?'Polygon':o.oval?'Oval':'Rectangle';
      fields.locked.value=o.locked?'Locked':'Free';
    }
    if(!o) {
      fields.label.value='';
      fields.side.value=side();
      fields.locked.value='Free';
    }
    const projection=mapVariant(m,side());
    picture.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(mapSvg(projection));
    alignTrace();
    const menu=control('map-layers');
    menu.replaceChildren();
    menu.add(new Option('New terrain','-1'));
    m.items.forEach((item,i)=>{
      if(item.side==='Public'||item.side===side()) menu.add(new Option((i+1)+' · '+item.type+' '+item.label+(item.locked?' (locked)':''),i));
    });
    menu.value=String(selected);
    const size=mapSize(m);
    const counts=['Letter','A4'].map(p=>{const t=tilePlan(m,p);return t.cols*t.rows+' '+p;});
    control('map-size').textContent='Revision '+m.revision+' · Plotter '+rounded(size.w)+' × '+rounded(size.h)+' in · '+counts.join(' / ')+
      (o?' · Area '+rounded((o.vertices?polygonArea(mapVertices(o)):o.w*o.d*(o.oval?Math.PI/4:1))*metric()**2)+' '+fields.units.value+'²':'');
    for(const key of ['edit','delete','copy']) control('map-'+key).disabled=!o;
    control('map-undo').disabled=!past.length;
    control('map-redo').disabled=!future.length;
    terrainHelp();
  }
  function save() {
    render();
    say(savePreference(mapStorage,JSON.stringify(m))?'Saved locally.':'Local storage unavailable. Export the project.');
  }
  function commit(next,index=-1) {
    validateMap(next);
    past.push(m);
    if(past.length>50) past.shift();
    future=[];
    tracing=null;
    m=next;
    selected=index;
    save();
  }
  function on(key,fn) {
    control('map-'+key).addEventListener('click',async()=>{
      try {await fn();} catch(error) {say(error.message);}
    });
  }
  function number(key) {
    if(String(fields[key].value).trim()==='') throw Error('Enter a value for '+key+'.');
    return Number(fields[key].value);
  }
  on('apply',()=>{
    const next={...m,title:fields.title.value};
    for(const k in dimensions) next[k]=rounded(number(k)/metric());
    commit(next);
  });
  control('map-layers').addEventListener('change',event=>{selected=Number(event.target.value);render();});
  for(const key of ['add','edit','copy','delete']) on(key,()=>{
    const items=m.items.slice();
    const old=items[selected];
    if(old?.locked&&['delete','edit'].includes(key)) {
      if(key==='delete'||fields.locked.value==='Locked') throw Error('Unlock this piece before editing it.');
      items[selected]={...old,locked:false};
      return commit({...m,items},selected);
    }
    if(key==='delete') {items.splice(selected,1);return commit({...m,items});}
    const o={type:fields.type.value,h:number('h'),label:fields.label.value,side:fields.side.value,
      opacity:number('opacity'),angle:number('angle'),oval:fields.shape.value==='Oval',locked:fields.locked.value==='Locked'};
    for(const k in geometry) o[k]=rounded(number(k)/metric());
    if(fields.shape.value==='Polygon') {
      if(!old?.vertices) throw Error('Use Trace polygon to draw the boundary.');
      o.vertices=old.vertices;
    }
    if(key==='copy') {o.x+=m.snap||.5;o.locked=false;}
    const i=key==='edit'?selected:items.length;
    items[i]=o;
    validateMap({...m,items});
    if(o.side!=='Public') fields.view.value=o.side;
    commit({...m,items},i);
  });
  for(const redo of [false,true]) on(redo?'redo':'undo',()=>{
    const from=redo?future:past;
    if(!from.length) return;
    (redo?past:future).push(m);
    tracing=null;
    m=from.pop(); selected=-1; save();
  });
  on('new',()=>commit(blankMap()));
  on('revision',()=>{
    if(!savePreference(mapStorage+'.previous',JSON.stringify(m))) throw Error('Export a backup first. Storage unavailable.');
    commit({...m,revision:m.revision+1});
  });
  on('restore',()=>commit(validateMap(JSON.parse(readPreference(mapStorage+'.previous')))));
  function point(event) {
    const rect=picture.getBoundingClientRect(), size=mapSize(m);
    return [(event.clientX-rect.left)*size.w/rect.width-size.left,(event.clientY-rect.top)*size.h/rect.height-size.top];
  }
  function previewTrace() {
    const {left,top}=mapSize(m);
    const points=tracing.map(([x,y])=>[left+x,top+y].join(',')).join(' ');
    const path='<polyline stroke="#b32223" stroke-width=".16" stroke-linecap="round" fill="none" points="'+points+'"/>';
    const dots=tracing.map(([x,y])=>'<circle cx="'+(left+x)+'" cy="'+(top+y)+'" r=".2" fill="#b32223"/>').join('');
    const svg=mapSvg(mapVariant(m,side())).replace('</svg>',path+dots+'</svg>');
    picture.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
    say(tracing.length+' points · Tap around the boundary, then finish.');
  }
  on('trace',()=>{selected=-1;tracing=[];previewTrace();});
  on('back',()=>{if(tracing){tracing.pop();previewTrace();}});
  on('cancel',()=>{tracing=null;render();say('Trace cleared.');});
  on('finish',()=>{
    if(!tracing) throw Error('Start a trace first.');
    const o={...tracedShape(tracing),type:fields.type.value,h:number('h'),label:fields.label.value,
      side:fields.side.value,opacity:number('opacity'),locked:fields.locked.value==='Locked'};
    const next=validateMap({...m,items:[...m.items,o]});
    if(o.side!=='Public') fields.view.value=o.side;
    commit(next,m.items.length);
  });
  picture.addEventListener('pointerdown',event=>{
    const [x,y]=point(event);
    if(tracing) {
      if(tracing.length>=256) return say('Maximum 256 points.');
      const p=[Math.max(0,Math.min(m.width,snap(x))),Math.max(0,Math.min(m.height,snap(y)))];
      if(String(tracing.at(-1))!==String(p)) tracing.push(p);
      return previewTrace();
    }
    picture.setPointerCapture(event.pointerId);
    selected=m.items.findLastIndex(o=>{
      if(o.side!=='Public'&&o.side!==side()) return false;
      if(o.vertices) return polygonContains(mapVertices(o),x,y);
      const a=o.angle*Math.PI/180;
      const u=2*((x-o.x)*Math.cos(a)+(y-o.y)*Math.sin(a))/o.w;
      const v=2*((y-o.y)*Math.cos(a)-(x-o.x)*Math.sin(a))/o.d;
      return o.oval?u*u+v*v<=1:Math.max(Math.abs(u),Math.abs(v))<=1;
    });
    drag={x,y};
    render();
    if(selected<0) {fields.x.value=rounded(snap(x)*metric());fields.y.value=rounded(snap(y)*metric());}
  });
  picture.addEventListener('pointercancel',()=>{drag=null;});
  picture.addEventListener('pointerup',event=>{
    if(!drag) return;
    const [x,y]=point(event), dx=x-drag.x,dy=y-drag.y;
    drag=null;
    const distance=Math.hypot(dx,dy);
    if(distance<.1) return;
    const o=m.items[selected];
    if(!o||o.locked||control('map-measure').checked) return say('Distance '+rounded(distance*metric())+' '+fields.units.value);
    const items=m.items.slice();
    items[selected]={...o,x:snap(o.x+dx),y:snap(o.y+dy)};
    try {commit({...m,items},selected);} catch(error) {say(error.message);}
  });
  control('map-file').addEventListener('change',async event=>{
    const file=event.target.files[0];
    event.target.value='';
    if(!file) return;
    try {const next=await readMapFile(file); fields.view.value='Public';commit(next);}
    catch(error) {say(error.message);}
  });
  on('export',async()=>{
    const format=control('map-format').value;
    const view=side(), project=format==='Project', target=project?m:mapVariant(m,view);
    const ext=project?'json':format==='SVG'?'svg':format==='PNG'?'png':'pdf';
    const bytes=project?JSON.stringify(target):ext==='svg'?mapSvg(target):ext==='png'?await mapPng(target):format==='Legend'?await mapLegend(target):await mapPdf(target,format);
    const link=element('a');
    link.href=URL.createObjectURL(new Blob([bytes],{type:({pdf:'application/pdf',svg:'image/svg+xml',png:'image/png',json:'application/json'})[ext]}));
    link.download='Firelock-'+target.title.replace(/[^a-z0-9_-]/gi,'_')+'-r'+target.revision+'-'+(project?'PRIVATE':view)+'-'+format+'.'+ext;
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    say('Prepared '+link.download);
  });
  try {const saved=readPreference(mapStorage);if(saved) m=validateMap(JSON.parse(saved));}
  catch {say('Saved project could not be opened. Import a backup.');}
  render();
}
