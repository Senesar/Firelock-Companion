// Bind controls after the catalog, templates and export functions are ready.
initializeMissions();
initializeDashboard();
initializeCombat();
control('profile-search').addEventListener('input',renderArmyCards);
control('lookup').addEventListener('input',renderRules);
control('rule-filter').addEventListener('change',renderRules);
control('rule-reset').addEventListener('click',()=>{
  control('lookup').value='';
  control('rule-filter').value='All';
  renderRules();
  control('lookup').focus();
});
readState();
initializeRecord();
initializeArmy();
initializeLists();
initializeWorkshop();
control('total-catalog').textContent = `${groups.length} unit types`;
control('paper').value = state.paper;
control('orientation').value = state.orientation;
control('include-key').checked = state.includeKey;
control('show-scenario').checked = state.showScenario;
control('include-kill').checked = state.includeKill;
control('include-key').addEventListener('change', event => {
  state.includeKey = event.target.checked;
  updateEstimate();
  saveState();
});
control('show-scenario').addEventListener('change', event => {
  state.showScenario = event.target.checked;
  renderRoster();
  state.catalogPage = 0;
  savePreference('scenario-units',state.showScenario);
  renderCatalog();
});
control('include-kill').addEventListener('change', event => {
  state.includeKill = event.target.checked;
  refreshExportButtons();
  saveState();
});
control('include-tokens').addEventListener('change', event => {
  state.includeTokens = event.target.checked;
  refreshExportButtons();
});
for (const [id, stock] of Object.entries(tokenStock)) control('token-stock').add(new Option(stock.name, id));
control('token-stock').value = 'paper';
control('token-stock').addEventListener('change', event => {
  const id = event.target.value;
  control('custom-stock').hidden = id !== 'custom';
  control('token-size-field').hidden = id !== 'paper';
  control('token-first-field').hidden = id === 'paper';
  control('token-first').value = 1;
});
control('custom-shape').addEventListener('change', event => { control('custom-height').disabled = event.target.value === 'circle'; });
control('token-files').addEventListener('change', importTokenFiles);
control('export-kill').addEventListener('click', () => downloadPdf('kill'));
control('export-tokens').addEventListener('click', () => downloadPdf('tokens'));
control('export-ready-labels').addEventListener('click', () => downloadPdf('labels'));
control('token-faction').addEventListener('change', renderTokenCatalog);
for (const [index, sheet] of resources.labelSheets.entries()) control('ready-label-stock').add(new Option(sheet.name, String(index)));
control('ready-label-stock').value = '0';
control('ready-label-stock').addEventListener('change', renderReadyLabelPages);
renderReadyLabelPages();
renderForceControl();
// updateExpansion renders the roster once the saved faction settings are applied.
repackRoster();
const catalogFilters=control('catalog-filters');
const filterToggle=control('filter-toggle');
catalogFilters.addEventListener('toggle',()=>{
  filterToggle.setAttribute('aria-expanded',String(catalogFilters.open));
});
filterToggle.onclick=()=>{catalogFilters.open=!catalogFilters.open;};
control('filter-done').onclick=()=>{
  catalogFilters.open=false;
  filterToggle.focus({preventScroll:true});
  control('unit-browser').scrollIntoView({block:'start'});
};
control('search').addEventListener('input', event => { state.search = event.target.value.trim(); state.catalogPage = 0; renderCatalog(); });
control('catalog-force').addEventListener('change', event => { state.catalogSide = event.target.value; renderCatalog(); saveState(); });
// Keep keyboard users on an enabled control at the first and last page.
// Only explicit catalog paging should scroll, never a roster edit or drag.
function bindPager(prefix, pageKey, render) {
  const previous=control(prefix+'-prev'), next=control(prefix+'-next');
  for(const [button,other,delta] of [[previous,next,-1],[next,previous,1]]) {
    button.addEventListener('click',()=>{
      const focused=document.activeElement===button;
      state[pageKey]+=delta;
      render();
      if(focused&&button.disabled&&!other.disabled) other.focus({preventScroll:true});

    });
  }
}
control('catalog-more').onclick=()=>appendCatalogBatch(true);
control('unit-browser').addEventListener('scroll',event=>{
  const pane=event.currentTarget;
  if(pane.scrollHeight-pane.scrollTop-pane.clientHeight<320) appendCatalogBatch(false);
},{passive:true});
bindPager('sheet','sheetPage',renderSheet);
initializeTapPlacement();
control('catalog-history').onclick=()=>restoreQuantity(quantityEdit?.redo);
control('quantity-undo').onclick=()=>restoreQuantity(false);
control('quantity-redo').onclick=()=>restoreQuantity(true);
control('placement-undo').onclick=()=>restorePlacement(false);
control('placement-redo').onclick=()=>restorePlacement(true);
control('repack').addEventListener('click', () => { repackRoster(); message('Standees repacked.'); });
control('export-pdf').addEventListener('click', () => downloadPdf());
for (const key of ['paper', 'orientation']) control(key).addEventListener('change', event => {
  state[key] = event.target.value;
  state.sheetPage = 0;
  repackRoster();
  saveState();
  message();
});
for (const preset of presets) control('preset').add(new Option(preset.title, preset.id));
if (state.loadedPreset) {
  control('preset').value = state.loadedPreset;
  control('preset-side').value = state.loadedSide;
}
control('first-scenario').addEventListener('click',()=>{
  // Preview only. Loading forces still goes through the replacement prompts.
  control('preset').value='hackensack';
  control('preset-side').value='both';
  updatePresetDetails();
  location.hash='#scenarios';
});
control('clear-preview').addEventListener('click',()=>{
  clearScenarioPreview();
  const trigger=control('preset-search-options');
  (trigger&&!trigger.hidden?trigger:control('preset')).focus();
});
control('clear-scenario').addEventListener('click',detachScenario);
control('detach-scenario').addEventListener('click',()=>{
  detachScenario();
  control('army-side').focus();
});
control('preset').addEventListener('change', updatePresetDetails);
control('preset-side').addEventListener('change', updatePresetDetails);
updatePresetDetails();
control('load-preset').addEventListener('click',()=>loadScenario('#builder'));
control('print-mission').addEventListener('click',()=>loadScenario('#print'));
control('start-mission').addEventListener('click',()=>loadScenario('#assistant'));
async function loadScenario(destination) {
  const choice = selectedPreset();
  if (!choice) return;
  const { preset, side, forces } = choice;
  if (state.roster.size && !await confirmAction(`Replace the current army list with ${preset.title}?`, 'Replace army')) return;
  if(destination==='#assistant' && battle && !await confirmAction('Replace the current game?', 'Replace game')) return;
  const roster=new Map();
  for (const force of forces) {
    for (const [id, quantity] of Object.entries(force.units)) roster.set(rosterKey(id, force.side), quantity);
  }
  let pages=null;
  if(destination==='#assistant') {
    // Stage the print keys without clearing the live arrangement or its undo history.
    pages=PaperLayouts.arrange(rosterComponents(roster,true),state.paper,state.orientation,control('condensed').checked);
    if(!installBattle(newBattle(preset,pages))) {
      control('scenario-error').textContent=control('table-conflict').hidden
        ? 'Could not save the game. Army and sheets unchanged. Check available storage.'
        : 'Another tab changed the game. Army and sheets unchanged. Export local edits privately in Play before reloading.';
      return;
    }
  }
  control('scenario-error').textContent='';
  resetArmyRecord('force');
  state.roster = roster;
  state.exceptions = true;
  state.caps = validCaps({blue:preset.blue.cap ?? preset.blue.points, gray:preset.gray.cap ?? preset.gray.points});
  state.loadedPreset = preset.id;
  syncScenarioActions();
  state.loadedSide = side;
  state.catalogSide = forces[0].side;
  renderForceControl();
  state.sheetPage = 0;
  if(destination==='#print') control('equal-blinds').checked=true;
  repackRoster(pages);
  renderRoster();
  renderCatalog();
  const saved=saveState();
  if(destination==='#print') control('instructions').checked=true;
  if(!saved&&pages) control('battle-status').textContent+=' Army only in memory. Export it from Army before leaving.';
  location.hash = destination;
  message(`Loaded ${preset.title}.`);
}
control('clear-roster').addEventListener('click', async () => {
  if (!await confirmAction('Clear the current army list?', 'Clear army', true)) return;
  resetArmyRecord('units');
  state.roster.clear();
  state.exceptions = false;
  state.loadedPreset = state.loadedSide = state.catalogSide = '';
  clearScenarioPreview();
  renderForceControl();
  repackRoster();
  renderRoster();
  renderCatalog();
  saveState();
  message('Army list cleared.');
  focusEmptyRoster();
});

