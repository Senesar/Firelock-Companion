// The selection is transient. Quantities and pricing always come from the
// same grouped roster as the catalogue, including alternate sheet IDs.
let inspected=null;
function showArmyPane(pane) {
  const workspace=control('army-workspace');
  workspace.dataset.pane=pane;
  for(const name of ['units','record','force'])
    control('pane-'+name).setAttribute('aria-pressed',String(name===pane));
}

// A replacement can reuse the same side and unit IDs. Discard the old
// selection explicitly so a later edit cannot target the previous force.
function resetArmyRecord(pane) {
  inspected=null;
  control('unit-record').hidden=true;
  control('pane-record').disabled=true;
  control('record-body').replaceChildren();
  control('record-quantity').replaceChildren();
  control('record-cost').textContent='';
  showArmyPane(pane);
}

function initializeRecord() {
  showArmyPane(state.roster.size?'force':'units');
  for(const pane of ['units','record','force']) {
    control('pane-'+pane).onclick=()=>{
      showArmyPane(pane);
      const target=control({units:'unit-browser',force:'sheet-panel',record:'unit-record'}[pane]);
      target.scrollIntoView({block:'start'});
    };
  }
  control('record-favorite').onclick=()=>{
    toggleArmyFavorite(inspected.tile);
    renderCatalog();
  };
  control('record-back').onclick=()=>{
    const {origin,opener,scroll} = inspected;
    showArmyPane(origin);
    const fallback=control(origin==='units'?'search':'sheet-panel');
    const replacement=[...control(origin==='units'?'catalog':'roster-items').querySelectorAll('.record-link')]
      .find(link=>link.getAttribute('aria-pressed')==='true');
    const target=opener.isConnected?opener:replacement||fallback;
    target.focus({preventScroll:true});
    window.scrollTo(0,scroll);
    if(target.getBoundingClientRect().top<control('pane-units').getBoundingClientRect().bottom ||
       target.getBoundingClientRect().bottom>innerHeight) target.scrollIntoView({block:'center'});
  };
}

function recordLink(tile,side,origin) {
  if(origin==='force' && ((tile.antipodes&&!state.expanded)||(tile.scenario&&!state.showScenario)))
    return element('strong','',tile.name);
  const link=element('button','record-link',tile.name);
  link.type='button';
  link.dataset.group=tile.groupId;
  link.dataset.side=side;
  link.setAttribute('aria-controls','unit-record');
  link.setAttribute('aria-pressed',String(inspected?.tile.groupId===tile.groupId && inspected.side===side));
  link.onclick=()=>{
    if(control('unit-browser').hidden) control('build-army').click();
    // The visible cap, catalogue steppers and record must edit the same side.
    if(side!==state.catalogSide) {
      state.catalogSide=side;
      renderForceControl();
      renderAnalysis();
      renderCatalog();
      saveState();
    }
    inspected={tile,side,origin,opener:link,scroll:window.scrollY};
    showArmyPane('record');
    syncRecord(true);
    control('record-back').focus({preventScroll:true});
    control('unit-record').scrollIntoView({block:'start'});
  };
  return link;
}

function recordStats(stats) {
  const grid=element('dl','record-stats');
  const names={H:'Height',S:'Spotting',M:'Move',Q:'Quality',T:'Toughness',C:'Command',E:'Evasion'};
  for(const [i,part] of stats.split(/,\s*/).entries()) {
    const cell=element('div');
    const label=i===0?'Type':names[part[0]];
    const value=i===0?part.replace(/^Vec\b/,'Vehicle').replace(/^Inf\b/,'Infantry'):label?part.slice(1):part;
    cell.append(element('dt','',label||'Stat'),element('dd','',value));
    grid.append(cell);
  }
  grid.dataset.count=grid.childElementCount;
  const blanks=Math.max(grid.childElementCount%2,(3-grid.childElementCount%3)%3);
  for(let n=0;n<blanks;n++) {
    const spare=element('div','record-spare','[N/A]');
    spare.setAttribute('aria-hidden','true');
    grid.append(spare);
  }
  return grid;
}

