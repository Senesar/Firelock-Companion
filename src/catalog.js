function filterChoices(kind) {
  const query=control(kind+'-query').value.trim().toLowerCase();
  const groups=kind==='faction'?['factions','extra-factions']:['abilities'];
  let visible=0;
  for(const id of groups) {
    for(const label of control(id).children) {
      const input=label.children[0];
      // Expansion availability takes precedence over a text match.
      label.hidden=(!state.expanded && input.dataset.expansion==='true') ||
        !input.value.toLowerCase().includes(query);
      if(!label.hidden) visible++;
    }
  }
  control(kind+'-empty').hidden=visible>0;
}

function applyFactionFilter() {
  state.catalogPage=0;
  control('faction-count').textContent=state.selectedFactions.size||'All';
  renderCatalog();
}

function renderFactionFilters() {
  const selected=state.selectedFactions;
  for(const [id,names] of [['factions',factions],['extra-factions',state.expanded?expansion:[]]]) {
    control(id).replaceChildren(...names.map(name=>{
      const label=element('label','export-option');
      const input=element('input');
      input.type='checkbox';
      input.value=name;
      input.checked=selected.has(name);
      input.onchange=()=>{
        if(input.checked) selected.add(name);
        else selected.delete(name);
        applyFactionFilter();
      };
      label.append(input,name);
      return label;
    }));
  }
  control('extra-factions').hidden=!state.expanded;
  control('faction-count').textContent=selected.size||'All';
  control('reset-factions').onclick=()=>{
    selected.clear();
    control('faction-query').value='';
    renderFactionFilters();
    applyFactionFilter();
  };
  for(const kind of ['faction','ability']) {
    control(kind+'-query').oninput=()=>filterChoices(kind);
    filterChoices(kind);
  }
}


function renderForceControl() {
  control('army-side').value = state.catalogSide;
  control('cap').value = state.caps[state.catalogSide || 'main'];
  control('exceptions').checked = state.exceptions;
  const sides = sidesFor(state.loadedSide);
  control('force-filter').hidden = true;
  const select = control('catalog-force');
  select.replaceChildren(...sides.map(side => new Option(sideLabel(side), side)), new Option('Unassigned', ''));
  select.value = state.catalogSide;
}

function groupQuantity(tile, side) {
  return variantsByGroup.get(tile.groupId).reduce((sum, copy) => sum + (state.roster.get(rosterKey(copy.id, side)) || 0), 0);
}

// Keep one reversible edit. Repacking replaces the page array, so the old
// array retains manual placements without copying artwork or changing saves.
let quantityEdit=null;
function clearQuantityEdit() {
  quantityEdit=null;
  control('quantity-undo').disabled=control('quantity-redo').disabled=true;
  control('quantity-result').textContent='';
  control('catalog-feedback').textContent='';
  control('catalog-history').hidden=true;
}
function quantitySnapshot() {
  return {roster:new Map(state.roster),pages:state.pages,index:state.sheetPage};
}
function reportQuantity(tile,side,reports,prefix='') {
  const remaining=state.caps[side||'main']-(reports.get(side)?.total||0);
  const balance=Math.abs(remaining)+(remaining<0?' pts over limit':' pts left');
  const history=control('catalog-history');
  history.hidden=false;
  history.textContent=quantityEdit.redo?'Redo':'Undo';
  history.setAttribute('aria-label',history.textContent+' quantity · '+tile.name+' · '+sideLabel(side));
  const result=[prefix,sideLabel(side),tile.name+' × '+groupQuantity(tile,side),balance].filter(Boolean).join(' · ');
  control('quantity-result').textContent=result;
  control('catalog-feedback').textContent=result;
  // Only the edited line gets the brief highlight, even for mirrored lists.
  for(const force of control('roster-items').children) for(const row of force.children) {
    if(row.dataset.side===side && row.dataset.group===tile.groupId)
      row.classList.add('quantity-changed');
  }
}
function restoreQuantity(redo) {
  if(!quantityEdit || quantityEdit.redo!==redo) return;
  const {saved,tile,side}=quantityEdit;
  const action=control(redo?'quantity-redo':'quantity-undo');
  const returnFocus=document.activeElement===action;
  const catalogFocus=document.activeElement===control('catalog-history');
  quantityEdit={saved:quantitySnapshot(),tile,side,redo:!redo};
  cancelTapMove();
  state.roster=saved.roster;
  rosterComponents(); // Refresh suggested markers without moving restored pieces.
  state.pages=saved.pages;
  state.sheetPage=saved.index;
  invalidatePrintReview();
  refreshReprints();
  renderSheet();
  const reports=renderRoster();
  renderCatalog();
  saveState();
  reportQuantity(tile,side,reports,redo?'Redone':'Undone');
  const next=control(redo?'quantity-undo':'quantity-redo');
  next.disabled=false;
  action.disabled=true;
  if(catalogFocus) control('catalog-history').focus({preventScroll:true});
  if(returnFocus) next.focus({preventScroll:true});
}

