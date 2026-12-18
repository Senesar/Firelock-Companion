// Stable IDs are authoritative. Human-readable names after # are annotations.
function armySnapshot() {
  return { schema:1, version:game.version, caps:{...state.caps}, exceptions:state.exceptions,
    preset:state.loadedPreset, side:state.catalogSide, roster:Object.fromEntries(state.roster) };
}

function armyText(snapshot) {
  const {roster,...header} = snapshot;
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
  if (text.trimStart().startsWith('{')) return validateArmy(JSON.parse(text));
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
  return validateArmy({...record,roster:Object.fromEntries(roster)});
}

async function replaceArmy(record) {
  if (state.roster.size && !await confirmAction('Replace the current list with this army?')) return;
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

function initializeLists() {
  const key = 'firelock.armies.' + game.version;
  const name = control('army-name'), selected = control('saved-armies'), revisions = control('revisions');
  const feedback = control('list-feedback'), text = control('army-text');
  let lists = [], writable = true;
  try {
    lists = JSON.parse(readStored(key) || '[]');
    if (!Array.isArray(lists) || lists.some(item => typeof item?.name !== 'string' ||
        !Array.isArray(item.history) || !item.history.length)) throw Error();
  } catch {
    lists = [];
    writable = false;
    feedback.textContent = 'Saved lists unavailable. Use text or JSON export.';
  }

  function showHistory() {
    const list = lists[Number(selected.value)];
    revisions.replaceChildren(...(list?.history || []).map((item,i) => new Option(
      new Date(item.date).toLocaleString(),String(i))));
    revisions.value = '0';
  }
  function refresh(index) {
    selected.replaceChildren(...lists.map((item,i) => new Option(item.name,String(i))));
    selected.value = String(index);
    name.value = lists[index]?.name || '';
    showHistory();
    control('recent-armies').replaceChildren(...lists.map((item,i) => {
      const button = element('button','button',item.name);
      button.onclick = () => { refresh(i); location.hash = '#builder'; control('library-panel').open = true; };
      return button;
    }));
  }
  // Commit storage before changing the visible index, including on quota errors.
  function persist(next,index) {
    if (!writable) throw Error('Saved army storage unavailable.');
    writeStored(key,JSON.stringify(next));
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
  selected.onchange = () => refresh(Number(selected.value));
  refresh(0);
  action('save-army', () => {
    const title = targetName();
    const old = lists.find(item => item.name === title);
    const item = {name:title,history:[{date:Date.now(),army:armySnapshot()},...(old?.history || [])]};
    persist([item,...lists.filter(entry => entry !== old)],0);
  });
  for (const id of ['rename-army','duplicate-army','delete-army','load-army']) {
    action(id, async () => {
      const index = Number(selected.value), list = lists[index];
      if (!list) throw Error('Select a saved army first.');
      if (id === 'load-army') return replaceArmy(validateArmy(list.history[Number(revisions.value)].army));
      const remaining = lists.filter(item => item !== list);
      if (id === 'delete-army') {
        if (await confirmAction('Delete ' + list.name + ' and all its revisions?')) persist(remaining,0);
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
  action('import-army', () => replaceArmy(parseArmy(text.value)));
  action('army-file', () => {
    const link = element('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(armySnapshot(),null,2)],{type:'application/json'}));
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
