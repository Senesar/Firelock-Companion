// Generated pieces are a print layer. They never enter army budgets or saved lists.
const suggestions = new Map();
const componentIssues = new Set();
const adjustedTokens = new Set();
const matchingBlind = new Map(catalog.filter(t => t.blind === 'faction')
  .map(t => [t.faction + '/' + t.base, t]));
const markerTypes = ['casualties','wrecks','pins','special','ammo','emplacements'];
const checked = id => Boolean(control(id).checked);

function completeBlinds(pieces, missing) {
  const counts = new Map();
  for (const tile of pieces) {
    if (tile.blind && tile.blind !== 'faction') continue;
    const key = tile.faction + '/' + tile.base;
    const group = (tile.force?.side || 'main') + '/' + key;
    const entry = counts.get(group) || {key, force:tile.force, count:0};
    entry.count += tile.blind ? -1 : 1;
    counts.set(group, entry);
  }
  const output = pieces.slice();
  for (const {key, force, count} of counts.values()) {
    if (count <= 0) continue;
    // No 50 × 100 artwork exists. Extend the same faction's long blind.
    const source = key.endsWith('/100') && matchingBlind.get(key.slice(0,-3)+'60');
    const blind = source ? resizeStandee(source,50,100) : matchingBlind.get(key);
    if (!blind) {
      missing.add('No faction blind for ' + key);
      continue;
    }
    for (let i=0; i<count; i++) output.push({...blind, force, ordinal:output.length, generated:true});
  }
  return output;
}

function recommendMarkers(pieces, enabled, missing) {
  const counts = new Map();
  const add = (token, quantity=1) => {
    if (token) counts.set(token.id,(counts.get(token.id) || 0)+quantity);
  };
  const forces = new Set();
  for (const unit of pieces) {
    if (unit.blind || unit.faction === 'Neutral') continue;
    const same = t => t.faction === unit.faction;
    const profile = unit.profile;
    forces.add(unit.faction);
    if (enabled.pins) add(resources.pins[0]);
    if (!profile) {
      if (enabled.casualties || enabled.wrecks || enabled.special || enabled.ammo)
        missing.add('Check markers manually for ' + unit.name);
      continue;
    }
    if (enabled.casualties && profile.stats.startsWith('Inf')) {
      const token = resources.corpses.find(t => same(t) && /^(Corpse|Fallen infantry)/i.test(t.name));
      if (token) add(token);
      else missing.add('Missing infantry marker for ' + unit.faction);
    }
    if (enabled.wrecks && /^(Vec|Air)/.test(profile.stats)) {
      const air = profile.stats.startsWith('Air');
      const options = resources.husks.filter(t => same(t) && t.base === unit.base);
      const preferred = air ? (/HELICOPTER|GUNSHIP/.test(profile.role) ? /Helicopter/ : /Aircraft/) :
        profile.tags.includes('Watercraft') ? /Watercraft/ : /TANK/.test(profile.role) ? /Tank/ : /Vehicle/;
      const token = options.find(t => preferred.test(t.name)) ||
        options.find(t => (air ? /Aircraft/ : /Vehicle/).test(t.name)) ||
        // Antipodes square wrecks use debris artwork, shared across vehicle roles.
        options.find(t => t.name.startsWith('Wreck debris ·'));
      if (token) add(token);
      else missing.add('No matching ' + unit.base + ' mm wreck for ' + unit.name);
    }
    if (enabled.ammo && /\bAmmo\s+\d/i.test(profile.lines.join(' ')))
      add(resources.status.find(t => t.id === 'spent-ammo'));
    if (enabled.special) {
      const markers = resources.command.filter(same);
      // Print one marker per physical piece. Command cancellation affects
      // the live token pool, never the rating printed on a unit's marker.
      for (const tag of ['Command','Tyranny','Mandate','Rygonet']) {
        if (!profile.tags.includes(tag)) continue;
        const name = tag === 'Mandate' ? 'Mandate ' + printedMandate(unit) : tag;
        const marker = markers.find(t => t.name === name);
        if (marker) add(marker);
        else missing.add(unit.faction+' · no matching '+tag+' marker. Check manually.');
      }
      if (profile.tags.includes('Designator')) add(resources.status.find(t => t.id === 'designator'));
      if (profile.tags.includes('Paradrop')) add(resources.status.find(t => t.id === 'airborne'));
      if (/MORTAR/.test(profile.role)) add(markers.find(t => t.name === 'Mortar'));
      if (profile.tags.includes('Guided Missile')) add(markers.find(t => t.name === 'Rocket'));
    }
  }
  if (enabled.emplacements) for (const token of resources.emplacements) {
    if (forces.has(token.faction)) add(token);
  }
  return counts;
}