function setQuantity(tile, side, input) {
  const count = Math.min(maxQuantity, Math.max(0, Math.floor(Number(input) || 0)));
  const oldCount = groupQuantity(tile, side);
  if (oldCount === count) return count;
  const saved=quantitySnapshot();
  if (count > oldCount) {
    const key = rosterKey(tile.id, side);
    state.roster.set(key, (state.roster.get(key) || 0) + count - oldCount);
  } else {
    let toRemove = oldCount - count;
    for (const copy of [...variantsByGroup.get(tile.groupId)].reverse()) {
      const key = rosterKey(copy.id, side);
      const previous = state.roster.get(key) || 0;
      if (!previous || !toRemove) continue;
      const remove = Math.min(previous, toRemove);
      if (remove === previous) state.roster.delete(key);
      else state.roster.set(key, previous - remove);
      toRemove -= remove;
    }
  }
  if (count > oldCount) noteRecent(tile);
  repackRoster();
  quantityEdit={saved,tile,side,redo:false};
  control('quantity-undo').disabled=false;
  const reports=renderRoster(true);
  saveState();
  message();
  reportQuantity(tile,side,reports);
  for (const card of control('catalog').children) {
    const quantityInput = card.querySelector('.quantity-input');
    if (quantityInput?.dataset.group === tile.groupId && quantityInput.dataset.side === side) quantityInput.value = count;
  }
  return count;
}

function browseUnits() {
  if(control('unit-browser').hidden) control('build-army').click();
  showArmyPane('units');
  control('unit-browser').scrollTop=0;
  control('search').focus();
}

function focusEmptyRoster() {
  if(!control('unit-browser').hidden) showArmyPane('units');
  control(control('unit-browser').hidden ? 'edit-army' : 'search').focus();
}

