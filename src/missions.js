// Dimensions in inches. Page numbers refer to the supplied PDF files.
const missionGuides={
  hackensack:['72 × 48','11–13','Three objectives. Gray infiltrators may choose normal deployment.'],
  hill9:['72 × 48','17–19','Mark the height 3 summit and track consecutive rounds of control.'],
  dowager:['72 × 48','23–25','Set out the river and prisoner barge. Keep the deployment groups separate.'],
  ghent:['36 × 48','31–33','Identify objective buildings and track consecutive garrison rounds.'],
  beast:['72 × 48','37–39','Mark the eastern road exits. Track exited and surviving points separately.'],
  tabchak:['72 × 72','40–44','Six search buildings and one intelligence marker. On the first Blue TACOM loss or theft, insert the identified Escuadron from north or west at Objective Phase end. Keep command pools separate.'],
  zaroj:['72 × 72','46–50','Mark shallows. Rebuild the Suture-60 tripwire pool each Objective Phase per p. 49. Remaining reserves arrive at the end of round eight.'],
  manoel:['72 × 48','52–55','Place seven Pennants and mark the village walls. Track consumed Pennants and shot-callers.'],
  bauza:['72 × 48','2–5','Assign a game runner. Mark five entrenchments. Blue retains initiative.']
};
const scenarioFields={
  title:'Scenario title',board:'Table size and terrain',map:'Map filename or reference',players:'Players and assignments',
  deployment:'Deployment',objectives:'Objectives',score:'Scoring',rounds:'Turn limit',rules:'Special rules',
  limits:'Restrictions',reserves:'Reinforcement schedule',blueCap:'BLUFOR point limit',blue:'BLUFOR list',grayCap:'GRAYFOR point limit',gray:'GRAYFOR list',
  blueNotes:'Private BLUFOR notes',grayNotes:'Private GRAYFOR notes'
};
const missionStore='missions.'+game.version;

function missionLines(preset) {
  if(preset.custom) return Object.entries(scenarioFields)
    .filter(([key])=>!['title','blue','gray','blueNotes','grayNotes'].includes(key) && preset.custom[key])
    .map(([key,label])=>label+' · '+preset.custom[key]);
  const [board,pages,terrain]=missionGuides[preset.id];
  const [,deployment,objectives]=briefings[preset.id];
  return [board+' inches · Assign one player or team per side.',terrain,'Deployment · '+deployment,'Objectives · '+objectives,
    ...(preset.id==='bauza'?['Profile check · FM 1-8X-1 lists Don on p. 3 and identifies Xinete’s gunship as Reunión on p. 22 of the 28-page edition. Agree on a profile before setup. The roster retains Don.']:[]),
    'Map and full instructions · '+(preset.id==='bauza'?'FM 1-8X-1':'FM 1-8X-2')+' PDF pp. '+pages];
}

function showMission(node,choice) {
  node.replaceChildren();
  if(!choice) return;
  const {preset,forces}=choice;
  node.append(element('h2','','Briefing'));
  for(const line of missionLines(preset)) {
    const split=line.indexOf(' · ');
    if(split<0) node.append(element('p','',line));
    else {
      const row=element('p','mission-line');
      row.append(element('strong','',line.slice(0,split)),element('span','',line.slice(split+3)));
      node.append(row);
    }
  }
  const forcesList=element('div','briefing-forces');
  for(const force of forces) {
    const section=element('section','briefing-force');
    const units=Object.entries(force.units);
    const heading=element('h3');
    heading.append(element('span','',sideTitles[force.side]+' · '+force.name));
    const roster=element('ul','briefing-roster');
    for(const [id,n] of units) {
      const row=element('li');
      const tile=byId.get(id),icon=element('span');
      if(!tile.proxy&&tile.thumbUrl) {
        const image=element('img','briefing-art');
        image.alt='';
        image.loading='lazy';
        image.onerror=()=>{image.hidden=true;};
        image.src=assetSource(unitIllustration(tile));
        icon.append(image);
      }
      row.append(icon,element('b','',n+' ×'),element('span','',tile.name));
      roster.append(row);
    }
    section.append(heading,roster);
    forcesList.append(section);
  }
  node.append(forcesList);
}

