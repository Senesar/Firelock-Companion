// The selection is transient. Quantities and pricing always come from the
// same grouped roster as the catalogue, including alternate sheet IDs.
let inspected=null;

// The display choice must never change printable pieces or their IDs.
// Private illustrations stay separate from tile data, print assets and roster exports.
const unitArtKey = tile => tile.faction+'|'+tile.name;
let localUnitArt = new Map();
function unitIllustration(tile) {
  const art=localUnitArt.get(unitArtKey(tile));
  // Ignore the old pack's shared sight picture, even in cached imports.
  if(art && !art.startsWith('data:image/webp;base64,UklGRq4PAQBXRUJQVlA4IKIPAQBQqgKdASr1AdACPjkaikQiIaET')) return art;
  // A booklet artUrl can contain both faces, tabs and the folding base.
  return tile.profile?.illustrationUrl || tile.alternate?.thumbUrl || tile.thumbUrl;
}

async function readUnitArt(pack) {
  if(pack?.edition!==game.version || !pack.illustrations) throw Error('Choose a unit art file for '+game.version+'.');
  const images=new Map();
  for(const tile of catalog) {
    const key=unitArtKey(tile);
    if(images.has(key) || tile.proxy || !Object.hasOwn(pack.illustrations,key)) continue;
    const data=pack.illustrations[key];
    if(typeof data!=='string' || !/^UklGR[A-Za-z0-9+/]+=*$/.test(data)) throw Error('Invalid illustration for '+tile.name+'.');
    const image=new Image();
    image.src='data:image/webp;base64,'+data;
    await image.decode();
    images.set(key,image.src);
  }
  if(!images.size) throw Error('No matching unit illustrations.');
  return images;
}

function unitArtStorage(operation,value) {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('tacom-unit-art',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('packs');
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>{
      const db=request.result;
      const tx=db.transaction('packs',operation==='get'?'readonly':'readwrite');
      const store=tx.objectStore('packs');
      const result=operation==='put'?store.put(value,game.version):store[operation](game.version);
      tx.oncomplete=()=>resolve(result.result);
      tx.onabort=()=>reject(tx.error);
      db.close();
    };
  });
}

