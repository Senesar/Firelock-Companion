// Concise table reminders. Full edge cases and deployment diagrams remain in the manuals.
const briefings = {
  hackensack:['13','Alternate deployments after initiative. Blue enters from the south, Gray from the north.',
    'Hold all three objectives at a round end, lead after round six, or eliminate the opposing TACOMs within six rounds.'],
  hill9:['19','Alternate deployment from the west (Blue) and east (Gray).',
    'Keep infantry uncontested inside the Height 3 summit for three rounds running, or eliminate enemy TACOMs within eight rounds.'],
  dowager:['25','Gray deploys first. Group 1 may infiltrate within 20 inches of the southwest corner. Follow the river deployment diagram.',
    'Escort the prisoner barge off the west edge. Gray captures it with infantry in contact in the Objective Phase if Blue cannot contest within six inches. TACOM elimination also wins.'],
  ghent:['33','Roll initiative and alternate deployments. Blue starts south and Gray north.',
    'Blue needs a garrison in an objective building for two consecutive rounds. Gray must survive at least five rounds without a Blue garrison on an objective to win. TACOM elimination also wins.'],
  beast:['39','Gray sets up first in the eastern road corridor with emplacements revealed. Blue must reach the marked east exits.',
    'At round eight compare Blue points exited to Gray points surviving. Blue needs more points. Gray wins a tie. Eliminating enemy TACOMs also wins.'],
  tabchak:['43–44','Blue Group 1 starts concealed at structures outside the 28-inch exclusion zone. Group 2 enters north or west.',
    'Gray searches six buildings for intelligence. Start at 6+ and add one per previous failed search. Escape south or east with the case. No turn limit. Check reinforcement and split-command rules.'],
  zaroj:['49–50','Blue starts west of the river outside the shallows. Hold Suture-60 in reserve. Check standing orders before moving.',
    'Score each zone by its stars. Infantry, aircraft and vehicles can capture. Gray wins ties or better at round nine. Eliminating all enemy TACOMs also wins.'],
  manoel:['55','Place seven Pennants, then set up the village defenders within the walls outside garrisons. Check shot-caller placement.',
    'Blue must survive with at least four Pennants through round five or eliminate enemy TACOMs. Gray can consume four Pennants or clear the three shot-callers and destroy the Man-at-Arms.'],
  bauza:['2, 4–5','Gray sets up first within 20 inches of the north edge. Blue enters from the south identified and retains initiative.',
    'Blue must capture or contest three of five entrenchments or eliminate Gray command. Gray wins by eliminating all Blue TACOMs.']
};

const printJobs = new WeakMap();
function printable(value) {
  return String(value).replace(/→/g,'->').replace(/−/g,'-').replace(/[^\x20-\x7e\xa0-\xff‘’“”–—…•]/gu,
    c => c.normalize('NFD').replace(/[^\x20-\x7e]/g,'') || '?');
}

function tabCaption(tile) {
  const price = tile.profile?.extraPrice ?? tile.profile?.pairPrice ?? tile.points;
  const unit = tile.profile?.pairPrice ? ' pts / pair' : tile.profile?.extraPrice ? ' pts extra' : ' pts';
  return printable(tile.name + ' · ' + price + unit);
}

// Work in local, unrotated PDF points so rotated pieces use identical tab geometry.
function drawFinishing(page, item, height, font, options) {
  const { tile, rotated, x, y, h, w } = item;
  const { pushGraphicsState, popGraphicsState, translate, rotateRadians, grayscale } = PDFLib;
  page.pushOperators(pushGraphicsState(),translate(x+(rotated?w:0),height-y-h),rotateRadians(rotated?Math.PI/2:0));
  if (!tile.blind) {
    const strip = 4.7*pointsPerMm;
    page.drawRectangle({x:0.4,y:0.4,width:strip,height:tile.h-.8,color:options.ink === "gray" ? grayscale(.75) : PDFLib.rgb(.81,.72,.51)});
    const lines = [tabCaption(tile),printable(tile.faction + ' · ' + tile.category + ' · ' + (tile.baseWidth||40) + ' × ' + tile.base)];
    lines.forEach((text,i) => {
      const size = Math.min(i?4.6:5.6,(tile.h-5)/font.widthOfTextAtSize(text,1));
      page.drawText(text,{x:i?12:6.6,y:(tile.h-font.widthOfTextAtSize(text,size))/2,font,size,rotate:PDFLib.degrees(90)});
    });
  }
  if (options.guides || tile.originalBase) {
    page.drawRectangle({x:.15,y:.15,width:tile.w-.3,height:tile.h-.3,borderWidth:.3,borderColor:grayscale(.2)});
    for (const mm of [tile.base/2,tile.base/2+40,tile.base/2+80]) {
      const offset = mm*pointsPerMm;
      page.drawLine({start:{x:offset,y:0},end:{x:offset,y:tile.h},thickness:.35,dashArray:[2,3],color:grayscale(.35)});
    }
  }
  page.pushOperators(popGraphicsState());
}