// Normalize imported packages before storing anything. Never accept executable map content.
function customMission(record) {
  if(record?.format!=='Firelock scenario 1'||record.version!==game.version) throw Error('Scenario format or edition mismatch.');
  const custom={};
  for(const key of Object.keys(scenarioFields)) {
    const value=record.fields?.[key]??'';
    if(typeof value!=='string'||value.length>20000) throw Error('Invalid field · '+key);
    custom[key]=value.trim();
  }
  if(!custom.title || custom.title.length>100) throw Error('Enter a title of up to 100 characters.');
  const preset={title:custom.title,custom};
  let total=0;
  for(const side of ['blue','gray']) {
    const units=new Map();
    const army=parseArmy(custom[side]);
    if(new Set([...army.roster.keys()].map(key=>rosterEntry(key).side)).size>1)
      throw Error('Use one force per scenario list. Choose a source in the '+sideTitles[side]+' section.');
    for(const [key,n] of army.roster) {
      const {tile}=rosterEntry(key);
      units.set(tile.id,(units.get(tile.id)||0)+n);
      total+=n;
    }
    if(!units.size || total>10000) throw Error('Use two nonempty armies and up to 10,000 pieces combined.');
    validateArmy({...armySnapshot(),roster:Object.fromEntries(units)});
    const entries=[...units].map(([id,n])=>[byId.get(id),n]);
    custom[side]=entries.map(([tile,n])=>n+' '+tile.id+' # '+tile.name).join('\n');
    const cap=Number(custom[side+'Cap']||100);
    if(!Number.isInteger(cap)||cap<1||cap>99999) throw Error('Use a point limit from 1 to 99999.');
    custom[side+'Cap']=String(cap);
    preset[side]={name:sideTitles[side],units:Object.fromEntries(units),cap,points:analyzeForce(entries,cap,true).total};
  }
  return preset;
}

function scenarioText(fields,includeNotes=false) {
  const copy={...fields};
  if(!includeNotes) {delete copy.blueNotes; delete copy.grayNotes;}
  return JSON.stringify({format:'Firelock scenario 1',version:game.version,fields:copy},null,2);
}

// Copy one force with its own agreed limit. The last edited side and
// preset selection can both differ from the actual roster after an import.
function draftForce(roster,caps,destination,source='auto') {
  const entries=Array.from(roster,([key,count])=>({...rosterEntry(key),count}));
  const sides=new Set(entries.map(entry=>entry.side));
  if(source==='auto') source=sides.size===1&&sides.has('')?'':destination;
  const selected=entries.filter(entry=>entry.side===source);
  if(!selected.length) throw Error('No pieces in '+(sideTitles[source]||'Main force')+'. Choose a different source. Draft unchanged.');
  return {
    label:sideTitles[source]||'Main force',
    cap:String(caps[source||'main']),
    text:selected.map(({tile,count})=>count+' '+tile.id+' # '+tile.name).join('\n')
  };
}

// An unsaved draft must never become a numbered link in a roster or
// backup. Another tab could later assign that number to a different game.
function savedScenarioId(id) {
  return byPreset.get(id)?.sessionOnly?'':id;
}