function initializeUnitArt() {
  const file=control('unit-art-file'), remove=control('unit-art-remove'), status=control('unit-art-status');
  async function change(operation) {
    file.disabled=remove.disabled=true;
    try {
      let next;
      if(operation==='put') {
        status.textContent='Checking illustrations…';
        if(file.files[0].size>64*1024*1024) throw Error('Choose a file under 64 MB.');
        next=await readUnitArt(JSON.parse(await file.files[0].text()));
        await unitArtStorage('put',next);
      } else next=await unitArtStorage(operation);
      if(operation==='get' && !next) return;
      localUnitArt=next || new Map();
      status.textContent=localUnitArt.size ? localUnitArt.size+' unit illustrations on this device.' : 'Using built-in artwork.';
      renderCatalog();
    } catch(error) {
      status.textContent=operation==='get'?'Local artwork storage unavailable.':
        error.name==='Error'?error.message:'Could not change artwork. Check the file and browser storage.';
    } finally {
      file.value='';
      file.disabled=false;
      remove.disabled=!localUnitArt.size;
    }
  }
  file.onchange=()=>{if(file.files.length) change('put');};
  remove.onclick=()=>change('delete');
  change('get');
}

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
  function dismissRuleHelp() {
    document.querySelector('.rule-tip:popover-open')?.hidePopover();
  }
  window.addEventListener('hashchange',dismissRuleHelp);
  control('unit-record').addEventListener('scroll',dismissRuleHelp);
  showArmyPane(state.roster.size?'force':'units');
  for(const pane of ['units','record','force']) {
    control('pane-'+pane).onclick=()=>{
      showArmyPane(pane);
      // After a layout change keep a partially clipped search field usable.
      // Preserve deeper catalogue positions and the other panels' scroll offsets.
      if(pane==='units') {
        const browser=control('unit-browser');
        const field=control('search').getBoundingClientRect();
        const top=browser.getBoundingClientRect().top;
        if(field.top<top && field.bottom>top) browser.scrollTop=0;
      }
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
    control('unit-record').scrollTop=0;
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

// Match whole rule terms in equipment text. Ambiguous aliases stay plain.
function annotateRecordRules(list,tile) {
  const names=new Map();
  for(const name of linkedRules(tile)) {
    if(expansionRule(details.rules[name][0]) && battle && !usesAntipodes()) continue;
    for(const term of name.split(' · ')) {
      const key=term.trim().toLowerCase();
      if(key.length>=3) names.set(key,names.has(key)?null:name);
    }
  }
  const terms=[...names.keys()].filter(key=>names.get(key)).sort((a,b)=>b.length-a.length);
  if(!terms.length) return;
  const pattern=new RegExp('\\b(?:'+terms.map(term=>term.replace(/[.*+?^$()|[\]{}\\]/g,'\\$&')).join('|')+')\\b','gi');
  for(const line of list.querySelectorAll('.equipment-line')) {
    for(const node of [...line.childNodes]) {
      if(node.nodeType!==Node.TEXT_NODE) continue;
      const parts=[];
      let start=0;
      for(const match of node.data.matchAll(pattern)) {
        const name=names.get(match[0].toLowerCase());
        const trigger=element('button','rule-term',match[0]);
        trigger.type='button';
        trigger.setAttribute('aria-expanded','false');
        attachRuleHelp(trigger,name);
        parts.push(node.data.slice(start,match.index),trigger);
        start=match.index+match[0].length;
      }
      if(parts.length) node.replaceWith(...parts,node.data.slice(start));
    }
  }
}

function attachRuleHelp(trigger,name) {
  let timer,pinned=false;
  const tip=element('div','rule-tip');
  if(!tip.showPopover) return;
  tip.setAttribute('popover','auto');
  const [page,body]=details.rules[name];
  const close=element('button','button','Close');
  close.type='button';
  tip.append(element('strong','',ruleTitle(name)),element('p','',body),element('cite','',ruleSource(page)),close);
  function hide() {
    clearTimeout(timer);
    if(tip.matches(':popover-open')) tip.hidePopover();
  }
  function leave() {
    clearTimeout(timer);
    if(!pinned) timer=setTimeout(hide,240);
  }
  function show() {
    clearTimeout(timer);
    if(!trigger.isConnected||!trigger.getClientRects().length) return;
    if(!tip.isConnected) control('record-body').append(tip);
    if(!tip.matches(':popover-open')) tip.showPopover();
    trigger.setAttribute('aria-expanded','true');
    const box=trigger.getBoundingClientRect();
    tip.style.left=Math.max(8,Math.min(box.left,innerWidth-tip.offsetWidth-8))+'px';
    const top=box.bottom+tip.offsetHeight+16<=innerHeight?box.bottom+6:box.top-tip.offsetHeight-6;
    tip.style.top=Math.max(8,top)+'px';
  }
  trigger.onpointerenter=event=>{
    if(event.pointerType==='mouse'&&!pinned) {
      clearTimeout(timer);
      timer=setTimeout(show,500);
    }
  };
  trigger.onpointerleave=leave;
  tip.onpointerenter=()=>clearTimeout(timer);
  tip.onpointerleave=leave;
  tip.onbeforetoggle=event=>{
    if(event.newState==='closed') {
      pinned=false;
      trigger.setAttribute('aria-expanded','false');
    }
  };
  trigger.onclick=()=>{ pinned=true; show(); };
  close.onclick=()=>{ hide(); trigger.focus({preventScroll:true}); };
}

function recordBody(tile) {
  const body=control('record-body'), p=tile.profile;
  const hero=element('div','record-art');
  hero.append(element('div','record-role',p?.role||tile.category));
  if(!tile.proxy) {
    const image=element('img');
    image.alt='';
    image.decoding='async';
    image.src=assetSource(unitIllustration(tile,true));
    hero.append(image);
  }
  const title=element('div','record-title');
  const parts=tile.name.match(/^(.+?)\s+“([^”]+)”$/);
  const price=element('div','record-price');
  if(!tile.proxy && tile.thumbUrl && tile.thumbUrl!==unitIllustration(tile)) {
    const piece=element('img','record-piece');
    piece.src=assetSource(tile.thumbUrl);
    piece.alt='Printed standee for '+tile.name;
    piece.title='Printed standee';
    price.append(piece);
  }
  price.append(element('strong','',priceLabel(tile)));
  title.append(element('h2','',parts?.[2]||tile.name),price,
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
  annotateRecordRules(list,tile);
  if(list.querySelector('.equipment-value')) {
    const key=element('div','equipment-key');
    for(const [code,label] of [['R','Range'],['A','Accuracy'],['S','Strength'],['D','Dice']]) {
      const item=element('span');
      item.append(element('b','',code),' '+label);
      key.append(item);
    }
    const legend=element('details','weapon-legend');
    legend.append(element('summary','','Weapon abbreviations'),key);
    equipment.append(legend);
  }
  equipment.append(list);
  const source=p.source.replace(/ · (?:\d+\.\d+\.\d+ · )?PDF p\. /,' · p.');
  const book=source.startsWith('FM 100-1-8X')?'The Federal States-Army':tile.faction;
  equipment.append(element('cite','',(tile.antipodes?'Antipodes · ':'')+book+', '+source));
  body.append(equipment);
  const related=profilePanel(tile).querySelector('.profile-rules');
  if(related) body.append(related);
}

function updateRecordCost(entries,report) {
  if(!inspected) return;
  const {tile,side}=inspected;
  const cap=state.caps[side||'main'];
  if(!entries) {
    entries=[];
    for(const [key,n] of state.roster) {
      const entry=rosterEntry(key);
      if(entry.side===side) entries.push([entry.tile,n]);
    }
  }
  report??=analyzeForce(entries,cap,state.exceptions);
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
  const compact=element('strong','compact-cost',count>=maxQuantity?'Maximum':
    '+'+(next-now)+' pts · '+Math.abs(balance)+(balance<0?' over':' left'));
  cost.replaceChildren(current,forecast,compact);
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
  const art=unitIllustration(tile,true);
  if(rebuild || !inspected.artReady || inspected.art!==art || inspected.piece!==tile.thumbUrl) {
    inspected.piece=tile.thumbUrl;
    inspected.artReady=true;
    inspected.art=art;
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