function addCalibration(pdf,paper,font,stamp) {
  const page = pdf.addPage(PaperLayouts.sizes[paper]);
  const y = page.getHeight()-100;
  page.drawText('Printer calibration',{x:48,y:y+36,font,size:18});
  page.drawText('Print at 100%. Check both sides of the 100 mm square. Positive offsets move right and down.',{x:48,y,font,size:10});
  const side = 100*pointsPerMm;
  page.drawRectangle({x:48,y:y-side-26,width:side,height:side,borderWidth:.5,borderColor:PDFLib.grayscale(0)});
  for (let i=0;i<=100;i++) {
    const n = i*pointsPerMm, tick = i%10 ? 4 : 11;
    page.drawLine({start:{x:48+n,y:y-26},end:{x:48+n,y:y-26-tick},thickness:.45});
    page.drawLine({start:{x:48,y:y-26-n},end:{x:48+tick,y:y-26-n},thickness:.45});
  }
  page.drawText('Top left of square before offsets: 16.93 mm from left, 44.45 mm from top.',{x:48,y:y-side-54,font,size:10});
  drawPdfStamp(page,font,'Calibration',stamp);
}

function appendPaperwork(pdf, pages, paper, font, stamp, options) {
  const [width,height] = PaperLayouts.sizes[paper];
  const rows = makeKeyRows(pages);
  // Each force begins on a separate sheet. Never combine opponents' private keys.
  let page, y;
  function section(title, lines, share = false) {
    if (!share) page = undefined;
    if (page && y < Math.min(height-90, lines.length*15+65)) page = undefined;
    for (const [line,size=10] of lines) {
      const words = printable(line).split(/\s+/);
      let text = '';
      function flush() {
        if (!page || y < 48) {
          page=pdf.addPage([width,height]);
          drawPdfStamp(page,font,'Firelock Companion',stamp);
          drawFittedText(page,printable(title),{x:34,y:height-52,font,size:18,width:width-68});
          y=height-82;
        }
        drawFittedText(page,text || ' ',{x:34,y,font,size,width:width-68});
        y-=size+5;
      }
      for (const word of words) {
        if (text && font.widthOfTextAtSize(text+' '+word,size)>width-68) { flush(); text=''; }
        text += (text?' ':'')+word;
      }
      flush();
    }
  }
  for (const side of ['', 'blue', 'gray']) {
    const units = rows.filter(r => !r.tile.blind && (r.tile.force?.side || '') === side);
    if (!units.length) continue;
    const label = units[0].tile.force?.label || 'Main force';
    if (options.privateKey) {
      const pairs = units.filter(r => r.blindPosition);
      if (pairs.length) section('PRIVATE · '+label, [['ID / blind sheet and cutout / unit'],...pairs.map(r =>
        [r.id+'    '+r.blindPosition+'    '+r.tile.faction+' / '+r.tile.name])]);
    }
    const groups = new Map();
    for (const {tile} of units) {
      const entry = groups.get(tile.groupId) || [tile,0];
      entry[1]++;
      groups.set(tile.groupId,entry);
    }
    if (options.roster) {
      const cap = (options.caps || state.caps)[side || 'main'];
      const report = analyzeForce([...groups.values()],cap,options.exceptions);
      section('Army list · '+label, [[report.total+' / '+cap+' points · '+report.command+' TACOMs',13],
        ...Array.from(groups.values(),([t,n]) => [n+' × '+t.name+' · '+t.faction+' · '+priceLabel(t)]),
        ...report.notes.map(n => [n,9])]);
    }
    if (options.references) {
      const abilities=new Set([...groups.values()].flatMap(([tile])=>linkedRules(tile)));
      if(abilities.size) section('Field notes · '+label,[...abilities].map(name=>{
        const [page,body]=details.rules[name];
        return [ruleTitle(name)+' ('+ruleSource(page)+') - '+body];
      }));
      page = undefined;
      for (const [tile] of groups.values()) {
        const p = tile.profile;
        const lines = p ? [[p.role+' · '+p.source],[p.stats,11],...p.lines.map(s => [s,9])] :
          [['No verified profile. Refer to the scenario instructions.']];
        section('Unit references · '+label,[[tile.name,14],...lines,[' ',7]],true);
      }
    }
  }
  const mission=byPreset.get(options.instructions);
  if(mission) section(mission.title,missionLines(mission).map(line=>[line]));

}

function finishPages(pdf, options) {
  for (const page of pdf.getPages()) {
    if (options.dx || options.dy) page.translateContent(options.dx*pointsPerMm,-options.dy*pointsPerMm);
    if (options.registration) {
      for (const x of [11,page.getWidth()-11]) for (const y of [11,page.getHeight()-11]) {
        page.drawLine({start:{x:x-4,y},end:{x:x+4,y},thickness:.5});
        page.drawLine({start:{x,y:y-4},end:{x,y:y+4},thickness:.5});
      }
    }
  }
}
