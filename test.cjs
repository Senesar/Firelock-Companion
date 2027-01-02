// Exercise the packaged HTML, including the actual PDF library, in a small DOM stub.
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
global.assert = require("node:assert/strict");
const filename = process.argv[2];
const html = fs.readFileSync(filename, "utf8");
class ElementStub {
  constructor() {
    this.style = {
      setProperty(key, value) {
        this[key] = value;
      },
    };
    this.dataset = {};
    this.value = "";
    this.children = [];
    this.classList = { add() {}, toggle() {}, remove() {} };
  }
  append(...items) {
    this.children.push(...items);
  }
  add(item) {
    this.append(item);
  }
  replaceChildren(...items) {
    this.children = items;
  }
  showModal() {
    this.open = true;
  }
  close() {
    this.open = false;
    this.onClose?.();
  }
  remove() {}
  setAttribute() {}
  addEventListener(type, callback) {
    this[type === "close" ? "onClose" : type] = callback;
  }
  focus() {}
  querySelector() {
    return null;
  }
}
global.Option = ElementStub;
global.window = global;
global.location = { hash: "" };
global.addEventListener = () => {};
const nodes = new Map();
for (const [, id] of html.matchAll(/ id="([^"]+)"/g)) {
  assert(!nodes.has(id), "Duplicate HTML id " + id);
  nodes.set(id, new ElementStub());
}
const preferences = new Map();
global.localStorage = {
  getItem: (key) => preferences.get(key) ?? null,
  setItem: (key, value) => preferences.set(key, String(value)),
};
global.document = {
  documentElement: new ElementStub(),
  addEventListener() {},
  getElementById(id) {
    if (!nodes.has(id) && !id.startsWith("assets/"))
      throw Error("Missing control " + id);
    return nodes.get(id);
  },
  createElement: () => new ElementStub(),
};
global.fetch = async (url) => {
  assert.equal(
    filename.endsWith("index.html"),
    true,
    "Offline build attempted a fetch",
  );
  return {
    ok: true,
    arrayBuffer: async () =>
      new Uint8Array(fs.readFileSync(path.join(path.dirname(filename), url))),
  };
};
for (const [, attributes, script] of html.matchAll(
  /<script([^>]*)>([^]*?)<\/script>/g,
)) {
  const id = attributes.match(/id="([^"]+)"/)?.[1];
  if (id) nodes.get(id).textContent = script;
  else
    try {
      vm.runInThisContext(script);
    } catch (error) {
      console.error("--- script ends with ---\n" + script.slice(-500));
      throw error;
    }
}