function tokenQuantity(id) {
  if (adjustedTokens.has(id)) return tokenCounts.get(id) || 0;
  return Math.max(tokenCounts.get(id) || 0,suggestions.get(id) || 0);
}

function rebuildComponents(pieces,preview=false) {
  const missing = preview ? new Set() : componentIssues;
  missing.clear();
  let bookletNote='';
  if(checked('booklet-bases')) {
    pieces=pieces.map(bookletStandee);
    const count=pieces.filter(t=>t.originalBase).length;
    if(count) bookletNote=' · '+count+' booklet bases · fold guides included';
  }
  if(preview) return checked('equal-blinds') ? completeBlinds(pieces,missing) : pieces;
  const enabled = Object.fromEntries(markerTypes.map(name => [name,checked('auto-' + name)]));
  const next = recommendMarkers(pieces,enabled,missing);
  const changed = next.size !== suggestions.size || [...next].some(([id,n]) => suggestions.get(id) !== n);
  suggestions.clear();
  for (const [id,n] of next) suggestions.set(id,n);
  if (changed) renderTokenCatalog();
  const output = checked('equal-blinds') ? completeBlinds(pieces,missing) : pieces;
  control('component-note').textContent = [output.length-pieces.length + ' automatic blinds', ...missing].join(' · ')+bookletNote;
  const hidden = [...next.keys()].filter(id => expansion.includes(factionTokens.find(t => t.id === id)?.faction));
  if (hidden.length && !state.expanded) control('component-note').textContent += ' · Enable Antipodes to review expansion tokens.';
  control('instructions').disabled = !state.loadedPreset;
  if (!state.loadedPreset) control('instructions').checked = false;
  return output;
}

function workshopOptions() {
  const signed = id => {
    const n = Number(control(id).value);
    if (!Number.isFinite(n) || Math.abs(n)>5) throw Error('Printer offsets must be within ±5 mm.');
    return n;
  };
  const start = Number(control('id-first').value || 1);
  if (!Number.isInteger(start) || start<1 || start>30) throw Error('Start ID labels at position 1–30.');
  return { dx:signed('offset-x'), dy:signed('offset-y'), start,
    ink:control('ink').value || 'color', guides:checked('cut-guides'), registration:checked('registration'),
    privateKey:checked('blind-key'), roster:checked('print-roster'), references:checked('unit-reference'),
    instructions:checked('instructions') ? state.loadedPreset : '', caps:{...state.caps}, exceptions:state.exceptions };
}

function updateEstimate(selectedCount) {
  invalidatePrintReview();
  const target = control('sheet-estimate');
  try {
    if (control('reprint').value) {
      target.textContent = 'Reprint · '+reprintDescription()+' · one sheet only, without additional packet pages.';
      return;
    }
    const pages = state.pages;
    const n = typeof selectedCount==='number'?selectedCount:tokenGroups.reduce((sum,[,items]) => sum + items.reduce((m,t) => m + tokenQuantity(t.id),0),0);
    let result = pages.length + ' standee sheets · ' + n + ' selected tokens';
    if (n && state.includeTokens) {
      const settings = readTokenSettings();
      const count = settings.stock.shape ? Math.ceil((settings.first-1+n)/labelPositions(settings.stock).length)
        : tokenLayouts(settings).length;
      result += ' · ' + count + ' token sheets';
    }
    if (state.includeKey && pages.length) {
      const start = workshopOptions().start;
      result += ' · ' + Math.ceil((makeKeyRows(pages).length+3*(start-1))/idPairsPerPage) + ' label sheets';
    }
    target.textContent = result + ' · Use Check sheets for the full PDF page count.';
  } catch (error) { target.textContent = error.message; }
}

function refreshReprints() {
  const select = control('reprint');
  // Stamp full-job IDs before a reprint can isolate a sheet or piece.
  const keys=new Map();
  for(const row of makeKeyRows(state.pages)) {
    keys.set(row.position,row.id);
    if(row.blindPosition) keys.set(row.blindPosition,row.id);
  }
  const options=state.pages.flatMap((page,i)=>{
    const indices=new Map(page.slots.map((slot,j)=>[slot,j]));
    return cutoutOrder(page).map((slot,j)=>{
      const id=keys.get((i+1)+' / '+(j+1));
      slot.printId=id;
      const label='Sheet '+(i+1)+' · '+(i+1)+'/'+(j+1)+' · '+(id?id+' · ':'')+slot.tile.name;
      return new Option(label,i+'/'+indices.get(slot));
    });
  });
  select.replaceChildren(new Option('Entire selection',''),new Option('Current sheet','sheet'),...options);
  select.value = '';
}