function quantityControl(tile, side, inRoster = false) {
  const wrap = element('div', 'quantity');
  const minus = element('button', 'stepper', '−');
  const plus = element('button', 'stepper', '+');
  const input = element('input', 'quantity-input');
  const identity = [tile.name, tile.faction, sideLabel(side)].filter(Boolean).join(' · ');
  wrap.setAttribute('role','group');
  wrap.setAttribute('aria-label',identity);
  minus.type = plus.type = 'button';
  minus.setAttribute('aria-label', `Remove one ${identity}`);
  plus.setAttribute('aria-label', `Add one ${identity}`);
  input.type = 'number';
  input.min = 0;
  input.max = maxQuantity;
  input.step = 1;
  input.setAttribute('inputmode', 'numeric');
  input.setAttribute('aria-label', `Quantity of ${identity}`);
  input.value = groupQuantity(tile, side);
  input.dataset.group = tile.groupId;
  input.dataset.side = side;
  function update(value, focusTarget) {
    const list = control('roster-items');
    const position = inRoster ? [...list.querySelectorAll('.roster-row')].indexOf(wrap.parentElement) : -1;
    const count = setQuantity(tile, side, value);
    input.value = count;
    if (!inRoster) return;
    const rows = [...list.querySelectorAll('.roster-row')];
    const same = rows.find(row => row.dataset.group === tile.groupId && row.dataset.side === side);
    if (same) return same.querySelector(focusTarget).focus();
    // Avoid landing on another force's minus button after a deletion.
    const visible=rows.filter(row=>row.closest('details').open);
    const adjacent = rows.slice(position).find(row=>visible.includes(row)) || visible.at(-1);
    if (adjacent) adjacent.querySelector('.quantity-input').focus();
    else focusEmptyRoster();
  }
  input.addEventListener('change', () => {
    if(input.value==='' || !input.validity.valid) {
      input.value=groupQuantity(tile,side);
      const notice='Enter a whole number from 0 to '+maxQuantity+'. Kept '+identity+' × '+input.value+'.';
      control('quantity-result').textContent=notice;
      control('catalog-feedback').textContent=notice;
      control('catalog-history').hidden=true;
      return;
    }
    update(input.value,'.quantity-input');
  });
  input.addEventListener('keydown', event => {
    if(event.isComposing) return;
    if(event.key==='Escape') input.value=groupQuantity(tile,side);
    if(event.key==='Enter') {
      event.preventDefault();
      // Commit through the native change handler. A rebuilt roster has
      // already moved focus to its replacement field or an adjacent row.
      input.blur();
      if(input.isConnected) input.focus();
    }
  });
  minus.addEventListener('click', () => update(groupQuantity(tile, side) - 1, '.stepper:first-child'));
  plus.addEventListener('click', () => update(groupQuantity(tile, side) + 1, '.stepper:last-child'));
  wrap.append(minus, input, plus);
  return wrap;
}

function renderCard(tile) {
  const card = element('article', 'unit-card');
  const thumb = tile.proxy ? element('div', 'thumbnail proxy-thumb', tile.blind ? 'Blind' : 'Proxy') : element('img', 'thumbnail');
  if (!tile.proxy) {
    thumb.alt = '';
    thumb.loading='lazy';
    thumb.decoding='async';
    thumb.src = assetSource(unitIllustration(tile));
  }
  const desc = element('div', 'unit-description');
  const heading=element('h3');
  heading.append(recordLink(tile,state.catalogSide,'units'));
  const favorite=element('span','catalog-favorite','★ ');
  favorite.setAttribute('aria-label','Favorite');
  favorite.hidden=!collection.favorite.includes(tile.groupId);
  const meta=element('div','unit-faction');
  meta.append(favorite,element('span','',tile.faction),element('strong','catalog-price',priceLabel(tile)));
  desc.append(heading,meta);

  if (tile.scenario) desc.append(element('span', 'scenario-badge', 'Scenario unit'));
  const controls = element('div', 'unit-actions');
  controls.append(quantityControl(tile, state.catalogSide));
  const identity=element('div','unit-identity');
  identity.append(thumb,desc);
  card.append(identity,controls,unitDetails(tile));
  return card;
}

function visibleInCatalog(tile) {
  return (!tile.antipodes || state.expanded) && (state.showScenario || !tile.scenario) && (!state.selectedFactions.size || state.selectedFactions.has(tile.faction));
}

// Catalog constraints are temporary. Clearing them must never change the
// selected force, expansion opt-in, scenario permissions or sheet layout.
function updateCatalogChoice(select) {
  const trigger=select.nextElementSibling;
  if(!trigger?.classList.contains('catalog-choice')) return;
  const value=select.selectedOptions[0]?.textContent||'Choose';
  trigger.textContent=value;
  trigger.setAttribute('aria-label',({category:'Unit type',preset:'Scenario'}[select.id])+' · '+value);
}

function clearCatalogFilters() {
  state.search='';
  state.selectedFactions.clear();
  control('faction-query').value=control('ability-query').value='';
  for(const id of ['search','category','collection']) control(id).value='';
  renderFactionFilters();
  control('reset-tags').click();
  control('search').focus();
}

