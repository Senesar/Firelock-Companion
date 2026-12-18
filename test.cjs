// Exercise the packaged HTML, including the actual PDF library, in a small DOM stub.
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
global.assert = require('node:assert/strict');
const filename = process.argv[2];
const html = fs.readFileSync(filename, 'utf8');
class ElementStub {
  constructor() {
    this.style = {};
    this.dataset = {};
    this.value = '';
    this.children = [];
    this.classList = { add() {}, toggle() {}, remove() {} };
  }
  append(...items) { this.children.push(...items); }
  add(item) { this.append(item); }
  replaceChildren(...items) { this.children = items; }
  remove() {}
  setAttribute() {}
  addEventListener(type, callback) { this[type] = callback; }
  focus() {}
  querySelector() { return null; }
}
global.Option = ElementStub;
global.window = global;
global.location = { hash: '' };
global.addEventListener = () => {};
const nodes = new Map();
for (const [, id] of html.matchAll(/ id="([^"]+)"/g)) nodes.set(id, new ElementStub());
global.document = {
  getElementById(id) {
    if (!nodes.has(id) && !id.startsWith('assets/')) throw Error('Missing control ' + id);
    return nodes.get(id);
  },
  createElement: () => new ElementStub()
};
global.fetch = async url => {
  assert.equal(filename.endsWith('index.html'), true, 'Offline build attempted a fetch');
  return { ok: true, arrayBuffer: async () => new Uint8Array(fs.readFileSync(path.join(path.dirname(filename), url))) };
};
for (const [, attributes, script] of html.matchAll(/<script([^>]*)>([^]*?)<\/script>/g)) {
  const id = attributes.match(/id="([^"]+)"/)?.[1];
  if (id) nodes.get(id).textContent = script;
  else vm.runInThisContext(script);
}

async function runTests() {
  control('factions').children[1].click();
  assert.equal(state.faction, factions[0]);
  control('factions').children[0].click();
  assert.equal(setQuantity(catalog[0], '', 2), 2);
  assert.equal(setQuantity(catalog[0], '', 0), 0);
  const pieces = catalog.map((tile, ordinal) => ({ ...tile, ordinal }));
  function checkPages(pages, expected) {
    const slots = pages.flatMap(page => page.slots);
    assert.equal(slots.length, expected);
    assert.equal(new Set(slots.map(slot => slot.tile.ordinal)).size, expected);
    for (const page of pages) {
      for (const slot of page.slots) assert(PaperLayouts.canPlace(page, slot, slot));
    }
  }
  for (const paper of Object.keys(PaperLayouts.sizes)) {
    for (const orientation of ['portrait', 'landscape', 'auto']) {
      for (const compact of [false, true]) {
        checkPages(PaperLayouts.arrange(pieces, paper, orientation, compact), pieces.length);
      }
    }
  }
  for (const preset of presets) {
    control('preset').value = preset.id;
    control('preset-side').value = 'both';
    const forces = selectedPreset().forces;
    assert.equal(forces.length, 2);
    state.roster.clear();
    control('load-preset').click();
    const total = forces.flatMap(force => Object.values(force.units)).reduce((a, b) => a + b, 0);
    checkPages(state.pages, total);
    assert.equal(makeKeyRows(state.pages).length, total);
  }
  state.roster.clear();
  control('expansion').checked = true;
  updateExpansion();
  for (const tile of catalog.filter(t => t.antipodes)) state.roster.set(tile.id, 1);
  repackRoster();
  const [first, second] = state.pages;
  moveStandee(first.slots[0], first, second, { x: 18, y: 18 });
  checkPages(state.pages, state.roster.size);
  for (const checked of [true, false]) {
    officialArt.checked = checked;
    selectArtwork();
    for (const { tile } of state.pages.flatMap(page => page.slots)) {
      if (tile.alternate) assert.equal(tile.artUrl, (checked ? tile.booklet : tile.alternate).artUrl);
    }
  }
  const tiles = factionTokens.slice(0, 5);
  for (const stock of [tokenStock.paper, tokenStock['94500']]) {
    const bytes = await makeStandeePdf(state.pages.slice(0, 1), {
      includeKey: true, killTable: resources.killTable,
      labelSheets: resources.labelSheets[0].pages.slice(0, 1),
      tokens: { tiles, stock, first: 1, paper: 'letter', diameter: 20 }
    });
    const pdf = await PDFLib.PDFDocument.load(bytes);
    assert(pdf.getPageCount() >= 6);
    assert(pdf.getTitle().includes(game.version));
  }
  console.log('Passed', filename, pieces.length, 'entries,', presets.length, 'scenarios');
}
runTests().catch(error => { console.error(error); process.exitCode = 1; });