control('expansion').checked=readPreference('antipodes')==='true';
control('condensed').checked=false;
control('expansion').onchange=()=>{savePreference('antipodes',control('expansion').checked);updateExpansion();};
control('condensed').onchange=repackRoster;
initializeInterface();
initializeQuickFind();
updateExpansion();

const officialArt=control('official-art');
officialArt.checked=false;
function selectArtwork(){
  for(const tile of catalog){
    if(!tile.alternate)continue;
    Object.assign(tile,officialArt.checked?tile.booklet:tile.alternate);
  }
  for(const page of state.pages){
    for(const slot of page.slots){
      if(!slot.tile.alternate)continue;
      const original=byId.get(slot.tile.id);
      Object.assign(slot.tile,officialArt.checked?original.booklet:original.alternate);
    }
  }
  renderCatalog();
  renderSheet();
}
officialArt.onchange=selectArtwork;
initializeBackups();
initializeOffline();
initializeChoiceSearch();

initializeUnitArt();

const armyMenu=control('army-menu');
armyMenu.onclick=()=>{
  const expanded=armyMenu.getAttribute('aria-expanded')!=='true';
  armyMenu.setAttribute('aria-expanded',String(expanded));
  if(!expanded) for(const id of ['force-options','advice','library-panel']) control(id).open=false;
};

for (const key of ['catalog','setup']) {
  control('token-view-'+key).addEventListener('click',()=>showTokenPane(key));
}
control('token-query').addEventListener('input',renderTokenCatalog);
