// Retain only keys from this edition, even after an index revision.
function ruleHistory(key) {
  try {
    const saved=JSON.parse(readPreference(game.version+'.'+key));
    return saved.filter(name=>Object.hasOwn(details.rules,name));
  } catch { return []; }
}

// Faction supplements carry their own edition and page reference.
// The table owns the shared rules context, even when the builder is
// preparing a different army. Never expose which seat owns an expansion unit.
function usesAntipodes() {
  const isUnit=tile=>tile?.antipodes&&!tile.blind;
  if(battle) return battle.units.some(unit=>isUnit(byId.get(unit.id)));
  return [...state.roster.keys()].some(key=>isUnit(rosterEntry(key).tile));
}
function expansionRule(page) {
  return /-AP\b/.test(String(page));
}
function ruleTitle(name) {
  return expansionRule(details.rules[name][0])?'Antipodes · '+name:name;
}
function ruleSource(page) {
  return String(page).startsWith('FM ')?page:'FM 1-8X p. '+page;
}

// Rule data is fixed for the active edition. Cache only catalogue links,
// never the active game's faction visibility, favorites or private fields.
const unitRuleLinks=new WeakMap();
const ruleMatchers=Object.entries(details.rules).map(([name,[page,body]])=>({
  name,expanded:expansionRule(page),
  terms:name.toLowerCase().split(' · ').map(term=>new RegExp('\\b'+term+'\\b')),
  text:foldLookup([ruleTitle(name),ruleSource(page),body].join(' '))
}));
const ruleText=new Map(ruleMatchers.map(rule=>[rule.name,rule.text]));
function linkedRules(tile) {
  const cached=unitRuleLinks.get(tile);
  if(cached) return cached;
  const text=[tile.name,tile.profile?.stats,...(tile.profile?.lines||[])].join(' ').toLowerCase();
  const stats=tile.profile?.stats||'';
  const related=new Set();
  if(stats.startsWith('Vec')||desantTraits(tile).airborne) related.add('Desanting · exterior riders');
  if(transportTraits(tile).seats) related.add('Embarkation · disembarkation');
  if(/\btow\s*\(/.test(text)) {
    related.add('Hitching · tow chains');
    if(stats.startsWith('Air')) related.add('Towing aircraft · airborne tow');
  }
  const names=ruleMatchers.filter(rule=>(!rule.expanded||tile.antipodes)&&
    (related.has(rule.name)||rule.terms.some(term=>term.test(text)))).map(rule=>rule.name);
  unitRuleLinks.set(tile,names);
  return names;
}

function ruleHeading(title,source) {
  const summary=element('summary','',title);
  summary.append(element('cite','rule-source',source));
  return summary;
}

function renderRules() {
  const expanded=usesAntipodes();
  syncVolleyRules(expanded);
  const output=control('results'), search=foldLookup(control('lookup').value.trim());
  const terms=search.split(/\s+/);
  let favorites=ruleHistory('favorites');
  const filter=control('rule-filter').value;
  const names=filter==='Recent' ? ruleHistory('recent') : filter==='Favorites' ? favorites : Object.keys(details.rules);
  output.replaceChildren();
  output.scrollTop=0;
  for(const name of names) {
    const [page,body]=details.rules[name];
    if(!expanded&&expansionRule(page)) continue;
    const text=ruleText.get(name);
    if(!terms.every(term=>text.includes(term))) continue;
    const item=element('details','unit-details');
    const star=element('button','button small',favorites.includes(name)?'Remove favorite':'Save favorite');
    star.addEventListener('click',()=>{
      const next=favorites.includes(name)?favorites.filter(n=>n!==name):[name,...favorites];
      savePreference(game.version+'.favorites',JSON.stringify(next));
      favorites=ruleHistory('favorites');
      if(filter==='Favorites') {
        const index=Array.from(output.children).indexOf(item);
        renderRules();
        const nextItem=output.children[index] || output.lastElementChild;
        (nextItem?.querySelector('summary') || control('rule-reset')).focus();
      }
      else star.textContent=favorites.includes(name)?'Remove favorite':'Save favorite';
    });
    item.append(ruleHeading(ruleTitle(name),ruleSource(page)),element('p','',body),star);
    item.addEventListener('toggle',()=>{
      if(item.open) savePreference(game.version+'.recent',JSON.stringify([name,...ruleHistory('recent').filter(n=>n!==name)].slice(0,10)));
    });
    output.append(item);
    item.open=search===foldLookup(name);
  }
  const count=output.children.length;
  control('rule-reset').hidden=!!count || (!search && filter==='All');
  control('rule-count').textContent=count ? count+(count===1?' rule':' rules') :
    search?'No matching rules. Try fewer words.':
    filter==='Favorites'?'No favorites to show. Open a rule and choose Save favorite.':
    filter==='Recent'?'No recent rules to show. Open a rule to add it here.':'No rules available.';
}

let builderProfilesVisible=false;
function renderReference() {
  control('return-table').hidden=!battle;
  if(gameNight&&battle) {
    control('army-cards').replaceChildren();
    control('profile-filter').hidden=true;
    control('profile-search').value='';
    builderProfilesVisible=false;
    renderRules();
    return;
  }
  renderRules();
  builderProfilesVisible=!battle;
  control('profile-filter').hidden=!builderProfilesVisible;
  if(battle) control('profile-search').value='';
  const cards=control('army-cards');
  cards.replaceChildren();
  if(battle) {
    cards.append(element('p','','Army profiles are hidden during a game. Use each side’s private view or reveal the builder list here.'));
    const reveal=element('button','button','Show builder list');
    reveal.addEventListener('click',()=>{
      builderProfilesVisible=true;
      control('profile-filter').hidden=false;
      renderArmyCards();
      control('profile-search').focus();
    });
    cards.append(reveal);
    return;
  }
  renderArmyCards();
}

function renderArmyCards() {
  if(battle&&!builderProfilesVisible) return;
  const cards=control('army-cards');
  cards.replaceChildren();
  const seen=new Set();
  const query=control('profile-search').value.trim().toLowerCase();
  for(const key of state.roster.keys()) {
    const {tile}=rosterEntry(key);
    if(tile.antipodes&&!usesAntipodes()) continue;
    const text=[tile.searchText,tile.profile?.stats,...(tile.profile?.lines||[])].join(' ').toLowerCase();
    if(!text.includes(query)) continue;
    if(!tile.blind && !seen.has(tile.groupId)) {
      const card=element('article','reference-profile');
      card.append(element('strong','profile-faction',tile.faction),profilePanel(tile,'reference'));
      cards.append(card);
      seen.add(tile.groupId);
    }
  }
  if(!seen.size) cards.append(element('p','',state.roster.size?'No matching profiles.':'Add units in Army Builder to see their profiles.'));
}

// Move the actual public controls so dice, grades and listeners stay intact.
// Army profiles and private orders never enter the shared table dialog.
function selectReferenceTool(name) {
  control('reference').setAttribute('data-tool',name);
  for(const key of ['manual','volley','chart','profiles'])
    control('ref-'+key).setAttribute('aria-pressed',String(key===name));
}

function initializeTableRules() {
  for(const key of ['manual','volley','chart','profiles'])
    control('ref-'+key).addEventListener('click',()=>selectReferenceTool(key));
  control('chart-apply').addEventListener('click',()=>{
    if(!control('reference').hidden) selectReferenceTool('volley');
  });
  const dialog=control('table-rules'), tools=control('reference-tools');
  const names=['manual','volley','chart'];
  const body=control('table-tool-body');
  let manualReady=false;
  function choose(name) {
    if(name==='manual'&&!manualReady) {
      renderRules();
      manualReady=true;
    }
    for(const key of names) {
      control(key).hidden=key!==name;
      control('pick-'+key).setAttribute('aria-pressed',String(key===name));
    }
    if(name==='chart'&&!control('kill-image').src)
      control('kill-image').src=artworkSource(resources.killTable);
    body.scrollTop=0;
  }
  function restore() {
    if(dialog.open||tools.parentElement!==body) return;
    control('reference-dock').append(tools);
    manualReady=false;
    if(control('reference').hidden) {
      control('results').replaceChildren();
      control('rule-count').textContent='';
    }
    for(const key of names) control(key).hidden=false;
  }
  for(const name of names)
    control('pick-'+name).addEventListener('click',()=>choose(name));
  control('night-rules').addEventListener('click',()=>{
    if(!battle||dialog.open) return;
    hideOrders();
    const {round,step}=battle.board;
    control('table-rules-title').textContent='Round '+round+' · '+battleSteps[step][0];
    // Volley still needs the current table's supplement options, even
    // when no one opens the manual during this visit.
    syncVolleyRules(usesAntipodes());
    body.append(tools);
    choose(step===4||step===7?'volley':'manual');
    dialog.showModal();
  });
  function dismiss() {
    if(dialog.open) dialog.close();
    restore();
  }
  control('close-table-rules').addEventListener('click',dismiss);
  dialog.addEventListener('close',restore);
  window.addEventListener('hashchange',dismiss);
}