function reprintDescription() {
  const scope=control('reprint');
  return scope.value==='sheet'?'Sheet '+(state.sheetPage+1):scope.selectedOptions[0].textContent;
}

function selectedSheets() {
  const choice = control('reprint').value;
  if (!choice) return state.pages;
  if (choice === 'sheet') return state.pages.slice(state.sheetPage,state.sheetPage+1);
  const [i,j] = choice.split('/').map(Number);
  const page = state.pages[i];
  return [{...page, slots:[{...page.slots[j],x:PaperLayouts.margin,y:PaperLayouts.margin}]}];
}

function initializeWorkshop() {
  const refresh = () => {
    if (markerTypes.some(type => checked('auto-'+type))) {
      state.includeTokens = control('include-tokens').checked = true;
    }
    // Token changes must not discard a hand-arranged sheet.
    rebuildComponents(state.pages.flatMap(page => page.slots.map(slot => slot.tile)).filter(t => !t.generated));
    refreshExportButtons();
  };
  for (const type of markerTypes) control('auto-'+type).onchange = refresh;
  control('booklet-bases').onchange=repackRoster;
  control('equal-blinds').onchange = repackRoster;
  control('reset-markers').onclick = () => {
    for (const id of adjustedTokens) tokenCounts.delete(id);
    adjustedTokens.clear();
    renderTokenCatalog();
    refreshExportButtons();
  };
  control('complete').onclick = () => {
    // A previous reprint suppresses tokens, keys and briefings even when
    // matching blinds are already present and no repack is needed.
    control('reprint').value='';
    const needsBlinds = !checked('equal-blinds');
    for (const id of ['equal-blinds','auto-casualties','auto-wrecks','auto-pins','auto-special',
      'auto-ammo','include-key','print-roster','unit-reference','include-kill']) control(id).checked = true;
    control('instructions').checked = Boolean(state.loadedPreset);
    state.includeKill = state.includeKey = true;
    if (needsBlinds) {
      state.includeTokens = control('include-tokens').checked = true;
      repackRoster();
    } else refresh();
    message('Packet prepared. Choose Check sheets to review paper, markers and private pages before downloading.');
  };
  control('tokens').addEventListener('change',updateEstimate);
  control('reprint').onchange = updateEstimate;
  control('id-first').onchange = updateEstimate;
  for(const id of ['blind-key','print-roster','unit-reference','instructions','include-kill','include-key','include-tokens']) {
    control(id).addEventListener('change',updateEstimate);
  }
  control('review-job').onclick=reviewPrintJob;
  control('proof-ids').onclick=()=>downloadProof(true);
  control('proof-tokens').onclick=()=>downloadProof(false);
  control('calibrate').onclick = () => downloadPdf('calibration');
  control('svg').onclick = downloadCutTemplate;
  for(const id of ['offset-x','offset-y']) {
    control(id).addEventListener('input',invalidatePrintReview);
    control(id).addEventListener('change',invalidatePrintReview);
  }
  const select = control('printer');
  let printers = [];
  try {
    const saved = JSON.parse(readPreference('printers'));
    if (Array.isArray(saved)) printers = saved.filter(p => p && typeof p.name === 'string' && Number.isFinite(p.dx) && Number.isFinite(p.dy));
  } catch { /* A damaged printer preference does not affect rosters. */ }
  const populate = () => select.replaceChildren(new Option('Default',''),...printers.map(p => new Option(p.name,p.name)));
  populate();
  select.onchange = () => {
    invalidatePrintReview();
    const p = printers.find(item => item.name === select.value);
    control('offset-x').value = p?.dx || 0;
    control('offset-y').value = p?.dy || 0;
    control('ink').value = p?.ink || 'color';
    control('printer-name').value = p?.name || '';
  };
  control('save-printer').onclick = () => {
    try {
      const name = control('printer-name').value.trim();
      if (!name) throw Error('Enter a printer name.');
      const {dx,dy,ink} = workshopOptions();
      printers = [{name,dx,dy,ink},...printers.filter(p => p.name !== name)];
      const saved = savePreference('printers',JSON.stringify(printers));
      populate();
      select.value = name;
      message(saved ? 'Printer profile saved.' : 'Profile available for this session only.');
    } catch (error) { message(error.message); }
  };
}
