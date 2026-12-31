const library = JSON.parse(document.getElementById('standee-data').textContent);
const versions = Object.keys(library.editions);
function readPreference(key) {
  try { return readStored('firelock.' + key); } catch { return null; }
}
const preferredVersion = readRaw('firelock.version');
const activeVersion = versions.includes(preferredVersion) ? preferredVersion : library.defaultVersion;
const saveLocation=storagePointer(activeVersion);
const { game, tiles: catalog, presets, resources, details } = library.editions[activeVersion];
document.getElementById('standee-data').remove();
const byId = new Map(catalog.map(tile => [tile.id, tile]));
// Faction order, visibility and key prefixes all come from the selected ruleset.
const factionNames = Object.keys(game.factions).filter(name => game.factions[name].filter);
const expansion = factionNames.filter(name => game.factions[name].expansion);
const factions = factionNames.filter(name => !game.factions[name].expansion);
const activeFactions = () => state.expanded ? factionNames : factions;

// Both faces are 40 mm high. The two tabs together form the base.
for (const tile of catalog) {
  tile.profile = details.profiles[tile.faction]?.[tile.name];
  tile.category = tile.blind ? 'Blinds' : tile.scenario ? 'Scenario' : tile.profile?.category || 'Other';
  tile.antipodes = game.factions[tile.faction].expansion;
  tile.w = (80 + tile.base) * pointsPerMm;
  tile.h = 40 * pointsPerMm;
  if (tile.alternate) Object.assign(tile, tile.alternate);
  tile.searchText = [tile.name, tile.alias, tile.faction, tile.sheet, tile.id, tile.profile?.role, ...(tile.profile?.tags || []), ...(tile.profile?.lines || [])].join(' ').toLowerCase();
}
const variantsByGroup = new Map();
// Several printed sheets may contain the same unit. Keep the original IDs
// for presets and saved rosters, but expose one quantity control per group.
for (const tile of catalog) {
  const groupId = `${tile.faction}/${tile.name}/${tile.base}/${tile.profile?.pairPrice || tile.profile?.extraPrice || tile.points}/${Boolean(tile.scenario)}`;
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
// The legacy key is read only when a versioned save is absent.
// Never overwrite the original 8.7 list. Only 0.9.8 may import it.
const legacyKey = 'firelock-sheet-builder.v1';
const storageKey = 'firelock.roster.' + game.version;
const maxQuantity = 999;
const state = {
  caps: { main: 100, blue: 100, gray: 100 }, exceptions: false,
  selectedFactions:new Set(), search: '', catalogPage: 0, sheetPage: 0,
  paper: 'letter', orientation: 'auto', includeKey: false, roster: new Map(), pages: [],
  loadedPreset: '', loadedSide: '', catalogSide: '',
  showScenario: readPreference("scenario-units")==="true", includeKill: false, includeTokens: false,
};
const control = id => document.getElementById(id);
const rosterKey = (id, side) => side ? `${side}:${id}` : id;
function rosterEntry(key) {
  const [left, right] = key.split(':');
  return right === undefined ? { tile: byId.get(left), side: '' } : { tile: byId.get(right), side: left };
}

function sideLabel(side) {
  const name = byPreset.get(state.loadedPreset)?.[side]?.name;
  return name ? `${sideTitles[side]} · ${name}` : sideTitles[side] || 'Main force';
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
    const saved = JSON.parse(readStored(storageKey) ??
      (!saveLocation.current && game.version === '0.9.8' ? localStorage.getItem(legacyKey) : null));
    if (saved?.version && saved.version !== game.version) return;
    if (saved?.schema && saved.schema !== 1) {
      state.readOnlySave = true;
      control('storage-note').textContent = 'A newer roster was found. Changes here will not overwrite it.';
      control('storage-note').hidden = false;
      return;
    }
    if (!saved) return;
    state.paper = Object.hasOwn(PaperLayouts.sizes, saved.paper) ? saved.paper : 'letter';
    if (['auto', 'portrait', 'landscape'].includes(saved.orientation)) state.orientation = saved.orientation;
    state.includeKey = saved.includeKey === true;
    state.includeKill = saved.includeKill === true;
    state.caps = validCaps(saved.caps);
    state.exceptions = saved.exceptions === true;
    if ((byPreset.has(saved.loadedPreset) || !saved.loadedPreset) && ['blue', 'gray', 'both'].includes(saved.loadedSide)) {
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

function rosterSnapshot() {
  return {
    caps:state.caps,exceptions:state.exceptions,version:game.version,schema:1,
    paper:state.paper,orientation:state.orientation,includeKey:state.includeKey,includeKill:state.includeKill,
    roster:Object.fromEntries(state.roster),loadedPreset:savedScenarioId(state.loadedPreset),
    loadedSide:state.loadedSide,catalogSide:state.catalogSide
  };
}

function saveState() {
  if (state.readOnlySave) return false;
  try {
    writeStored(storageKey,JSON.stringify(rosterSnapshot()));
    return true;
  } catch {
    control('storage-note').hidden = false;
  }
}