function initializeMissions() {
  const fields={}, status=control('mission-status'), transfer=control('mission-json');
  // Only discard packages generated from this draft. A pasted package
  // may be the player's only copy and is independent of subsequent edits.
  let generated=false,edited=false;
  function editDraft() {edited=true;invalidateExport();}
  function invalidateExport() {
    if(!generated) return;
    transfer.value='';
    generated=false;
    status.textContent='Draft changed. Export again for an updated package.';
  }
  transfer.addEventListener('input',()=>{generated=false;});
  const saved=[];
  let readable=true, original, temporary=0;
  function register(preset,stored=true) {
    if(stored) {
      preset.id='custom-'+saved.length;
      saved.push(preset.custom);
    } else {
      preset.id='temporary-'+(++temporary);
      preset.sessionOnly=true;
    }
    byPreset.set(preset.id,preset);
    const label=stored?'Custom '+saved.length:'Session only '+temporary;
    control('preset').add(new Option(label+' · '+preset.title,preset.id));
  }
  try {
    original=readStored('firelock.'+missionStore);
    const records=JSON.parse(original??'[]');
    if(!Array.isArray(records)) throw Error('Invalid scenario library.');
    for(const fields of records) register(customMission(JSON.parse(scenarioText(fields,true))));
  } catch {readable=false; status.textContent='Stored scenarios could not be read. New drafts will be session only.';}
  const refreshDraft={},groups={};
  let draftChoices;
  function unitChoices() {
    return draftChoices??=catalog.filter(t=>!t.blind).sort((a,b)=>a.name.localeCompare(b.name));
  }
  for(const [id,title] of Object.entries({setup:'Table and players',mission:'Mission and victory',blue:'BLUFOR',gray:'GRAYFOR'})) {
    const group=groups[id]=element('fieldset','draft-group');
    group.append(element('legend','',title));
    control('mission-fields').append(group);
  }
  for(const [key,label] of Object.entries(scenarioFields)) {
    const group=key.startsWith('blue')?groups.blue:key.startsWith('gray')?groups.gray:
      ['title','board','map','players','rounds','deployment'].includes(key)?groups.setup:groups.mission;
    const wrapper=element('label','',label);
    const input=fields[key]=element('textarea');
    input.rows=['blue','gray'].includes(key)?5:2;
    input.addEventListener('input',editDraft);
    if(key==='rounds') {
      input.inputMode='numeric';
      input.placeholder='1–999 rounds, blank or 0 for no limit';
    }
    if(key.endsWith('Cap')) input.value='100';
    wrapper.append(input);
    if(key!=='blue'&&key!=='gray') group.append(wrapper);
    if(key==='blue'||key==='gray') {
      const tools=element('div','army-fields');
      const label=element('label','','Source for '+sideTitles[key]);
      const source=element('select');
      source.id='draft-source-'+key;
      for(const [value,title] of [['auto','Matching side or sole main force'],['','Main force'],['blue','BLUFOR'],['gray','GRAYFOR']])
        source.add(new Option(title,value));
      label.append(source);
      const button=element('button','button small','Copy into '+sideTitles[key]);
      button.id='copy-force-'+key;
      button.addEventListener('click',()=>{
        try {
          const force=draftForce(state.roster,state.caps,key,source.value);
          fields[key+'Cap'].value=force.cap;
          input.value=force.text;
          refreshDraft[key]();
          editDraft();
          status.textContent=force.label+' copied into '+sideTitles[key]+' with a '+force.cap+' point limit.';
        } catch(error) {status.textContent=error.message;}
      });
      tools.append(label,button);
      const picker=element('select'),add=element('button','button','Add unit');
      picker.setAttribute('aria-label','Unit for '+sideTitles[key]);
      const search=element('input'),total=element('strong','draft-total'),list=element('div','draft-list');
      search.type='search';
      search.placeholder='Search units or factions';
      search.setAttribute('aria-label','Find units for '+sideTitles[key]);
      total.setAttribute('role','status');
      const raw=element('details');
      raw.append(element('summary','','Edit list as text'),wrapper);
      function choices() {
        const terms=search.value.toLowerCase().trim().split(/\s+/);
        const tiles=unitChoices().filter(t=>terms.every(word=>t.searchText.includes(word)));
        picker.replaceChildren(...tiles.map(t=>new Option(t.name+' · '+t.faction+' · '+priceLabel(t)+' · '+t.sheet,t.id)));
        add.disabled=!tiles.length;
        if(!tiles.length) picker.add(new Option('No matches',''));
      }
      search.oninput=choices;
      const editor=control('draft-editor');
      editor.addEventListener('toggle',()=>{if(editor.open&&!picker.options.length) choices();});
      if(editor.open) choices();
      function readList() {
        const rows=new Map();
        if(!input.value.trim()) return rows;
        const army=parseArmy(input.value);
        const sides=new Set();
        for(const [id,n] of army.roster) {
          const entry=rosterEntry(id);
          sides.add(entry.side);
          rows.set(entry.tile,n);
        }
        if(sides.size>1) throw Error('Use one force per list.');
        return rows;
      }
      function adjust(tile,change) {
        try {
          const rows=readList(),n=(rows.get(tile)||0)+change;
          if(n>0) rows.set(tile,n);
          else rows.delete(tile);
          const text=[...rows].map(([unit,count])=>count+' '+unit.id+' # '+unit.name).join('\n');
          if(text) parseArmy(text);
          input.value=text;
          editDraft();
          refreshDraft[key]();
        } catch(error) {total.textContent=error.message;}
      }
      add.onclick=()=>adjust(byId.get(picker.value),1);
      refreshDraft[key]=()=>{
        list.replaceChildren();
        try {
          const rows=readList(),cap=Number(fields[key+'Cap'].value||100);
          for(const [tile,n] of rows) {
            const row=element('div','draft-unit');
            const less=element('button','button','−'),more=element('button','button','+');
            less.setAttribute('aria-label','Remove one '+tile.name);
            more.setAttribute('aria-label','Add one '+tile.name);
            less.onclick=()=>adjust(tile,-1);
            more.onclick=()=>adjust(tile,1);
            row.append(tile.proxy?element('span'):rosterPortrait(tile,'roster-art'),
              element('span','',tile.name+' · '+tile.faction),less,element('b','',String(n)),more);
            list.append(row);
          }
          if(!Number.isInteger(cap)||cap<1||cap>99999) throw Error('Enter a limit from 1 to 99,999.');
          const report=analyzeForce([...rows],cap,true),balance=cap-report.total;
          total.textContent=rows.size?report.total+' / '+cap+' pts · '+Math.abs(balance)+
            (balance<0?' over limit':' remaining'):'Add at least one unit.';
        } catch(error) {total.textContent=error.message;}
      };
      for(const field of [input,fields[key+'Cap']]) field.addEventListener('input',refreshDraft[key]);
      const line=element('div','draft-tools');
      line.append(picker,add);
      group.append(tools,search,line,total,list,raw);
      refreshDraft[key]();
      input.placeholder='Quantity and unit ID per line';
      group.append(element('small','','Private notes stay hidden in Play until revealed.'));
    }
  }
  async function fill(values,importing=false) {
    const pasted=!generated&&transfer.value.trim();
    if((edited||(!importing&&pasted))&&!await confirmAction(
      'Replace the draft and clear the package box? Unsaved changes will be lost.', 'Replace draft',true)) return;
    edited=importing;
    for(const key of Object.keys(fields)) fields[key].value=String(values[key]??'');
    for(const refresh of Object.values(refreshDraft)) refresh();
    generated=false;
    transfer.value='';
    control('share-orders').checked=false;
    status.textContent='Draft loaded. Save to add it to the selector.';
  }
  control('link-table').addEventListener('click',()=>{
    try {
      const m=validateMap(JSON.parse(readPreference(mapStorage)));
      editDraft();
      fields.map.value=m.title+' / r'+m.revision;
      fields.board.value=m.width+' × '+m.height+' inches';
      status.textContent='Map reference copied. Share the map separately.';
    } catch {status.textContent='Save a map in Map Workshop first.';}
  });
  control('edit-mission').addEventListener('click',()=>{
    const preset=selectedPreset()?.preset;
    if(!preset) return;
    if(preset.custom) return fill(preset.custom);
    const [board,,rules]=missionGuides[preset.id];
    const [,deployment,objectives]=briefings[preset.id];
    const draft={
      title:preset.title,board,objectives,deployment,rules,rounds:battleLimits[preset.id]??'',
      blueCap:preset.blue.cap??preset.blue.points,grayCap:preset.gray.cap??preset.gray.points,
      map:missionLines(preset).at(-1)
    };
    for(const side of ['blue','gray']) draft[side]=Object.entries(preset[side].units).map(([id,n])=>n+' '+id+' # '+byId.get(id).name).join('\n');
    fill(draft);
  });
  control('share-orders').addEventListener('change',invalidateExport);
  for(const action of ['save','export','import']) control(action+'-mission').addEventListener('click',async()=>{
    try {
      if(action==='import') return fill(customMission(JSON.parse(transfer.value)).custom,true);
      const values=Object.fromEntries(Object.entries(fields).map(([key,input])=>[key,input.value]));
      // Validate new edits here so older free-text briefing limits remain readable.
      const rounds=values.rounds.trim();
      if(rounds&&(!/^\d+$/.test(rounds)||Number(rounds)>999))
        throw Error('Use a whole round limit from 0 to 999 or leave it blank. Put conditional endings in Objectives.');
      const preset=customMission(JSON.parse(scenarioText(values,true)));
      if(action==='export') {
        if(!generated&&transfer.value.trim()&&!await confirmAction(
          'Replace the pasted package with an export of this draft? Copy any text you need first.', 'Replace package',true)) return;
        transfer.value=scenarioText(preset.custom,control('share-orders').checked);
        generated=true;
        transfer.focus();
        status.textContent=control('share-orders').checked?'Private package includes orders. Keep it with the game runner.':'Package ready to copy. Private orders omitted.';
        return;
      }
      if(readable&&readStored('firelock.'+missionStore)!==original)
        throw Error('Another tab changed the scenarios. Export your draft before reloading. Nothing was overwritten.');
      const next=JSON.stringify([...saved,preset.custom]);
      const stored=readable&&savePreference(missionStore,next);
      if(stored) {original=next;edited=false;}
      register(preset,stored);
      control('preset').value=preset.id;
      control('preset-side').value='both';
      updatePresetDetails();
      status.textContent=stored?'Saved and selected.':'Selected for this session only. Export to keep a copy.';
    } catch(error) {status.textContent=error.message;}
  });
}
