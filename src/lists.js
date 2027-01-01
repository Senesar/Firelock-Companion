// Stable IDs are authoritative. Human-readable names after # are annotations.
function armySnapshot() {
  return { schema:1, version:game.version, caps:{...state.caps}, exceptions:state.exceptions,
    preset:savedScenarioId(state.loadedPreset), side:state.catalogSide, roster:Object.fromEntries(state.roster) };
}

// Custom scenario numbers are local array positions. On a different
// device the same number may refer to unrelated private orders. Only local
// revisions and full backups retain those links.
function portableArmy(record) {
  if(typeof record?.preset==='string'&&/^custom-\d+$/.test(record.preset))
    return {...record,preset:''};
  return record;
}

function armyText(snapshot) {
  const {roster,...header} = portableArmy(snapshot);
  return ['Firelock ' + JSON.stringify(header), ...Object.entries(roster).map(([key,count]) =>
    count + ' ' + key + ' # ' + rosterEntry(key).tile.name)].join('\n');
}

function validateArmy(record,available=byPreset) {
  if (record?.schema !== 1 || record.version !== game.version) throw Error('Select the matching game version and file format.');
  if (!record.roster || typeof record.roster !== 'object' || Array.isArray(record.roster) ||
      !['','blue','gray'].includes(record.side) || typeof record.exceptions !== 'boolean' ||
      (record.preset !== '' && !available.has(record.preset))) throw Error('Invalid army settings.');
  const caps = validCaps(record.caps);
  for (const key of Object.keys(caps)) if (caps[key] !== record.caps?.[key]) throw Error('Invalid force limit.');
  const roster = new Map(), quantities = new Map();
  let total = 0;
  for (const [key,count] of Object.entries(record.roster)) {
    const {tile,side} = rosterEntry(key);
    if (!tile || !['','blue','gray'].includes(side) || key !== rosterKey(tile.id,side) ||
        !Number.isInteger(count) || count < 1) throw Error('Invalid unit or count · ' + key);
    const group = side + ':' + tile.groupId;
    quantities.set(group,(quantities.get(group)||0)+count);
    if (quantities.get(group)>maxQuantity) throw Error('Quantity exceeds the unit control limit.');
    total += count;
    if (total > 10000) throw Error('Import exceeds 10,000 pieces. Split the print job.');
    roster.set(key,count);
  }
  return {...record,caps,roster};
}

function parseArmy(text) {
  if (!text.trim() || text.length > 1000000) throw Error('Enter an army list under 1 MB.');
  if (text.trimStart().startsWith('{')) return validateArmy(portableArmy(JSON.parse(text)));
  const lines = text.trim().split(/\r?\n/);
  const record = lines[0].startsWith('Firelock ') ? JSON.parse(lines.shift().slice(9)) :
    {...armySnapshot(),preset:'',side:'',exceptions:false};
  const roster = new Map();
  for (const raw of lines) {
    const line = raw.split('#')[0].trim();
    if (!line) continue;
    const match = line.match(/^(\d+)\s+(\S+)$/);
    if (!match) throw Error('Expected quantity and unit ID · ' + line);
    const [,count,key] = match;
    roster.set(key,(roster.get(key)||0)+Number(count));
  }
  if (!roster.size && !text.trimStart().startsWith('Firelock ')) throw Error('No units found.');
  return validateArmy(portableArmy({...record,roster:Object.fromEntries(roster)}));
}

async function replaceArmy(record) {
  if (state.roster.size && !await confirmAction('Replace the current list with this army?', 'Replace army')) return;
  applyArmyRecord(record);
}

function applyArmyRecord(record) {
  resetArmyRecord(record.roster.size?'force':'units');
  Object.assign(state, {roster:record.roster,caps:record.caps,exceptions:record.exceptions,
    loadedPreset:record.preset,loadedSide:'both',catalogSide:record.side,sheetPage:0});
  if ([...record.roster.keys()].some(key => rosterEntry(key).tile.antipodes)) {
    control('expansion').checked = true;
    updateExpansion();
  }
  control('preset').value = record.preset;
  control('preset-side').value = 'both';
  updatePresetDetails();
  renderForceControl();
  renderRoster();
  repackRoster();
  renderCatalog();
  saveState();
  control('list-feedback').textContent = 'Army loaded.';
}

