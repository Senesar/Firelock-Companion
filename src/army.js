// Keep list accounting independent of the number of sheets and their layout.
const categories = ['Infantry','Special infantry','Vehicles','Special vehicles','Command',
  'Aircraft','Artillery','Support','Scenario','Other','Blinds'];
const compareCategory = (a,b) => categories.indexOf(a.category) - categories.indexOf(b.category);
const activeTags = new Set();
const comparing = new Map();
const collectionKey = 'collection.' + game.version;
let collection = { favorite: [], recent: [], owned: {} };

function validCaps(values) {
  const caps = {};
  for (const key of ['main','blue','gray']) {
    const value = values?.[key];
    caps[key] = Number.isInteger(value) && value > 0 && value <= 99999 ? value : 100;
  }
  return caps;
}

function priceLabel(tile) {
  if (tile.profile?.extraPrice) return tile.profile.extraPrice + ' pts extra · free in TACOM slot';
  if (tile.profile?.pairPrice) return tile.profile.pairPrice + ' pts per pair';
  return tile.points + ' pts';
}

// FM 1-8X 4-1 specifies command slots by agreed cap, not points spent.
// Paid commanders occupy slots before allocating free Node Teams or Captains.
function analyzeForce(entries, cap, exceptions = false) {
  const slots = Math.ceil(cap / 100);
  let transport=null;
  const groups = new Map();
  for (const [tile, count] of entries) {
    if (tile.blind) continue;
    const group = groups.get(tile.groupId) || {tile, count:0};
    group.count += count;
    groups.set(tile.groupId, group);
  }
  let command = 0, total = 0, seats = 0, squadSeats = 0, squads = 0, teams = 0, ineligible = 0;
  const lineCosts = new Map();
  const costs = new Map(), factions = new Set(), tags = new Set(), warnings = [], notes = [];
  const corrections=[], suggestions=[];
  const towRatings = [], loads = [];
  let wagons=0;
  for (const {tile,count} of groups.values()) {
    if (tile.profile?.tags.includes('Command') && !tile.profile.extraPrice) command += count;
  }
  for (const {tile,count} of groups.values()) {
    const p = tile.profile;
    factions.add(tile.faction);
    let cost = count * tile.points;
    if (p?.extraPrice) {
      const free = Math.min(count, Math.max(0, slots - command));
      command += free;
      cost = (count - free) * p.extraPrice;
      notes.push(tile.name + ' · ' + free + ' free, ' + (count-free) + ' paid');
    }
    if (p?.pairPrice) {
      cost = Math.ceil(count / 2) * p.pairPrice;
      if (count % 2) notes.push('One additional Constitution Rifles team is available at no cost.');
    }
    lineCosts.set(tile.groupId,cost);
    costs.set(tile.category, (costs.get(tile.category) || 0) + cost);
    total += cost;
    if (!p) {
      warnings.push(tile.name + ' has no verified profile. Check cost and abilities manually.');
      continue;
    }
    const footprint=footprintWarning(tile);
    if(footprint) warnings.push(footprint);
    if(p.extraPrice&&tile.faction==='New Constitution Army'&&cost>0)
      notes.push('Paid District Captain deputies cannot call missions. FM 100-2-AP p. 8.');
    for (const tag of p.tags) tags.add(tag);
    // Appendix A, PC and Tow. Count only rated interior seats and direct tows.
    const {seats:pc,spaces,tow,cuttle,mules,sandshell,barred}=transportTraits(tile);
    if(cuttle) notes.push('Cuttle · add one rear seat to its tower only while hitched. '+p.source);
    if(mules) notes.push('Pack Mules · two spaces per team. Cannot desant. '+p.source);
    if(barred) notes.push(tile.name+' cannot embark or desant. '+p.source);
    if(sandshell) notes.push('Sandshell · subtract four spaces per embarked non-watercraft vehicle. '+p.source);
    seats += pc * count;
    squadSeats += Math.floor(pc / 2) * count;
    if (p.stats.startsWith('Inf')) {
      if(barred) ineligible+=count;
      else if(spaces===2) squads+=count;
      else teams+=count;
    }
    // Stationary unbounded links can extend an existing chain only.
    if (tow && Number.isFinite(tow)) towRatings.push({rating:tow,air:p.stats.startsWith('Air'),count});
    if (/TOWED/.test(p.role)) {
      const highest=towLoad(p);
      if(!Number.isFinite(highest)) {
        warnings.push(tile.name+' · Cannot check Tow rating without a toughness value.');
        continue;
      }
      // FM 100-4-8X p. 29. A stationary War Wagon can extend a chain
      // but never serves as its own tractor. Each wagon adds T3.
      if(tile.faction==='Santagria'&&tile.name==='War Wagon') wagons+=count;
      else loads.push({load:highest,count});
    }
  }
  const units=Array.from(groups.values(),({tile,count})=>[tile,count]);
  // Advisory only. A player can deploy eligible pieces individually.
  const eligible=units.filter(([t])=>t.profile?.stats.startsWith('Inf')&&t.profile.tags.includes('Tercio'))
    .reduce((sum,[,n])=>sum+n,0);
  if(eligible) notes.push('Tercio · '+eligible+' eligible infantry, up to '+Math.floor(eligible/3)+' complete formations at deployment. FM 100-4-8X p. 72.');
  const hama=units.filter(([t])=>t.faction==='Hama Tyrannies');
  if(hama.some(([t])=>t.profile?.lines.join(' ').includes('Scallywag'))&&
     !hama.some(([t])=>/Tyranny\s*\(/.test(t.profile?.lines.join(' '))))
    notes.push('Scallywags without a Tyranny radius. Check independent movement and spotting. FM 100-3-AP p. 66.');
  const mandate=mandateBreakdown(units);
  if(mandate) notes.push(mandateSummary(mandate));
  if(fallbackCommand(units)) {
    command++;
    notes.push('One Sergeant at Arms acts as TACOM until another is present. FM 100-2-AP p. 23.');
  }
  if (total > cap) corrections.push('Remove '+(total-cap)+' pts or check the agreed force limit.');
  if (groups.size && exceptions) notes.push('Scenario mode · faction and TACOM checks are off.');
  if (!exceptions && groups.size) {
    if (factions.size > 1) corrections.push('Keep one faction per force. Move opposing units to the other side.');
    if (command !== slots) corrections.push((command<slots?'Add ':'Remove ')+Math.abs(slots-command)+
      ' TACOM'+(Math.abs(slots-command)===1?'':'s')+' · '+command+' of '+slots+' slots filled.');
    if (costs.has('Scenario')) warnings.push('Check permission for scenario units.');
  }
  if (groups.size) {
    const missing = ['Anti-air','Anti-tank','Reconnaissance'].filter(tag => !tags.has(tag));
    if (missing.length) suggestions.push('No matching role tags · ' + missing.join(', '));
    if (!teams && !squads && !ineligible) notes.push('No identified infantry. Check objective requirements.');
    if (teams || squads || ineligible) {
      const fit = Math.min(squadSeats,squads);
      const short = ineligible+squads-fit + Math.max(0,teams-(seats-fit*2));
      transport={seats,short,noteIndex:notes.length};
      notes.push(seats+' internal transport '+(seats===1?'space':'spaces')+' · '+
        short+' infantry '+(short===1?'unit':'units')+' without seats if all embark.');
    }
    // Tie-break identical ratings consistently. A ground tractor can use
    // spare capacity in a chain, whereas an aircraft can take one direct tow.
    towRatings.sort((a,b) => a.rating-b.rating || Number(b.air)-Number(a.air));
    let unmatched = 0, wagonSpace=0;
    // Match identical loads in batches. Preserve the smallest fitting rating
    // and aircraft tie break without expanding every roster copy.
    for (const {load,count} of loads.sort((a,b)=>b.load-a.load)) {
      let remaining=count;
      for (const tower of towRatings) {
        if(!remaining) break;
        if(!tower.count||tower.rating<load) continue;
        const used=Math.min(remaining,tower.count);
        tower.count-=used;
        remaining-=used;
        if(!tower.air) wagonSpace+=used*Math.floor((tower.rating-load)/3);
      }
      unmatched+=remaining;
    }
    if(wagons) {
      wagonSpace+=towRatings.reduce((n,{rating,air,count})=>n+count*(air?Number(rating>=3):Math.floor(rating/3)),0);
      notes.push('War Wagon · '+Math.min(wagons,wagonSpace)+' of '+wagons+' fit by Tow rating in this allocation. Check chain order and clearance.');
    }
    if (unmatched) notes.push(unmatched + ' towed units lack a matching direct Tow rating.');
  }
  return { total, command, slots, costs, lineCosts, warnings:[...corrections,...warnings], corrections, advice:warnings, notes, suggestions, transport };
}

function renderAnalysis(reports) {
  const totals = [], messages = [], tables=[];
  let checks=0;
  let sum = 0;
  const sides=new Map([['',[]],['blue',[]],['gray',[]]]);
  for(const [key,count] of state.roster) {
    const {side,tile}=rosterEntry(key);
    sides.get(side).push([tile,count]);
  }
  for(const [side,entries] of sides) {
    if (!entries.length && side !== state.catalogSide) continue;
    const cap = state.caps[side || 'main'];
    const report = analyzeForce(entries,cap,state.exceptions);
    reports?.set(side,report);
    sum += report.total;
    const label = sideLabel(side);
    const balance = cap-report.total;
    if(side===state.catalogSide) {
      const swap=control('switch-force');
      swap.hidden=!side;
      swap.textContent='Edit '+(side==='blue'?'GRAYFOR':'BLUFOR');
    }
    if(side===state.catalogSide) totals.push(element('strong','compact-budget',
      (side==='blue'?'BLUFOR':side==='gray'?'GRAYFOR':'Army')+' · '+report.total+'/'+cap+' pts'+(balance<0?' · '+(-balance)+' over':' · '+balance+' left')));
    totals.push(element('strong','',label + ' · ' + report.total + '/' + cap + ' pts · ' +
      Math.abs(balance) + (balance < 0 ? ' over' : ' remaining')));

    if (entries.length) {
      const section=element('section','composition-force');
      const slots=report.command+(state.exceptions?'':' / '+report.slots);
      section.append(element('h3','',label),element('p','composition-command','TACOM slots filled · '+slots));
      const costs=element('dl','composition-costs');
      tables.push({costs,report});
      section.append(costs);
      checks+=report.warnings.length;
      messages.push(section);
      if(report.warnings.length) totals.push(element('span','force-warning',report.warnings[0]+
        (report.warnings.length>1?' · '+(report.warnings.length-1)+' more':'')));
      if(report.transport) {
        const {seats,short}=report.transport;
        const capacity=element('dl','composition-costs transport-counts');
        capacity.append(element('dt','','Internal spaces'),element('dd','',String(seats)),
          element('dt','','Infantry units without seats'),element('dd',short?'warning':'',String(short)));
        section.append(element('h4','','Transport if all embark'),capacity);
      }
      const groups=[
        ['Fix composition', report.corrections, 'checks'],
        ['Verify manually', report.advice, 'manual'],
        ['Rules and allowances', report.notes.filter((_,i)=>i!==report.transport?.noteIndex), 'notes'],
        ['Optional roles', report.suggestions, 'optional']
      ];
      for(const [title,lines,style] of groups) {
        if(!lines.length) continue;
        const list=element('ul','composition-notes');
        list.classList.add(style+'-list');
        for(const line of lines) list.append(element('li',style==='checks'||style==='manual'?'warning':'',line));
        section.append(element('h4',style+'-title',title),list);
      }
    }
  }
  const types=new Set(tables.flatMap(({report})=>[...report.costs.keys()]));
  for(const type of new Set([...categories,...types])) {
    if(!types.has(type)) continue;
    for(const {costs,report} of tables)
      costs.append(element('dt','',type),element('dd','',(report.costs.get(type)||0)+' pts'));
  }
  control('force-context').textContent=(state.loadedPreset?' · Scenario':'')+(state.exceptions?' · Exceptions on':'');
  control('breakdown').replaceChildren(...totals);
  control('force-detail').textContent=totals.filter(item=>item.className!=='compact-budget').map(item=>item.textContent).join('\n');
  control('warnings').replaceChildren(...messages);
  control('advice').hidden = !messages.length;
  control('advice-summary').textContent=checks?'Composition ('+checks+')':'Composition';
  updateRecordCost(sides.get(inspected?.side),reports?.get(inspected?.side));
  return sum;
}

function matchesArmyFilter(tile) {
  const category = control('category').value;
  if (category && category !== tile.category) return false;
  const filter = control('collection').value;
  if (filter === 'owned' && !collection.owned[tile.groupId]) return false;
  if (['favorite','recent'].includes(filter) && !collection[filter].includes(tile.groupId)) return false;
  for (const tag of activeTags) if (!tile.profile?.tags.includes(tag)) return false;
  return true;
}

function storeCollection() {
  savePreference(collectionKey, JSON.stringify(collection));
}

function noteRecent(tile) {
  collection.recent = [tile.groupId,...collection.recent.filter(id => id !== tile.groupId)].slice(0,16);
  storeCollection();
}

function profilePanel(tile,layout) {
  const panel = element('section','profile');
  const p = tile.profile;
  panel.append(element('strong','',tile.name + ' · ' + priceLabel(tile)));
  if (!p) {
    panel.append(element('p','',tile.blind ? 'Concealment marker' : 'No verified manual profile.'));
    return panel;
  }
  const footprint=footprintWarning(tile);
  if(footprint) panel.append(element('p','warning',footprint));
  panel.append(element('p','profile-role',p.role), element('p','profile-stats',p.stats), element('p','profile-traits',p.tags.join(' · ')),
    recordEquipment(p.lines),
    element('small','',(tile.antipodes?'Antipodes · ':'')+p.source));
  // Keep the unit, comparison and catalog position in view while reading.
  const names=linkedRules(tile).filter(name=>!expansionRule(details.rules[name][0])||!battle||usesAntipodes());
  if(names.length) {
    const notes=element('details','profile-rules');
    notes.append(element('summary','','Related rules ('+names.length+')'));
    for(const name of names) {
      const [page,body]=details.rules[name];
      const note=element('details');
      note.append(element('summary','',ruleTitle(name)),element('p','',body),element('small','',ruleSource(page)));
      notes.append(note);
    }
    panel.append(notes);
  }
  return panel;
}

function toggleArmyFavorite(tile) {
  const id=tile.groupId;
  const add=!collection.favorite.includes(id);
  collection.favorite=add?[...collection.favorite,id]:collection.favorite.filter(v=>v!==id);
  storeCollection();
  return add;
}

function unitDetails(tile) {
  const box = element('details','unit-details');
  const identity=tile.name+' · '+tile.faction;
  const summary=element('summary','','Details');
  summary.setAttribute('aria-label','Details and collection · '+identity);
  box.append(summary);
  // Rebuild only when this card stops matching the current collection.
  // Keep the nearest profile reachable even when the last page disappears.
  function removeFilteredCard() {
    const grid=control('catalog');
    const index=[...grid.querySelectorAll('.unit-card')].indexOf(box.closest('.unit-card'));
    renderCatalog();
    const remaining=grid.querySelectorAll('.unit-details > summary');
    if(remaining.length) remaining[Math.min(index,remaining.length-1)].focus();
    else {
      const filter=control('collection');
      filter.closest('details').open=true;
      filter.focus();
    }
  }
  box.addEventListener('toggle', () => {
    if (!box.open || box.children.length > 1) return;
    const id = tile.groupId;
    const favorite = element('button','button',collection.favorite.includes(id) ? 'Unfavorite' : 'Favorite');
    const labelFavorite=()=>{
      favorite.setAttribute('aria-label',favorite.textContent+' · '+identity);
      favorite.setAttribute('aria-pressed',String(collection.favorite.includes(id)));
      const marker=box.closest('.unit-card')?.querySelector('.catalog-favorite');
      if(marker) marker.hidden=!collection.favorite.includes(id);
    };
    labelFavorite();
    favorite.onclick = () => {
      const add = toggleArmyFavorite(tile);
      favorite.textContent = add ? 'Unfavorite' : 'Favorite';
      labelFavorite();
      syncRecord();
      if (!add && control('collection').value === 'favorite') removeFilteredCard();
    };
    const owned = element('label','','Owned ');
    const input = element('input');
    input.type = 'number';
    input.min = 0;
    input.max = maxQuantity;
    input.setAttribute('aria-label','Owned · '+identity);
    input.value = collection.owned[id] ?? '';
    input.placeholder='?';
    input.onchange = () => {
      if(input.value==='') delete collection.owned[id];
      else input.value = collection.owned[id] = Math.min(maxQuantity,Math.max(0,Math.floor(Number(input.value)||0)));
      invalidatePrintReview();
      storeCollection();
      renderInventory();
      control('saved-inventory').dispatchEvent(new Event('inventorychange'));
      if (!collection.owned[id] && control('collection').value === 'owned') removeFilteredCard();
    };
    owned.append(input);
    const compare = element('button','button','Compare');
    compare.setAttribute('aria-label','Compare · '+identity);
    compare.onclick = () => {
      if (comparing.size === 2 && !comparing.has(id)) comparing.delete(comparing.keys().next().value);
      comparing.set(id,tile);
      const panel = control('compare-panel');
      panel.hidden = false;
      panel.open = true;
      control('comparison').replaceChildren(...Array.from(comparing.values(),profilePanel));
      panel.querySelector('summary').focus({preventScroll:true});
      control('comparison').parentElement.scrollTop=0;
    };
    const tools=element('div','collection-tools');
    tools.append(favorite,compare,owned);
    box.append(tools);
    if(!tile.blind) box.append(element('div','unit-source','Sheet · '+tile.sheet));
    box.append(profilePanel(tile));
  });
  return box;
}

const expansionTags=[];
function syncExpansionTags() {
  for(const {tag,input,label} of expansionTags) {
    label.hidden=!state.expanded;
    if(label.hidden) {
      activeTags.delete(tag);
      input.checked=false;
    }
  }
  control('tag-count').textContent=activeTags.size||'';
}
function initializeArmy() {
  const toolbar=control('army-tools');
  toolbar.addEventListener('keydown',event=>{
    if(event.key!=='Escape') return;
    const panel=toolbar.querySelector(':scope > details[open]');
    if(panel) {
      panel.open=false;
      panel.querySelector('summary').focus({preventScroll:true});
    }
  });
  window.addEventListener('pointerdown',event=>{
    if(toolbar.contains(event.target)||event.target.closest('dialog')) return;
    const panel=toolbar.querySelector(':scope > details[open]');
    if(panel) panel.open=false;
  });
  try {
    const saved = JSON.parse(readPreference(collectionKey));
    if (Array.isArray(saved?.favorite) && Array.isArray(saved.recent) && saved.owned) collection = saved;
  } catch { /* Ignore damaged display preferences without affecting rosters. */ }
  const refresh = () => {
    state.catalogPage = 0;
    control('tag-count').textContent = activeTags.size || '';
    renderCatalog();
  };
  for (const name of categories) control('category').add(new Option(name,name));
  control('category').onchange = control('collection').onchange = refresh;
  const coreTags=new Set(catalog.filter(t=>!t.antipodes).flatMap(t=>t.profile?.tags||[]));
  const boxes = [];
  for (const tag of [...new Set(catalog.flatMap(t => t.profile?.tags || []))].sort()) {
    const label = element('label','export-option');
    const input = element('input');
    input.type = 'checkbox';
    input.value=tag;
    input.onchange = () => {
      if (input.checked) activeTags.add(tag);
      else activeTags.delete(tag);
      refresh();
    };
    boxes.push(input);
    input.dataset.expansion=String(!coreTags.has(tag));
    if(!coreTags.has(tag)) expansionTags.push({tag,input,label});
    label.append(input,coreTags.has(tag)?tag:'Antipodes · '+tag);
    control('abilities').append(label);
  }
  control('reset-tags').onclick = () => {
    control('ability-query').value='';
    filterChoices('ability');
    activeTags.clear();
    for (const box of boxes) box.checked = false;
    refresh();
  };
  control('switch-force').onclick=()=>{
    control('army-side').value=state.catalogSide==='blue'?'gray':'blue';
    control('army-side').onchange();
  };
  control('army-side').onchange = () => {
    state.catalogSide = control('army-side').value;
    state.loadedSide = 'both';
    renderForceControl();
    renderAnalysis();
    renderCatalog();
    saveState();
  };
  control('cap').onchange = () => {
    const key = state.catalogSide || 'main';
    const amount = Number(control('cap').value);
    if (Number.isInteger(amount) && amount > 0 && amount <= 99999 && amount!==state.caps[key]) {
      state.caps[key] = amount;
      control('quantity-result').textContent='';
      invalidatePrintReview();
    }
    control('cap').value = state.caps[key];
    renderRoster();
    saveState();
  };
  control('exceptions').onchange = () => {
    state.exceptions = control('exceptions').checked;
    control('quantity-result').textContent=control('catalog-feedback').textContent='';
    control('catalog-history').hidden=true;
    invalidatePrintReview();
    renderAnalysis();
    saveState();
  };
}