async function runTests() {
  assert(versions.includes("0.9.8"));
  assert.deepEqual(findPublicEntries("", "", true, true), []);
  assert(findPublicEntries("", "Rules", false, false).length > 20);
  assert(
    findPublicEntries("", "Scenarios", true, true).every(
      (entry) => entry.kind === "Scenarios",
    ),
  );
  assert(
    !findPublicEntries("", "Units", false, true).some((entry) =>
      entry.title.includes("WEST WIND"),
    ),
  );
  assert.equal(findPublicEntries("west wind", "Units", false, true).length, 0);
  assert(
    findPublicEntries("west wind", "Units", true, true).some((r) =>
      r.title.includes("WEST WIND"),
    ),
  );
  assert(
    findPublicEntries("hackensack", "Scenarios", false, false).some((r) =>
      r.title.toLowerCase().includes("hackensack"),
    ),
  );
  assert(findPublicEntries("air-filling", "Rules", false, false).length);
  assert.equal(findPublicEntries("Hidden orders", "", true, true).length, 0);
  assert.equal(game.version, library.defaultVersion);
  assert.equal(control("expansion").checked, false);
  assert.equal(control("show-scenario").checked, false);
  assert(control("extra-factions").hidden);
  assert.equal(document.documentElement.dataset.theme, "dark");
  for (const theme of ["light", "contrast", "dark"]) {
    control("theme").value = theme;
    control("theme").onchange();
    assert.equal(document.documentElement.dataset.theme, theme);
    assert.equal(readPreference("theme"), theme);
  }
  for (const route of routes) {
    location.hash = "#" + route;
    showView();
    assert.equal(control(route === "print" ? "builder" : route).hidden, false);
    assert.equal(control("tokens").hidden, true);
    if(route==="print") assert.equal(control("sheet-controls").hidden,false);
  }
  if (game.version === "0.9.8") {
    const original = JSON.stringify({
      roster: { "FED_INF_PLT-1": 3, "BLIND-40": 1, unknown: 10 },
    });
    localStorage.setItem(legacyKey, original);
    readState();
    assert.equal(state.roster.get("FED_INF_PLT-1"), 3);
    assert.equal(state.roster.get("BLIND-GRAY-40"), 1);
    assert.equal(state.roster.size, 2);
    saveState();
    assert.equal(localStorage.getItem(legacyKey), original);
    assert.equal(
      JSON.parse(localStorage.getItem(storageKey)).version,
      game.version,
    );
    state.roster.clear();
    localStorage.setItem(
      storageKey,
      JSON.stringify({ version: "0.9.9", roster: { "FED_INF_PLT-1": 1 } }),
    );
    readState();
    assert.equal(state.roster.size, 0);
    const newer = JSON.stringify({ schema: 99, version: game.version });
    localStorage.setItem(storageKey, newer);
    readState();
    saveState();
    assert.equal(localStorage.getItem(storageKey), newer);
    state.readOnlySave = false;
  }
  // Verify printed exceptions against the supplied manuals, independent of layout.
  const named = (name) => catalog.find((t) => t.name === name);
  {
    const core = findPublicEntries("", "Rules", false, false);
    const extended = findPublicEntries("", "Rules", true, false);
    const extra = Object.entries(details.rules).filter(([, v]) =>
      expansionRule(v[0]),
    );
    assert(extra.length > 10);
    assert.equal(extended.length - core.length, extra.length);
    assert(
      !core.some((entry) =>
        /Antipodes|-AP\b|Sandpiper/.test(entry.lines.join(" ")),
      ),
    );
    for (const [name] of extra)
      assert(extended.some((entry) => entry.title === "Antipodes · " + name));
    for (const tile of catalog.filter((t) => !t.antipodes))
      assert(
        !linkedRules(tile).some((name) =>
          expansionRule(details.rules[name][0]),
        ),
        tile.name,
      );
  }
  // Exercise every faction pair without imposing standard restrictions
  // on published or custom scenario forces.
  const representatives = [...new Map(catalog.filter(t=>t.profile&&!t.blind&&t.faction!=="Neutral")
    .map(t=>[t.faction,t])).values()];
  assert.equal(representatives.length,7);
  for(const a of representatives) for(const b of representatives) {
    const entries=[[a,1],[b,1]];
    const mixed=report=>report.corrections.some(line=>line.includes("one faction"));
    assert.equal(mixed(analyzeForce(entries,100)),a.faction!==b.faction);
    assert(!mixed(analyzeForce(entries,100,true)));
  }
  const over=analyzeForce([[named("CONSTITUTION RIFLES"),43]],100,true);
  assert.equal(over.total,110);
  assert.deepEqual(over.corrections,["Remove 10 pts or check the agreed force limit."]);
  assert(over.suggestions.length);
  const nodes = named("Node Team");
  const captain = named("DISTRICT CAPTAIN");
  for (const cap of [100, 101, 150, 200, 300, 400, 500]) {
    const required = Math.ceil(cap / 100);
    for (const [leader, price] of [
      [nodes, 20],
      [captain, 10],
    ]) {
      const force = analyzeForce([[leader, required + 2]], cap);
      assert.equal(force.command, required);
      assert.equal(force.total, 2 * price);
    }
  }
  const rifles = named("CONSTITUTION RIFLES");
  // Verify the record's per-line and incremental totals against the
  // existing split-price and command-slot rules.
  for (const [tile, first, second, third] of [
    [rifles, 5, 5, 10],
    [nodes, 0, 20, 40],
    [captain, 0, 10, 20],
  ]) {
    const expected = [first, second, third];
    for (let count = 1; count <= 3; count++) {
      const report = analyzeForce([[tile, count]], 100);
      assert.equal(report.lineCosts.get(tile.groupId), expected[count-1]);
      assert.equal(report.total, expected[count-1]);
      assert.equal(analyzeForce([[tile,count],[tile,1]],100).total,
        analyzeForce([[tile,count+1]],100).total);
    }
  }
  assert.equal(analyzeForce([[nodes, 3]], 150).total, 20);
  assert.equal(
    analyzeForce(
      [
        [nodes, 2],
        [named("G1 “Ganglion”"), 1],
      ],
      200,
    ).total,
    40,
  );
  assert.equal(analyzeForce([[captain, 3]], 100).total, 20);
  assert.equal(analyzeForce([[rifles, 3]], 100).total, 10);
  // FM 100-2-AP pp. 8, 12. Pair rounding applies across split entries.
  for (let n=1;n<=12;n++) {
    const count=n+1;
    const report=analyzeForce([[rifles,1],[captain,3],[rifles,n]],200);
    assert.equal(report.total,10+5*Math.ceil(count/2));
    assert.equal(report.command,2);
    assert.equal([...report.costs.values()].reduce((a,b)=>a+b,0),report.total);
  }
  for (const cap of [100,200,300]) {
    const entries=[[nodes,4],[named("G1 “Ganglion”"),1]];
    assert.equal(analyzeForce(entries,cap).total,analyzeForce([...entries].reverse(),cap).total);
  }
  assert.equal(
    analyzeForce([[named("Type 71C “Tusker-KC”"), 1]], 100).total,
    40,
  );
  // Sinh Lam Ta pp. 11, 70. Duplicate mandates cancel without a Witness.
  const prefect = named("MILITARY PREFECTS"),
    witness = named("INNER COURT WITNESS");
  assert.equal(mandateCommand([[prefect, 2]]), 0);
  assert.equal(
    mandateCommand([
      [prefect, 2],
      [witness, 1],
    ]),
    6,
  );
  assert.equal(
    mandateCommand([
      [prefect, 1],
      [named("ROYAL NAVY COMMANDANT"), 1],
    ]),
    5,
  );
  const testPool = (names) =>
    commandAllocation({
      board: {},
      units: names.map((name) => ({ team: 0, id: named(name).id })),
    })[0];
  // FM 100-1-AP pp. 19–24, 28, 70 and 74. Base teams remain available.
  const purchases = catalog.filter((t) => t.id.endsWith("-RN"));
  assert.deepEqual(
    purchases.map((t) => t.points),
    [15, 15, 15, 20, 10],
  );
  for (const t of purchases) {
    const base = byId.get(t.id.slice(0, -3));
    assert(
      t.antipodes &&
        t.profile.tags.includes("Fearless") &&
        t.profile.tags.includes("Immortals"),
    );
    assert(!base.profile.tags.includes("Immortals"));
    assert.equal(
      t.profile.stats,
      base.profile.stats.replace(/Q(\d+)/, (_, q) => "Q" + (Number(q) + 1)),
    );
    assert.deepEqual(t.profile.lines.slice(1), base.profile.lines.slice(1));
    assert.equal(t.artUrl, base.artUrl);
    assert.equal(t.booklet.artUrl, base.booklet.artUrl);
  }
  const navyList = {
    ...armySnapshot(),
    roster: Object.fromEntries(purchases.map((t) => [t.id, 1])),
  };
  assert.deepEqual(
    Object.fromEntries(parseArmy(armyText(navyList)).roster),
    navyList.roster,
  );
  assert(purchases.every((t) => linkedRules(t).includes("Immortals")));
  assert.equal(
    analyzeForce(
      purchases.map((t) => [t, 1]),
      100,
    ).total,
    75,
  );
  assert.equal(analyzeForce([[named("KIN LAM IMMORTALS"), 1]], 100).command, 0);
  assert.equal(
    testPool(["KIN LAM IMMORTALS", "MILITARY PREFECTS", "MILITARY PREFECTS"]),
    5,
  );
  assert.equal(testPool(["KIN LAM IMMORTALS", "ROYAL NAVY COMMANDANT"]), 0);
  assert.equal(
    testPool(["KIN LAM IMMORTALS", "INNER COURT WITNESS", "MILITARY PREFECTS"]),
    3,
  );
  assert.equal(testPool(["MILITARY PREFECTS", "RELAY TEAM"]), 4);
  const westWind = named("VN/V.67 “WEST WIND”"),
    grandRiver = named("TYPE 91 KT “GRAND RIVER”");
  const mixedFleet = [
    [westWind, 1],
    [witness, 1],
    [prefect, 2],
    [named("POLITICAL OFFICERS"), 1],
    [grandRiver, 1],
  ];
  assert.deepEqual(mandateBreakdown(mixedFleet), {
    highest: 18,
    protectedTotal: 6,
    cancelled: [9],
    witness: true,
    total: 24,
  });
  assert(
    analyzeForce(mixedFleet, 500).notes.some((note) =>
      note.includes("Confirm before Support"),
    ),
  );
  assert.equal(mandateCommand([...mixedFleet, [westWind, 1]]), 6);
  assert.equal(
    mandateCommand([
      [grandRiver, 1],
      [witness, 1],
    ]),
    0,
  );
  const fleetTable = {
    teams: [0, 1, 0],
    board: {},
    units: [westWind, witness, prefect, prefect, grandRiver].map((tile, i) => ({
      id: tile.id,
      team: [0, 2, 0, 2, 1][i],
    })),
  };
  assert.equal(livingMandate(fleetTable, 1).total, 9);
  assert.equal(livingMandate(fleetTable, 0).total, 24);
  fleetTable.units[1].lost = true;
  assert.equal(livingMandate(fleetTable, 0).total, 18);
  assert.deepEqual(commandAllocation(fleetTable), [18, 9]);
  fleetTable.units[0].lost = true;
  assert.equal(livingMandate(fleetTable, 0).total, 0);
  {
    const lead = { id: prefect.id, team: 2, lost: true };
    const relay = { id: named("RELAY TEAM").id, team: 0 };
    const other = { id: captain.id, team: 1 };
    const table = { teams: [0, 1, 0], board: {}, units: [lead, relay, other] };
    assert(commandLossReminder(table, 0).includes("round end"));
    assert(!commandLossReminder(table, 1));
    lead.id = witness.id;
    lead.lost = false;
    assert(!commandLossReminder(table, 0));
    lead.lost = true;
    table.missionId = "hackensack";
    assert(!commandLossReminder(table, 0));
    table.missionId = "";
    relay.id = named("SERGEANT AT ARMS").id;
    assert(!commandLossReminder(table, 0));
    relay.lost = true;
    assert(commandLossReminder(table, 0));
  }
  assert.equal(testPool(["POLITICAL OFFICERS", "MILITARY PREFECTS"]), 0);
  assert.equal(testPool(["SERGEANT AT ARMS", "SERGEANT AT ARMS"]), 1);
  {
    const gameTable = newBattle(null, []);
    addPlayer(gameTable, 0, "Ally");
    gameTable.board.step = 3;
    const sergeant = named("SERGEANT AT ARMS");
    for (const [owner, tile] of [
      [0, sergeant],
      [1, captain],
      [2, sergeant],
    ])
      gameTable.units = playerArmy(gameTable, owner, "1 " + tile.id).units;
    const [own, enemy, ally] = gameTable.units;
    assert.deepEqual(actingCallerOptions(gameTable, 0), [own]);
    assert.deepEqual(actingCallerOptions(gameTable, 2), [ally]);
    ally.calledRound = 1;
    assert.deepEqual(actingCallerOptions(gameTable, 0), []);
    assert.deepEqual(actingCallerOptions(gameTable, 2), [ally]);
    gameTable.board.round++;
    assert.deepEqual(actingCallerOptions(gameTable, 0), [own]);
    enemy.team = 2;
    assert.deepEqual(actingCallerOptions(gameTable, 0), []);
    enemy.lost = true;
    assert.deepEqual(actingCallerOptions(gameTable, 0), [own]);
    own.lost = true;
    assert.deepEqual(actingCallerOptions(gameTable, 0), []);
    assert.equal(commandAllocation(gameTable)[0], 1);
  }
  assert.equal(testPool(["DISTRICT CAPTAIN", "SERGEANT AT ARMS"]), 2);
  assert.equal(analyzeForce([[named("SERGEANT AT ARMS"), 2]], 100).command, 1);
  assert.equal(
    analyzeForce(
      [
        [captain, 1],
        [named("SERGEANT AT ARMS"), 1],
      ],
      100,
    ).command,
    1,
  );
  assert(
    analyzeForce([[captain, 2]], 100).notes.some((n) => n.includes("deputies")),
  );
  assert(
    named("Baronial Tenant").profile.lines.includes(
      "Hi-10 1.8-lber Grenade Launcher",
    ),
  );
  assert(footprintWarning(named("VN/V.67 “WEST WIND”")).includes("50 × 100"));
  assert(!footprintWarning(named("TRAP TEAM")));
  const conflicts = catalog.filter((t) => footprintWarning(t));
  assert.equal(new Set(conflicts.map((t) => t.name)).size, 10);
  const corrected = conflicts.map(bookletStandee);
  assert(corrected.every((t) => !footprintWarning(t) && t.originalBase === 60));
  const bigShip = corrected.find((t) => t.base === 100);
  assert.deepEqual(standeeStrips(bigShip), [
    [0, 30, 0, 50],
    [30, 80, 50, 80],
    [110, 30, 130, 50],
  ]);
  assert.equal(bigShip.h, 50 * pointsPerMm);
  const printCopies = completeBlinds(corrected, new Set());
  assert.equal(printCopies.length, corrected.length * 2);
  for (const paper of ["a4", "letter"]) {
    const sheets = PaperLayouts.arrange(
      printCopies,
      paper,
      "auto",
      paper === "letter",
    );
    const rows = makeKeyRows(sheets);
    assert.equal(rows.length, corrected.length);
    assert(rows.every((r) => r.blindPosition));
    const gameWithBlinds = newBattle(null, sheets);
    const restoredGame = parseBattle(JSON.stringify(gameWithBlinds));
    assert.deepEqual(
      restoredGame.units.map((u) => [u.blind, u.blindPosition]),
      rows.map((r) => [r.id, r.blindPosition]),
    );
    const originalUnit = gameWithBlinds.units[0];
    originalUnit.blindPosition = 42;
    assert.throws(() => parseBattle(JSON.stringify(gameWithBlinds)));
    delete originalUnit.blindPosition;
    originalUnit.blind = "Legacy / 5";
    assert.equal(
      parseBattle(JSON.stringify(gameWithBlinds)).units[0].blind,
      "Legacy / 5",
    );
    for (const sheet of sheets)
      for (const slot of sheet.slots) {
        assert(PaperLayouts.canPlace(sheet, slot, slot));
        assert.equal(
          slot.rotated ? slot.h : slot.w,
          (80 + slot.tile.base) * pointsPerMm,
        );
      }
    const adjustedPdf = await PDFLib.PDFDocument.load(
      await makeStandeePdf(sheets, { paper, includeKey: true }),
    );
    assert(adjustedPdf.getPageCount() > sheets.length);
  }
  for (const tile of catalog.filter((t) => !t.blind)) {
    assert(tile.profile?.source.includes("PDF p."), tile.id);
    assert(Number.isInteger(tile.points) && tile.points >= 0, tile.id);
  }
  {
    const reunion = byId.get("ALL-SCN-REUNION");
    assert.equal(reunion.points, 25);
    assert(reunion.scenario);
    assert.equal(reunion.profile.source, "FM 1-8X-1 · PDF p. 22");
    assert(reunion.profile.lines.some(line=>line.startsWith("Vec/Air, R60")));
    assert(reunion.profile.lines.some(line=>line.startsWith("Inf/Vec, R16")));
    assert(!byPreset.get("bauza").blue.units[reunion.id]);
    assert(!findPublicEntries("reunion", "Units", false, false).length);
    assert(findPublicEntries("reunion", "Units", false, true).some(r=>r.title===reunion.name));
  }
  // Audit core records as both catalog purchases and live pieces. Command
  // ratings are separate from the number of free army-building slots.
  {
    let checked = 0;
    for (const tile of catalog.filter((t) => !t.blind && !t.antipodes)) {
      const profile = tile.profile;
      const report = analyzeForce([[tile, 1]], 100);
      if (!profile) {
        assert(
          report.warnings.some((line) => line.includes("no verified profile")),
          tile.id,
        );
        continue;
      }
      const expected = profile.extraPrice
        ? 0
        : profile.pairPrice || tile.points;
      assert.equal(report.total, expected, tile.id);
      const rating = Number(profile.stats.match(/\bC(\d+)\b/)?.[1] || 0);
      const unit = { id: tile.id, team: 0 };
      assert.equal(
        commandAllocation({ board: {}, units: [unit] })[0],
        rating,
        tile.id,
      );
      unit.lost = true;
      assert.equal(
        commandAllocation({ board: {}, units: [unit] })[0],
        0,
        tile.id,
      );
      const tags = profile.tags;
      const missing =
        report.suggestions.find((n) => n.startsWith("No matching role tags")) || "";
      for (const tag of ["Anti-air", "Anti-tank", "Reconnaissance"])
        assert.equal(
          missing.includes(tag),
          !tags.includes(tag),
          tile.id + " " + tag,
        );
      checked++;
    }
    assert(checked > 0);
    console.log("Core records checked", checked);
    assert.equal(towLoad({ stats: "Vec, T2-/2/2+" }), 2.25);
    assert.equal(towLoad({ stats: "Vec, T4-/3+" }), 3.75);
    assert(Number.isNaN(towLoad({ stats: "Vec" })));
    const mixed = [
      [nodes, 2],
      [named("G1 “Ganglion”"), 1],
    ];
    for (const cap of [99, 100, 101, 200, 201]) {
      const summary = analyzeForce(mixed, cap);
      const reversed = analyzeForce([...mixed].reverse(), cap);
      assert.equal(summary.total, reversed.total);
      assert.equal(summary.command, reversed.command);
    }
  }
  const wagon = named("War Wagon"),
    tractor = named("Steam Tractor");
  const packMules = named("PACK MULES"),
    cuttle = named("3/4 TONNE “CUTTLE”");
  for (const tile of [
    packMules,
    cuttle,
    named("CK-B “BASKET”"),
    named("“Vauban”"),
    named("CB.76 “Miséricorde”"),
  ]) {
    assert.equal(transportTraits(tile).seats, 0, tile.name);
  }
  assert.equal(transportTraits(packMules).spaces, 2);
  assert(
    analyzeForce(
      [
        [packMules, 1],
        [tractor, 1],
      ],
      100,
    ).notes.some((n) => n.includes("1 internal transport space · 1 infantry")),
  );
  {
    // Two equal-rated towers, one direct load and five potential wagon links.
    const aircraft = {
      ...tractor,
      groupId: "test-air",
      profile: { ...tractor.profile, stats: "Air, T3" },
    };
    const loads = [
      [named("Field Gun"), 1],
      [wagon, 5],
    ];
    const estimate = (units) =>
      analyzeForce([...units, ...loads], 200).notes.find((n) =>
        n.startsWith("War Wagon"),
      );
    const towers = [
      [tractor, 1],
      [aircraft, 1],
    ];
    assert.equal(estimate(towers), estimate([...towers].reverse()));
    assert(estimate(towers).includes("5 of 5 fit"));
  }
  // A full 10,000-piece allocation, with two loads left unmatched.
  const gun = named("Field Gun");
  const fleet = analyzeForce([[tractor,4999],[gun,5001]],99999);
  assert(fleet.notes.includes("2 towed units lack a matching direct Tow rating."));
  assert.deepEqual(fleet.notes.filter(n=>n.includes("direct Tow")),analyzeForce(
    [[gun,2500],[tractor,4999],[gun,2501]],99999).notes.filter(n=>n.includes("direct Tow")));
  const train = [tractor, wagon, wagon].map((tile, i) => ({
    team: 0,
    key: String(i),
    id: tile.id,
  }));
  setTransport(train, train[1], "0", "Tow");
  setTransport(train, train[2], "1", "Tow");
  // A rejected cycle or cross-seat hitch must leave the prior train intact.
  const priorTrain=JSON.stringify(train);
  assert.throws(()=>setTransport(train,train[0],"2","Tow"),/loop/);
  const stranger={...train[0],team:1,key:"other"};
  assert.throws(()=>setTransport([...train,stranger],train[2],"other","Tow"),/own roster/);
  assert.equal(JSON.stringify(train),priorTrain);
  const trainReport = transportReport(train).join(" ");
  assert(
    trainReport.includes("Chain load 6 / 16") &&
      trainReport.includes("Chain load 3 / ∞"),
  );
  assert(!trainReport.includes("Check hitch"));
  train[0].id = named("HzN-22 “Hugag”").id;
  assert(
    transportReport(train)
      .join(" ")
      .includes("Aircraft cannot form tow chains"),
  );
  train[0].id = tractor.id;
  train[1].id = cuttle.id;
  train[2].id = packMules.id;
  setTransport(train, train[2], "0", "Inside");
  assert(transportReport(train).join(" ").includes("Seats 2 / 2"));
  train[1].lost = true;
  assert(transportReport(train).join(" ").includes("Seats 2 / 1"));
  // Interior, exterior and tow links share an ownership graph, but never
  // share a capacity calculation. Use actual profiles from both editions.
  {
    const team = catalog.find(
      (t) =>
        t.profile?.stats.startsWith("Inf,") &&
        !t.blind &&
        desantTraits(t).eligible,
    );
    const squad = catalog.find(
      (t) =>
        t.profile?.stats.startsWith("Inf (S)") &&
        !t.blind &&
        desantTraits(t).eligible,
    );
    const outside = (carrier, passengers, inside = false) => {
      const units = [named(carrier), ...passengers].map((t, i) => ({
        id: t.id,
        team: 0,
        key: String(i),
      }));
      units
        .slice(1)
        .forEach((u, i) =>
          setTransport(units, u, "0", inside && i === 0 ? "Inside" : "Desant"),
        );
      return transportReport(units).join(" ");
    };
    assert.match(outside("“Vauban”", [squad, squad]), /Exterior 4 \/ 4/);
    assert.match(
      outside("CK-B “BASKET”", [squad, squad, squad]),
      /Exterior 6 \/ 6/,
    );
    assert.match(
      outside("CB.76 “Miséricorde”", [squad, team]),
      /Exterior 3 \/ 3.*may fire/,
    );
    assert.match(outside("T.K-3 “OGOGORO”", [squad]), /Carrier may fire/);
    assert.match(
      outside("Y1 “Yardfish”", [squad, team]),
      /capacity exceeded.*share Active Camouflage/,
    );
    assert.match(
      outside("VBD-U “Denmother”", [team, squad], true),
      /Seats 1 \/ 1.*Exterior 2 \/ 2.*never both/,
    );
    for (const name of [
      "RAJA VCI “OSUANG-II”",
      "RAJA VCC “KAPPA”",
      "CK-B SPECIAL “AMPHORA”",
      "BOA33 “Nail” (Prisoner Barge)",
      "HzN-22 “Hugag”",
    ])
      assert.match(outside(name, [team]), /Cannot carry exterior riders/, name);
    assert.match(
      outside("ANWAN OSH-K “SANDPIPER”", [team]),
      /even while airborne.*0.9.7/,
    );
    for (const name of ["PACK MULES", "PRIZEHOUNDS", "Mounted Serjeants"])
      assert.match(outside("“Vauban”", [named(name)]), /cannot desant/, name);
  }
  const boat = named("VN/E.11 “SANDSHELL”");
  for (const [term, page] of Object.entries({
    Ammo: 36,
    Amphibious: 71,
    "Assault Specialist": 71,
    NBC: 72,
    Resupply: 74,
    Melee: 78,
    "Multi-Gun": 78,
    "No CC": 78,
    "Slow Round": 80,
    Turret: 81,
    Underbarrel: 81,
  })) {
    const result = findPublicEntries(term, "Rules", false, false)[0];
    assert.equal(result.title, term);
    assert(result.lines.includes("FM 1-8X · 0.9.8 p. " + page));
    assert(
      catalog.some((tile) => linkedRules(tile).includes(term)),
      term,
    );
  }
  for (const [name,rule] of [
    ["VBD-U “Denmother”","Denmother"],["Y1 “Yardfish”","Active Camouflage"],
    ["RAJA VCI “OSUANG-II”","Osuang-II"],["RAJA VCC “KAPPA”","Kappa"],
  ]) assert(linkedRules(named(name)).includes(rule),name);
  const paddleNotes = linkedRules(named("S36 “Paddle”"));
  for (const tag of ["Multi-Gun", "Turret", "Slow Round"])
    assert(paddleNotes.includes(tag));
  assert(!paddleNotes.includes("Amphibious"));
  assert(linkedRules(cuttle).includes("Cuttle"));
  assert(linkedRules(tractor).includes("Hitching · tow chains"));
  assert(linkedRules(boat).includes("Embarkation · disembarkation"));
  assert(
    linkedRules(named("HzN-22 “Hugag”")).includes(
      "Towing aircraft · airborne tow",
    ),
  );
  assert(
    findPublicEntries("misericorde", "Rules", true, true).some(
      (r) => r.title === "Miséricorde",
    ),
  );
  assert(
    transportReport([
      { id: tractor.id, key: "A", team: 0 },
      {
        id: named("CK-B “BASKET”").id,
        key: "B",
        team: 0,
        link: { key: "A", kind: "Tow" },
      },
    ])
      .join(" ")
      .includes("Watercraft require"),
  );
  const aboard = (tile) =>
    transportReport([
      { id: boat.id, key: "A", team: 0 },
      { id: tile.id, key: "B", team: 0, link: { kind: "Inside", key: "A" } },
    ]).join(" ");
  assert(aboard(tractor).includes("Seats 4 / 12"));
  assert(!aboard(tractor).includes("Check passenger"));
  assert(aboard(named("CK-B “BASKET”")).includes("Check passenger"));
  for (const passenger of [named("Mounted Serjeants"), named("PRIZEHOUNDS")]) {
    assert(aboard(passenger).includes("cannot embark"));
    const analysis = analyzeForce(
      [
        [boat, 1],
        [passenger, 1],
      ],
      200,
    );
    assert(
      analysis.notes.some((n) => n.includes("1 infantry unit without seats")),
    );
  }
  assert(
    analyzeForce([[wagon, 1]], 100).notes.some((n) => n.includes("0 of 1 fit")),
  );
  const backbone = named("AES514 “Backbone”");
  assert(
    analyzeForce(
      [
        [backbone, 1],
        [wagon, 3],
      ],
      200,
    ).notes.some((n) => n.includes("1 of 3 fit")),
  );
  assert(
    analyzeForce(
      [
        [backbone, 1],
        [wagon, 3],
        [named("Field Gun"), 1],
      ],
      200,
    ).notes.some((n) => n.includes("0 of 3 fit")),
  );
  assert(
    analyzeForce(
      [
        [tractor, 1],
        [wagon, 6],
      ],
      100,
    ).notes.some((n) => n.includes("5 of 6 fit")),
  );
  assert(
    analyzeForce(
      [
        [tractor, 1],
        [wagon, 5],
        [named("Field Gun"), 1],
      ],
      100,
    ).notes.some((n) => n.includes("4 of 5 fit")),
  );
  assert(details.rules.Mandate[1].includes('provisional'));
  assert.equal(desantTraits(named('ANWAN OSH-K “SANDPIPER”')).capacity,null);
  assert(details.rules.Sandpiper[1].includes('no rider count'));
  const bauzaList=byPreset.get('bauza');
  assert.equal(bauzaList.blue.units['SANTI_FAST_PLT-7'],1);
  assert(missionLines(bauzaList).some(line=>line.includes('Reunión')&&line.includes('Don')));
  assert(ruleSource(details.rules.Mandate[0]).startsWith("FM 100-1-AP"));
  assert.equal(ruleSource("75"), "FM 1-8X p. 75");
  const transport = analyzeForce(
    [
      [named("Type 60 “Grumble”"), 1],
      [named("States-Grenadiers"), 1],
      [named("ATGM Team"), 1],
    ],
    100,
  );
  assert(
    transport.notes.some((note) =>
      note.includes("0 infantry units without seats"),
    ),
  );
  assert(transport.warnings.some((note) => note.includes("TACOM")));
  activeTags.add("Anti-air");
  assert(matchesArmyFilter(named("MANPADS Team")));
  assert(!matchesArmyFilter(named("ATGM Team")));
  activeTags.clear();

  const sample = {
    ...armySnapshot(),
    side: "gray",
    roster: { "blue:FED_INF_PLT-1": 2, "gray:FED_INF_PLT-1": 3 },
  };
  const qrArmy = {
    ...armySnapshot(),
    preset: "",
    roster: Object.fromEntries(catalog.slice(0, 90).map((t) => [t.id, 10])),
  };
  // Use distinct catalog groups so the per-unit cap and table cap are
  // independently exercised without creating a 10,000-piece PDF.
  const largeRosterTiles = groups
    .map(([, variants]) => variants[0])
    .filter((tile) => !tile.blind)
    .slice(0, 11);
  const limitArmy = {
    ...armySnapshot(),
    preset: "",
    roster: Object.fromEntries(
      largeRosterTiles.map((tile, index) => [tile.id, index < 10 ? 999 : 10]),
    ),
  };
  const limitTable = newBattle(null, []);
  limitTable.units = playerArmy(limitTable, 0, armyText(limitArmy)).units;
  assert.equal(limitTable.units.length, 10000);
  assert.equal(new Set(limitTable.units.map((unit) => unit.key)).size, 10000);
  const largeSave=JSON.stringify(limitTable);
  assert(Buffer.byteLength(largeSave)<=12000000);
  assert.equal(parseBattle(largeSave).units.length, 10000);
  const largeSnapshot={name:"Large",saved:1,archived:false,game:limitTable};
  assert.equal(validateSessions([largeSnapshot])[0].game.units.length,10000);
  assert.throws(()=>validateSessions([{...largeSnapshot,game:{...limitTable,units:[...limitTable.units,limitTable.units[0]]}}]));
  assert.throws(() => playerArmy(limitTable, 1, "1 FED_INF_PLT-1"), /10,000/);
  limitArmy.roster[largeRosterTiles[10].id]++;
  assert.throws(() => parseArmy(armyText(limitArmy)), /10,000/);
  const qrText = armyQRText(qrArmy);
  assert.deepEqual(Object.fromEntries(parseArmy(qrText).roster), qrArmy.roster);
  const qrMatrix = armyQRMatrix(qrText);
  assert(
    qrMatrix.every(
      (row) =>
        row.length === qrMatrix.length &&
        row.every((cell) => typeof cell === "boolean"),
    ),
  );
  assert.throws(() => armyQRText({ ...qrArmy, roster: {} }), /Add units/);
  assert.throws(
    () =>
      armyQRText({
        ...qrArmy,
        roster: Object.fromEntries(catalog.map((t) => [t.id, 1])),
      }),
    /too large/,
  );
  assert.deepEqual(
    Object.fromEntries(parseArmy(armyQRText(sample)).roster),
    sample.roster,
  );
  for (const encoded of [armyText(sample), JSON.stringify(sample)]) {
    const decoded = parseArmy(encoded);
    assert.deepEqual(Object.fromEntries(decoded.roster), sample.roster);
    assert.equal(decoded.side, "gray");
  }
  assert.equal(
    parseArmy("1 FED_INF_PLT-1\n2 FED_INF_PLT-1").roster.get("FED_INF_PLT-1"),
    3,
  );
  for (const bad of [
    "1 FAKE",
    "0 FED_INF_PLT-1",
    "1000 FED_INF_PLT-1",
    "2 gray:FED_INF_PLT-1:extra",
    JSON.stringify({ ...sample, version: "invalid" }),
  ])
    assert.throws(() => parseArmy(bad));
  assert.equal(state.roster.size, 0);
  control("army-name").value = "First army";
  await control("save-army").onclick();
  await control("save-army").onclick();
  assert.equal(control("revisions").children.length, 2);
  control("army-name").value = "Second army";
  await control("duplicate-army").onclick();
  assert.equal(control("saved-armies").children.length, 2);
  control("army-name").value = "Third army";
  await control("rename-army").onclick();
  assert.equal(control("army-name").value, "Third army");
  control("army-folder").value = "Game night";
  await control("move-army").onclick();
  control("army-search").value = "NIGHT";
  control("army-search").oninput();
  assert.equal(control("saved-armies").children.length, 1);
  assert.equal(control("revisions").children.length, 2);
  control("army-search").value = "not a saved army";
  control("army-search").oninput();
  await control("delete-army").onclick();
  assert.equal(
    control("list-feedback").textContent,
    "Select a saved army first.",
  );
  control("army-search").value = "";
  control("army-search").oninput();
  control("army-text").value = "2 FED_INF_PLT-1";
  await control("check-army").onclick();
  assert.match(control("list-feedback").textContent, /2 pieces/);
  assert.equal(state.roster.size, 0);
  control("army-side").value = "blue";
  control("army-side").onchange();
  assert.equal(state.catalogSide, "blue");
  control("army-side").value = "";
  control("army-side").onchange();
  for (const label of control("factions").children.slice(0, 2)) {
    const input = label.children[0];
    input.checked = true;
    input.onchange();
  }
  assert.deepEqual([...state.selectedFactions], factions.slice(0, 2));
  control("reset-factions").onclick();
  assert.equal(state.selectedFactions.size, 0);
  assert.equal(setQuantity(catalog[0], "", 2), 2);
  assert.equal(setQuantity(catalog[0], "", 0), 0);
  const pieces = catalog.map((tile, ordinal) => ({ ...tile, ordinal }));
  // Inspect the actual PDF drawing calls in local coordinates before any
  // sheet rotation. Each folded piece has two 40 mm faces and equal tabs.
  {
    const proof = await PDFLib.PDFDocument.create();
    const font = await proof.embedFont(PDFLib.StandardFonts.Helvetica);
    for (const tile of [...pieces, ...printCopies]) {
      const folds = [],
        captions = [];
      const page = {
        pushOperators() {},
        drawRectangle() {},
        drawLine(line) {
          folds.push(line.start.x / pointsPerMm);
        },
        drawText(text, options) {
          captions.push(text);
          assert(
            font.widthOfTextAtSize(text, options.size) <= tile.h - 4,
            tile.id,
          );
        },
      };
      drawFinishing(
        page,
        { tile, x: 0, y: 0, w: tile.w, h: tile.h },
        792,
        font,
        { guides: true },
      );
      const boundaries = [0, ...folds, tile.w / pointsPerMm];
      const spans = boundaries
        .slice(1)
        .map((n, i) => Math.round((n - boundaries[i]) * 100) / 100);
      assert.deepEqual(spans, [tile.base / 2, 40, 40, tile.base / 2], tile.id);
      assert.equal(captions.length, tile.blind ? 0 : 2, tile.id);
      if (!tile.blind) {
        assert(
          captions[0].includes(" pts") && !/undefined|NaN/.test(captions[0]),
          tile.id,
        );
        assert(captions[1].includes(printable(tile.faction)), tile.id);
      }
    }
  }
  const proofOptions = { dx: 0, dy: 0 };
  const reviewedSheets = PaperLayouts.arrange(pieces, "letter", "auto", false);
  assert(
    !reviewSheets(reviewedSheets, proofOptions).some((note) =>
      /overlap|differ from/.test(note),
    ),
  );
  assert(
    reviewSheets(reviewedSheets, { dx: -10, dy: 0 }).some((note) =>
      note.includes("beyond"),
    ),
  );
  for (const stock of Object.values(tokenStock).filter((t) => t.shape)) {
    const last = labelPositions(stock).length;
    const proofPdf = await PDFLib.PDFDocument.load(
      await labelProof(stock, last, proofOptions),
    );
    assert.equal(proofPdf.getPageCount(), 1);
    const { width, height } = proofPdf.getPage(0).getSize();
    assert.deepEqual([width, height], PaperLayouts.sizes[stock.paper]);
  }
  await assert.rejects(labelProof(tokenStock["5160"], 31, proofOptions));
  function checkPages(pages, expected) {
    const slots = pages.flatMap((page) => page.slots);
    assert.equal(slots.length, expected);
    assert.equal(
      new Set(slots.map((slot) => slot.tile.ordinal)).size,
      expected,
    );
    for (const page of pages) {
      for (const slot of page.slots)
        assert(PaperLayouts.canPlace(page, slot, slot));
    }
  }
  for (const paper of Object.keys(PaperLayouts.sizes)) {
    for (const orientation of ["portrait", "landscape", "auto"]) {
      for (const compact of [false, true]) {
        checkPages(
          PaperLayouts.arrange(pieces, paper, orientation, compact),
          pieces.length,
        );
      }
    }
  }
  // At actual size the first cuts span the entire sheet. Each resulting
  // strip must then separate into pieces with no gaps or partial cuts.
  function checkStrips(layouts,markers,expected) {
    const near=(a,b)=>assert(Math.abs(a-b)<.001,a+" vs "+b);
    let count=0;
    for(const page of layouts) {
      let bottom=PaperLayouts.margin,previous;
      assert(page.slots.length);
      for(const slot of page.slots) {
        const {tile,w,h,x,y,rotated}=slot;
        const kind=tile.base?"base":tile.labelArt||"circle";
        assert(PaperLayouts.canPlace(page,slot,slot));
        if(!previous || previous.y!==y) {
          near(bottom,y);
          if(!markers && slot===page.slots.at(-1) && x>PaperLayouts.margin) {
            near(x,previous.x);
            near(w,previous.w);
          } else near(x,PaperLayouts.margin);
          bottom=y+h;
        } else {
          near(previous.x+previous.w,x);
          near(previous.h,h);
          if(markers) {
            near(previous.w,w);
            assert.equal(previous.kind,kind);
          }
        }
        if(markers) {
          assert(!rotated);
          near(w/pointsPerMm,tile.base?40:20);
          near(h/pointsPerMm,tile.base||20);
        } else {
          near((rotated?h:w)/pointsPerMm,80+tile.base);
          near((rotated?w:h)/pointsPerMm,tile.baseWidth||40);
        }
        previous={x,y,w,h,kind};
        count++;
      }
    }
    assert.equal(count,expected);
  }
  // FM 1-8X-2 pp. 9–54 and Group Demo pp. 3–4. Count printed pieces,
  // including the Nail, excluding the three Shot-caller objective markers.
  // Fixed allocations use their listed costs, not ordinary purchase prices.
  const scenarioAudit = {
    hackensack:[10,100,9,100], hill9:[14,200,14,200], dowager:[18,300,27,300],
    ghent:[9,100,6,100], beast:[12,150,17,120], tabchak:[23,400,21,400],
    zaroj:[33,575,42,550], manoel:[21,300,17,300], bauza:[23,400,43,400]
  };
  for (const [id,expected] of Object.entries(scenarioAudit)) {
    const preset=byPreset.get(id);
    const actual=[];
    for (const side of [preset.blue,preset.gray]) {
      let count=0, points=0;
      for (const [key,n] of Object.entries(side.units)) {
        const tile=byId.get(key);
        assert(tile && !tile.antipodes, id+" "+key);
        if (tile.blind) {
          assert.equal(id,"zaroj");
          assert.equal(side,preset.blue);
          assert.equal(tile.blind,"dummy");
          assert.equal(n,{"PROXY-RYGO-DUMMY-INF":5,"PROXY-RYGO-DUMMY-VEC":1}[key]);
        }
        count+=n;
        points+=n*tile.points;
      }
      assert.equal(points,side.points,id);
      actual.push(count,points);
    }
    assert.deepEqual(actual,expected,id);
  }
  const security=byPreset.get("tabchak").blue.units;
  assert.equal(security["FED_INF_PLT-5"],3);
  assert.equal(Object.entries(security).reduce((sum,[id,n])=>
    sum+(id.includes("FED")?byId.get(id).points*n:0),0),205);
  assert.equal(byPreset.get("manoel").gray.units["SANTI_TOW_PLT-1"],2);
  let tutorialSheets;
  for (const preset of presets) {
    control("preset").value = preset.id;
    control("preset-side").value = "both";
    const forces = selectedPreset().forces;
    assert.equal(forces.length, 2);
    state.roster.clear();
    await control("load-preset").click();
    const total = forces
      .flatMap((force) => Object.values(force.units))
      .reduce((a, b) => a + b, 0);
    checkPages(state.pages, total);
    assert.equal(makeKeyRows(state.pages).length, total);
    control("equal-blinds").checked = true;
    repackRoster();
    if (preset.id === "hackensack") tutorialSheets = state.pages;
    control("equal-blinds").checked = false;
    const packetOptions = {
      ...workshopOptions(),
      privateKey: true,
      roster: true,
      references: true,
      instructions: preset.id,
    };
    const pieces=state.pages.flatMap(page=>page.slots.map(slot=>slot.tile));
    const markers=recommendMarkers(pieces,{
      casualties:true,wrecks:true,pins:true,special:true,ammo:true
    },new Set());
    const tiles=tokenGroups.flatMap(([,items])=>items.flatMap(t=>Array(markers.get(t.id)||0).fill(t)));
    assert.equal(tiles.length,[...markers.values()].reduce((a,b)=>a+b,0));
    packetOptions.start=1;
    for (const paper of ["letter","a4"]) {
      const pages=PaperLayouts.arrange(pieces,paper,"auto",false);
      const tokens={tiles,paper,diameter:20,first:1,stock:tokenStock.paper};
      const markerPages=tokenLayouts(tokens);
      const preview=packetPagePlan(pages,packetOptions,paper,true,tokens,true);
      for (const side of ["Blue","Gray"]) {
        assert(preview.ranges.some(line=>line.endsWith("Private army pages · "+side)),preset.id);
        assert(preview.ranges.some(line=>line.endsWith("Private unit key (Letter) · "+side)),preset.id);
      }
      assert(preview.ranges.some(line=>line.endsWith("Public mission instructions")),preset.id);
      const exported=await makeStandeePdf(pages,{
        paper,includeKey:true,options:packetOptions,tokens,killTable:resources.killTable
      });
      const output=(await PDFLib.PDFDocument.load(exported)).getPages();
      const total=output.length;
      checkStrips(pages,false,pieces.length);
      checkStrips(markerPages,true,tiles.length);
      // The kill table follows the markers in this packet.
      const tokenRange=preview.ranges.find(line=>line.endsWith("Tokens on plain paper"));
      const firstToken=Number(tokenRange.match(/[0-9]+/)[0])-1;
      for(const [layouts,start] of [[pages,0],[markerPages,firstToken]]) {
        for(const [i,source] of layouts.entries()) {
          const size=output[start+i].getSize();
          assert(Math.abs(size.width-source.width)<.001);
          assert(Math.abs(size.height-source.height)<.001);
        }
      }
      assert.equal(total,preview.total,preset.id);
      const limits={
        hackensack:[19,18],hill9:[23,22],dowager:[29,28],ghent:[19,17],beast:[23,23],
        tabchak:[29,29],zaroj:[39,39],manoel:[28,27],bauza:[39,38]
      };
      assert(total<=limits[preset.id][paper==="letter"?0:1],preset.id+" "+paper+" "+total);
      const keyRows=makeKeyRows(pages);
      const profiles=new Set(keyRows.filter(r=>!r.tile.blind).map(r=>[r.tile.force?.side,r.tile.groupId].join("/")));
      const font=PDFLib.StandardFontEmbedder.for(PDFLib.StandardFonts.Helvetica);
      const [width,height]=PaperLayouts.sizes[paper];
      let titles=0;
      const counter={addPage(){return {
        getWidth:()=>width,drawLine(){},drawRectangle(){},
        drawText(text,{x,y,size}) {
          if(size!==14) return;
          titles++;
          assert(x>=34 && y>=36 && y<=height-68);
          assert(x+font.widthOfTextAtSize(text,size)<=width-34+.01);
        }
      };}};
      appendPaperwork(counter,keyRows,paper,font,"",{references:true});
      assert.equal(titles,profiles.size,preset.id);
      const cuts=[...pages,...markerPages];
      const used=cuts.flatMap(page=>page.slots).reduce((a,t)=>a+t.w*t.h,0);
      const area=cuts.reduce((a,p)=>a+p.width*p.height,0);
      console.log("Packet audit",preset.id,paper,total,pages.length,markerPages.length,
        Math.round(100*used/area),exported.length);
    }
  }
  state.roster.clear();
  control("expansion").checked = true;
  updateExpansion();
  assert.equal(control("extra-factions").children.length, expansion.length);
  for (const tile of catalog.filter((t) => t.antipodes))
    state.roster.set(tile.id, 1);
  repackRoster();
  const layoutSignature = () =>
    JSON.stringify(
      state.pages.map((page) =>
        page.slots.map((s) => [s.tile.ordinal, s.x, s.y, s.w, s.h]),
      ),
    );
  const originalLayout = layoutSignature();
  {
    const page = state.pages[0],
      piece = page.slots[0];
    const rect = {
      left: 0,
      top: 0,
      width: 200,
      height: 300,
      right: 200,
      bottom: 300,
    };
    const edge = placementPoint(
      { clientX: 200, clientY: 300 },
      rect,
      page,
      piece,
      0,
      0,
    );
    assert(edge.inside);
    assert.equal(edge.x, page.width - PaperLayouts.margin - piece.w);
    assert.equal(edge.y, page.height - PaperLayouts.bottomMargin - piece.h);
  }
  const [first, second] = state.pages;
  moveStandee(first.slots[0], first, second, { x: 18, y: 18 });
  const displacedLayout = layoutSignature();
  assert.notEqual(originalLayout, displacedLayout);
  restorePlacement(false);
  assert.equal(layoutSignature(), originalLayout);
  restorePlacement(true);
  assert.equal(layoutSignature(), displacedLayout);
  restorePlacement(false);
  moveStandee(state.pages[0].slots[0], state.pages[0], state.pages[1], null);
  assert(control("placement-redo").disabled);
  repackRoster();
  assert(
    control("placement-undo").disabled && control("placement-redo").disabled,
  );
  checkPages(state.pages, state.roster.size);
  for (const checked of [true, false]) {
    officialArt.checked = checked;
    selectArtwork();
    for (const { tile } of state.pages.flatMap((page) => page.slots)) {
      if (tile.alternate)
        assert.equal(
          tile.artUrl,
          (checked ? tile.booklet : tile.alternate).artUrl,
        );
    }
  }
  // An already selected blind satisfies only its own side and footprint.
  const infantry = named("States-Grenadiers");
  const tank = named("Type 71C “Tusker-KC”");
  const selected = [
    infantry,
    infantry,
    tank,
    matchingBlind.get("Federal/" + infantry.base),
  ].map((t, i) => ({
    ...t,
    ordinal: i,
    force: {
      side: i === 1 ? "gray" : "blue",
      label: i === 1 ? "Gray" : "Blue",
    },
  }));
  const expanded = completeBlinds(selected, new Set());
  assert.equal(expanded.length, 6);
  assert.equal(completeBlinds(expanded, new Set()).length, 6);
  assert.equal(
    expanded.filter((t) => t.generated && t.force.side === "gray").length,
    1,
  );
  assert.equal(
    completeBlinds([named("BOA33 “Nail” (Prisoner Barge)")], new Set()).length,
    1,
  );
  for (const f of factionNames)
    for (const size of [40, 60]) assert(matchingBlind.has(f + "/" + size));
  // Faction markers must match the selected print footprint and profile.
  {
    const units = [
      prefect,
      prefect,
      named("POLITICAL OFFICERS"),
      named("ROYAL NAVY COMMANDANT"),
      grandRiver,
      witness,
      westWind,
    ];
    const missing = new Set();
    const suggested = recommendMarkers(units, { special: true }, missing);
    for (const [rating, count] of [
      [3, 3],
      [5, 1],
      [9, 2],
      [18, 1],
    ]) {
      const token = resources.command.find(
        (t) => t.faction === "Sinh Lam Ta" && t.name === "Mandate " + rating,
      );
      assert.equal(suggested.get(token.id), count, token.name);
    }
    assert.equal(missing.size, 0);
    assert(!recommendMarkers(units, {}, missing).size);
    for (const faction of factionNames) {
      const rocket = resources.command.find(
        (t) => t.faction === faction && t.name === "Rocket",
      );
      const launcher = catalog.find(
        (t) =>
          t.faction === faction && t.profile?.tags.includes("Guided Missile"),
      );
      assert(rocket && launcher, faction);
      assert.equal(
        recommendMarkers([launcher], { special: true }, new Set()).get(
          rocket.id,
        ),
        1,
      );
    }
    for (const tile of corrected.filter((t) => t.base === 40)) {
      const wrecks = recommendMarkers([tile], { wrecks: true }, new Set());
      const match = resources.husks.find(
        (t) =>
          t.faction === tile.faction && t.base === 40 && wrecks.get(t.id) === 1,
      );
      assert(match, tile.name);
    }
    const oversize = new Set();
    assert.equal(
      recommendMarkers([bigShip], { wrecks: true }, oversize).size,
      0,
    );
    assert([...oversize].some((note) => note.includes("100 mm wreck")));
    const network = new Set();
    recommendMarkers([nodes], { special: true }, network);
    assert([...network].some((note) => note.includes("Rygonet")));
  }
  const recommended = recommendMarkers(
    selected,
    { casualties: true, wrecks: true, pins: true },
    new Set(),
  );
  assert.equal(recommended.get("pin"), 3);
  assert.equal(recommended.get("corpse-federal-40"), 2);
  assert.equal(recommended.get("husk-federal-0"), 1);
  const packetPages = PaperLayouts.arrange(expanded, "letter", "auto", false);
  const paired = makeKeyRows(packetPages);
  assert.equal(paired.length, 3);
  assert.equal(
    unitStickerDetail("GR01", {
      faction: "Federal",
      force: { name: "GRAYFOR" },
    }),
    "GR01 / GRAYFOR / Federal",
  );
  assert.equal(
    unitStickerDetail("F01", { faction: "Federal" }),
    "F01 / Federal",
  );
  assert.match(
    reviewBlindPairs(paired, false).join(" "),
    /3 matched.*Private blind key/,
  );
  assert.equal(reviewBlindPairs(paired, true).length, 1);
  const mismatched = [selected[1], selected[3]];
  const mismatch = reviewBlindPairs(
    makeKeyRows(PaperLayouts.arrange(mismatched, "letter", "auto")),
    true,
  ).join(" ");
  assert.match(
    mismatch,
    /0 matched.*1 unit without a blind.*1 spare faction blind.*No private blind key/,
  );
  assert(!mismatch.includes(infantry.name));
  assert.equal(new Set(paired.map((r) => r.blindPosition)).size, 3);
  const options = {
    ...workshopOptions(),
    start: 30,
    guides: true,
    registration: true,
    privateKey: true,
    roster: true,
    references: true,
    instructions: "hackensack",
    dx: 0.2,
    dy: -0.2,
  };
  // Stress continuation headers and paired blind locations on both paper sizes.
  for (const paper of ["letter", "a4"]) {
    const repeated = Array.from({ length: 24 }, () => packetPages).flat();
    const drawn = [];
    const counter = {
      addPage([width]) {
        const lines = [];
        drawn.push(lines);
        return {
          getWidth: () => width,
          drawLine() {},
          drawText(text, { x, y }) {
            lines.push({ text, x, y });
          },
        };
      },
    };
    appendPaperwork(
      counter,
      makeKeyRows(repeated),
      paper,
      PDFLib.StandardFontEmbedder.for(PDFLib.StandardFonts.Helvetica),
      "",
      { ...options, references: false, instructions: "" },
    );
    const keys = drawn.filter((lines) =>
      lines.some((line) => line.text === "ID"),
    );
    assert(keys.length >= 2);
    for (const lines of keys)
      assert(
        lines.some(
          (line) => line.text === "Blind sheet / cutout" && line.x === 86,
        ),
      );
    assert.equal(
      drawn
        .flat()
        .filter(
          (line) =>
            line.x === 86 &&
            line.text.split(" / ").every((value) => Number(value) > 0) &&
            line.text.includes(" / "),
        ).length,
      72,
    );
    assert(drawn.flat().some((line) => line.text === "Cost" && line.x === 409));
  }
  const packet = await makeStandeePdf(packetPages, {
    includeKey: true,
    options,
  });
  const parsed = await PDFLib.PDFDocument.load(packet);
  // Standee sheets, two private forces, shared briefing and a single
  // partial 5160 sheet. Long reference sections may need additional pages.
  assert(parsed.getPageCount() >= packetPages.length + 4);
  const compactJob = async (privateKey) =>
    PDFLib.PDFDocument.load(
      await makeStandeePdf(packetPages, {
        includeKey: true,
        paper: "a4",
        options: { privateKey, roster: true },
      }),
    );
  for (const privateKey of [true, false]) {
    const doc = await compactJob(privateKey);
    assert.equal(doc.getPageCount(), packetPages.length + 3);
    assert.equal(
      doc.getPage(packetPages.length).getWidth(),
      PaperLayouts.sizes.a4[0],
    );
    assert.equal(doc.getPages().at(-1).getWidth(), 612);
  }
  const keyOnly = await PDFLib.PDFDocument.load(
    await makeStandeePdf(packetPages, { options: { privateKey: true } }),
  );
  assert.equal(keyOnly.getPageCount(), packetPages.length + 2);
  const plan = packetPagePlan(
    packetPages,
    options,
    "letter",
    true,
    null,
    false,
  );
  assert.equal(plan.total, parsed.getPageCount());
  assert(plan.ranges.at(-1).includes("Avery 5160"));
  assert.equal(
    packetPagePlan(
      packetPages.slice(0, 1),
      options,
      "letter",
      true,
      null,
      true,
      true,
    ).total,
    1,
  );
  // Capture the actual location column, not just the number of key pages.
  {
    const proof = await PDFLib.PDFDocument.create();
    const font = await proof.embedFont(PDFLib.StandardFonts.Helvetica);
    printJobs.set(proof, { privateKey: false });
    const locations = [];
    const add = proof.addPage.bind(proof);
    proof.addPage = (size) => {
      const page = add(size);
      const draw = page.drawText.bind(page);
      page.drawText = (value, settings) => {
        if (settings.x === 518 && value !== "Blind") locations.push(value);
        draw(value, settings);
      };
      return page;
    };
    await appendUnitKeyAndLabels(proof, paired, font, "test");
    assert.deepEqual(locations.sort(), paired.map(row => row.blindPosition).sort());
  }
  const withoutStandaloneKey = await makeStandeePdf(packetPages, {
    includeKey: true,
    options: { ...options, privateKey: false },
  });
  assert.equal(
    parsed.getPageCount(),
    (await PDFLib.PDFDocument.load(withoutStandaloneKey)).getPageCount(),
  );
  assert(parsed.getPageCount() > packetPages.length);
  // Each job used three sheets with sequential-only placement.
  for(const [paper,long,short,small] of [["letter",6,17,120],["a4",1,23,113]]) {
    const tiles=[...Array(long).fill(60),...Array(short).fill(40),...Array(small).fill(0)]
      .map((base,id)=>({id,base}));
    const filled=tokenLayouts({tiles,paper,diameter:20});
    assert.equal(filled.length,2);
    const ids=filled.flatMap(p=>p.slots.map(s=>s.tile.id));
    assert.deepEqual(ids.sort((a,b)=>a-b),tiles.map(t=>t.id));
    for(const p of filled) for(const slot of p.slots) {
      assert(PaperLayouts.canPlace(p,slot,slot));
      assert(p.slots.every(t=>t.y!==slot.y||t.h===slot.h&&t.w===slot.w));
    }
  }
  const strips = tokenLayouts({
    tiles: [{ base: 60 }, { base: 40 }, { id: "pin" }, { base: 60 }],
    paper: "letter",
    diameter: 20,
  });
  assert.equal(strips.length, 1);
  const [longA, longB, short, pin] = strips[0].slots;
  assert.equal(longA.y, longB.y);
  assert.equal(longA.x + longA.w, longB.x);
  assert.equal(short.y, longA.y + longA.h);
  assert.equal(pin.y, short.y + short.h);
  assert.equal(
    (
      await PDFLib.PDFDocument.load(
        await makeStandeePdf([], { calibration: true, paper: "a4", options }),
      )
    ).getPageCount(),
    1,
  );
  const four = PaperLayouts.arrange(
    Array.from({ length: 4 }, (_, ordinal) => ({ ...infantry, ordinal })),
    "letter",
    "auto",
    false,
  );
  const partial = await PDFLib.PDFDocument.load(
    await makeStandeePdf(four, { includeKey: true, options: { start: 30 } }),
  );
  assert.equal(partial.getPageCount(), four.length + 3);
  const adjacent = {
    width: 612,
    height: 792,
    slots: [0, 1].map((i) => ({
      x: 18 + i * 100,
      y: 18,
      w: 100,
      h: 100,
      tile: infantry,
    })),
  };
  const svg = cutTemplate(adjacent, false, { dx: 0, dy: 0 });
  assert.equal(svg.match(/M[0-9]/g).length, 5);
  for (const paper of ["a4", "letter"]) {
    const markers = [
      resources.pins[0],
      resources.husks.find((t) => t.base === 60),
      resources.husks.find((t) => t.base === 40),
      resources.emplacements[0],
    ];
    const mixed = Array.from(
      { length: 109 },
      (_, i) => markers[i % markers.length],
    );
    const layouts = tokenLayouts({ tiles: mixed, paper, diameter: 20 });
    assert.deepEqual(
      layouts.flatMap((p) => p.slots.map((s) => s.tile.id)).sort(),
      mixed.map((t) => t.id).sort(),
    );
    for (const page of layouts) {
      let last;
      for (const slot of page.slots) {
        assert(PaperLayouts.canPlace(page, slot, slot));
        assert(!slot.rotated);
        if (last && last.y === slot.y) {
          assert.equal(last.h, slot.h);
          assert.equal(last.w, slot.w);
          assert.equal(last.x + last.w, slot.x);
          assert.equal(Boolean(last.tile.base), Boolean(slot.tile.base));
        } else {
          assert.equal(slot.x, PaperLayouts.margin);
          if (last) assert.equal(last.y + last.h, slot.y);
        }
        last = slot;
      }
    }
  }
  assert(
    cutTemplate(
      tokenLayouts({
        tiles: [resources.pins[0]],
        paper: "a4",
        diameter: 20,
      })[0],
      true,
      options,
    ).includes("<circle"),
  );
  for (const [, items] of factionTokenGroups) {
    const numbers = items
      .filter((t) => /^Time-to-target [0-9]+$/.test(t.name))
      .map((t) => Number(t.name.slice(-1)));
    assert.deepEqual(
      numbers,
      [...numbers].sort((a, b) => a - b),
    );
  }
  for (const preset of presets) assert(briefings[preset.id]);
  const tiles = factionTokens.slice(0, 5);
  for (const stock of [tokenStock.paper, tokenStock["94500"]]) {
    const bytes = await makeStandeePdf(state.pages.slice(0, 1), {
      includeKey: true,
      killTable: resources.killTable,
      labelSheets: resources.labelSheets[0].pages.slice(0, 1),
      tokens: { tiles, stock, first: 1, paper: "letter", diameter: 20 },
    });
    const pdf = await PDFLib.PDFDocument.load(bytes);
    assert(pdf.getPageCount() >= 6);
    assert(pdf.getTitle().includes(game.version));
  }
  // Digest of all 1,024 target numbers sampled from the supplied color chart.
  assert.match(chartResult("8", "1"), /automatic double/);
  assert.match(chartResult("4", "1"), /1\+ \(automatic/);
  assert.match(chartResult("1-", "1+"), /5\+/);
  assert.match(chartResult("1", "30"), /impossible/);
  const matrix = grades
    .map((s) => grades.map((t) => killNumber(s, t)).join(""))
    .join("");
  assert.equal(
    require("node:crypto").createHash("sha256").update(matrix).digest("hex"),
    "2fd4ee416004dbbcd27927184dc49547e9f36091f705ef2eb447ab79ba5cba54",
  );
  const shot = {
    strength: "4",
    toughness: "2",
    accuracy: 4,
    pins: 0,
    cover: 0,
    ignore: 0,
  };
  assert.equal(combatTargets({ ...shot, half: true }).hit, 3);
  assert.equal(
    combatTargets({ ...shot, blind: true, half: true, pins: 2 }).hit,
    7,
  );
  assert.equal(combatTargets({ ...shot, scoped: true, blind: true }).hit, 4);
  assert.equal(
    combatTargets({ ...shot, shaped: true, toughness: "1" }).double,
    true,
  );
  assert.equal(combatTargets({ ...shot, cover: 6 }).kill, 6);
  // FM 1-8X pp. 36–39, 49, 76 and 80
  const volley = (options) =>
    combatTargets({ ...shot, second: "8", ...options });
  assert.equal(volley({ half: true }).strength, "8");
  assert.equal(volley({ half: true, shaped: true }).strength, "4");
  assert.equal(volley({ shaped: true, squad: true }).strength, "8");
  assert.equal(
    volley({ shaped: true, infantry: true, desant: true }).strength,
    "4",
  );
  assert.equal(resolveAttack(volley({ filling: true }), 2, 0, [1, 2]).added, 4);
  assert.equal(
    resolveAttack(volley({ filling: true, toughness: "16" }), 1, 0, [1]).added,
    1,
  );
  const effect = resolveAttack(
    volley({ strength: "None", half: true, filling: true }),
    2,
    0,
    [1, 6],
  );
  assert.equal(effect.added, 0);
  assert.equal(effect.confirmed, 1);
  assert.equal(effect.used, 2);
  const fresh = volley({ squad: true, accuracy: 0, half: true });
  assert.equal(resolveAttack(fresh, 1, 0, []).added, 3);
  assert.equal(resolveAttack(fresh, 1, 5, []).added, 1);
  assert.equal(resolveAttack(fresh, 2, 0, []).removed, true);
  assert.equal(
    resolveAttack(volley({ squad: true, strength: "16" }), 1, 0, [4]).removed,
    true,
  );
  assert.equal(
    resolveAttack(volley({ strength: "16", cover: 1 }), 1, 0, [4, 1]).kills,
    0,
  );
  const airShot = combatTargets({ ...shot, air: true });
  const activeHit = combatTargets({
    ...shot,
    protection: "Active",
    guided: true,
  });
  assert.equal(resolveAttack(activeHit, 2, 0, [4, 4, 5, 6]).kills, 1);
  assert.equal(resolveAttack(activeHit, 1, 0, [4, 5]).added, 3);
  const decoyHit = combatTargets({ ...shot, air: true, protection: "Decoy" });
  assert.equal(resolveAttack(decoyHit, 2, 0, [4, 5, 4, 3, 6]).used, 5);
  const protectedTeam = combatTargets({ ...shot, immortals: true });
  assert.equal(resolveAttack(protectedTeam, 1, 0, [4, 6, 6]).kills, 0);
  assert.throws(() => resolveAttack(protectedTeam, 1, 0, [4, 6]), /Immortals/);
  assert.equal(
    resolveAttack(
      combatTargets({ ...shot, strength: "16", immortals: true }),
      1,
      0,
      [6, 6],
    ).kills,
    1,
  );
  const krakenShot = combatTargets({
    ...shot,
    kraken: true,
    scoped: true,
    cover: 1,
  });
  assert.equal(krakenShot.cover, 1);
  assert(resolveAttack(krakenShot, 1, 0, [6, 6]).depleted);
  const tercioTile = catalog.find(
    (t) =>
      t.profile?.tags.includes("Tercio") && t.profile.stats.startsWith("Inf"),
  );
  assert(
    analyzeForce([[tercioTile, 5]], 100).notes.some((n) =>
      n.includes("up to 1 complete"),
    ),
  );
  assert.equal(resolveAttack(airShot, 1, 0, [5, 1]).added, 3);
  assert.throws(() => resolveAttack(airShot, 1, 0, [5]), /confirmation/);
  const impossible = combatTargets({ ...shot, toughness: "16" });
  assert.equal(resolveAttack(impossible, 1, 1, [6]).added, 1);
  assert.equal(resolveAttack(impossible, 1, 4, [6]).added, 0);
  renderReference();
  control("lookup").value = "MCLOS";
  renderRules();
  assert.equal(control("results").children.length, 1);
  const draft = {
    title: "Training",
    blue: "1 " + infantry.id,
    gray: "2 " + infantry.id,
    blueNotes: "Hidden orders",
    objectives: "Hold",
  };
  {
    const caps = { main: 155, blue: 210, gray: 90 };
    const roster = new Map([
      [infantry.id, 3],
      ["blue:" + infantry.id, 1],
      ["gray:" + infantry.id, 2],
    ]);
    const blue = draftForce(roster, caps, "blue");
    assert.equal(blue.cap, "210");
    assert(blue.text.startsWith("1 "));
    assert.equal(draftForce(roster, caps, "gray", "").cap, "155");
    assert.equal(draftForce(roster, caps, "blue", "gray").cap, "90");
    assert.equal(
      draftForce(new Map([[infantry.id, 1]]), caps, "gray").cap,
      "155",
    );
    assert.throws(
      () => draftForce(new Map([["blue:" + infantry.id, 1]]), caps, "gray"),
      /unchanged/,
    );
    const mixed = {
      ...draft,
      blue: "1 blue:" + infantry.id + "\n2 gray:" + infantry.id,
    };
    assert.throws(
      () => customMission(JSON.parse(scenarioText(mixed))),
      /one force/,
    );
  }
  const share = scenarioText(draft);
  assert(!share.includes("Hidden orders"));
  const mission = customMission(JSON.parse(scenarioText(draft, true)));
  assert.equal(mission.gray.units[infantry.id], 2);
  assert.equal(mission.custom.blueNotes, draft.blueNotes);
  assert(!missionLines(mission).join(" ").includes("Hidden orders"));
  assert.throws(() =>
    customMission({ ...JSON.parse(share), version: "future" }),
  );
  assert.throws(() =>
    customMission(JSON.parse(scenarioText({ ...draft, blue: "1 unknown-id" }))),
  );
  control("mission-json").value = share;
  control("import-mission").click();
  control("save-mission").click();
  assert.equal(selectedPreset()?.preset.title, "Training");
  {
    const local = { ...sample, preset: selectedPreset().preset.id };
    const legacy = armyText(sample).replace(
      '"preset":""',
      '"preset":"custom-0"',
    );
    assert.equal(validateArmy(local).preset, "custom-0");
    assert(!armyText(local).includes("custom-0"));
    for (const text of [
      armyText(local),
      armyQRText(local),
      JSON.stringify(local),
      legacy,
      JSON.stringify({ ...local, preset: "custom-99" }),
    ]) {
      const incoming = parseArmy(text);
      assert.equal(incoming.preset, "");
      assert.deepEqual(Object.fromEntries(incoming.roster), local.roster);
      assert.deepEqual(incoming.caps, local.caps);
    }
    assert.equal(local.preset, "custom-0");
    assert.equal(
      parseArmy(armyText({ ...sample, preset: "hackensack" })).preset,
      "hackensack",
    );
    assert.throws(() =>
      parseArmy(JSON.stringify({ ...sample, preset: "bad-preset" })),
    );
  }
  for (const preset of presets) {
    assert(missionLines(preset).length >= 5);
    control("preset").value = preset.id;
    control("edit-mission").click();
    control("export-mission").click();
    assert(
      control("mission-json").value,
      preset.title + " " + control("mission-status").textContent,
    );
    const copied = customMission(JSON.parse(control("mission-json").value));
    assert.equal(
      newBattle(copied, []).limit,
      newBattle(preset, []).limit,
      preset.title,
    );
    assert.equal(copied.blue.cap, preset.blue.cap ?? preset.blue.points);
    assert.equal(copied.gray.cap, preset.gray.cap ?? preset.gray.points);
  }
  {
    const key = "firelock." + missionStore;
    const before = readStored(key);
    const other = JSON.stringify([...JSON.parse(before), draft]);
    const selected = control("preset").value;
    writeStored(key, other);
    control("save-mission").click();
    assert.match(control("mission-status").textContent, /Another tab/);
    assert.equal(readStored(key), other);
    assert.equal(control("preset").value, selected);
    writeStored(key, before);
    const write = localStorage.setItem;
    try {
      localStorage.setItem = () => {
        throw Error("quota");
      };
      control("save-mission").click();
    } finally {
      localStorage.setItem = write;
    }
    const temp = selectedPreset().preset;
    assert(temp.sessionOnly);
    const old = state.loadedPreset;
    state.loadedPreset = temp.id;
    assert.equal(armySnapshot().preset, "");
    assert.equal(rosterSnapshot().loadedPreset, "");
    state.loadedPreset = old;
    assert.equal(readStored(key), before);
    control("save-mission").click();
    assert.equal(selectedPreset().preset.id, "custom-1");
    assert.equal(JSON.parse(readStored(key)).length, 2);
    control("preset").value = selected;
  }
  const gameSave = newBattle(mission, four);
  {
    const fresh = () => JSON.parse(JSON.stringify(gameSave));
    assert.equal(parseBattle(JSON.stringify(gameSave)).units.length, 4);
    for (const mutate of [
      t => t.units[1].key = t.units[0].key,
      t => t.units[0].key = " ",
      t => t.units[0].id = catalog.find(tile => tile.blind).id,
      t => t.board.insertion = "pending",
      t => t.past.push({...t.board, arrivals:[1]}),
      t => t.future.push({...t.board, tripwires:{empty:0,incursion:false,bavieca:false,tacom:false}})
    ]) {
      const copy = fresh();
      mutate(copy);
      assert.throws(()=>parseBattle(JSON.stringify(copy)), /Invalid game save/);
    }
    for (const empty of [0,1,2,3,4,5,6]) for (const incursion of [false,true])
      for (const bavieca of [false,true]) for (const round of [4,5,7]) {
        const expected=empty+Number(incursion)+Number(bavieca)+Number(round>=5);
        for (const tacom of [false,true]) {
          const tripwires={empty,incursion,bavieca,tacom};
          assert(validReinforcements({tripwires},"zaroj"));
          assert.equal(tripwireDice(round,tripwires),expected);
        }
      }
  }
  {
    const clickPrompt = (label) => {
      const find = (node) =>
        node.textContent === label
          ? node
          : (node.children || []).map(find).find(Boolean);
      const action = find(control("session"));
      assert(action, label);
      action.click();
    };
    const reserveGame = newBattle(byPreset.get("zaroj"), []);
    reserveGame.board.step = 8;
    reserveGame.board.round = 5;
    installBattle(reserveGame);
    // A core table owns lookup visibility even if a different army is being edited.
    {
      const previousRoster=state.roster;
      try {
        state.roster=new Map([[captain.id,1]]);
        assert.equal(usesAntipodes(),false);
        assert.equal(findPublicEntries("District Captain","Units",usesAntipodes(),true).length,0);
        battle.units.push({id:captain.id});
        assert.equal(usesAntipodes(),true);
        assert(findPublicEntries("District Captain","Units",usesAntipodes(),true).length>0);
        battle.units.pop();
        assert.equal(usesAntipodes(),false);
      } finally { state.roster=previousRoster; }
    }
    clickPrompt("GRAYFOR inside Blue deployment zone · No");
    clickPrompt("Bavieca called, even if withdrawn · No");
    assert.equal(tripwireDice(4, battle.board.tripwires), 2);
    assert.equal(tripwireDice(5, battle.board.tripwires), 3);
    clickPrompt("Confirm Unit 2");
    const restored = parseBattle(JSON.stringify(battle));
    const following = advanceBoard(restored.board);
    assert(!following.tripwires);
    assert.deepEqual(following.arrivals, [2]);
    restored.past[0].arrivals = [1, 1];
    assert.throws(() => parseBattle(JSON.stringify(restored)));
    changeBoard("Round eight", { round: 8 });
    showSession();
    clickPrompt("Confirm all remaining arrivals");
    assert.equal(battle.board.arrivals.length, 4);
    rewindBoard();
    assert.deepEqual(battle.board.arrivals, [2]);
    const insertGame = newBattle(byPreset.get("tabchak"), []);
    insertGame.board.step = 4;
    installBattle(insertGame);
    clickPrompt("Intelligence taken");
    assert.equal(battle.board.insertion, "pending");
    changeBoard("Objective", { step: 8 });
    showSession();
    clickPrompt("Confirm insertion");
    assert.equal(
      parseBattle(JSON.stringify(battle)).board.insertion,
      "deployed",
    );
    const summit = newBattle(byPreset.get("hill9"), []);
    summit.board.step = 8;
    installBattle(summit);
    clickPrompt("Gray");
    clickPrompt("Blue");
    const nextObjective = (board) => ({ ...advanceBoard(board), step: 8 });
    let roundTwo = nextObjective(battle.board);
    assert(!roundTwo.controlReport);
    roundTwo.controlReport = ["Blue"];
    assert.match(controlOutcome("hill9", roundTwo), /2 of 3/);
    const third = { ...nextObjective(roundTwo), controlReport: ["Blue"] };
    assert.match(controlOutcome("hill9", third), /Confirm Blue/);
    assert.match(
      controlOutcome("hill9", { ...third, controlReport: ["Gray"] }),
      /1 of 3/,
    );
    assert.match(
      controlOutcome("hill9", {
        ...nextObjective(nextObjective(roundTwo)),
        controlReport: ["Blue"],
      }),
      /1 of 3/,
    );
    assert.match(controlOutcome("ghent", roundTwo), /Confirm Blue/);
    assert.match(
      controlOutcome("ghent", { round: 5, controlReport: ["None"] }),
      /Confirm Gray/,
    );
    assert.doesNotMatch(
      controlOutcome("ghent", { round: 4, controlReport: ["None"] }),
      /Confirm Gray/,
    );
    const river = { round: 1, controlReport: ["Blue", "None", "Gray"] };
    assert.doesNotMatch(controlOutcome("hackensack", river), /Confirm/);
    river.controlReport[1] = "Gray";
    assert.doesNotMatch(controlOutcome("hackensack", river), /Confirm/);
    assert.match(
      controlOutcome("hackensack", { ...river, round: 6 }),
      /Confirm Gray/,
    );
    river.controlReport.fill("Gray");
    assert.match(controlOutcome("hackensack", river), /Confirm Gray/);
    assert.deepEqual(parseBattle(JSON.stringify(battle)).board.controlReport, [
      "Blue",
    ]);
    rewindBoard();
    assert.deepEqual(battle.board.controlReport, ["Gray"]);
    assert.throws(() =>
      parseBattle(
        JSON.stringify({
          ...battle,
          board: { ...third, previousHolds: ["invalid"] },
        }),
      ),
    );
    const zones = {
      round: 9,
      controlReport: ["Gray", "None", "Blue", "Blue", "None", "None"],
    };
    assert.match(
      controlOutcome("zaroj", zones),
      /Blue 2 · Gray 2 · Confirm Gray/,
    );
    zones.controlReport[5] = "Blue";
    assert.match(
      controlOutcome("zaroj", zones),
      /Blue 5 · Gray 2 · Confirm Blue/,
    );
    assert.doesNotMatch(
      controlOutcome("zaroj", { ...zones, round: 8 }),
      /Confirm/,
    );
    assert.match(
      roadOutcome({ round: 8, roadPoints: [0, null] }),
      /Enter both/,
    );
    assert.match(roadOutcome({ round: 8, roadPoints: [0, 0] }), /Confirm Gray/);
    assert.match(
      roadOutcome({ round: 8, roadPoints: [41, 40] }),
      /Confirm Blue/,
    );
    assert.doesNotMatch(
      roadOutcome({ round: 7, roadPoints: [41, 40] }),
      /Confirm/,
    );
    const road = newBattle(byPreset.get("beast"), []);
    road.board.step = 8;
    installBattle(road);
    clickPrompt("Save road totals");
    assert.deepEqual(battle.board.roadPoints, [null, null]);
    const roadReport = structuredClone(battle);
    roadReport.board.roadPoints=[0,null];
    roadReport.orders[0]="HIDDEN-ORDER";
    const roadText=publicRecap(roadReport);
    assert.match(roadText,/Blue points exited · 0/);
    assert.match(roadText,/Gray points alive · Unreported/);
    assert(!roadText.includes("HIDDEN-ORDER"));
    roadReport.board.step=2;
    assert(!publicRecap(roadReport).includes("Blue points exited"));
    const gangGame = newBattle(byPreset.get("manoel"), []);
    gangGame.board.step = 3;
    gangGame.board.gang = { consumed: 3, cleared: 3, destroyed: false };
    installBattle(gangGame);
    clickPrompt("Mark Man-at-Arms destroyed");
    assert.match(gangOutcome(battle.board, battle.board.gang), /Confirm Gray/);
    const gangSave = parseBattle(JSON.stringify(battle));
    assert(!publicRecap(gangSave).includes("Pennants consumed"));
    gangSave.board.step=8;
    gangSave.board.gang.private="HIDDEN-GANG";
    const gangText=publicRecap(gangSave);
    assert.match(gangText,/Pennants consumed · 3/);
    assert.match(gangText,/Shot-callers cleared · 3/);
    assert.match(gangText,/Man-at-Arms destroyed · Yes/);
    assert(!gangText.includes("HIDDEN-GANG"));
    gangSave.past[0].gang.consumed = 8;
    assert.throws(() => parseBattle(JSON.stringify(gangSave)));
    rewindBoard();
    assert.match(gangOutcome(battle.board, battle.board.gang), /one command/);
    assert.match(
      gangOutcome({ round: 5, step: 8 }, battle.board.gang),
      /Confirm Blue/,
    );
    assert.match(
      gangOutcome({ round: 5, step: 3 }, { ...battle.board.gang, consumed: 4 }),
      /Confirm Gray/,
    );
    const trenches = {
      controlReport: ["Captured by Blue", "Contested", "Other", "", ""],
    };
    assert.doesNotMatch(controlOutcome("bauza", trenches), /Confirm/);
    trenches.controlReport[3] = "Contested";
    assert.match(controlOutcome("bauza", trenches), /Confirm Blue/);
    assert.match(
      controlOutcome("dowager", { controlReport: ["Yes", "No", "Yes"] }),
      /Confirm Gray/,
    );
    assert.match(
      controlOutcome("dowager", { controlReport: ["Yes", "Yes", "Yes"] }),
      /Confirm Blue/,
    );
    assert.match(
      controlOutcome("dowager", { controlReport: ["Yes", "Yes", "No"] }),
      /Continue/,
    );
    const searchGame = newBattle(byPreset.get("tabchak"), []);
    searchGame.board.step = 8;
    installBattle(searchGame);
    for (let i = 0; i < 5; i++) clickPrompt("Search failed");
    assert.equal(battle.board.failedSearches, 5);
    assert.equal(advanceBoard(battle.board).failedSearches, 5);
    clickPrompt("Briefcase found");
    assert.equal(battle.board.insertion, "pending");
    clickPrompt("Confirm insertion");
    clickPrompt("Carrier exited south or east");
    assert.equal(
      parseBattle(JSON.stringify(battle)).board.intelligence,
      "exited",
    );
    rewindBoard();
    assert.equal(battle.board.intelligence, "taken");
    assert(!validSearch("tabchak", { failedSearches: 6 }));
    const early = newBattle(byPreset.get("tabchak"), []);
    early.board.step = 8;
    installBattle(early);
    clickPrompt("First BLUFOR TACOM lost");
    clickPrompt("Confirm insertion");
    clickPrompt("Briefcase found");
    assert.equal(battle.board.insertion, "deployed");
    assert.equal(setupPlans.size, 9);
    for (const preset of presets) {
      const steps = setupPlans.get(preset.id);
      assert(steps, preset.id);
      const table = newBattle(preset, []);
      table.board.setupDone = steps.map((step) => step[0]);
      assert.deepEqual(
        parseBattle(JSON.stringify(table)).board.setupDone,
        table.board.setupDone,
      );
      assert.equal(
        steps.some(([key]) => key === "roundRoll"),
        preset.id !== "bauza",
      );
      assert.equal(
        steps.some(([key]) => key === "deploymentRoll"),
        ["hackensack", "hill9", "ghent", "manoel"].includes(preset.id),
      );
      if (preset.id === "hackensack") continue;
      for (const [, title, summary] of sideBriefings.get(preset.id)) {
        assert(title && summary);
        assert(!JSON.stringify(table).includes(summary));
        assert(!missionLines(preset).join(" ").includes(summary));
      }
    }
    assert(!validSetup("ghent", { setupDone: ["barge"] }));
    const expectedPools = {
      hackensack: [3, 3],
      hill9: [7, 7],
      dowager: [12, 9],
      ghent: [3, 2],
      beast: [4, 3],
      tabchak: [7, 8, 0],
      zaroj: [12, 13],
      manoel: [9, 9],
      bauza: [4, 4],
    };
    for (const [id, expected] of Object.entries(expectedPools)) {
      const preset = byPreset.get(id),
        table = newBattle(preset, []);
      for (const [team, key] of ["blue", "gray"].entries()) {
        for (const [unitId, n] of Object.entries(preset[key].units)) {
          for (let i = 0; i < n; i++)
            table.units.push({ team, id: unitId, lost: false });
        }
      }
      assert.deepEqual(commandAllocation(table), expected, id);
      if (id === "tabchak") {
        table.board.insertion = "deployed";
        assert.deepEqual(commandAllocation(table), [7, 8, 5]);
      }
      if (id === "zaroj") {
        table.board.arrivals = [1, 4];
        assert.deepEqual(commandAllocation(table), [14, 13]);
        table.units.find((u) => byId.get(u.id).name === "Node Team").lost =
          true;
        assert.deepEqual(commandAllocation(table), [12, 13]);
        table.board.arrivals = [1, 2, 3, 4];
        assert.deepEqual(commandAllocation(table), [16, 13]);
      }
      if (id === "manoel") {
        table.board.step = 3;
        startCommandRound(table);
        table.board.gang = { cleared: 3, destroyed: false, consumed: 0 };
        assert.equal(commandLoss(table, table.commandRounds[0], 0), 9);
        assert.equal(commandAllocation(table)[0], 1);
        table.board.gang.destroyed = true;
        assert.equal(commandAllocation(table)[0], 0);
      }
    }
    const poolGame = newBattle(byPreset.get("manoel"), []);
    poolGame.board.step = 3;
    startCommandRound(poolGame);
    const pool = poolGame.commandRounds[0].pools[0];
    assert(recordCommand(pool, 8));
    assert(!recordCommand(pool, -1));
    startCommandRound(poolGame);
    assert.equal(pool.values[pool.index], 8);
    poolGame.board.round++;
    startCommandRound(poolGame);
    assert.equal(poolGame.commandRounds[1].pools[0].values[0], 9);
    assert.equal(parseBattle(JSON.stringify(poolGame)).commandRounds.length, 2);
    pool.index = 99;
    assert.throws(() => parseBattle(JSON.stringify(poolGame)));
    // Exercise the printed setup through the sixth Objective Phase. All
    // outcomes and corrections are entered fixtures, never adjudicated dice.
    const tutorialGame = newBattle(byPreset.get("hackensack"), tutorialSheets);
    const labels = makeKeyRows(tutorialSheets).filter((row) => !row.tile.blind);
    assert(labels.length && labels.every((row) => row.blindPosition));
    const packetBytes = await makeStandeePdf(tutorialSheets, {
      includeKey: true,
      options: { privateKey: true, roster: true, instructions: "hackensack" },
    });
    const tutorialCount = (
      await PDFLib.PDFDocument.load(packetBytes)
    ).getPageCount();
    console.log(
      "Hackensack packet",
      tutorialCount,
      "pages including",
      tutorialSheets.length,
      "standee sheets and",
      labels.length,
      "key rows",
    );
    // Two private handouts, two Letter unit keys, public briefing and labels.
    assert.equal(tutorialCount, tutorialSheets.length + 6);
    const printed = labels.map((row) => [
      row.id,
      row.blindPosition,
      row.tile.id,
    ]);
    assert.equal(new Set(labels.map((row) => row.id)).size, labels.length);
    addPlayer(tutorialGame, 0, "Blue partner");
    const recipient = tutorialGame.units.find((unit) => unit.team === 0);
    transferGroup(tutorialGame, recipient, 2);
    recipient.notes = "Concealed memo";
    tutorialGame.orders[1] = "Secret instruction";
    tutorialGame.mode = "Guided";
    installBattle(tutorialGame);
    changeBoard("Checked setup", {
      setupDone: hackensackSteps.map((step) => step[0]),
    });
    for (let round = 1; round <= 6; round++) {
      while (battle.board.step !== 8) {
        changeBoard("Advance", advanceBoard(battle.board));
        if (battle.board.step === 3) {
          const pools = battle.commandRounds.at(-1).pools;
          assert.deepEqual(
            pools.map((pool) => pool.values[0]),
            [3, 3],
          );
          assert(recordCommand(pools[0], 2));
        }
        if (battle.board.step === 4)
          changeBoard("Pass turn", passTurnPatch(battle.board));
      }
      assert.equal(battle.board.round, round);
      changeBoard("Control", { controlReport: ["Blue", "Gray", "None"] });
      if (round === 3) {
        control("checkpoint").click();
        installBattle(parseBattle(readPreference(checkpointKey)));
        assert.equal(
          battle.units.find((unit) => unit.key === recipient.key).team,
          2,
        );
        assert.equal(battle.commandRounds[2].pools[0].index, 1);
      }
      if (round < 6) {
        changeBoard("Next round", advanceBoard(battle.board));
        assert.equal(battle.board.controlReport, undefined);
        assert.equal(battle.board.fireTurns, undefined);
        assert.equal(
          parseBattle(readPreference(battleKey)).board.round,
          round + 1,
        );
        if (round === 1) {
          const legacy = JSON.parse(readPreference(battleKey));
          legacy.board.controlReport = ["Blue", "Gray", "None"];
          legacy.board.fireTurns = [0, 1, 0];
          legacy.future = [{ ...legacy.board, step: 3 }];
          const repaired = parseBattle(JSON.stringify(legacy));
          assert.equal(repaired.board.controlReport, undefined);
          assert.equal(repaired.board.fireTurns, undefined);
          assert.equal(repaired.future[0].controlReport, undefined);
          assert.deepEqual(repaired.past.at(-1).controlReport, [
            "Blue",
            "Gray",
            "None",
          ]);
          legacy.board.controlReport[0] = "unknown";
          assert.throws(() => parseBattle(JSON.stringify(legacy)));
        }
      }
    }
    changeBoard("Correct control", { controlReport: ["Blue", "Gray", "Blue"] });
    rewindBoard();
    assert.equal(battle.board.controlReport[2], "None");
    rewindBoard(true);
    assert.match(controlOutcome("hackensack", battle.board), /Confirm Blue/);
    changeBoard("Result", { result: "Blue victory" });
    const recovered = parseBattle(readPreference(battleKey));
    assert.deepEqual(
      recovered.units.map((u) => [u.blind, u.blindPosition, u.id]),
      printed,
    );
    assert.equal(recovered.roundScores.length, 5);
    const report = publicRecap(recovered);
    assert(
      report.includes("Hauer Bridge · Blue") &&
        report.includes("Cornfield shallows · Blue"),
    );
    assert(
      !report.includes("Concealed memo") &&
        !report.includes("Secret instruction"),
    );
    const tutorial = newBattle(byPreset.get("hackensack"), []);
    installBattle(tutorial);
    assert(!validSetup("hackensack", { setupDone: ["table", "table"] }));
    assert(!validSetup("hackensack", { setupDone: ["unknown"] }));
    assert(!validSetup("", { setupDone: ["table"] }));
    tutorial.mode = "Guided";
    showSession();
    clickPrompt("Mark done · Table");
    clickPrompt("Mark done · Terrain");
    assert.deepEqual(parseBattle(JSON.stringify(battle)).board.setupDone, [
      "table",
      "terrain",
    ]);
    rewindBoard();
    assert.deepEqual(battle.board.setupDone, ["table"]);
    assert(!/T\/A-[23]/.test(JSON.stringify(battle)));
  }
  assert.equal(gameSave.units.length, 4);
  installBattle(gameSave);
  const visible = (node) =>
    [node.textContent, ...(node.children || []).map(visible)].join(" ");
  assert(!visible(control("session")).includes("Hidden orders"));
  assert(!visible(control("session")).includes(infantry.name));
  {
    const beforeNight = JSON.stringify(battle);
    control("game-night").click();
    control("teach-game").click();
    assert(!visible(control("session")).includes("Hidden orders"));
    assert(!visible(control("session")).includes("Private view"));
    assert(!visible(control("session")).includes(infantry.name));
    for (const preset of presets) {
      const lesson = newBattle(preset, []);
      for (let step = 0; step < battleSteps.length; step++) {
        lesson.board.step = step;
        const text = visible(teachPhase(lesson));
        assert(text.includes(teachingQuestions[step]));
        assert(text.includes("FM 1-8X"));
        if (preset.id === "bauza" && step === 2)
          assert(text.includes("Skip the roll"));
      }
    }
    control("teach-game").click();
    control("game-night").click();
    assert.equal(JSON.stringify(battle), beforeNight);
  }
  passDevice(0);
  assert(!visible(control("orders")).includes("Hidden orders"));
  control("orders")
    .children.find((node) => node.textContent === "Show my orders")
    .click();
  assert(visible(control("orders")).includes("Hidden orders"));
  hideOrders();
  assert.equal(control("orders").children.length, 0);
  passDevice(1);
  control("orders")
    .children.find((node) => node.textContent === "Show my orders")
    .click();
  assert(!visible(control("orders")).includes("Hidden orders"));
  hideOrders();
  renderReference();
  assert(!visible(control("army-cards")).includes(infantry.name));
  assert(control("profile-filter").hidden);
  control("profile-search").input();
  assert(control("profile-filter").hidden);
  assert.equal(
    control("army-cards").children[1].textContent,
    "Show builder list",
  );
  control("army-cards").children[1].click();
  assert(!control("profile-filter").hidden);
  control("profile-search").value = "UNMATCHED-98765";
  control("profile-search").input();
  assert.match(visible(control("army-cards")), /No matching/);
  renderReference();
  assert(control("profile-filter").hidden);
  renderHome();
  assert.match(control("home-game").textContent, /Round 1/);
  assert(!visible(control("home-game")).includes("Hidden orders"));
  assert.equal(parseBattle(JSON.stringify(battle)).orders[0], "Hidden orders");
  assert.throws(() =>
    parseBattle(JSON.stringify({ ...battle, version: "0.0.1" })),
  );
  assert.throws(() =>
    parseBattle(JSON.stringify({ ...battle, past: [{ step: 88 }] })),
  );
  runningSince = 100;
  settleClock(2100);
  runningSince = null;
  changeBoard("Gray starts", { first: 1, active: 1 });
  for (let step = 1; step <= 8; step++) {
    changeBoard("Next", advanceBoard(battle.board));
    assert.equal(battle.board.step, step);
    assert.equal(battle.board.active, 1);
  }
  changeBoard("Next", advanceBoard(battle.board));
  assert.equal(battle.board.round, 2);
  assert.equal(battle.board.step, 2);
  assert.equal(battle.roundScores.length, 1);
  assert(publicRecap(battle).includes("End of round 1"));
  assert.throws(() =>
    parseBattle(
      JSON.stringify({ ...battle, roundScores: [{ round: 1, scores: [1] }] }),
    ),
  );
  rewindBoard();
  assert.equal(battle.board.round, 1);
  assert(!publicRecap(battle).includes("End of round 1"));
  rewindBoard(true);
  assert(publicRecap(battle).includes("End of round 1"));
  assert.deepEqual(battle.elapsed, [2000, 0]);
  assert.equal(battle.board.round, 2);
  const replaceCheckpoint=control("checkpoint").click();
  assert(control("decision").open);
  control("decision").returnValue="yes";
  control("decision").close();
  await replaceCheckpoint;
  assert.deepEqual(parseBattle(readPreference(checkpointKey)), battle);
  assert.equal(clockText(3723000), "01:02:03");
  const oldGame = JSON.parse(JSON.stringify(battle));
  const seatsGame = newBattle(mission, four);
  addPlayer(seatsGame, 0, "Second Blue");
  addPlayer(seatsGame, 1, "Second Gray");
  assert.deepEqual(seatsGame.teams, [0, 1, 0, 1]);
  const logistics = JSON.parse(JSON.stringify(seatsGame));
  const [truck, team, tail, last] = logistics.units;
  truck.id = catalog.find((t) =>
    t.profile?.lines.join(" ").includes("PC (1,"),
  ).id;
  team.transport = "Keep this private";
  team.calledRound = 1;
  setTransport(logistics.units, team, truck.key, "Inside");
  setTransport(logistics.units, tail, truck.key, "Tow");
  setTransport(logistics.units, last, tail.key, "Tow");
  assert(transportReport(logistics.units).join(" ").includes("Seats 2 / 1"));
  assert(transportReport(logistics.units).join(" ").includes("Chain load"));
  assert.throws(
    () => setTransport(logistics.units, truck, last.key, "Tow"),
    /loop/,
  );
  assert(!truck.link);
  assert.equal(transferGroup(logistics, team, 2), 4);
  assert(logistics.units.every((u) => u.team === 2));
  assert.throws(() => transferGroup(logistics, team, 1), /teammate/);
  assert.deepEqual(parseBattle(JSON.stringify(logistics)), logistics);
  assert.throws(() => setTransport(logistics.units, team, "unknown", "Inside"));
  assert.equal(team.link.key, truck.key);
  setTransport(logistics.units, team, null, null);
  assert(!team.link);
  assert.equal(team.transport, "Keep this private");
  truck.lost = true;
  assert(
    transportReport(logistics.units).join(" ").includes("Casualty linked"),
  );
  logistics.board.result = "Draw";
  logistics.orders[0] = "Hidden orders";
  const recap = publicRecap(logistics);
  assert(recap.includes("Draw") && recap.includes("Second Blue"));
  assert(
    !recap.includes("Hidden orders") && !recap.includes("Keep this private"),
  );
  tail.link.key = last.key;
  assert.throws(() => parseBattle(JSON.stringify(logistics)));
  assert.throws(() => addPlayer(seatsGame, 0, "Second Blue"));
  const tie = resolveInitiative([[0, 1, 2, 3]], [4, 3, 3, 2]);
  assert.deepEqual(tie, [[0], [1, 2], [3]]);
  const retie = resolveInitiative(tie, [null, 6, 6, null]);
  assert.deepEqual(retie, tie);
  assert.throws(() => resolveInitiative(retie, [0, 7, 6]));
  const ordered = resolveInitiative(retie, [null, 4, 6, null]).flat();
  assert.deepEqual(ordered, [0, 2, 1, 3]);
  const unchanged = armySnapshot();
  const importText = "2 " + infantry.id;
  const imported = playerArmy(seatsGame, 3, importText);
  assert.equal(imported.units.length, 6);
  assert.equal(seatsGame.units.length, 4);
  assert.throws(() =>
    playerArmy(
      seatsGame,
      3,
      "1 blue:" + infantry.id + "\n1 gray:" + infantry.id,
    ),
  );
  assert.deepEqual(armySnapshot(), unchanged);
  seatsGame.units = imported.units;
  installBattle(seatsGame);
  const dialogNode = control("orders");
  passDevice(0);
  dialogNode.children
    .find((node) => node.textContent === "Show my orders")
    .click();
  const unitCard = dialogNode.children
    .find((e) => e.className === "private-pieces")
    .children.find((e) =>
      e.children?.some(
        (button) => button.textContent === "Assign to Second Blue",
      ),
    );
  unitCard.children
    .find((button) => button.textContent === "Assign to Second Blue")
    .click();
  assert.equal(battle.units.filter((u) => u.team === 2).length, 1);
  assert(!dialogNode.open);
  passDevice(2);
  dialogNode.children
    .find((node) => node.textContent === "Show my orders")
    .click();
  assert(visible(dialogNode).includes("Hidden orders"));
  assert(!visible(dialogNode).includes("P4-01"));
  hideOrders();
  passDevice(3);
  dialogNode.children
    .find((node) => node.textContent === "Show my orders")
    .click();
  assert(!visible(dialogNode).includes("Hidden orders"));
  assert(visible(dialogNode).includes("P4-01"));
  hideOrders();
  changeBoard("Rolls", { order: ordered, first: 0, active: 0 });
  for (const n of [2, 1, 3, 0, 2]) {
    changeBoard("Pass", { active: nextPlayer(battle.board) });
    assert.equal(battle.board.active, n);
  }
  runningSince = 100;
  settleClock(1100);
  runningSince = null;
  assert.deepEqual(battle.elapsed, [0, 0, 1000, 0]);
  changeBoard("Advance", advanceBoard(battle.board));
  assert.equal(battle.board.active, 0);
  rewindBoard();
  assert.equal(battle.board.active, 2);
  assert.deepEqual(parseBattle(JSON.stringify(battle)), battle);
  assert.throws(() =>
    parseBattle(
      JSON.stringify({
        ...battle,
        board: { ...battle.board, order: [0, 1, 1, 3] },
      }),
    ),
  );
  assert.throws(() =>
    parseBattle(JSON.stringify({ ...battle, teams: [0, 1, 1, 4] })),
  );
  assert.deepEqual(parseBattle(JSON.stringify(oldGame)), oldGame);
  installBattle(oldGame);
  const table = blankMap();
  const tree = {
    type: "Forest",
    w: 6,
    d: 4,
    x: 8,
    y: 6,
    angle: 30,
    opacity: 0.8,
    h: 2,
    side: "Public",
    label: "A & B",
    locked: false,
    oval: true,
  };
  const denseMap = validateMap({
    ...blankMap(),
    items: Array.from({ length: 500 }, (_, i) => ({
      ...tree,
      x: 2 + (i % 25) * 2.75,
      y: 2 + Math.floor(i / 25) * 2.25,
      w: 2,
      d: 1.5,
      oval: false,
      side: i % 5 ? "Public" : "Gray",
      label: i % 5 ? "Forest " + i : "Private " + i,
    })),
  });
  assert.throws(() =>
    validateMap({ ...denseMap, items: [...denseMap.items, tree] }),
  );
  const publicMap = mapVariant(denseMap, "Public");
  assert.equal(publicMap.items.length, 400);
  const denseSvg = mapSvg(publicMap);
  assert(!denseSvg.includes("Private"));
  assert.deepEqual(
    await readMapFile({ name: "large.svg", text: async () => denseSvg }),
    publicMap,
  );
  const densePdf = await mapPdf(publicMap, "Plotter");
  assert.deepEqual(
    await readMapFile({ name: "large.pdf", arrayBuffer: async () => densePdf }),
    publicMap,
  );
  table.items = [tree, { ...tree, side: "Gray", label: "Secret entrance" }];
  validateMap(table);
  assert.throws(() => validateMap({ ...table, items: [{ ...tree, x: 0 }] }));
  assert.throws(() => validateMap({ ...table, items: [{ ...tree, h: 3 }] }));
  assert(mapOutputReview(table, "Letter", "Public").includes("56 sheets"));
  assert(mapOutputReview(table, "Plotter", "Gray").includes("private terrain"));
  const shared = mapVariant(table, "Public");
  assert.equal(shared.items.length, 1);
  const drawing = mapSvg(shared);
  assert.equal(
    (await PDFLib.PDFDocument.load(await mapLegend(shared))).getPageCount(),
    1,
  );
  assert(drawing.includes("A &amp; B"));
  assert(!drawing.includes("Secret"));
  assert.deepEqual(
    await readMapFile({ name: "board.svg", text: async () => drawing }),
    shared,
  );
  const output = await mapPdf(shared, "Plotter");
  const plot = await PDFLib.PDFDocument.load(output);
  assert.deepEqual(plot.getPage(0).getSize(), {
    width: 74 * 72,
    height: 50 * 72,
  });
  assert.deepEqual(
    await readMapFile({ name: "board.pdf", arrayBuffer: async () => output }),
    shared,
  );
  assert.equal(mapSize({ ...shared, zone: 6 }).h, 62);
  for (const paper of ["Letter", "A4"]) {
    const tiled = await PDFLib.PDFDocument.load(await mapPdf(shared, paper));
    const plan = tilePlan(shared, paper);
    assert.equal(tiled.getPageCount(), plan.rows * plan.cols);
    if (paper === "Letter") assert.equal(tiled.getPageCount(), 56);
    assert(
      plan.cols * plan.dx + 18 >= 74 * 72 &&
        plan.rows * plan.dy + 18 >= 50 * 72,
    );
  }
  const traceOps = {
    save: 1,
    restore: 2,
    setFillRGBColor: 3,
    constructPath: 4,
    fill: 5,
    showText: 6,
  };
  const traceView = {
    width: 720,
    height: 360,
    transform: [1, 0, 0, -1, 0, 360],
  };
  const ops = {
    fnArray: [1, 3, 4, 2],
    argsArray: [null, ["#12aafe"], [5, [[0, 7, 9, 1, 42, 14, 4]]], null],
  };
  const vector = vectorPage(ops, traceView, traceOps);
  assert(vector.includes('width="720pt"'));
  assert(vector.includes("M7 9 L42 14 Z"));
  assert(vector.includes('fill="#12aafe"'));
  assert.throws(() =>
    vectorPage({ ...ops, fnArray: [6] }, traceView, traceOps),
  );
  assert(traceScale(24000, 12000) * 24000 <= 6144);
  global.crypto ||= require("node:crypto").webcrypto;
  assert(control("renderer-LICENSE").textContent.length > 10000);
  for (const name of [
    "pdf.min.mjs",
    "pdf.worker.min.mjs",
    "openjpeg.wasm",
    "jbig2.wasm",
  ]) {
    const src = control("renderer-" + name).textContent;
    if (filename.endsWith("index.html"))
      assert.match(src, /^assets\/[a-f0-9]{24}\.(js|wasm)$/);
    else assert(src.length > 10000);
    assert((await rendererBytes(name)).length > 10000);
  }
  const outline = [
    [2, 2],
    [8, 2],
    [8, 4],
    [4, 4],
    [4, 8],
    [2, 8],
  ];
  const traced = { ...tree, ...tracedShape(outline) };
  assert.deepEqual(mapVertices(traced), outline);
  for(const [from,to] of [[[8,2.5],[8,3.5]],[[8,3.5],[8,2.5]],[[8,3],[9,3]]]) {
    const hit=sightCrossings({items:[traced]}, {x:from[0],y:from[1]}, {x:to[0],y:to[1]});
    assert.equal(hit[0].distance,0);
  }
  assert.equal(sightCrossings({items:[traced]}, {x:8.01,y:3}, {x:8.01,y:4}).length,0);
  const free = { ...traced, locked: false };
  const extra = editBoundary(free, 0, "insert", [5, 1]);
  assert.equal(polygonArea(mapVertices(extra)), 23);
  assert.deepEqual(mapVertices(editBoundary(extra, 1, "remove")), outline);
  assert.throws(() => editBoundary(free, 0, "move", [9, 3]), /cross/);
  assert.throws(
    () => editBoundary({ ...free, locked: true }, 1, "remove"),
    /unlocked/,
  );
  const stamp = terrainStamp(
    { ...free, label: "Private", group: "Secret" },
    12,
    15,
    "Public",
  );
  assert.equal(stamp.label + stamp.group, "");
  assert.equal(
    validateWorkshop([{ kind: "Stamp", name: "Wood", piece: stamp }]).length,
    1,
  );
  assert.throws(() =>
    validateWorkshop([{ kind: "Project", name: "Test", map: {} }]),
  );
  assert.equal(polygonArea(outline), 20);
  assert(polygonContains(outline, 3, 6));
  assert(!polygonContains(outline, 6, 6));
  assert.throws(() =>
    tracedShape([
      [1, 1],
      [2, 2],
      [3, 3],
    ]),
  );
  assert.throws(() =>
    validateMap({
      ...table,
      items: [
        {
          ...traced,
          vertices: [
            [1, 0],
            [0, 1],
            [42, 42],
          ],
        },
      ],
    }),
  );
  const tracedMap = mapVariant({ ...table, items: [traced] }, "Public");
  assert.deepEqual(
    await readMapFile({
      name: "trace.svg",
      text: async () => mapSvg(tracedMap),
    }),
    tracedMap,
  );
  assert(
    (
      await new MapBinaryData().fetch({
        kind: "wasmUrl",
        filename: "openjpeg.wasm",
      })
    ).length > 200000,
  );
  for (const preset of presets) {
    const template = scenarioTable(preset);
    assert.equal(template.items.length, 0);
    assert.equal(
      template.width + " × " + template.height,
      missionGuides[preset.id][0],
    );
  }
  const block = {
    ...tree,
    group: "Woods",
    angle: 0,
    w: 2,
    d: 2,
    x: 4,
    y: 6,
    oval: false,
  };
  const grouped = {
    ...blankMap(),
    items: [
      block,
      { ...block, x: 12, y: 5, w: 4 },
      { ...block, side: "Gray", x: 8 },
    ],
  };
  const shifted = transformGroup(grouped, 0, "Move", 1, 2);
  assert.deepEqual(
    shifted.items.map((o) => o.x),
    [5, 13, 8],
  );
  assert.equal(transformGroup(grouped, 0, "Left").items[1].x, 5);
  assert.equal(transformGroup(grouped, 0, "Horizontal centers").items[1].y, 6);
  const duplicated = transformGroup(grouped, 0, "Duplicate", 1, 1);
  assert.equal(duplicated.items.length, 5);
  assert.equal(duplicated.items[3].group, duplicated.items[4].group);
  assert.notEqual(duplicated.items[3].group, block.group);
  assert.throws(() => transformGroup(grouped, 0, "Move", -4, 0));
  assert.throws(() =>
    transformGroup(
      { ...grouped, items: [block, { ...block, locked: true }] },
      0,
      "Move",
      1,
      1,
    ),
  );
  assert.equal(grouped.items[0].x, 4);
  const publicTable = mapVariant(grouped, "Public");
  const crossing = sightCrossings(
    publicTable,
    { x: 20, y: 5.5 },
    { x: 0, y: 5.5 },
  );
  assert.deepEqual(
    crossing.map((entry) => entry.distance),
    [6, 15],
  );
  assert.equal(
    sightCrossings(grouped, { x: 4, y: 6 }, { x: 5, y: 7 })[0].distance,
    0,
  );
  assert(!mapSvg(publicTable).includes('id="mesh"'));
  assert(previewGuides(grouped, 0, true, null).includes('id="mesh"'));
  assert.equal(publicTable.items[0].group, "Woods");
  control("preset").value = "hackensack";
  control("preset-side").value = "both";
  // Exercise deferred map compatibility without mounting the editor at startup.
  initializeMaps();
  await control("map-scenario").click();
  assert.equal(location.hash, "#maps");
  assert.equal(JSON.parse(readPreference(mapStorage)).width, 72);
  control("link-table").click();
  assert.match(control("mission-status").textContent, /reference copied/);
  const square = [
    [0, 0],
    [10, 0],
    [10, 10],
    [0, 10],
  ];
  for (const [localName, attrs] of [
    ["path", { d: "M0 0 L10 0 L10 10 L0 10Z" }],
    ["rect", { width: "10", height: "10" }],
    ["polygon", { points: "0,0 10,0 10,10 0,10" }],
  ]) {
    assert.deepEqual(
      svgOutline({ localName, getAttribute: (key) => attrs[key] }),
      square,
    );
  }
  const vectorInput = {
    width: 100,
    height: 100,
    shapes: [
      { fill: terrainTypes.Forest.color, points: square },
      { fill: "#ff0099", points: square },
    ],
  };
  const vectorOptions = {
    x: 0,
    y: 0,
    zoom: 1,
    angle: 0,
    side: "Gray",
    fill: "",
  };
  const batch = importVectorTerrain(blankMap(), vectorInput, vectorOptions);
  assert.equal(batch.count, 1);
  assert.equal(batch.skipped, 1);
  assert.equal(batch.next.items[0].type, "Forest");
  assert.equal(batch.next.items[0].x, 14.4);
  assert.equal(mapVariant(batch.next, "Public").items.length, 0);
  const converted = importVectorTerrain(blankMap(), vectorInput, {
    ...vectorOptions,
    angle: 90,
    fill: "#ff0099",
    type: "Road",
  });
  assert.equal(converted.next.items[0].type, "Road");
  assert(Math.abs(converted.next.items[0].x - 57.6) < 1e-5);
  assert.throws(() =>
    importVectorTerrain(blankMap(), vectorInput, { ...vectorOptions, x: -1 }),
  );
  for (const preset of presets) {
    const table = scenarioTable(preset);
    assert.equal(mapVariant(table, "Public").scenario, preset.id);
    assert(publishedSize(table));
    const supported=['hackensack','hill9','dowager','ghent','beast'].includes(preset.id);
    assert(scenarioMapHelp(preset.id).includes(supported?'Compendium PDF':'Blank table only'));
    assert(mapOutputReview(table,'SVG','Public').includes('No booklet image'));
    assert(mapOutputReview({...table,width:table.width+1},'PNG','Public').includes('Custom table size'));
    if(supported) assert(mapOutputReview(table,'Letter','Public',true).includes('image included'));
    for (const [i] of entryChecks[preset.id].entries())
      assert(checkEntry(table, i, 0, 0).length);
  }
  const entry = (id, i, x, y) =>
    checkEntry(scenarioTable(byPreset.get(id)), i, x, y);
  for (const [id,width,height] of [
    ["hackensack",72,48],["hill9",72,48],["dowager",72,48],["ghent",36,48],
    ["beast",72,48],["tabchak",72,72],["zaroj",72,72],["manoel",72,48],["bauza",72,48],
  ]) {
    const m=scenarioTable(byPreset.get(id));
    assert.deepEqual([m.width,m.height],[width,height],id);
    for(const [i] of entryChecks[id].entries()) {
      assert.match(checkEntry(m,i,-0.01,0),/^Outside the playable table/);
      assert.match(checkEntry(m,i,width,height+0.01),/^Outside the playable table/);
      if(referenceType(m,i)) assert.match(checkEntry(m,i,0,0),/^Diagram/);
    }
  }
  const westGuide = { ...blankMap(), markFrom: "West", mark: 36 };
  assert.equal(validateMap(westGuide).mark, 36);
  assert.equal(mapVariant(westGuide, "Public").markFrom, "West");
  const ticks = mapScene(westGuide).filter(
    (shape) => shape.color === "#bb3828",
  );
  assert.equal(ticks.length, 2);
  assert.equal(ticks[0].points[0][0], 36.98);
  assert.throws(() =>
    validateMap({ ...westGuide, markFrom: "North and south" }),
  );
  assert.equal(
    mapScene({ ...westGuide, markFrom: "West and east" }).filter(
      (s) => s.color === "#bb3828",
    ).length,
    2,
  );
  assert.match(entry("hackensack", 2, 30, 16), /^Within/);
  assert.match(entry("hackensack", 2, 30, 16.01), /^Outside/);
  assert.match(
    entryPreview(scenarioTable(byPreset.get("hackensack")), 2, 3, 4),
    /V16/,
  );
  assert(
    !entryPreview(scenarioTable(byPreset.get("zaroj")), 1, 3, 4).includes(
      "<path",
    ),
  );
  assert.match(entry("hackensack", 0, 30, 48), /^Within/);
  assert.match(entry("hackensack", 0, 30, 0), /^Outside/);
  const smallRiver={...scenarioTable(byPreset.get("dowager")),width:18,height:16};
  assert.match(checkEntry(smallRiver,0,12,0),/^Within/);
  assert.match(checkEntry(smallRiver,0,12.01,0),/^Outside/);
  const riverGuide=entryPreview(smallRiver,0,12,0);
  assert.match(riverGuide,/<rect width="18" height="16"/);
  const riverArc=riverGuide.match(/<circle[^>]*r="20"[^>]*>/)[0];
  for(const attribute of ['cx="0"','cy="16"','clip-path="url(#entry-table)"'])
    assert(riverArc.includes(attribute),attribute);
  assert.match(entry("dowager", 0, 12, 32), /^Within/);
  assert.match(entry("dowager", 0, 13, 32), /^Outside/);
  assert.match(entry("manoel", 1, 44, 0), /^Within/);
  assert.match(entry("manoel", 1, 44, 1), /^Outside/);
  assert.match(entry("bauza", 0, 22, 20.1), /^Outside/);
  const measuredEntry = (id, i, x, y, from, to, west = false) =>
    checkEntry(scenarioTable(byPreset.get(id)), i, x, y, { from, to, west });
  assert.match(measuredEntry("dowager", 1, 14, 48, 24, 20), /^Within/);
  assert.match(measuredEntry("dowager", 1, 30.01, 48, 24, 20), /^Outside/);
  assert.match(measuredEntry("dowager", 1, 22, 47, 20, 24), /^Outside/);
  assert.match(measuredEntry("tabchak", 0, 32, 44, 32), /^Inside/);
  assert.match(measuredEntry("tabchak", 0, 32, 43.99, 32), /^Outside/);
  assert.match(measuredEntry("tabchak", 2, 32, 72, 32, 32), /^Within/);
  assert.match(measuredEntry("beast", 1, 5, 0, 4, 6), /^Within/);
  assert.match(measuredEntry("beast", 1, 0, 5, 4, 6, true), /^Within/);
  assert.match(measuredEntry("manoel", 3, 0, 5, 4, 6, true), /^Within/);
  assert.match(measuredEntry("manoel", 3, 0, 5, 4, 49, true), /^Diagram/);
  assert.match(entry("beast", 1, 5, 0), /^Diagram/);
  assert(
    entryPreview(scenarioTable(byPreset.get("tabchak")), 0, 3, 4, {
      from: 0,
    }).includes('r="28"'),
  );
  assert.match(entry("zaroj", 1, 45, 32), /^Diagram/);
  assert.throws(() => validateMap({ ...blankMap(), scenario: "__proto__" }));
  if (filename.endsWith("index.html")) {
    const root = path.dirname(filename);
    const pack = JSON.parse(fs.readFileSync(path.join(root, "pack.json")));
    assert.equal(
      pack.sha256,
      require("node:crypto").createHash("sha256").update(html).digest("hex"),
    );
    assert.deepEqual(pack.paths, JSON.parse(control("pack-files").textContent));
    assert.equal(pack.paths.filter((p) => p.endsWith(".jpg")).length, 1760);
    const plates = new Set(Object.values(library.scenes).flatMap(s => [s.artUrl, s.thumbUrl]));
    assert.equal(plates.size, 18);
    for (const asset of plates) assert(pack.paths.includes(asset), asset);
    assert.equal(pack.paths.filter(p => p.endsWith(".webp") && !plates.has(p)).length, 304);
    const deferred = pack.paths.filter((p) => !/\.(jpg|webp)$/.test(p));
    assert.equal(deferred.length, 4);
    const removed = deferred.reduce(
      (sum, p) =>
        sum +
        4 * Math.ceil(fs.statSync(path.join(root, p)).size / 3) -
        p.length,
      0,
    );
    const version = fs.readFileSync(path.join(root, "version.json"));
    assert.deepEqual(JSON.parse(version), {
      revision: pack.revision,
      size: pack.size,
    });
    console.log(
      "Hosted HTML bytes",
      Buffer.byteLength(html),
      "deferred base64 bytes",
      removed,
      "update bytes",
      version.length,
      "vs",
      fs.statSync(path.join(root, "pack.json")).size,
    );
    assert(html.includes('content="' + pack.revision + '"'));
    const oldFetch = global.fetch;
    const entries = new Map([["index.html", "old build"]]);
    const cache = {
      keys: async () => Array.from(entries.keys(), (url) => ({ url })),
      put: async (url, response) => entries.set(url, response),
    };
    const sample = { ...pack, paths: pack.paths.slice(0, 3) };
    let fail = true;
    global.fetch = async (url) =>
      new Response(
        fail && url === sample.paths[1]
          ? "bad image"
          : fs.readFileSync(path.join(root, url)),
      );
    global.crypto ||= require("node:crypto").webcrypto;
    try {
      await assert.rejects(
        savePack(
          cache,
          sample,
          (x) => x,
          () => {},
        ),
        /verification failed/,
      );
      assert.equal(entries.get("index.html"), "old build");
      fail = false;
      const pause = new AbortController();
      await assert.rejects(savePack(cache,sample,x=>x,()=>pause.abort(),false,pause.signal),
        {name:"AbortError"});
      assert.equal(entries.get("index.html"),"old build");
      assert(entries.size>1);
      await savePack(
        cache,
        sample,
        (x) => x,
        () => {},
      );
      assert.equal(
        entries.get("index.html").headers.get("X-Firelock-Revision"),
        pack.revision,
      );
      assert.equal(entries.size, 7);
      cache.match = async (path) => entries.get(path)?.clone();
      const damaged = sample.paths[1];
      entries.set(damaged, new Response("damaged"));
      const requests = [];
      const priorIndex = entries.get("index.html");
      global.fetch = async (url, options) => {
        if (url.startsWith("assets/")) requests.push([url, options.cache]);
        return new Response(
          fail && url === damaged
            ? "broken replacement"
            : fs.readFileSync(path.join(root, url)),
        );
      };
      fail = true;
      await assert.rejects(
        savePack(
          cache,
          sample,
          (x) => x,
          () => {},
          true,
        ),
        /verification failed/,
      );
      assert.equal(entries.get("index.html"), priorIndex);
      assert.equal(await entries.get(damaged).clone().text(), "damaged");
      fail = false;
      requests.length = 0;
      await savePack(
        cache,
        sample,
        (x) => x,
        () => {},
        true,
      );
      assert.deepEqual(requests, [[damaged, "reload"]]);
      assert(
        (await fileDigest(await entries.get(damaged).arrayBuffer())).startsWith(
          damaged.slice(7, 31),
        ),
      );
    } finally {
      global.fetch = oldFetch;
    }
  } else assert(!html.includes('rel="manifest"'));
  global.crypto ||= require("node:crypto").webcrypto;
  {
    const fire = newBattle(null, []);
    fire.board.step = 4;
    const attack = { start: 0, delay: 2, owner: 0 };
    for (const expected of [2, 1, 1, 0]) {
      Object.assign(fire.board, passTurnPatch(fire.board));
      assert.equal(turnsLeft(attack, fire.board), expected);
    }
    assert.equal(advanceBoard({ ...fire.board, step: 8 }).fireTurns, undefined);
    const p = {
      index: 1,
      values: [3, 2],
      calls: [
        {
          at: 1,
          name: "Support",
          owner: 0,
          start: 0,
          delay: 1,
          state: "called",
        },
      ],
    };
    assert(validCalls(p, 2));
    assert(!validCalls(p, 0));
    p.index = 0;
    recordCommand(p, 1);
    assert.equal(p.calls.length, 0);
    const row = { name: "One", saved: Date.now(), archived: false, game: fire };
    assert(matchesSession(row, "ONE", "open"));
    assert(!matchesSession(row, "ONE", "finished"));
    assert(!matchesSession(row, "Hidden orders", ""));
    assert.throws(() => validateSessions([row, row]));
    assert.throws(() => validateSessions([{ ...row, game: {} }]));
    const oldWrite = localStorage.setItem;
    const checkpoint = readPreference(checkpointKey);
    control("session-name").value = "First save";
    control("save-session").click();
    const original = readPreference(libraryKey);
    assert.equal(JSON.parse(original).length, 1);
    localStorage.setItem = () => {
      throw Error("quota");
    };
    try {
      const priorTable = readPreference(battleKey);
      assert.equal(persistBattle(), false);
      assert.equal(control("table-unsaved").hidden, false);
      assert.equal(readPreference(battleKey), priorTable);
      control("session-name").value = "Second save";
      control("save-session").click();
      assert.equal(readPreference(libraryKey), original);
      assert.equal(readPreference(checkpointKey), checkpoint);
    } finally {
      localStorage.setItem = oldWrite;
    }
    control("retry-table").click();
    assert.equal(control("table-unsaved").hidden, true);
    assert.deepEqual(
      JSON.parse(readPreference(battleKey)),
      JSON.parse(JSON.stringify(battle)),
    );
  }
  const example = captureBackup();
  example.records.theme = "contrast";
  example.records.armies = [
    {
      name: "Recovery army",
      history: [
        { date: Date.now(), army: { ...armySnapshot(), preset: "custom-0" } },
      ],
    },
  ];
  assert(example.records.scenarios.length);
  assert(example.records.game.orders[0]);
  assert(example.records.gameCheckpoint);
  assert(example.records.map);
  example.records.workshop = [
    {kind:"Project",name:"Map only",map:example.records.map},
    {kind:"Project",name:"Paired",map:example.records.map,army:example.records.armies[0].history[0].army},
  ];
  const encoded = await encodeBackup(example);
  const restored = await decodeBackup(encoded);
  assert.deepEqual(restored.records.workshop,example.records.workshop);
  assert(backupSummary(restored).includes("2 workshop entries · Maps with armies 1"));
  const pairedSetup=restored.records.workshop[1];
  assert.throws(()=>checkBackup({...restored,records:{...restored.records,
    workshop:[{...pairedSetup,army:{...pairedSetup.army,preset:"custom-999999"}}]}}));
  assert.equal(restored.records.sessions[0].name, "First save");
  assert.equal(restored.records.game.orders[0], "Hidden orders");
  assert.equal(restored.records.armies[0].history[0].army.preset, "custom-0");
  await assert.rejects(
    decodeBackup(encoded.replace("Recovery army", "Edited army")),
    /Checksum/,
  );
  assert.throws(() => checkBackup({ ...restored, version: "future" }));
  assert.throws(() =>
    checkBackup({
      ...restored,
      records: { ...restored.records, scenarios: [] },
    }),
  );
  assert.throws(() =>
    checkBackup({
      ...restored,
      records: { ...restored.records, unknown: "value" },
    }),
  );
  assert.throws(() =>
    checkBackup({
      ...restored,
      records: {
        ...restored.records,
        printers: [{ name: "x", dx: 10, dy: 0, ink: "draft" }],
      },
    }),
  );
  const stagedData = new Map([
    ["unrelated", "untouched"],
    [storageKey, "original"],
  ]);
  const store = {
    getItem: (key) => stagedData.get(key) ?? null,
    setItem: (key, value) => stagedData.set(key, value),
    removeItem: (key) => stagedData.delete(key),
  };
  // Fixed v10 data must open without calling the current exporter first.
  // Use a separate store so the recovery tests below start from the same slot.
  {
    const legacy=await decodeBackup(fs.readFileSync(
      path.join(__dirname,"fixtures","v10-backup.json"),"utf8"));
    const memory=new Map();
    const isolated={
      getItem:key=>memory.get(key)??null,
      setItem:(key,value)=>memory.set(key,value),
      removeItem:key=>memory.delete(key)
    };
    const location={key:saveLocation.key,raw:null,current:"",previous:null};
    stageBackup(legacy,location,isolated);
    const raw=isolated.getItem(location.key);
    const slot={key:location.key,raw,...JSON.parse(raw)};
    const read=key=>isolated.getItem(physicalKey(slot.current,key));
    assert.equal(JSON.parse(read("firelock.roster.0.9.8")).roster["FED_MECH_PLT-1"],2);
    const savedArmy=JSON.parse(read("firelock.armies.0.9.8"))[0].history[0].army;
    assert.equal(validateArmy(savedArmy).roster.get("FED_MECH_PLT-1"),2);
    const savedGame=parseBattle(read("firelock.battle.0.9.8"));
    assert.deepEqual(savedGame.board.scores,[3,1]);
    assert.equal(savedGame.past[0].step,3);
    assert.equal(savedGame.units[0].pins,1);
    assert.equal(savedGame.orders[1],"Delay");
    const savedMap=validateMap(JSON.parse(read("firelock.maps.0.9.8")));
    assert.deepEqual([savedMap.width,savedMap.height,savedMap.items[0].angle],[72,48,30]);
    assert.equal(read("firelock.scale"),"115");
    assert.equal(read("firelock.theme"),"contrast");
    assert.equal(read("firelock.motion"),"false");
    swapBackup(slot,isolated);
    assert.equal(JSON.parse(isolated.getItem(location.key)).current,"");
  }
  // Exercise every interrupted record write and the final pointer commit.
  const originalStore=new Map(stagedData);
  for (let failAt=0;failAt<=Object.keys(restored.records).length;failAt++) {
    let writes=0;
    const failingStore={
      ...store,
      setItem(key,value) {
        if(writes++===failAt) throw Error("quota exceeded");
        store.setItem(key,value);
      }
    };
    assert.throws(()=>stageBackup(restored,saveLocation,failingStore), /quota/);
    assert.deepEqual(stagedData,originalStore);
  }
  const brokenGame=JSON.parse(JSON.stringify(restored.records.game));
  brokenGame.units=[{key:""}];
  for (const field of ["game","gameCheckpoint"]) {
    const bad={...restored,records:{...restored.records,[field]:brokenGame}};
    assert.throws(()=>stageBackup(bad,saveLocation,store), /Invalid game save/);
    assert.deepEqual(stagedData,originalStore);
  }
  stageBackup(restored, saveLocation, store);
  const raw = store.getItem(saveLocation.key);
  const slot = { key: saveLocation.key, raw, ...JSON.parse(raw) };
  assert.equal(
    store.getItem(physicalKey(slot.current, "firelock.theme")),
    "contrast",
  );
  assert.equal(store.getItem("unrelated"), "untouched");
  assert.throws(
    () => stageBackup(restored, saveLocation, store),
    /Another tab/,
  );
  swapBackup(slot, store);
  assert.equal(JSON.parse(store.getItem(slot.key)).current, "");
  assert.equal(store.getItem(storageKey), "original");
  console.log(
    "Passed",
    filename,
    pieces.length,
    "entries,",
    presets.length,
    "scenarios",
  );
}
runTests().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
