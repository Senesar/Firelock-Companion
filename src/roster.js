const { game, tiles: catalog, presets, resources } = JSON.parse(document.getElementById('standee-data').textContent);
document.getElementById('standee-data').remove();
const byId = new Map(catalog.map(tile => [tile.id, tile]));
// Faction order, visibility and key prefixes all come from the selected ruleset.
const factionNames = Object.keys(game.factions).filter(name => game.factions[name].filter);
const expansion = factionNames.filter(name => game.factions[name].expansion);
const factions = factionNames.filter(name => !game.factions[name].expansion);
const activeFactions = () => state.expanded ? factionNames : factions;

// Both faces are 40 mm high. The two tabs together form the base.
for (const tile of catalog) {
  tile.antipodes = game.factions[tile.faction].expansion;
  tile.w = (80 + tile.base) * pointsPerMm;
  tile.h = 40 * pointsPerMm;
  if (tile.alternate) Object.assign(tile, tile.alternate);
  tile.searchText = [tile.name, tile.alias, tile.faction, tile.sheet, tile.id].join(' ').toLowerCase();
}
const variantsByGroup = new Map();
// Several printed sheets may contain the same unit. Keep the original IDs
// for presets and saved rosters, but expose one quantity control per group.
for (const tile of catalog) {
  const groupId = `${tile.faction}/${tile.name}/${tile.base}/${tile.points}/${Boolean(tile.scenario)}`;
  tile.groupId = groupId;
  if (!variantsByGroup.has(groupId)) variantsByGroup.set(groupId, []);
  variantsByGroup.get(groupId).push(tile);
}
const groups = [...variantsByGroup.entries()].sort(([, a], [, b]) =>
  a[0].name.localeCompare(b[0].name, undefined, { numeric: true }) || a[0].faction.localeCompare(b[0].faction)
);
const byPreset = new Map(presets.map(preset => [preset.id, preset]));
const sideTitles = { blue: 'BLUFOR', gray: 'GRAYFOR' };
const sidesFor = side => side === 'both' ? ['blue', 'gray'] : side ? [side] : [];
const pageSize = 12;
// Preserve the storage key across releases so existing lists still load.
const storageKey = 'firelock-sheet-builder.v1';
const maxQuantity = 999;
const state = {
  faction: '', source: '', search: '', catalogPage: 0, sheetPage: 0,
  paper: 'letter', orientation: 'auto', includeKey: false, roster: new Map(), pages: [],
  loadedPreset: '', loadedSide: '', catalogSide: '',
  showScenario: false, includeKill: false, includeTokens: false,
};
const control = id => document.getElementById(id);
const rosterKey = (id, side) => side ? `${side}:${id}` : id;
function rosterEntry(key) {
  const [left, right] = key.split(':');
  return right === undefined ? { tile: byId.get(left), side: '' } : { tile: byId.get(right), side: left };
}

function sideLabel(side) {
  const name = byPreset.get(state.loadedPreset)?.[side]?.name;
  return name ? `${sideTitles[side]} · ${name}` : '';
}


function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}

function message(text = '') {
  control('status').textContent = text;
}

function readState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (!saved) return;
    state.paper = Object.hasOwn(PaperLayouts.sizes, saved.paper) ? saved.paper : 'letter';
    if (['auto', 'portrait', 'landscape'].includes(saved.orientation)) state.orientation = saved.orientation;
    state.includeKey = saved.includeKey === true;
    state.includeKill = saved.includeKill === true;
    if (byPreset.has(saved.loadedPreset) && ['blue', 'gray', 'both'].includes(saved.loadedSide)) {
      state.loadedPreset = saved.loadedPreset;
      state.loadedSide = saved.loadedSide;
      const sides = sidesFor(state.loadedSide);
      state.catalogSide = ['', ...sides].includes(saved.catalogSide) ? saved.catalogSide : sides[0];
    }
    for (const [savedKey, count] of Object.entries(saved.roster ?? {})) {
      const key = savedKey.replace(/(^|:)BLIND-(?:(?:PURPLE|YELLOW)-)?(40|60)$/, '$1BLIND-GRAY-$2');
      const { tile, side } = rosterEntry(key);
      if (tile && (!side || sidesFor(state.loadedSide).includes(side)) && Number.isInteger(count) && count > 0 && count <= maxQuantity) {
        state.roster.set(key, Math.min(maxQuantity, (state.roster.get(key) || 0) + count));
      }
    }
  } catch {
    // Some browsers block persistent storage for local files.
  }
}

function saveState() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({
      paper: state.paper, orientation: state.orientation, includeKey: state.includeKey, roster: Object.fromEntries(state.roster),
      loadedPreset: state.loadedPreset, loadedSide: state.loadedSide, catalogSide: state.catalogSide,
      includeKill: state.includeKill,
    }));
  } catch {
    // The current list remains available for this session.
  }
}