// Interpret only layout cues. Keep punctuation, dice expressions, grades
// and unusual printed fields intact even when a line is unrecognized.
function equipmentRows(lines) {
  const rows=[];
  const startsProfile=/^(?:(?:All|Inf\*?|Vec|Gnd|Air)(?:\/(?:Inf|Vec|Air))?,\s*)?(?:R\d|D\d|A(?:\d|\+)|S(?:\d|\[))/;
  for(const [i,text] of lines.entries()) {
    const previous=rows.at(-1);
    const ammo=text.startsWith('→');
    const weapon=!ammo && !startsProfile.test(text) && !text.trimEnd().endsWith(',') &&
      startsProfile.test(lines[i+1]||'');
    if(!ammo && !weapon && previous?.kind==='text' && previous.text.trimEnd().endsWith(',')) {
      previous.text+=' '+text;
    } else {
      rows.push({kind:ammo?'ammo':weapon?'weapon':'text',text});
    }
  }
  return rows;
}

function recordEquipment(lines) {
  const list=element('div','equipment-list');
  let group=list;
  for(const {kind,text} of equipmentRows(lines)) {
    if(kind!=='text') {
      group=element('div','equipment-'+kind);
      group.append(element('strong','',text));
      list.append(group);
      continue;
    }
    const line=element('div','equipment-line');
    // Emphasize stat tokens only at field boundaries, never inside
    // weapon names, traits or prose. Keep the original commas for copying.
    for(const part of text.split(/(,\s*)/)) {
      const stat=/^[RASD](?:\d|\+|\[)[^\s,]*$/.test(part);
      line.append(stat?element('b','equipment-value',part):part);
    }
    group.append(line);
  }
  return list;
}

function recordBody(tile) {
  const body=control('record-body'), p=tile.profile;
  const hero=element('div','record-art');
  hero.append(element('div','record-role',p?.role||tile.category));
  if(!tile.proxy) {
    const image=element('img');
    image.alt='';
    image.decoding='async';
    image.src=assetSource(tile.thumbUrl);
    hero.append(image);
  }
  const title=element('div','record-title');
  const parts=tile.name.match(/^(.+?)\s+“([^”]+)”$/);
  title.append(element('h2','',parts?.[2]||tile.name),element('strong','',priceLabel(tile)),
    element('span','',[parts?.[1],tile.faction].filter(Boolean).join(' · ')));
  hero.append(title);
  body.replaceChildren(hero);
  if(!p) {
    body.append(element('p','record-copy',tile.blind?'Concealment marker':'No verified manual profile.'));
    return;
  }
  body.append(recordStats(p.stats));
  const equipment=element('details','record-copy');
  equipment.open=true;
  equipment.append(element('summary','','Equipment and rules'));
  const warning=footprintWarning(tile);
  if(warning) equipment.append(element('p','warning',warning));
  const list=recordEquipment(p.lines);
  if(list.querySelector('.equipment-value')) {
    const key=element('div','equipment-key');
    for(const [code,label] of [['R','Range'],['A','Accuracy'],['S','Strength'],['D','Dice']]) {
      const item=element('span');
      item.append(element('b','',code),' '+label);
      key.append(item);
    }
    equipment.append(key);
  }
  equipment.append(list);
  const source=p.source.replace(/ · (?:\d+\.\d+\.\d+ · )?PDF p\. /,' · p.');
  const book=source.startsWith('FM 100-1-8X')?'The Federal States-Army':tile.faction;
  equipment.append(element('cite','',(tile.antipodes?'Antipodes · ':'')+book+', '+source));
  body.append(equipment);
  const related=profilePanel(tile).querySelector('.profile-rules');
  if(related) body.append(related);
}

function updateRecordCost() {
  if(!inspected) return;
  const {tile,side}=inspected;
  const entries=[];
  for(const [key,n] of state.roster) {
    const entry=rosterEntry(key);
    if(entry.side===side) entries.push([entry.tile,n]);
  }
  const cap=state.caps[side||'main'];
  const report=analyzeForce(entries,cap,state.exceptions);
  const now=report.total, next=analyzeForce([...entries,[tile,1]],cap,state.exceptions).total;
  const line=report.lineCosts.get(tile.groupId)||0;
  const count=groupQuantity(tile,side);
  const field=control('record-quantity').querySelector('input');
  if(field) field.value=count;
  const balance=cap-next;
  const cost=control('record-cost');
  const current=element('span','record-current',sideLabel(side)+' · '+now+'/'+cap+' pts · '+count+' in force ('+line+' pts)');
  const forecast=element('strong','record-next',count>=maxQuantity?'Maximum quantity':
    'Next +'+(next-now)+' pts · '+Math.abs(balance)+(balance<0?' over':' remaining'));
  cost.replaceChildren(current,forecast);
  cost.classList.toggle('over',balance<0 && count<maxQuantity);
}

function syncRecord(rebuild=false) {
  if(!inspected) return;
  const pane = control('unit-record');
  const {tile}=inspected;
  if((tile.antipodes&&!state.expanded)||(tile.scenario&&!state.showScenario)) {
    resetArmyRecord('units');
    return;
  }
  if(inspected.side!==state.catalogSide) {
    inspected.side=state.catalogSide;
    rebuild=true;
  }
  if(rebuild || inspected.art!==tile.thumbUrl) {
    inspected.art=tile.thumbUrl;
    recordBody(tile);
    control('record-quantity').replaceChildren(quantityControl(tile,inspected.side));
  }
  const favorite=control('record-favorite');
  const saved=collection.favorite.includes(tile.groupId);
  favorite.setAttribute('aria-pressed',String(saved));
  favorite.textContent=saved?'★ Favorite':'☆ Favorite';
  pane.hidden=false;
  control('pane-record').disabled=false;
  for(const link of document.querySelectorAll('.record-link'))
    link.setAttribute('aria-pressed',String(link.dataset.group===tile.groupId && link.dataset.side===inspected.side));
  updateRecordCost();
}