// Compare exact sheet IDs, even when the catalogue groups several variants.
function revisionChanges(saved,current) {
  const changes=[];
  const sideName=side=>sideTitles[side]||'Main force';
  const check=(label,before,after)=>{
    if(before!==after) changes.push(label+' · '+before+' → '+after);
  };
  check('Editing',sideName(saved.side),sideName(current.side));
  check('Scenario',byPreset.get(saved.preset)?.title||saved.preset||'None',
    byPreset.get(current.preset)?.title||current.preset||'None');
  check('Exceptions',saved.exceptions?'On':'Off',current.exceptions?'On':'Off');
  for(const side of ['', 'blue', 'gray']) {
    const key=side||'main';
    check(sideName(side)+' limit',saved.caps[key],current.caps[key]);
    const points=army=>{
      const entries=[];
      for(const [id,count] of army.roster) {
        const entry=rosterEntry(id);
        if(entry.side===side) entries.push([entry.tile,count]);
      }
      return analyzeForce(entries,army.caps[key],army.exceptions).total;
    };
    check(sideName(side)+' points',points(saved),points(current));
  }
  for(const id of new Set([...saved.roster.keys(),...current.roster.keys()])) {
    const {tile,side}=rosterEntry(id);
    check(sideName(side)+' · '+tile.name+' ('+tile.id+')',saved.roster.get(id)||0,current.roster.get(id)||0);
  }
  return changes;
}