function renderActiveFilters() {
  updateCatalogChoice(control('category'));
  const row=control('active-filters');
  const chips=[];
  function add(title,remove) {
    const chip=element('button','button small',title+' ×');
    chip.setAttribute('aria-label','Remove filter · '+title);
    const index=chips.length;
    chip.onclick=()=>{
      remove();
      state.catalogPage=0;
      renderCatalog();
      (row.children[index]||row.children[index-1]||control('search')).focus();
    };
    chips.push(chip);
  }
  if(state.search) add(state.search,()=>{control('search').value=state.search='';});
  for(const name of state.selectedFactions) add(name,()=>{
    state.selectedFactions.delete(name);
    renderFactionFilters();
  });
  for(const id of ['category','collection']) {
    const select=control(id);
    if(select.value) add(select.selectedOptions?.[0]?.textContent||select.value,()=>{select.value='';});
  }
  for(const tag of activeTags) add(tag,()=>{
    activeTags.delete(tag);
    for(const input of control('abilities').querySelectorAll('input'))
      if(input.value===tag) input.checked=false;
    control('tag-count').textContent=activeTags.size||'';
  });
  const filterCount=chips.length-Number(Boolean(state.search));
  control('filter-toggle').textContent=filterCount?'Filters ('+filterCount+')':'Filters';
  // The search input already shows its own value when no filters are set.
  if(state.search && !filterCount) chips.length=0;
  if(chips.length>1) {
    const clear=element('button','button small','Clear filters');
    clear.onclick=clearCatalogFilters;
    chips.push(clear);
  }
  row.replaceChildren(...chips);
  row.hidden=!chips.length;
}

let catalogMatches=[];
function appendCatalogBatch(focusFirst=false,reset=false) {
  const matches=catalogMatches;
  const start=reset?0:(state.catalogPage+1)*pageSize;
  if(!reset && start>=matches.length) return;
  if(!reset) state.catalogPage++;
  const end=Math.min((state.catalogPage+1)*pageSize,matches.length);
  const cards=[];
  let previous=matches[start-1]?.category;
  for(const tile of matches.slice(start,end)) {
    if(tile.category!==previous) cards.push(element('h3','group-label',tile.category));
    previous=tile.category;
    cards.push(renderCard(tile));
  }
  const grid=control('catalog');
  if(reset && !cards.length) {
    const empty=element('div','empty catalog-empty');
    empty.append(element('p','','No units match these filters.'));
    // Multiple filters already have a shared reset next to the chips.
    if(control('active-filters').children.length<2) {
      const resetButton=element('button','button',state.search?'Clear search':'Clear filters');
      resetButton.onclick=clearCatalogFilters;
      empty.append(resetButton);
    }
    grid.replaceChildren(empty);
  } else if(reset) grid.replaceChildren(...cards);
  else grid.append(...cards);
  control('catalog-more').hidden=end>=matches.length;
  control('catalog-page').textContent=matches.length?end+' of '+matches.length+' units':'0 results';
  if(focusFirst) cards.find(card=>card.querySelector('.record-link'))?.querySelector('.record-link').focus();
}
function renderCatalog() {
  if(control('route-picker').value==='builder') refreshScenes('builder');
  control('content-selection').textContent=['Core',state.showScenario?'Scenarios':'',state.expanded?'Antipodes':''].filter(Boolean).join(' + ');
  renderActiveFilters();
  const tokens = state.search.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = [];
  for (const [, options] of groups) {
    const visible = options.find(tile => {
      if (!matchesArmyFilter(tile) || !visibleInCatalog(tile)) return false;
      const text = tile.searchText;
      return tokens.every(token => text.includes(token));
    });
    if (visible) matches.push(visible);
  }
  matches.sort(compareCategory);
  control('filter-done').textContent=matches.length
    ? 'Show '+matches.length+(matches.length===1?' unit':' units') : 'Return to search';
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  state.catalogPage = Math.min(state.catalogPage, pages - 1);
  const quick=control('quick-unit');
  quick.hidden=!tokens.length||matches.length!==1;
  quick.onclick=null;
  if(!quick.hidden) {
    const tile=matches[0],side=state.catalogSide;
    quick.textContent='Add '+tile.name+' · '+priceLabel(tile);
    quick.onclick=()=>setQuantity(tile,side,groupQuantity(tile,side)+1);
  }
  catalogMatches=matches;
  appendCatalogBatch(false,true);
  // Preview the first result until the user makes an explicit choice.
  // Leave the active phone tab, edit side, history and roster untouched.
  const first=matches[0];
  const opener=control('catalog').querySelector('.record-link');
  if(inspected && ((inspected.tile.antipodes&&!state.expanded)||
      (inspected.tile.scenario&&!state.showScenario))) resetArmyRecord('units');
  if(first && opener && (!inspected || inspected.preview)) {
    if(inspected?.tile!==first) {
      inspected={tile:first,side:state.catalogSide,origin:'units',opener,scroll:window.scrollY,preview:true};
      control('unit-record').scrollTop=0;
    } else inspected.opener=opener;
  }
  syncRecord();
}

