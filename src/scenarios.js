function selectedPreset() {
  const preset = byPreset.get(control('preset').value);
  if (!preset) return undefined;
  const side = control('preset-side').value;
  const forces = sidesFor(side).map(key => ({ side: key, ...preset[key] }));
  return { preset, side, forces };
}

function updatePresetDetails() {
  const choice = selectedPreset();
  control('load-preset').disabled = !choice;
  control('preset-side').disabled = !choice;
  const details = control('preset-details');
  control('map-scenario').disabled=!choice||!missionGuides[choice.preset.id];
  showMission(control('mission-summary'),choice);
  for(const id of ['print-mission','start-mission','edit-mission']) control(id).disabled=!choice;
  if (!choice) {
    details.replaceChildren();
    return;
  }
  const count = choice.forces.reduce((sum, force) => sum + Object.values(force.units).reduce((n, qty) => n + qty, 0), 0);
  const points = choice.forces.reduce((sum, force) => sum + force.points, 0);
  const notes = choice.forces.flatMap(force => force.note ? [force.note] : []);
  details.textContent = [`${count} pieces · ${points} pts.`, ...notes].join(' ');
}
