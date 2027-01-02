function selectedPreset() {
  const preset = byPreset.get(control('preset').value);
  if (!preset) return undefined;
  const side = control('preset-side').value;
  const forces = sidesFor(side).map(key => ({ side: key, ...preset[key] }));
  return { preset, side, forces };
}

function syncScenarioActions() {
  const loaded=byPreset.get(state.loadedPreset);
  const preview=Boolean(control('preset').value);
  control('clear-preview').hidden=!preview;
  control('clear-scenario').hidden=!loaded&&!preview;
  control('scenario-link').hidden=!loaded;
  control('army-scenario-name').textContent=loaded?.title||'';
}

function clearScenarioPreview() {
  control('preset').value='';
  control('preset-side').value='both';
  updatePresetDetails();
}

function detachScenario() {
  clearScenarioPreview();
  if(!state.loadedPreset) {
    control('quantity-result').textContent='Scenario preview cleared. Army unchanged.';
    return;
  }
  state.loadedPreset='';
  // Side-prefixed roster keys must remain valid after reloading a custom list.
  state.loadedSide='both';
  state.exceptions=false;
  // Placement undo shares tile objects. A saved quantity edit has its own pages.
  for(const pages of [state.pages,quantityEdit?.saved.pages]) {
    for(const page of pages||[]) for(const {tile} of page.slots) {
      if(tile.force) tile.force.label=sideLabel(tile.force.side);
    }
  }
  syncScenarioActions();
  renderForceControl();
  renderRoster();
  renderCatalog();
  control('instructions').checked=false;
  control('instructions').disabled=true;
  updateEstimate();
  const feedback=saveState()?'Scenario cleared. Army kept. Standard checks on.':
    'Scenario cleared in memory only. Export your army before leaving.';
  control('quantity-result').textContent=feedback;
  message(feedback);
}

function updatePresetDetails() {
  if(control('route-picker').value==='scenarios') refreshScenes('scenarios');
  syncScenarioActions();
  control('scenario-error').textContent='';
  const choice = selectedPreset();
  updateCatalogChoice(control('preset'));
  control('load-preset').disabled = !choice;
  control('preset-side').disabled = !choice;
  control('force-choice').hidden=control('scenario-actions').hidden=!choice;
  control('scenario-layout-hint').hidden=!choice||!state.pages.length;
  const details = control('preset-details');
  const briefing=control('mission-summary');
  showMission(briefing,choice);
  briefing.scrollTop=0;
  for(const id of ['print-mission','start-mission','edit-mission']) control(id).disabled=!choice;
  if (!choice) {
    details.textContent = 'Choose a scenario to review the briefing and prepare one or both forces.';
    return;
  }
  const count = choice.forces.reduce((sum, force) => sum + Object.values(force.units).reduce((n, qty) => n + qty, 0), 0);
  const points = choice.forces.reduce((sum, force) => sum + force.points, 0);
  const notes = choice.forces.flatMap(force => force.note ? [force.note] : []);
  const title = element('strong','scenario-title',choice.preset.title);
  const totals = element('span','scenario-totals',count+' pieces · '+points+' pts');
  const rounds=Number(choice.preset.custom?.rounds||battleLimits[choice.preset.id]||0);
  totals.textContent+=rounds?' · '+rounds+(rounds===1?' round':' rounds'):' · Check ending conditions in briefing';
  details.replaceChildren(title,totals);
  if(!choice.preset.custom) details.append(element('span','scenario-note','Table · '+missionGuides[choice.preset.id][0]+' inches'));
  for (const force of choice.forces) {
    const label = force.side === 'blue' ? 'BLUFOR' : 'GRAYFOR';
    details.append(element('span','scenario-force',label+' · '+Object.values(force.units).reduce((n,q)=>n+q,0)+' pieces · '+force.points+' pts'));
  }
  for (const note of notes) details.append(element('span','scenario-note',note));
}