function rosterPortrait(tile) {
  const image=element('img','roster-art');
  image.alt='';
  image.loading='lazy';
  image.decoding='async';
  image.src=assetSource(unitIllustration(tile));
  return image;
}

// One physical collection supplies all forces. Keep side allocations and
// exact variant counts so a changed requirement cannot inherit a checkmark.
function inventoryReview(roster,owned) {
  const groups=new Map();
  for(const [key,n] of roster) {
    const {tile,side}=rosterEntry(key);
    if(tile.blind||tile.proxy) continue;
    const entry=groups.get(tile.groupId)??{tile,count:0,sides:new Map(),pieces:[]};
    entry.count+=n;
    entry.sides.set(side,(entry.sides.get(side)||0)+n);
    entry.pieces.push([key,n]);
    groups.set(tile.groupId,entry);
  }
  return [...groups.values()].map(({tile,count,sides,pieces})=>{
    const have=owned[tile.groupId];
    const short=have===undefined?0:Math.max(0,count-have);
    const split=['','blue','gray'].filter(side=>sides.has(side))
      .map(side=>(sideTitles[side]||'Main force')+' × '+sides.get(side)).join(' · ');
    const stock=have===undefined?'Owned unknown':have+' owned · '+(short?short+' short':'covered');
    const line=tile.name+' · '+tile.faction+' · '+count+' needed · '+split+' · '+stock;
    return {short,unknown:have===undefined,line,count,key:JSON.stringify(pieces.sort())};
  }).sort((a,b)=>b.short-a.short||Number(b.unknown)-Number(a.unknown));
}