function initializeLists() {
  const key = 'firelock.armies.' + game.version;
  const name = control('army-name'), selected = control('saved-armies'), revisions = control('revisions');
  const feedback = control('list-feedback'), text = control('army-text');
  const folder=control('army-folder'),search=control('army-search');
  let lists = [], writable = true, stored;
  try {
    stored=readStored(key);
    lists=JSON.parse(stored||'[]');
    if (!Array.isArray(lists) || lists.some(item => typeof item?.name !== 'string' ||
        (item.folder!==undefined&&(typeof item.folder!=='string'||item.folder.length>60))||!Array.isArray(item.history) || !item.history.length)) throw Error();
  } catch {
    lists = [];
    writable = false;
    feedback.textContent = 'Saved lists unavailable. Use text or JSON export.';
  }

  const sort=control('army-sort'), preview=control('saved-inventory');
  function reviewSaved() {
    if (!preview.open || preview.hidden) return;
    const total=control('saved-total'), lines=control('saved-gaps');
    try {
      const revision=lists[selected.value].history[revisions.value];
      showInventory(inventoryReview(validateArmy(revision.army).roster,collection.owned),total,lines,true);
    } catch {
      total.textContent='Cannot check this revision. Select another saved army or revision.';
      lines.replaceChildren();
    }
  }
  preview.addEventListener('toggle',reviewSaved);
  preview.addEventListener('inventorychange',reviewSaved);
  revisions.onchange=reviewSaved;
  function showHistory() {
    const list = selected.value===''?null:lists[Number(selected.value)];
    revisions.replaceChildren(...(list?.history || []).map((item,i) => new Option(
      new Date(item.date).toLocaleString(),String(i))));
    revisions.value = '0';
    preview.hidden=!list;
    reviewSaved();
  }
  function updateOptions(index) {
    // Preserve original indices through filters. A blank selection must
    // never resolve to index zero for load, move or delete.
    const query=search.value.trim().toLowerCase();
    const matches=lists.map((item,i)=>({i,label:[item.folder,item.name].filter(Boolean).join(' / ')}))
      .filter(row=>row.label.toLowerCase().includes(query));
    const order=sort.value;
    if (['name','folder','date'].includes(order)) {
      matches.sort((a,b)=>{
        const left=lists[a.i],right=lists[b.i];
        if(order==='date') return right.history[0]?.date-left.history[0]?.date;
        const byFolder=order==='folder' && (left.folder||'').localeCompare(right.folder||'');
        return byFolder || left.name.localeCompare(right.name);
      });
    }
    selected.replaceChildren(...matches.map(row=>new Option(row.label,String(row.i))));
    if(!matches.some(row=>row.i===index)) index=matches[0]?.i;
    selected.value=index===undefined?'':String(index);
    return {index,matches};
  }
  // Sorting changes only the options, preserving revision and unsaved fields.
  sort.onchange=()=>updateOptions(Number(selected.value));
  function refresh(target) {
    const {index,matches}=updateOptions(target);
    name.value=lists[index]?.name||'';
    folder.value=lists[index]?.folder||'';
    control('folder-options').replaceChildren(...[...new Set(lists.map(l=>l.folder).filter(Boolean))]
      .sort().map(f=>new Option(f,f)));
    showHistory();
    const total = lists.length;
    control('army-matches').textContent = !total ? 'No saved armies yet. Enter an army name and choose Save revision.' :
      !matches.length ? 'No matches. Clear the search to see all armies.' :
      matches.length+' of '+total+' saved · '+lists[index].history.length+' revision'+(lists[index].history.length===1?'':'s');
    for (const id of ['load-army','compare-revision','move-army','rename-army','duplicate-army','delete-army']) {
      control(id).disabled = !matches.length;
    }
    control('home-library').hidden = !lists.length;
    control('home-count').textContent = String(lists.length);
    control('recent-armies').replaceChildren(...lists.map((item,i) => {
      const button = element('button','button',item.name);
      button.onclick = () => { search.value='';refresh(i); location.hash = '#builder'; control('library-panel').open = true; };
      return button;
    }));
  }
  // Commit storage before changing the visible index, including on quota errors.
  function persist(next,index) {
    if (!writable) throw Error('Saved army storage unavailable.');
    if(readStored(key)!==stored) throw Error('Army library changed in another tab. Export your current list before reloading.');
    const raw=JSON.stringify(next);
    writeStored(key,raw);
    stored=raw;
    search.value='';
    lists = next;
    refresh(index);
    feedback.textContent = 'Saved armies updated.';
  }
  function action(id,callback) {
    control(id).onclick = async () => {
      feedback.textContent = '';
      try { await callback(); } catch (error) { feedback.textContent = error.message; }
    };
  }
  function targetName() {
    const value = name.value.trim();
    if (!value || value.length > 80) throw Error('Enter an army name of 1–80 characters.');
    return value;
  }
  search.oninput=()=>refresh(-1);
  action('move-army',()=>{
    if(selected.value==='') throw Error('Select a saved army first.');
    const i=Number(selected.value);
    persist(lists.map((item,j)=>j===i?{...item,folder:folder.value.trim()}:item),i);
  });
  selected.onchange = () => refresh(Number(selected.value));
  refresh(0);
  const comparison=control('revision-dialog'), diff=control('revision-diff');
  control('revision-close').onclick=()=>comparison.close();
  comparison.addEventListener('close',()=>diff.replaceChildren());
  window.addEventListener('hashchange',()=>{if(comparison.open) comparison.close();});
  action('compare-revision',()=>{
    if(!selected.value || !revisions.value) throw Error('Select a saved revision first.');
    const list=lists[Number(selected.value)];
    const revision=list.history[Number(revisions.value)];
    const changes=revisionChanges(validateArmy(revision.army),validateArmy(armySnapshot()));
    diff.replaceChildren(element('p','',list.name+' · '+new Date(revision.date).toLocaleString()),
      element('strong','',changes.length?'Saved → Current':'No changes.'));
    if(changes.length) {
      const items=element('ul');
      for(const change of changes) items.append(element('li','',change));
      diff.append(items);
    }
    openWorkspaceDialog(comparison);
  });
  action('save-army', () => {
    const title = targetName();
    const old = lists.find(item => item.name === title);
    const item = {name:title,folder:old?.folder??(old?'':folder.value.trim()),history:[{date:Date.now(),army:armySnapshot()},...(old?.history || [])]};
    persist([item,...lists.filter(entry => entry !== old)],0);
  });
  for (const id of ['rename-army','duplicate-army','delete-army','load-army']) {
    action(id, async () => {
      const index = Number(selected.value), list = lists[index];
      if (selected.value===''||!list) throw Error('Select a saved army first.');
      if (id === 'load-army') return replaceArmy(validateArmy(list.history[Number(revisions.value)].army));
      const remaining = lists.filter(item => item !== list);
      if (id === 'delete-army') {
        if (await confirmAction('Delete ' + list.name + ' and all its revisions?', 'Delete army', true)) persist(remaining,0);
        return;
      }
      const title = targetName();
      if (lists.some(item => item.name === title)) throw Error('Enter a new, unused name.');
      persist([{...list,name:title},...(id === 'rename-army' ? remaining : lists)],0);
    });
  }
  action('export-army', async () => {
    text.value = armyText(armySnapshot());
    try {
      await navigator.clipboard.writeText(text.value);
      feedback.textContent = 'Army text copied.';
    } catch {
      text.select();
      feedback.textContent = 'Text selected. Use Copy on your device.';
    }
  });
  action('check-army',()=>{
    const record=parseArmy(text.value);
    const pieces=[...record.roster.values()].reduce((n,count)=>n+count,0);
    feedback.textContent=pieces+' pieces · '+record.roster.size+' entries · current army unchanged.';
  });
  action('army-qr',initializeArmyQR());
  action('share-army',async()=>{
    const value=armyText(armySnapshot());
    if(navigator.share) {
      try {
        await navigator.share({title:'Firelock '+game.version,text:value});
        feedback.textContent='Share sheet closed.';
        return;
      } catch(error) {
        if(error.name==='AbortError') {feedback.textContent='Sharing canceled.';return;}
      }
    }
    text.value=value;
    text.focus();
    text.select();
    feedback.textContent='Sharing unavailable. Copy the selected text or download JSON.';
  });
  action('import-army', () => replaceArmy(parseArmy(text.value)));
  action('army-file', () => {
    const link = element('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(portableArmy(armySnapshot()),null,2)],{type:'application/json'}));
    link.download = 'Firelock_' + game.version + '_' + Date.now() + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href),30000);
  });
  control('open-army').onchange = async event => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      if (file.size > 1000000) throw Error('File exceeds 1 MB.');
      await replaceArmy(parseArmy(await file.text()));
    } catch (error) { feedback.textContent = error.message; }
    finally { event.target.value = ''; }
  };
}
