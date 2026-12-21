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

// Flow each force independently. Keep headings with their first rows, and
// reserve the footer even on a continuation page. All dimensions are points.
function appendPaperwork(pdf,rows,paper,font,bold,stamp,options,includeKey) {
  const [width,height]=PaperLayouts.sizes[paper];
  const left=30, usable=width-2*left, bottom=40, top=height-58;
  let page,y,title,number;
  function begin(name) {
    title=name;
    number=0;
    page=null;
  }
  function line(value,x,w,size,face=font) {
    drawFittedText(page,value,{x,y,width:w,font:face,size});
  }
  function openPage() {
    page=pdf.addPage([width,height]);
    drawPdfStamp(page,font,'Firelock Companion · '+(++number),stamp);
    y=height-36;
    line(title,left,usable,15,bold);
    y=top;
  }
  function wrap(value,size,face) {
    const result=[];
    let current='';
    for(const word of printable(value).trim().split(/\s+/)) {
      if(current&&face.widthOfTextAtSize(current+' '+word,size)>usable) {
        result.push(current);
        current='';
      }
      current+=(current?' ':'')+word;
    }
    result.push(current);
    return result;
  }
  function heading(name) {
    page.drawRectangle({x:left,y:y-4,width:usable,height:16,color:PDFLib.grayscale(.91)});
    line(name,left+5,usable-10,10,bold);
    y-=20;
  }
  // Measure actual wrapped lines. A long list can use the space remaining
  // on this sheet without pushing the whole section to the next one.
  function block(section,entries) {
    const lines=entries.flatMap(([text,size=10,face=font])=>
      wrap(text,size,face).map(value=>({value,size,face})));
    if(!lines.length) return;
    const depth=lines.reduce((n,l)=>n+l.size+3,0);
    const start=section!==currentSection;
    if(!page||y-bottom<Math.min(depth,44)+(start?20:0)) {
      openPage();
      heading(section);
    } else if(start) heading(section);
    currentSection=section;
    for(const item of lines) {
      if(y<bottom) {
        openPage();
        heading(section+' · continued');
      }
      line(item.value,left,usable,item.size,item.face);
      y-=item.size+3;
    }
    y-=5;
  }
  let currentSection;
  function keyTable(list) {
    // Fixed columns preserve alignment across long names and two-digit pages.
    const columns=[0,48,usable-265,usable-166,usable-106,usable-53,usable];
    function cells(values,header=false) {
      values.forEach((value,i)=>line(value,left+columns[i]+3,columns[i+1]-6,
        header?9:10,header||i===0?bold:font));
      y-=15;
    }
    for(const [i,row] of list.entries()) {
      if(!i||y<bottom) {
        openPage();
        line('Unit key   /   Stand and blind show sheet / cutout. Count from the top left, row by row.',left,usable,10,bold);
        y-=18;
        page.drawRectangle({x:left,y:y-4,width:usable,height:15,color:PDFLib.grayscale(.87)});
        cells(['ID','Unit','Faction','Base mm','Stand','Blind'],true);
      }
      if(i%2) page.drawRectangle({x:left,y:y-4,width:usable,height:15,color:PDFLib.grayscale(.96)});
      const t=row.tile;
      cells([row.id,t.name,t.faction,(t.baseWidth||40)+' × '+t.base,row.position,row.blindPosition||'–']);
    }
    y-=8;
  }
  for(const side of ['', 'blue','gray']) {
    const pieces=rows.filter(r=>(r.tile.force?.side||'')===side);
    if(!pieces.length) continue;
    begin('PRIVATE · '+(pieces[0].tile.force?.label||'Main force'));
    currentSection='';
    const units=pieces.filter(r=>!r.tile.blind);
    if(includeKey) keyTable(pieces);
    else if(options.privateKey) keyTable(units.filter(r=>r.blindPosition));
    if(!units.length) continue;
    const groups=new Map();
    for(const {tile} of units) {
      const entry=groups.get(tile.groupId)||[tile,0];
      entry[1]++;
      groups.set(tile.groupId,entry);
    }
    const entries=[...groups.values()].sort(([a],[b])=>compareCategory(a,b));
    if(options.roster) {
      const cap=(options.caps||state.caps)[side||'main'];
      const report=analyzeForce(entries,cap,options.exceptions);
      block('Army roster',[[report.total+' / '+cap+' points   ·   '+report.command+' TACOMs',11,bold]]);
      for(const [tile,count] of entries)
        block('Army roster',[[count+' × '+tile.name+' · '+tile.faction+' · '+priceLabel(tile)]]);
      for(const note of report.notes) block('Composition notes',[[note,9]]);
    }
    if(options.references) {
      for(const [tile] of entries) {
        const p=tile.profile;
        const lines=p?[[p.role+' · '+p.source,9],[p.stats,10,bold],...p.lines.map(s=>[s,9])]:
          [['No verified profile. Refer to the scenario instructions.']];
        block('Unit references',[[tile.name,12,bold],...lines]);
      }
      const rules=new Set(entries.flatMap(([tile])=>linkedRules(tile)));
      for(const name of [...rules].sort()) {
        const [source,body]=details.rules[name];
        block('Field notes',[[ruleTitle(name)+' · '+ruleSource(source),10,bold],[body]]);
      }
    }
  }
  const mission=byPreset.get(options.instructions);
  if(mission) {
    begin(mission.title);
    currentSection='';
    for(const line of missionLines(mission)) block('Scenario briefing',[[line,11]]);
  }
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
