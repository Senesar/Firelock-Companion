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
    'Map and full instructions · '+(preset.id==='bauza'?'FM 1-8X-1':'FM 1-8X-2')+' PDF pp. '+pages];
}

function showMission(node,choice,playing=false) {
  node.replaceChildren();
  if(!choice) return;
  const {preset,forces}=choice;
  node.append(element('h2','',preset.title));
  for(const line of missionLines(preset)) node.append(element('p','',line));
  for(const force of forces) {
    node.append(element('strong','',sideTitles[force.side]+' · '+force.name));
    const units=playing ? [...state.roster].filter(([key])=>rosterEntry(key).side===force.side)
      .map(([key,n])=>[rosterEntry(key).tile.id,n]) : Object.entries(force.units);
    node.append(element('p','',units.map(([id,n])=>n+' × '+byId.get(id).name).join(' · ')));
    const note=preset.custom?.[force.side+'Notes'];
    if(playing && note) {
      const box=element('details','unit-details');
      box.append(element('summary','','Reveal private orders · '+force.name),element('p','',note));
      node.append(box);
    }
  }
}

function showSession() {
  const preset=byPreset.get(state.loadedPreset);
  showMission(control('session'),preset && {preset,forces:sidesFor(state.loadedSide).map(side=>({side,...preset[side]}))},true);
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
    for(const [key,n] of parseArmy(custom[side]).roster) {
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

function initializeMissions() {
  const fields={}, status=control('mission-status'), transfer=control('mission-json');
  const saved=[];
  let readable=true;
  function register(preset) {
    preset.id='custom-'+saved.length;
    saved.push(preset.custom);
    byPreset.set(preset.id,preset);
    control('preset').add(new Option('Custom '+saved.length+' · '+preset.title,preset.id));
  }
  try {
    const records=JSON.parse(readPreference(missionStore)||'[]');
    for(const fields of records) register(customMission(JSON.parse(scenarioText(fields,true))));
  } catch {readable=false; status.textContent='Stored scenarios could not be read. New drafts will be session only.';}
  for(const [key,label] of Object.entries(scenarioFields)) {
    const wrapper=element('label','',label);
    const input=fields[key]=element('textarea');
    input.rows=['blue','gray'].includes(key)?5:2;
    if(key.endsWith('Cap')) input.value='100';
    wrapper.append(input);
    control('mission-fields').append(wrapper);
    if(key==='blue'||key==='gray') {
      const button=element('button','button small','Copy current army to '+sideTitles[key]);
      button.addEventListener('click',()=>{
        fields[key+'Cap'].value=String(state.caps[state.loadedSide?key:'main']);
        input.value=[...state.roster].filter(([k])=>!rosterEntry(k).side||rosterEntry(k).side===key)
          .map(([k,n])=>n+' '+rosterEntry(k).tile.id+' # '+rosterEntry(k).tile.name).join('\n');
      });
      control('mission-fields').append(button);
    }
  }
  function fill(values) {
    for(const key of Object.keys(fields)) fields[key].value=String(values[key]??'');
    transfer.value='';
    control('share-orders').checked=false;
    status.textContent='Draft loaded. Save to add it to the selector.';
  }
  control('edit-mission').addEventListener('click',()=>{
    const preset=selectedPreset()?.preset;
    if(!preset) return;
    if(preset.custom) return fill(preset.custom);
    const [board,,rules]=missionGuides[preset.id];
    const [,deployment,objectives]=briefings[preset.id];
    const draft={title:preset.title,board,objectives,deployment,rules,blueCap:preset.blue.points,grayCap:preset.gray.points,map:missionLines(preset).at(-1)};
    for(const side of ['blue','gray']) draft[side]=Object.entries(preset[side].units).map(([id,n])=>n+' '+id+' # '+byId.get(id).name).join('\n');
    fill(draft);
  });
  control('share-orders').addEventListener('change',()=>{transfer.value='';});
  for(const action of ['save','export','import']) control(action+'-mission').addEventListener('click',()=>{
    try {
      if(action==='import') return fill(customMission(JSON.parse(transfer.value)).custom);
      const values=Object.fromEntries(Object.entries(fields).map(([key,input])=>[key,input.value]));
      const preset=customMission(JSON.parse(scenarioText(values,true)));
      if(action==='export') {
        transfer.value=scenarioText(preset.custom,control('share-orders').checked);
        transfer.focus();
        status.textContent='Package ready to copy.';
        return;
      }
      const stored=readable && savePreference(missionStore,JSON.stringify([...saved,preset.custom]));
      register(preset);
      control('preset').value=preset.id;
      control('preset-side').value='both';
      updatePresetDetails();
      status.textContent=stored?'Saved and selected.':'Selected for this session only. Export to keep a copy.';
    } catch(error) {status.textContent=error.message;}
  });
}
