function initializeMaps() {
  let m=blankMap(), selected=-1, past=[], future=[], drag=null;
  let tracing=null, ruler=null;
  const panel=control('map-controls'), tools=control('terrain-tools'), picture=control('map-preview');
  const status=control('map-message'), fields={};
  const say=s=>{status.textContent=s;};
  const traceTools=initializeTracing(()=>mapSize(m));
  const background=scenarioBackground(()=>m,()=>{reviewOutput();drawPreview();});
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
  const dimensions={width:'Width',height:'Depth',margin:'Margin',zone:'Deployment per end',mark:'Infiltration distance',snap:'Snap interval'};
  field(panel,'title','Map name',m.title);
  let previousUnit=1;
  field(panel,'units','Units','in',['in','mm']).addEventListener('change',()=>{
    for(const k of Object.keys(geometry)) fields[k].value=rounded(Number(fields[k].value)*metric()/previousUnit);
    for(const axis of ['x','y']) {
      const input=control('vertex-'+axis);
      if(input.value!=='') input.value=rounded(Number(input.value)*metric()/previousUnit);
    }
    previousUnit=metric();
    render();
  });
  for(const [key,title] of Object.entries(dimensions)) field(panel,key,title,m[key]);
  field(panel,'markFrom','Print infiltration marks from','North and south',markEdges);
  field(panel,'view','Visible layers','Public',mapSides).addEventListener('change',()=>{tracing=null;ruler=null;drag=null;selected=-1;say('');render();});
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
  field(tools,'group','Group name','');
  field(tools,'shape','Shape','Oval',['Oval','Rectangle','Polygon']);
  field(tools,'side','Visibility','Public',mapSides);
  field(tools,'locked','Position','Free',['Free','Locked']);
  function terrainHelp() {
    const t=terrainTypes[fields.type.value];
    control('terrain-info').textContent=t.page?'FM 1-8X p. '+t.page+' · Height '+t.heights.join(', ')+' · Cover '+t.cover+' (Inf / Vec or structure)':'Workshop marker';
  }
  function reviewOutput() {
    const format=control('map-format').value;
    const wait=background.loading()&&!['Project','Legend'].includes(format);
    control('map-export').disabled=wait;
    control('map-output-review').textContent=wait?'Reading booklet image. Wait for the preview before exporting.':
      mapOutputReview(m,format,side(),Boolean(background.src()));
  }
  control('map-format').addEventListener('change',reviewOutput);
  function render() {
    const o=m.items[selected];
    control('boundary').hidden=!o?.vertices||o.locked;
    pointMenu.replaceChildren();
    if(o?.vertices&&!o.locked) {
      mapVertices(o).forEach(([x,y],i)=>pointMenu.add(new Option((i+1)+' · '+rounded(x*metric())+', '+rounded(y*metric()),i)));
      pointMenu.value='0';
      showPoint();
    }
    fields.markFrom.value=m.markFrom??markEdges[0];
    fields.title.value=m.title;
    for(const k in dimensions) fields[k].value=rounded(m[k]*metric());
    if(o) {
      for(const k in geometry) fields[k].value=rounded(o[k]*metric());
      for(const k of ['type','angle','opacity','label','side','h']) fields[k].value=o[k];
      fields.group.value=o.group||'';
      fields.shape.value=o.vertices?'Polygon':o.oval?'Oval':'Rectangle';
      fields.locked.value=o.locked?'Locked':'Free';
    }
    if(!o) {
      fields.label.value='';
      fields.group.value='';
      fields.side.value=side();
      fields.locked.value='Free';
    }
    adjustView();
    deploymentPanel(m);
    referenceControls(m);
    background.sync();
    reviewOutput();
    drawPreview();
    const preset=byPreset.get(m.scenario);
    control('map-guide').textContent=preset?missionLines(preset).at(-1)+' · '+scenarioMapHelp(m.scenario)+
      (publishedSize(m)?'':' · Table differs from published dimensions.'):'';
    control('entry-result').textContent='';
    traceTools.align();
    const menu=control('map-layers');
    menu.replaceChildren();
    menu.add(new Option('New terrain','-1'));
    m.items.forEach((item,i)=>{
      if(visibleTerrain(item,side())) menu.add(new Option((i+1)+' · '+item.type+' '+item.label+(item.group?' ['+item.group+']':'')+(item.locked?' (locked)':''),i));
    });
    menu.value=String(selected);
    const size=mapSize(m);
    const counts=['Letter','A4'].map(p=>{const t=tilePlan(m,p);return t.cols*t.rows+' '+p;});
    control('map-size').textContent='Revision '+m.revision+' · Plotter '+rounded(size.w)+' × '+rounded(size.h)+' in · '+counts.join(' / ')+
      (o?' · Area '+rounded((o.vertices?polygonArea(mapVertices(o)):o.w*o.d*(o.oval?Math.PI/4:1))*metric()**2)+' '+fields.units.value+'²':'');
    for(const key of ['edit','delete','copy']) control('map-'+key).disabled=!o;
    control('selection-actions').hidden=!o;
    control('map-undo').disabled=Boolean(tracing)||!past.length;
    control('map-redo').disabled=Boolean(tracing)||!future.length;
    terrainHelp();
  }
  function save() {
    render();
    say(savePreference(mapStorage,JSON.stringify(m))?'Saved locally.':'Local storage unavailable. Export the project.');
  }
  function commit(next,index=-1,finishTrace=false) {
    if(tracing&&!finishTrace) throw Error('Finish or cancel the polygon first.');
    validateMap(next);
    past.push(m);
    if(past.length>50) past.shift();
    future=[];
    tracing=null; ruler=null;
    if(index===-1) referenceControls(m,true);
    m=next;
    selected=index;
    save();
  }
  function on(key,fn) {
    control('map-'+key).addEventListener('click',async()=>{
      if(tracing&&['apply','new','revision','restore','scenario','convert','use','open-setup','add','edit','copy','delete','group','move-point','insert-point','remove-point'].includes(key))
        return say('Finish or cancel the polygon first.');
      try {await fn();} catch(error) {say(error.message);}
    });
  }
  function number(key) {
    if(String(fields[key].value).trim()==='') throw Error('Enter a value for '+key+'.');
    return Number(fields[key].value);
  }
  const pointMenu=control('boundary-point');
  function showPoint() {
    const piece=m.items[selected];
    if(!piece?.vertices) return;
    const p=mapVertices(piece)[Number(pointMenu.value)];
    if(p) ['x','y'].forEach((axis,i)=>control('boundary-'+axis).value=rounded(p[i]*metric()));
  }
  pointMenu.addEventListener('change',showPoint);
  for(const action of ['move','insert','remove']) on(action+'-point',()=>{
    const index=Number(pointMenu.value);
    const coords=['x','y'].map(axis=>control('boundary-'+axis).valueAsNumber/metric());
    if(action!=='remove'&&!coords.every(Number.isFinite)) throw Error('Enter both coordinates.');
    const items=m.items.slice();
    items[selected]=editBoundary(items[selected],index,action,coords);
    commit({...m,items},selected);
    pointMenu.value=String(Math.min(index+Number(action==='insert'),items[selected].vertices.length-1));
    showPoint();
  });

  const viewport=control('map-viewport'), zoom=control('map-zoom'), pan=control('map-pan');
  function adjustView() {
    const size=mapSize(m);
    control('map-stack').style.width=zoom.value==='table'?('min(100%, '+(68*size.w/size.h)+'dvh)'):zoom.value+'%';
    viewport.classList.toggle('zoomed',Number(zoom.value)>100);
    viewport.classList.toggle('panning',pan.checked);
  }
  zoom.addEventListener('change',adjustView);
  pan.addEventListener('change',adjustView);
  // On touch, native scrolling takes over while editing is suspended.
  // Mouse users can also drag the zoomed viewport without moving terrain.
  let grip;
  viewport.addEventListener('pointerdown',event=>{
    if(!pan.checked||event.pointerType!=='mouse'||event.button!==0) return;
    grip=[viewport.scrollLeft+event.clientX,viewport.scrollTop+event.clientY];
    viewport.setPointerCapture(event.pointerId);
  });
  viewport.addEventListener('pointermove',event=>{
    if(grip) viewport.scrollTo(grip[0]-event.clientX,grip[1]-event.clientY);
  });
  viewport.addEventListener('lostpointercapture',()=>{grip=null;});
  on('wide',()=>{
    const wide=control('maps').classList.toggle('wide');
    control('map-wide').setAttribute('aria-pressed',String(wide));
  });
  on('tools-link',()=>fields.type.focus());
  // Snapshots are separate from autosave. Write the whole collection before
  // changing the menu so quota errors leave the previous selection intact.
  const keyName=mapStorage+'.workshop', list=control('work-list'), notice=control('work-status');
  let stored=readPreference(keyName), entries=[], pendingDelete=null;
  function selectCopy() {
    pendingDelete=null;
    control('map-open-setup').hidden=!entries[list.value]?.army;
  }
  function refreshList(index) {
    list.replaceChildren();
    entries.forEach((e,i)=>list.add(new Option((e.army?'Map + army':e.kind)+' · '+e.name,i)));
    list.value=String(index);
    selectCopy();
    control('map-use').disabled=control('map-forget').disabled=!entries.length;
  }
  try {
    entries=validateWorkshop(JSON.parse(stored??'[]'));
    refreshList(0);
  } catch {stored=undefined;notice.textContent='Saved copies could not be read. Restore a backup.';}
  list.addEventListener('change',()=>{selectCopy();notice.textContent='';});
  function writeEntries(next) {
    const data=JSON.stringify(validateWorkshop(next));
    if(readPreference(keyName)!==stored) throw Error('Saved copies changed in another tab. Reload first.');
    if(!savePreference(keyName,data)) throw Error('Cannot save locally. Export the working map.');
    stored=data;
    entries=next;
    refreshList(entries.length-1);
  }
  for(const action of ['save-project','save-setup','save-stamp','use','open-setup','forget']) on(action,async()=>{
    try {
      const i=Number(list.value), entry=entries[i];
      if(action==='forget') {
        if(pendingDelete!==entry) {
          pendingDelete=entry;
          notice.textContent='Press Delete saved copy again to remove '+entry.name+'.';
          return;
        }
        writeEntries(entries.filter(e=>e!==entry));
        notice.textContent='Removed '+entry.name+'.';
        return;
      }
      pendingDelete=null;
      if(action==='use'||action==='open-setup') {
        if(action==='open-setup') {
          const army=validateArmy(entry.army);
          if(!await confirmAction('Replace the working map and army with '+entry.name+'? Sheets will be repacked. Map undo restores only the map.', 'Open map and army')) return;
          applyArmyRecord(army);
        }
        if(entry.kind==='Project') {
          fields.view.value='Public';
          control('trace-visible').checked=false;
          control('map-brush').checked=false;
          background.clear();
          commit(entry.map);
        } else {
          const piece=terrainStamp(entry.piece,number('x')/metric(),number('y')/metric(),side());
          commit({...m,items:[...m.items,piece]},m.items.length);
        }
        notice.textContent=entry.name+' · '+status.textContent;
        return;
      }
      const name=control('work-name').value.trim();
      if(entries.some(e=>e.name.toLowerCase()===name.toLowerCase())) throw Error('Choose a different name for this copy.');
      const o=m.items[selected];
      if(action==='save-stamp'&&!o) throw Error('Select terrain first.');
      const copy=action==='save-stamp'?{kind:'Stamp',name,piece:terrainStamp(o,o.x,o.y,'Public')}:
        {kind:'Project',name,map:m};
      if(action==='save-setup') {
        if(!state.roster.size) throw Error('Build an army first or choose Save map copy.');
        copy.army=armySnapshot();
      }
      writeEntries([...entries,copy]);
      control('work-name').value='';
      notice.textContent='Saved '+name+'.';
    } catch(error) {notice.textContent=error.message;}
  });
  on('convert',()=>{
    const {next,count,skipped}=traceTools.convert(m,side());
    control('trace-visible').checked=false;
    commit(next,m.items.length);
    const message=count+' terrain pieces added. '+skipped+' skipped. Undo removes this batch.';
    control('trace-status').textContent=message;
    say(message);
  });
  function drawPreview() {
    traceControls();
    if(tracing) return previewTrace();
    let guides=previewGuides(m,selected,control('map-grid').checked,ruler);
    if(m.scenario&&control('entry-preview').checked)
      guides+=entryPreview(m,Number(control('entry-choice').value),control('entry-x').valueAsNumber,control('entry-y').valueAsNumber,readReference());
    picture.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(mapSvg(mapVariant(m,side()),background.src()).replace('</svg>',guides+'</svg>'));
  }
  function inspectEntry() {
    if(!m.scenario) return;
    const x=control('entry-x').value,y=control('entry-y').value;
    const warning=publishedSize(m)?'':'Custom dimensions. ';
    control('entry-result').textContent=x===''||y===''?'Enter both coordinates.':
      warning+checkEntry(m,Number(control('entry-choice').value),Number(x),Number(y),readReference());
    if(control('entry-preview').checked) drawPreview();
  }
  on('entry',inspectEntry);
  control('entry-preview').addEventListener('change',()=>{
    tracing=null;drag=null;ruler=null;
    control('map-brush').checked=control('map-measure').checked=false;
    if(control('entry-preview').checked) inspectEntry();
    else drawPreview();
  });
  // A collapsed panel must not silently intercept terrain gestures.
  control('deployment-panel').addEventListener('toggle',event=>{
    if(!event.target.open && control('entry-preview').checked) {
      control('entry-preview').checked=false;
      drawPreview();
    }
  });
  for(const id of ['entry-choice','entry-west']) control(id).addEventListener('input',()=>{
    if(id==='entry-choice') referenceControls(m,true);
    else {
      control('entry-from').value=control('entry-to').value='';
      referenceControls(m);
    }
    inspectEntry();
  });
  for(const id of ['entry-x','entry-y','entry-from','entry-to']) control(id).addEventListener('input',inspectEntry);
  on('scenario',async()=>{
    const preset=selectedPreset()?.preset;
    if(!preset) return;
    const localImage=background.src()||background.loading()||control('trace-file').files?.length;
    if((m.items.length||localImage)&&!await confirmAction('Start a blank scenario table? Undo recovers terrain. Reattach local images separately.', 'Clear map', true)) return;
    fields.view.value='Public';
    control('trace-clear').click();
    background.clear();
    commit(scenarioTable(preset));
    control("plate-panel").open=!control("plate-panel").hidden;
    fields.x.value=rounded(m.width*metric()/2);
    fields.y.value=rounded(m.height*metric()/2);
    location.hash='#maps';
  });
  on('group',()=>{
    const action=control('group-action').value;
    if(!m.items[selected]?.group) throw Error('Select a named group.');
    const next=transformGroup(m,selected,action,m.snap||.5,m.snap||.5);
    commit(next,action==='Duplicate'?m.items.length:selected);
  });
  control('map-grid').addEventListener('change',render);
  for(const key of ['measure','brush']) control('map-'+key).addEventListener('change',()=>{
    control(key==='measure'?'map-brush':'map-measure').checked=false;
    tracing=null;ruler=null;drag=null;
    control('entry-preview').checked=false;
    drawPreview();
    say(control('map-brush').checked?'Tap to stamp the current terrain settings.':'Drag to measure or move terrain.');
  });
  on('apply',()=>{
    const next={...m,title:fields.title.value,markFrom:fields.markFrom.value};
    for(const k in dimensions) next[k]=rounded(number(k)/metric());
    commit(next);
  });
  control('map-layers').addEventListener('change',event=>{tracing=null;selected=Number(event.target.value);render();});
  for(const key of ['add','edit','copy','delete']) on(key,()=>{
    const items=m.items.slice();
    const old=items[selected];
    if(old?.locked&&['delete','edit'].includes(key)) {
      if(key==='delete'||fields.locked.value==='Locked') throw Error('Unlock this piece before editing it.');
      items[selected]={...old,locked:false};
      return commit({...m,items},selected);
    }
    if(key==='delete') {items.splice(selected,1);return commit({...m,items});}
    const o={type:fields.type.value,h:number('h'),label:fields.label.value,group:fields.group.value.trim(),side:fields.side.value,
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
    tracing=null; ruler=null;
    referenceControls(m,true);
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
  // Translate relative to the exact anchor. Snapping the destination to an
  // absolute grid would shift traced or imported terrain on its first tap.
  const directions={west:[-1,0],east:[1,0],north:[0,-1],south:[0,1]};
  const stepSize=()=>m.snap||.125;
  function movementControls(piece) {
    const box=control('map-position');
    box.hidden=!piece||Boolean(tracing)||['map-brush','map-measure','entry-preview'].some(id=>control(id).checked);
    const position=control('map-location');
    position.textContent='';
    if(box.hidden) return;
    const group=groupMembers(m,selected);
    const locked=group.some(item=>item.locked);
    const format=value=>rounded(value*metric())+' '+fields.units.value;
    position.textContent='X '+format(piece.x)+' · Y '+format(piece.y);
    control('map-distance').textContent=locked?'Unlock to move':
      (group.length>1?'Move '+group.length+' pieces':'Move')+' · '+format(stepSize());
    for(const key in directions) control('map-'+key).disabled=locked;
  }
  for(const [key,[dx,dy]] of Object.entries(directions)) on(key,()=>{
    if(control('map-position').hidden) return;
    const step=stepSize();
    const next=transformGroup(m,selected,'Move',dx*step,dy*step);
    commit(next,selected);
  });
  on('inspect',()=>fields.type.focus());
  on('return',()=>{
    zoom.focus({preventScroll:true});
    control('maps').scrollIntoView({block:'start'});
  });

  function traceControls() {
    // A draft lives outside history. Keep its coordinates until Finish or Cancel.
    const drawing=Boolean(tracing);
    fields.view.disabled=drawing;
    for(const id of ['map-measure','map-brush','map-layers','entry-preview','map-file'])
      control(id).disabled=drawing;
    if(drawing) control('map-undo').disabled=control('map-redo').disabled=true;
    for(const action of ['finish','back','cancel']) control('map-'+action).hidden=!drawing;
    control('map-trace').hidden=drawing;
    const piece=m.items[selected];
    movementControls(piece);
    const hint=drawing?'Trace · Tap corners, then finish or cancel before changing tools.':
      control('entry-preview').checked?'Deployment · Tap a point to check entry.':
      control('map-measure').checked?'Sight ruler · Drag between two points.':
      control('map-brush').checked?'Stamp · Tap to place terrain using the current settings.':
      piece?'Selected · '+piece.type+' '+piece.label+(piece.locked?' (locked)':' · Drag to move.'):
      'Select · Tap terrain to edit or empty ground to set a center. Use Layer for overlapping pieces.';
    const mode=control('map-mode');
    if(mode.textContent!==hint) mode.textContent=hint;
    control('trace-entry').hidden=!tracing;
    control('map-trace').disabled=Boolean(tracing);
    control('map-finish').disabled=!tracing||tracing.length<3;
    control('map-back').disabled=!tracing?.length;
    control('map-cancel').disabled=!tracing;
    if(!tracing) {
      control('vertex-x').value=control('vertex-y').value='';
      control('trace-progress').textContent='';
    }
  }
  // Pointer input snaps to the table grid. Typed survey points must keep
  // their exact position even when the grid is coarser than the feature.
  function appendPoint(p) {
    if(!tracing) return;
    const report=control('trace-progress');
    if(tracing.length>=256) {report.textContent='Maximum 256 points.';return;}
    if(!p.every((v,i)=>Number.isFinite(v)&&v>=0&&v<=(i?m.height:m.width))) {
      report.textContent='Enter both coordinates within the playable table.';
      return;
    }
    if(String(tracing.at(-1))===String(p)) {
      report.textContent='This point matches the previous point.';
      return;
    }
    tracing.push(p);
    previewTrace();
    return true;
  }
  on('add-point',()=>{
    if(appendPoint(['x','y'].map(axis=>control('vertex-'+axis).valueAsNumber/metric()))) {
      control('vertex-x').value=control('vertex-y').value='';
      control('vertex-x').focus();
    }
  });
  function previewTrace() {
    traceControls();
    const {left,top}=mapSize(m);
    const points=tracing.map(([x,y])=>[left+x,top+y].join(',')).join(' ');
    const path='<polyline stroke="#b32223" stroke-width=".16" stroke-linecap="round" fill="none" points="'+points+'"/>';
    const dots=tracing.map(([x,y])=>'<circle cx="'+(left+x)+'" cy="'+(top+y)+'" r=".2" fill="#b32223"/>').join('');
    const svg=mapSvg(mapVariant(m,side()),background.src()).replace('</svg>',path+dots+'</svg>');
    picture.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
    const last=tracing.at(-1);
    const unit=fields.units.value;
    const position=last?' · Last X, Y: '+last.map(v=>rounded(v*metric())).join(', ')+' '+unit:'';
    const area=tracing.length>=3?' · Area '+rounded(polygonArea(tracing)*metric()**2)+' '+unit+'²':'';
    control('trace-progress').textContent=tracing.length+' points'+position+area;
  }
  on('trace',()=>{control('entry-preview').checked=false;control('map-brush').checked=false;control('map-measure').checked=false;tracing=[];say('');previewTrace();control('map-cancel').focus({preventScroll:true});});
  on('back',()=>{if(tracing){tracing.pop();previewTrace();}});
  on('cancel',()=>{tracing=null;render();say('Trace cleared.');});
  on('finish',()=>{
    if(!tracing) throw Error('Start a trace first.');
    const o={...tracedShape(tracing),type:fields.type.value,h:number('h'),label:fields.label.value,group:fields.group.value.trim(),
      side:fields.side.value,opacity:number('opacity'),locked:fields.locked.value==='Locked'};
    const next=validateMap({...m,items:[...m.items,o]});
    if(o.side!=='Public') fields.view.value=o.side;
    commit(next,m.items.length,true);
  });
  picture.addEventListener('pointerdown',event=>{
    const [x,y]=point(event);
    if(tracing) {
      const p=[Math.max(0,Math.min(m.width,snap(x))),Math.max(0,Math.min(m.height,snap(y)))];
      return appendPoint(p);
    }
    if(m.scenario&&control('entry-preview').checked) {
      // Touching a thin edge is difficult. Snap within eight screen pixels.
      const tolerance=Math.min(.75,8*mapSize(m).w/picture.getBoundingClientRect().width);
      const edge=(v,limit)=>Math.abs(v)<tolerance?0:Math.abs(v-limit)<tolerance?limit:rounded(v);
      control('entry-x').value=edge(x,m.width);
      control('entry-y').value=edge(y,m.height);
      return inspectEntry();
    }
    if(control('map-brush').checked) {
      fields.x.value=rounded(snap(x)*metric());
      fields.y.value=rounded(snap(y)*metric());
      control('map-add').click();
      return;
    }
    picture.setPointerCapture(event.pointerId);
    if(control('map-measure').checked) {drag={x,y};return;}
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
  // Use a lightweight overlay while dragging. Intersect terrain on release
  // to avoid rebuilding the map SVG at touch-event frequency.
  const liveLine=control('map-live-line');
  picture.addEventListener('pointermove',event=>{
    if(!drag||!control('map-measure').checked) return;
    const [x,y]=point(event), size=mapSize(m);
    const dx=x-drag.x,dy=y-drag.y;
    const length=Math.hypot(dx,dy);
    Object.assign(liveLine.style,{
      left:100*(size.left+drag.x)/size.w+'%',top:100*(size.top+drag.y)/size.h+'%',
      width:100*length/size.w+'%',transform:'rotate('+Math.atan2(dy,dx)+'rad)'
    });
    liveLine.hidden=false;
    say(rounded(length*metric())+' '+fields.units.value);
  });
  picture.addEventListener('pointercancel',()=>{drag=null;liveLine.hidden=true;});
  picture.addEventListener('pointerup',event=>{
    liveLine.hidden=true;
    if(!drag) return;
    const [x,y]=point(event), dx=x-drag.x,dy=y-drag.y;
    drag=null;
    const distance=Math.hypot(dx,dy);
    if(control('map-measure').checked) {
      ruler={start:{x:x-dx,y:y-dy},end:{x,y}};
      const hits=sightCrossings(mapVariant(m,side()),ruler.start,ruler.end);
      const fmt=d=>rounded(d*metric())+' '+fields.units.value;
      render();
      return say([fmt(distance),...hits.map(({item,distance})=>item.type+' H'+item.h+' at '+fmt(distance))].join(' · '));
    }
    if(distance<.1) return;
    const o=m.items[selected];
    if(!o||o.locked) return say('Distance '+rounded(distance*metric())+' '+fields.units.value);
    try {commit(transformGroup(m,selected,'Move',snap(o.x+dx)-o.x,snap(o.y+dy)-o.y),selected);} catch(error) {say(error.message);}
  });
  control('map-file').addEventListener('change',async event=>{
    const file=event.target.files[0];
    event.target.value='';
    if(!file) return;
    try {const next=await readMapFile(file); background.clear(); fields.view.value='Public';commit(next);}
    catch(error) {say(error.message);}
  });
  on('export',async()=>{
    const format=control('map-format').value;
    const view=side(), project=format==='Project', target=project?m:mapVariant(m,view);
    const ext=project?'json':format==='SVG'?'svg':format==='PNG'?'png':'pdf';
    const bytes=project?JSON.stringify(target):ext==='svg'?mapSvg(target,background.src()):ext==='png'?await mapPng(target,background.src()):format==='Legend'?await mapLegend(target):await mapPdf(target,format,background.src());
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
