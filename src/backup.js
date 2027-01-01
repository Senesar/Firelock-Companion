// Only these logical records travel between devices. Site caches, unrelated
// applications, old restore slots and other rules editions are excluded.
const backupKeys={
  roster:storageKey, armies:'firelock.armies.'+game.version, collection:'firelock.'+collectionKey,
  scenarios:'firelock.'+missionStore, map:'firelock.'+mapStorage, mapCheckpoint:'firelock.'+mapStorage+'.previous',
  workshop:'firelock.'+mapStorage+'.workshop',
  sessions:'firelock.'+libraryKey, game:'firelock.'+battleKey, gameCheckpoint:'firelock.'+checkpointKey,
  favorites:'firelock.'+game.version+'.favorites', recent:'firelock.'+game.version+'.recent',
  printers:'firelock.printers',theme:'firelock.theme',scale:'firelock.scale',motion:'firelock.motion'
};
const preferenceOptions={theme:['dark','light','contrast'],scale:['100','115','130'],motion:['true','false']};

function checkBackup(data) {
  function requireValid(ok,field) {
    if(!ok) throw Error('Invalid backup record · '+field);
  }
  if(data?.format!=='Firelock Companion'||data.schema!==1||data.version!==game.version)
    throw Error('Choose a Companion backup for rules '+game.version+'.');
  const records=data.records;
  requireValid(Number.isSafeInteger(data.created)&&Number.isFinite(new Date(data.created).getTime()),'date');
  requireValid(records&&typeof records==='object'&&!Array.isArray(records)&&records.roster,'roster');
  for(const [field,value] of Object.entries(records)) {
    requireValid(Object.hasOwn(backupKeys,field)&&value!==null,field);
    if(Object.hasOwn(preferenceOptions,field)) requireValid(preferenceOptions[field].includes(value),field);
  }
  // Resolve custom scenario IDs against the incoming order, never against
  // whichever custom scenarios happen to be installed on this device.
  const available=new Set(presets.map(p=>p.id));
  const scenarios=records.scenarios??[];
  requireValid(Array.isArray(scenarios),'scenarios');
  scenarios.forEach((fields,i)=>{
    const preset=customMission({format:'Firelock scenario 1',version:game.version,fields});
    requireValid(preset.title.length>0,'scenario title');
    available.add('custom-'+i);
  });
  const r=records.roster;
  const parsed=validateArmy({...r,preset:r.loadedPreset,side:r.catalogSide},available);
  requireValid(Object.hasOwn(PaperLayouts.sizes,r.paper)&&['auto','portrait','landscape'].includes(r.orientation)&&
    typeof r.includeKey==='boolean'&&typeof r.includeKill==='boolean'&&['','both','blue','gray'].includes(r.loadedSide),'roster options');
  for(const key of parsed.roster.keys()) {
    const {side}=rosterEntry(key);
    requireValid(!side||sidesFor(r.loadedSide).includes(side),'roster side');
  }
  if('armies' in records) {
    requireValid(Array.isArray(records.armies),'army library');
    for(const list of records.armies) {
      requireValid(list?.folder===undefined||typeof list.folder==='string'&&list.folder.length<=60,'army folder');
      requireValid(typeof list?.name==='string'&&list.name.trim()&&list.name.length<=80&&
        Array.isArray(list.history)&&list.history.length,'army history');
      for(const revision of list.history) {
        requireValid(Number.isSafeInteger(revision?.date)&&Number.isFinite(new Date(revision.date).getTime()),'army date');
        validateArmy(revision.army,available);
      }
    }
  }
  for(const key of ['map','mapCheckpoint']) if(key in records) validateMap(records[key]);
  if('workshop' in records) validateWorkshop(records.workshop,available);
  if('sessions' in records) validateSessions(records.sessions);
  for(const key of ['game','gameCheckpoint']) if(key in records) parseBattle(JSON.stringify(records[key]));
  for(const key of ['favorites','recent']) if(key in records)
    requireValid(Array.isArray(records[key])&&records[key].every(s=>typeof s==='string'&&Object.hasOwn(details.rules,s)),key);
  if('collection' in records) {
    const c=records.collection;
    for(const ids of [c.favorite,c.recent]) requireValid(Array.isArray(ids)&&ids.every(id=>variantsByGroup.has(id)),'collection');
    requireValid(c.owned&&typeof c.owned==='object'&&!Array.isArray(c.owned)&&Object.entries(c.owned).every(([id,n])=>
      variantsByGroup.has(id)&&Number.isInteger(n)&&n>=0&&n<=maxQuantity),'owned quantities');
  }
  if('printers' in records) requireValid(Array.isArray(records.printers)&&records.printers.every(p=>
    typeof p?.name==='string'&&p.name.trim()&&['color','gray','draft'].includes(p.ink)&&
    [p.dx,p.dy].every(n=>Number.isFinite(n)&&Math.abs(n)<=5)),'printer profiles');
  return data;
}

