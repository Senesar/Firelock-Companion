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
  if (!tile.blind || item.printId) {
    const strip = 4.7*pointsPerMm;
    page.drawRectangle({x:0.4,y:0.4,width:strip,height:tile.h-.8,color:options.ink === "gray" ? grayscale(.75) : PDFLib.rgb(.81,.72,.51)});
    const lines = tile.blind ? [item.printId] : [(item.printId?item.printId+' · ':'')+tabCaption(tile),printable(tile.faction + ' · ' + tile.category + ' · ' + (tile.baseWidth||40) + ' × ' + tile.base)];
    lines.forEach((text,i) => {
      const size = Math.min(tile.blind?9:i?4.6:5.6,(tile.h-5)/font.widthOfTextAtSize(text,1));
      page.drawText(text,{x:tile.blind?10:i?12:6.6,y:(tile.h-font.widthOfTextAtSize(text,size))/2,font,size,rotate:PDFLib.degrees(90)});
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
// Use seat names only so a shared screen never lists private units.
function printSideName(side) {
  return side==='blue'?'Blue':side==='gray'?'Gray':'Main force';
}

function appendPaperwork(pdf, rows, paper, font, stamp, options, includeKey = false) {
  const [width,height] = PaperLayouts.sizes[paper];
  // Each force begins on a separate sheet. Never combine opponents' private keys.
  const handouts = new Map();
  let page, y, heading, handout;
  function ensureSpace(title,needed) {
    if (!page || y < 36+needed) {
      page = pdf.addPage([width,height]);
      handouts.set(handout,(handouts.get(handout)||0)+1);
      drawPdfStamp(page,font,handout,stamp);
      heading = undefined;
      y = height-44;
    }
    if (heading !== title) {
      heading = title;
      drawFittedText(page,title,{x:34,y,font,size:15,width:width-68});
      page.drawLine({start:{x:34,y:y-6},end:{x:width-34,y:y-6},thickness:.6});
      y -= 24;
    }
  }

  // Wrap each column independently. Keep a row together and repeat headings
  // after every page break, including when a key shares a page with a roster.
  function table(title,headers,offsets,records,summary) {
    const widths=offsets.map((left,i)=>(offsets[i+1] ?? width-68)-left-6);
    function cells(values,size) {
      values.forEach((value,i)=>drawFittedText(page,value,{x:34+offsets[i],y,width:widths[i],font,size}));
    }
    let tablePage;
    for(const record of records) {
      const columns=record.map((value,i)=>{
        const lines=[''];
        for(const word of printable(value).split(/\s+/)) {
          const last=lines.length-1;
          const next=lines[last] ? lines[last]+' '+word : word;
          if(lines[last] && font.widthOfTextAtSize(next,10)>widths[i]) lines.push(word);
          else lines[last]=next;
        }
        return lines;
      });
      const count=Math.max(...columns.map(col=>col.length));
      const depth=count*12+2;
      const headerDepth=16+(summary?17:0);
      const needsHeader=!page || page!==tablePage;
      ensureSpace(title,depth+(needsHeader?headerDepth+24:0));
      if(page!==tablePage) {
        tablePage=page;
        if(summary) {
          drawFittedText(page,summary,{x:34,y,width:width-68,font,size:12});
          y-=17;
        }
        cells(headers,9);
        page.drawLine({start:{x:34,y:y-4},end:{x:width-34,y:y-4},thickness:.6});
        y-=16;
      }
      for(let i=0;i<count;i++) {
        cells(columns.map(col=>col[i]||''),10);
        y-=12;
      }
      y-=2;
    }
    y-=9;
  }

  function wrapLines(lines, available) {
    const wrapped = [];
    for (const [line,size=10] of lines) {
      let text = '';
      for (const word of printable(line).trim().split(/\s+/)) {
        if (text && font.widthOfTextAtSize(text+' '+word,size)>available) {
          wrapped.push([text,size]);
          text = '';
        }
        text += (text?' ':'')+word;
      }
      wrapped.push([text,size]);
    }
    return wrapped;
  }

  function section(title, lines, keepTogether = false) {
    const wrapped = wrapLines(lines,width-68);
    if (!wrapped.length) return;
    // Measure actual wrapped lines before moving a complete profile to the next sheet.
    const depth = wrapped.reduce((sum,[,size])=>sum+size+4,0);
    const reserve = keepTogether && depth <= height-110 ? depth : Math.min(depth,48);
    if (!page || y < 36 + reserve + (heading === title ? 0 : 30)) page = undefined;
    for (const [text,size] of wrapped) {
      ensureSpace(title,size);
      drawFittedText(page,text || ' ',{x:34,y,font,size,width:width-68});
      y -= size+4;
    }
    y -= 9;
  }
  // Profiles end the private handout. Fill down each column in roster order.
  function references(title,blocks) {
    function plan(columns) {
      const available=(width-68-16*(columns-1))/columns;
      let top=page ? y-24 : 0, cursor=top, column=0, sheets=0;
      const placements=[];
      for(const block of blocks) {
        const lines=wrapLines(block,available);
        const depth=lines.reduce((sum,[,size])=>sum+size+4,0);
        if(depth>height-110 || lines.some(([s,size])=>font.widthOfTextAtSize(s,size)>available)) return;
        if(cursor<36+depth && column+1<columns && top>=36+depth) {
          column++;
          cursor=top;
        }
        if(cursor<36+depth) {
          sheets++;
          column=0;
          cursor=top=height-68;
        }
        placements.push({lines,sheets,x:34+column*(available+16),cursor});
        cursor-=depth+9;
      }
      return {placements,sheets,available};
    }
    const wide=plan(1);
    const narrow=wide && blocks.length>1 && plan(2);
    if(!wide) {
      for(const block of blocks) section(title,block,true);
      return;
    }
    const layout=narrow && narrow.sheets<wide.sheets ? narrow : wide;
    let sheet=0;
    for(const placement of layout.placements) {
      if(placement.sheets!==sheet) page=undefined;
      sheet=placement.sheets;
      if(!page || heading!==title) ensureSpace(title,0);
      y=placement.cursor;
      for(const [text,size] of placement.lines) {
        drawFittedText(page,text || ' ',{x:placement.x,y,font,size,width:layout.available});
        y-=size+4;
      }
    }
  }

  for (const side of ['', 'blue', 'gray']) {
    page = undefined;
    handout = 'Private army pages · '+printSideName(side);
    const pieces = rows.filter(r => (r.tile.force?.side || '') === side);
    const units = pieces.filter(r => !r.tile.blind);
    if (!pieces.length) continue;
    const label = (units[0] || pieces[0]).tile.force?.label || 'Main force';
    if (includeKey) {
      table('Unit key · '+label,['ID','Unit','Faction','Base mm','Stand','Blind'],
        [0,48,width-325,width-226,width-166,width-113],
        pieces.map(r=>[r.id,r.tile.name,r.tile.faction,(r.tile.baseWidth||40)+' × '+r.tile.base,
          r.position,r.blindPosition||'–']));
    } else if (options.privateKey) {
      const pairs = units.filter(r => r.blindPosition);
      if (pairs.length) table('PRIVATE · '+label,
        ['ID','Blind sheet / cutout','Unit','Faction'],[0,52,157,388],
        pairs.map(r=>[r.id,r.blindPosition,r.tile.name,r.tile.faction]));
    }
    if (!units.length) continue;
    const groups = new Map();
    for (const {tile} of units) {
      const entry = groups.get(tile.groupId) || [tile,0];
      entry[1]++;
      groups.set(tile.groupId,entry);
    }
    if (options.roster) {
      const cap = (options.caps || state.caps)[side || 'main'];
      const report = analyzeForce([...groups.values()],cap,options.exceptions);
      const title='Army list · '+label;
      table(title,['Qty','Unit','Faction','Cost'],[0,36,251,375],
        Array.from(groups.values(),([t,n])=>[String(n),t.name,t.faction,priceLabel(t)]),
        report.total+' / '+cap+' points · '+report.command+' TACOMs');
      const notes=[...report.notes,...report.suggestions];
      if(notes.length) section(title,notes.map(n=>[n,9]));
    }
    if (options.references) {
      const abilities=new Set([...groups.values()].flatMap(([tile])=>linkedRules(tile)));
      // These explanations are for interactive help. The profile already
      // prints the weapon and its radii. Keep field-note pagination stable.
      for (const name of abilities) {
        if(name==='Chemical Weapon'||name==='Nuclear') continue;
        const [page,body]=details.rules[name];
        section('Field notes · '+label,[[ruleTitle(name)+' ('+ruleSource(page)+')',12],[body,10]],true);
      }
      const blocks = Array.from(groups.values(),([tile])=>{
        const p = tile.profile;
        const lines = p ? [[p.role+' · '+p.source],[p.stats,11],...p.lines.map(s => [s,9])] :
          [['No verified profile. Refer to the scenario instructions.']];
        return [[tile.name,14],...lines];
      });
      references('Unit references · '+label,blocks);
    }
  }
  page = undefined; // Mission instructions are a public handout.
  handout = 'Public mission instructions';
  const mission=byPreset.get(options.instructions);
  if(mission) section(mission.title,missionLines(mission).map(line=>[line]));
  return handouts;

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