const packingKey='packing.'+game.version;
function readPacking() {
  try {
    const saved=JSON.parse(readPreference(packingKey));
    if(Array.isArray(saved)) return new Set(saved);
  } catch { /* Discard unreadable local marks, never change the roster. */ }
  return new Set();
}
const packed=readPacking();
function storePacking() {
  invalidatePrintReview();
  savePreference(packingKey,JSON.stringify([...packed]));
}
function packingProgress(rows) {
  let total=0,done=0;
  for(const row of rows) {
    total+=row.count;
    if(packed.has(row.key)) done+=row.count;
  }
  control('packing-progress').textContent=done+' of '+total+' pieces packed';
  control('packing-reset').disabled=!done;
  control('packing-download').disabled=!total;
}
function renderInventory() {
  const panel=control('inventory-review');
  panel.hidden=!state.roster.size;
  if(!panel.open&&!packed.size) return;
  const rows=inventoryReview(state.roster,collection.owned);
  if(packed.size) {
    const keys=new Set(rows.map(row=>row.key)), before=packed.size;
    for(const key of packed) if(!keys.has(key)) packed.delete(key);
    if(before!==packed.size) storePacking();
  }
  if(!panel.open) return;
  packingProgress(rows);
  showInventory(rows,control('inventory-total'),control('inventory-lines'),control('inventory-gaps').checked,true);
}
function shortageSummary(rows) {
  const missing=rows.reduce((sum,row)=>sum+row.short,0);
  const unknown=rows.filter(row=>row.unknown).length;
  return 'Known shortage · '+missing+' pieces · '+unknown+' groups unrecorded';
}
function showInventory(rows,total,list,gaps,packing=false) {
  total.textContent=shortageSummary(rows);
  const lines=rows.filter(row=>!gaps||row.short||row.unknown).map(row=>{
    if(!packing) return element('li','',row.line);
    const item=element('li'),label=element('label'),box=element('input');
    box.type='checkbox';
    box.checked=packed.has(row.key);
    box.onchange=()=>{
      if(box.checked) packed.add(row.key);
      else packed.delete(row.key);
      storePacking();
      packingProgress(rows);
    };
    label.append(box,element('span','',row.line));
    item.append(label);
    return item;
  });
  list.replaceChildren(...(lines.length?lines:[element('li','',rows.length?'All recorded needs covered.':'No collectible units.')]));
}
control('packing-reset').onclick=()=>{
  packed.clear();
  storePacking();
  renderInventory();
};
control('packing-download').onclick=()=>{
  const rows=inventoryReview(state.roster,collection.owned);
  const text=['TACOM 198X · Private army packing list',shortageSummary(rows),
    'Check blinds, proxies and tokens separately.','',
    ...rows.map(row=>(packed.has(row.key)?'[x] ':'[ ] ')+row.line)].join('\n');
  downloadTextFile('TACOM-packing-list.txt',text);
};
control('force-sort').onchange=()=>renderRoster();
control('inventory-gaps').addEventListener('change',renderInventory);
control('inventory-review').addEventListener('toggle',renderInventory);

