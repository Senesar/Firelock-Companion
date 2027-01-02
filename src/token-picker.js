// Quantities survive faction filter changes. Imported artwork stays in this session.
let exporting = false;
const importedTokens = [];
const tokenCounts = new Map();
const spottingIds = new Set(['spotting', 'counterbattery', 'designator']);
const numericOrder = new Intl.Collator('en',{numeric:true,sensitivity:'base'});
const terrainMarkers = new Set([...resources.husks,...resources.emplacements]);
const factionTokens = [...resources.command, ...resources.corpses, ...resources.husks, ...resources.emplacements];
const factionTokenGroups = [...factions,...expansion].map(faction => [faction, factionTokens.filter(tile => tile.faction === faction)]);
const tokenGroups = [
  ['Pins', resources.pins], ['Status', resources.status.filter(tile => !spottingIds.has(tile.id))],
  ['Spotting', resources.status.filter(tile => spottingIds.has(tile.id))], ...factionTokenGroups,
  ['Imported artwork', importedTokens],
];
for (const [,tiles] of tokenGroups) {
  tiles.sort((a,b) => Number(terrainMarkers.has(a))-Number(terrainMarkers.has(b)) ||
    numericOrder.compare(a.name,b.name));
}
let nextImportId = 0;

function selectedTokens() {
  const builtIn = tokenGroups.flatMap(([, tiles]) => tiles);
  return builtIn.flatMap(tile => Array(tokenQuantity(tile.id)).fill(tile));
}

function refreshExportButtons() {
  const total = tokenGroups.reduce((sum,[,items]) =>
    items.reduce((count,tile) => count + tokenQuantity(tile.id),sum),0);
  const hasTokens = total > 0;
  control('token-total').textContent = total + ' selected across all groups';
  control('prepared-status').textContent='';
  control('layout-start').hidden=!state.pages.some(page=>page.slots.some(slot=>!slot.tile.blind));
  updateEstimate(total);
  control('include-tokens').disabled = !hasTokens;
  control('export-pdf').disabled = exporting || !(state.pages.length || state.includeKill || (state.includeTokens && hasTokens));
  control('export-kill').disabled = exporting;
  control('reference-download').disabled = exporting;
  control('export-tokens').disabled = exporting || !hasTokens;
  control('export-ready-labels').disabled = exporting;
}

function readTokenSettings() {
  const tiles = selectedTokens();
  const stockId = control('token-stock').value;
  let stock = tokenStock[stockId] ?? tokenStock.paper;
  if (stockId === 'custom') {
    const number = name => {
      const value = control('custom-' + name).value;
      return value === '' ? NaN : Number(value);
    };
    const shape = control('custom-shape').value;
    const w = number('width') * pointsPerMm;
    stock = {
      paper: control('custom-paper').value, shape, w,
      h: shape === 'circle' ? w : number('height') * pointsPerMm,
      cols: number('cols'), rows: number('rows'),
      left: number('left') * pointsPerMm, top: number('top') * pointsPerMm,
      stepX: number('stepX') * pointsPerMm, stepY: number('stepY') * pointsPerMm,
    };
  }
  const first = stock.shape ? Number(control('token-first').value) : 1;
  if (stock.shape && (!Number.isInteger(first) || first < 1 || first > labelPositions(stock).length)) {
    throw new Error('The starting label must be on the first sheet.');
  }
  return { tiles, stock, first, paper: state.paper, diameter: Number(control('token-size').value) || 20 };
}

function showTokenPane(pane) {
  control('tokens').setAttribute('data-pane',pane);
  for (const key of ['catalog','setup']) control('token-view-'+key).setAttribute('aria-pressed',String(key===pane));
}

function renderTokenCatalog() {
  const query = control('token-query').value.trim().toLowerCase();
  const container = control('token-catalog');
  const selectedFaction = control('token-faction').value;
  const visible=tokenGroups.filter(([name])=>
    (!expansion.includes(name)||state.expanded) &&
    (!selectedFaction || !activeFactions().includes(name) || name===selectedFaction))
    .map(([group,items,sheet]) => [group,items.filter(tile =>
      [group,tile.name,tile.location,tile.faction].join(' ').toLowerCase().includes(query)),sheet]);
  if (!visible.some(([,items]) => items.length)) {
    container.replaceChildren(element('p','sheet-helper','No matching tokens. Try another name or faction.'));
    return;
  }
  container.replaceChildren(...visible.filter(([, items]) => items.length).map(([name, items, fromSheet]) => {
    const group = element('section', 'token-group');
    const grid = element('div', 'token-grid');
    let divided = false;
    for (const tile of items) {
      if (!divided && terrainMarkers.has(tile)) {
        grid.append(element('h4','marker-divider','Husks and emplacements'));
        divided = true;
      }
      const card = element('label', 'token-card');
      const icon = element('img');
      icon.src = artworkSource(tile);
      icon.loading = 'lazy';
      icon.alt = '';
      const name = element('span', 'token-name', tile.name);
      if (tile.location) name.append(element('small', 'token-location', tile.location));
      const input = element('input');
      input.type = 'number';
      input.min = 0;
      input.max = maxQuantity;
      input.value = tokenQuantity(tile.id);
      if (suggestions.has(tile.id)) {
        input.max = Math.max(maxQuantity,suggestions.get(tile.id));
        name.append(element('small','token-location','Suggested · ' + suggestions.get(tile.id)));
      }
      input.setAttribute('aria-label', `Quantity for ${[tile.faction, tile.name, tile.location].filter(Boolean).join(' · ')}`);
      input.addEventListener('change', () => {
        if (suggestions.has(tile.id)) adjustedTokens.add(tile.id);
        const count = Math.min(Number(input.max), Math.max(0, Math.floor(Number(input.value) || 0)));
        input.value = count;
        if (count) tokenCounts.set(tile.id, count);
        else tokenCounts.delete(tile.id);
        refreshExportButtons();
      });
      card.append(icon, name, input);
      grid.append(card);
    }
    group.append(element('h3', '', fromSheet ? `From sheet · ${name}` : name), grid);
    return group;
  }));
}

async function importTokenFiles(event) {
  const results = [];
  let failed = 0;
  for (const file of event.target.files) {
    try {
      // Decode and normalize photos and WebP to PNG so PDF export preserves transparency.
      const image = await createImageBitmap(file);
      try {
        const scale = Math.min(1, 800 / Math.max(image.width, image.height));
        const canvas = element('canvas');
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
        results.push({ id: `import-${nextImportId++}`, name: file.name.replace(/\.[^.]+$/, ''), art: canvas.toDataURL('image/png').split(',')[1], png: true });
      } finally {
        image.close();
      }
    } catch {
      failed++;
    }
  }
  importedTokens.push(...results);
  for (const tile of results) tokenCounts.set(tile.id, 1);
  event.target.value = '';
  renderTokenCatalog();
  refreshExportButtons();
  control('token-status').textContent = [
    results.length ? `Imported ${results.length} token ${results.length === 1 ? 'image' : 'images'}.` : '',
    failed ? `Could not read ${failed} ${failed === 1 ? 'file' : 'files'}.` : '',
  ].filter(Boolean).join(' ');
}