function captureBackup() {
  if(!canWriteHere()) throw Error('Another tab restored data. Reload first.');
  if(state.readOnlySave) throw Error('This roster uses a newer format. Open the matching build first.');
  const records={};
  for(const [field,key] of Object.entries(backupKeys)) {
    const raw=readStored(key);
    if(raw!==null) records[field]=Object.hasOwn(preferenceOptions,field)?raw:JSON.parse(raw);
  }
  records.roster=rosterSnapshot();
  if(battle) {settleClock();records.game=battle;}
  return checkBackup({format:'Firelock Companion',schema:1,created:Date.now(),version:game.version,records});
}

async function encodeBackup(data) {
  const content=JSON.stringify(checkBackup(data));
  const checksum=await fileDigest(new TextEncoder().encode(content));
  return JSON.stringify({checksum,data:JSON.parse(content)});
}
async function decodeBackup(raw) {
  const {data,checksum}=JSON.parse(raw);
  if(!data||checksum!==await fileDigest(new TextEncoder().encode(JSON.stringify(data))))
    throw Error('Checksum mismatch. The file may be damaged or edited.');
  return checkBackup(data);
}

function backupSummary(data) {
  const r=data.records;
  const count=Object.values(r.roster.roster).reduce((sum,n)=>sum+n,0);
  const paired=(r.workshop||[]).filter(entry=>entry.army).length;
  const revisions=(r.armies||[]).reduce((sum,a)=>sum+a.history.length,0);
  return [new Date(data.created).toLocaleString(),'Rules '+data.version,count+' roster pieces',
    (r.armies?.length||0)+' armies ('+revisions+' revisions)',(r.scenarios?.length||0)+' custom scenarios',
    (r.workshop?.length||0)+' workshop entries · Maps with armies '+paired,r.map?'Map saved':'No map',r.game?'Game saved':'No game',(r.sessions?.length||0)+' named sessions',(r.printers?.length||0)+' printer profiles'].join(' · ');
}

function stageBackup(data,location=saveLocation,store=localStorage) {
  checkBackup(data);
  const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
  const staged=[];
  try {
    for(const [field,value] of Object.entries(data.records)) {
      const key=physicalKey(id,backupKeys[field]);
      store.setItem(key,Object.hasOwn(preferenceOptions,field)?value:JSON.stringify(value));
      staged.push(key);
    }
    if(store.getItem(location.key)!==location.raw) throw Error('Another tab restored data. Reload first.');
    store.setItem(location.key,JSON.stringify({current:id,previous:location.current}));
  } catch(error) {
    for(const key of staged) store.removeItem(key);
    throw error;
  }
  // Only discard an older staged generation after the replacement is live.
  if(location.previous) for(const key of Object.values(backupKeys)) {
    try {store.removeItem(physicalKey(location.previous,key));} catch { /* Cleanup is best effort. */ }
  }
}
function swapBackup(location=saveLocation,store=localStorage) {
  if(location.previous===null||store.getItem(location.key)!==location.raw) throw Error('Reload to check available recovery data.');
  store.setItem(location.key,JSON.stringify({current:location.previous,previous:location.current}));
}

function initializeBackups() {
  const status=control('backup-status'), restore=control('backup-restore'), undo=control('backup-undo');
  let pending=null;
  undo.hidden=saveLocation.previous===null;
  if(saveLocation.damaged) {
    control('storage-note').textContent='Backup selection damaged. Original data is read-only. Restore a backup in Settings.';
    control('storage-note').hidden=false;
  }
  function errorMessage(error) {
    status.textContent=error.name==='QuotaExceededError'?'Not enough browser storage to keep both copies. Current data unchanged.':error.message;
  }
  control('backup-export').addEventListener('click',async()=>{
    try {
      const data=captureBackup(),raw=await encodeBackup(data);
      const link=element('a');
      link.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
      link.download='Firelock-private-'+game.version+'-'+new Date(data.created).toISOString().replace(/[:.]/g,'-')+'.json';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      status.textContent='Backup prepared · '+backupSummary(data);
    } catch(error) {errorMessage(error);}
  });
  control('backup-file').addEventListener('change',async event=>{
    const file=event.target.files[0];
    pending=null;restore.disabled=true;
    if(!file) return;
    event.target.disabled=true;
    try {
      if(file.size>32000000) throw Error('Backup exceeds 32 MB.');
      pending=await decodeBackup(await file.text());
      status.textContent='Ready to restore · '+backupSummary(pending);
      restore.disabled=false;
    } catch(error) {errorMessage(error);}
    finally {event.target.disabled=false;event.target.value='';}
  });
  for(const button of [restore,undo]) button.addEventListener('click',async()=>{
    const importing=button===restore;
    if(importing&&!pending) return;
    if(!await confirmAction((importing?'Restore this backup':'Switch to the previous data')+
      ' for '+game.version+' and reload? The current saved data will be available under Settings. Unsaved edits will close.', importing ? 'Restore backup' : 'Switch data')) return;
    try {
      if(!canWriteHere()) throw Error('Another tab restored data. Reload first.');
      if(battle&&!saveLocation.damaged) {if(!persistBattle()) throw Error('Could not save the current table. Check Play before restoring.');}
      if(importing) stageBackup(pending); else swapBackup();
      location.reload();
    } catch(error) {errorMessage(error);}
  });
  window.addEventListener('storage',event=>{
    if(event.key!==saveLocation.key) return;
    control('storage-note').hidden=false;
    control('storage-note').textContent='Data restored in another tab. Reload this page before making changes.';
  });
}