function renderRoster(quantityOnly=false) {
  if(control('route-picker').value==='builder') refreshScenes('builder');
  // Only a quantity edit guarantees the same labels, edition and artwork.
  // Pricing may change for other units when a command slot changes hands.
  // Only reuse a row if its calculated subtotal still matches.
  const reusable=new Map();
  if(quantityOnly) for(const force of control('roster-items').children) {
    if(force.dataset.force===undefined) continue;
    for(const row of force.children) {
      if(row.dataset.group!==undefined) reusable.set(row.dataset.side+':'+row.dataset.group,row);
    }
  }
  renderInventory();
  let count = 0;
  const reports=new Map();
  const points = renderAnalysis(reports);
  for (const [key, quantity] of state.roster) {
    count += quantity;

  }
  control('roster-count').textContent = `${count} ${count === 1 ? 'unit' : 'units'} · ${points} pts`;
  control('selection-summary').textContent = control('roster-count').textContent;
  control('catalog-feedback').textContent='';
  control('catalog-history').hidden=true;
  const scenarioName = byPreset.get(state.loadedPreset)?.title || 'Custom list';
  control('resume').textContent = state.roster.size
    ? scenarioName + ' · ' + control('roster-count').textContent
    : 'Add units in Armies or start from a scenario.';
  control('clear-roster').disabled = count === 0;
  control('pane-force').textContent='Force ('+count+')';
  const representatives = new Map();
  for (const key of state.roster.keys()) {
    const { tile, side } = rosterEntry(key);
    const groupKey = `${side}:${tile.groupId}`;
    if (!representatives.has(groupKey)) representatives.set(groupKey, { tile, side });
  }
  const rows=[];
  const closed=new Set([...control('roster-items').children]
    .filter(section=>section.dataset.force!==undefined && !section.open)
    .map(section=>section.dataset.force));
  // Keep the order stable when a user inspects the opposite side.
  for(const [side,report] of reports) {
    // Only sort the view. Reordering state.roster could change printed IDs.
    const order=control('force-sort').value;
    const units=[...representatives.values()].filter(item=>item.side===side);
    for(const unit of units) {
      unit.count=groupQuantity(unit.tile,side);
      unit.points=report.lineCosts.get(unit.tile.groupId)||0;
    }
    units.sort((a,b)=>{
      if(order==='name') return a.tile.name.localeCompare(b.tile.name);
      if(order==='points') return b.points-a.points;
      if(order==='quantity') return b.count-a.count;
      return compareCategory(a.tile,b.tile);
    });
    if(!units.length) continue;
    const cap=state.caps[side||'main'];
    const balance=cap-report.total;
    const section=element('details','roster-force');
    section.dataset.force=side;
    section.open=!closed.has(side);
    const header=element('summary','force-budget');
    header.classList.toggle('over',balance<0);
    const meter=element('div','force-meter');
    meter.setAttribute('aria-hidden','true');
    meter.style.setProperty('--spent',Math.min(100,100*report.total/cap)+'%');
    header.append(element('h3','',sideLabel(side)),element('strong','',report.total+' / '+cap+' pts'),
      meter,element('span','',Math.abs(balance)+(balance<0?' over limit':' remaining')));
    const count=units.reduce((sum,unit)=>sum+unit.count,0);
    const names=[...new Set(units.map(({tile})=>tile.faction))];
    header.append(element('span','force-identity',names.join(', ')+' · '+count+(count===1?' unit':' units')));
    section.append(header);
    rows.push(section);
    for(const {tile,count:quantity,points:line} of units) {
      const existing=reusable.get(side+':'+tile.groupId);
      if(existing && existing.dataset.tile===tile.id && existing.dataset.count===String(quantity) &&
          existing.dataset.cost===String(line) && existing.querySelector('.quantity-input')?.value===String(quantity)) {
        existing.classList.remove('quantity-changed');
        section.append(existing);
        continue;
      }
      const row = element('div', 'roster-row');
      row.dataset.tile=tile.id;
      row.dataset.count=quantity;
      row.dataset.cost=line;
      row.dataset.group = tile.groupId;
      row.dataset.side = side;
      const desc = element('div', 'roster-description');
      if(!tile.proxy) desc.append(rosterPortrait(tile));
      desc.append(recordLink(tile,side,'force'),element('small','',tile.faction+' · '+tile.category));
      const subtotal=element('strong','roster-subtotal',line+' pts');
      if(quantity>1 || tile.profile?.extraPrice || tile.profile?.pairPrice)
        desc.append(element('small','roster-rate',priceLabel(tile)));
      if (tile.scenario) desc.append(element('span', 'scenario-badge', 'Scenario unit'));
      row.append(desc,subtotal,quantityControl(tile,side,true));
      section.append(row);
    }
  }
  if(!rows.length) {
    const empty=element('div','empty roster-empty');
    const browse=element('button','button','Browse units');
    browse.onclick=browseUnits;
    empty.append(element('p','','Add units to start an army list.'),browse);
    rows.push(empty);
  }
  control('roster-items').replaceChildren(...rows);
  return reports;
}


function updateExpansion() {
  state.expanded=control('expansion').checked;
  syncExpansionTags();
  if(!state.expanded&&[...comparing.values()].some(tile=>tile.antipodes)) {
    for(const [id,tile] of comparing) if(tile.antipodes) comparing.delete(id);
    control('comparison').replaceChildren(...Array.from(comparing.values(),profilePanel));
    control('compare-panel').hidden=!comparing.size;
  }
  control('art-option').hidden=!state.expanded;
  renderRoster();
  if(!state.expanded) for(const name of expansion) state.selectedFactions.delete(name);
  state.catalogPage=0;
  const selected=control('token-faction').value;
  control('token-faction').replaceChildren(new Option('All factions',''),...activeFactions().map(f=>new Option(f,f)));
  if (activeFactions().includes(selected)) control('token-faction').value=selected;
  control('total-catalog').textContent=groups.filter(([,tiles])=>state.expanded || !tiles[0].antipodes).length+' unit types';
  renderFactionFilters();
  renderCatalog();
  renderTokenCatalog();
}
