// Report physical clearance after the same positive-right, positive-down
// translation used by the PDF and cutter paths. This is not driver calibration.
function reviewSheets(pages,options,issues) {
  const notes=issues||new Set();
  let clearance=Infinity,overlaps=0,wrongSize=0;
  const dimensions=new Map();
  for(const page of pages) for(const slot of page.slots) {
    const {tile,w,h,rotated}=slot;
    const x=slot.x+options.dx*pointsPerMm,y=slot.y+options.dy*pointsPerMm;
    clearance=Math.min(clearance,x,y,page.width-x-w,page.height-y-h);
    if(!PaperLayouts.canPlace(page,slot,slot)) overlaps++;
    const width=tile.baseWidth||40;
    const size=width+' × '+tile.base+' mm';
    dimensions.set(size,(dimensions.get(size)||0)+1);
    if(Math.abs((rotated?h:w)/pointsPerMm-80-tile.base)>.01||
       Math.abs((rotated?w:h)/pointsPerMm-width)>.01) wrongSize++;
    const warning=footprintWarning(tile);
    if(warning) notes.add(warning);
  }
  if(overlaps) notes.add(overlaps+' pieces overlap or exceed the layout margin.');
  if(wrongSize) notes.add(wrongSize+' pieces differ from their intended folded size.');
  if(clearance<0) notes.add('Printer offsets move artwork beyond the paper.');
  else if(clearance<3*pointsPerMm) notes.add('Less than 3 mm clearance. Check your printer margins.');
  return [...Array.from(dimensions,([size,n])=>n+' × '+size+' including blinds'),
    ...(pages.length?['Closest cut to paper edge · '+(clearance/pointsPerMm).toFixed(2)+' mm']:[]),...(issues?[]:notes)];
}

// Use the exporter's actual pairing, including side and footprint, without
// showing any secret unit-to-blind mapping on a shared tablet.
function reviewBlindPairs(rows,privateKey,fullKey=false) {
  let paired=0,unpaired=0,spare=0;
  for(const row of rows) {
    if(row.tile.blind==='faction') spare++;
    else if(!row.tile.blind) {
      if(row.blindPosition) paired++;
      else unpaired++;
    }
  }
  const lines=['Blind pairs · '+paired+' matched · '+unpaired+(unpaired===1?' unit':' units')+' without a blind · '+spare+' spare faction '+(spare===1?'blind.':'blinds.')];
  if(privateKey&&!paired&&!fullKey) lines.push('No private blind key will print. Add matching faction blinds first.');
  if(paired&&!privateKey) lines.push('Select Private blind key for the sheet and cutout numbers of paired blinds.');
  return lines;
}

// Measure the same wrapped text and section breaks as the exporter, without
// loading artwork or creating PDF objects on the player's device.
function packetPagePlan(pages,options,paper,includeKey,tokens,kill,reprint=false,rows=reprint?[]:makeKeyRows(pages)) {
  const ranges=[];
  let total=0;
  function add(label,count) {
    if(!count) return;
    const start=total+1;
    total+=count;
    ranges.push((count===1?'p. '+start:'pp. '+start+'–'+total)+' · '+label);
  }
  const compactKey = compactUnitKey(includeKey,options);
  add('Standees',pages.length);
  if(!reprint) {
    if(includeKey||options.roster||options.references||options.instructions||(options.privateKey&&!includeKey)) {
      const page={getWidth:()=>PaperLayouts.sizes[paper][0],drawLine(){},drawText(){},drawRectangle(){}};
      const counter={addPage(){return page;}};
      const font=PDFLib.StandardFontEmbedder.for(PDFLib.StandardFonts.Helvetica);
      const handouts=appendPaperwork(counter,rows,paper,font,'',{...options,privateKey:options.privateKey&&!includeKey},compactKey);
      for(const [label,count] of handouts) add(label,count);
    }
    if(includeKey && pages.length) {
      if(!compactKey) {
        for(const [side,group] of unitKeySections(rows)) {
          const owner=side==='Unassigned pieces'?side:printSideName(side);
          add('Private unit key (Letter) · '+owner,Math.ceil(group.length/unitKeyRowsPerPage));
        }
      }
      if(rows.length) add('Avery 5160 ID labels (Letter)',Math.ceil((rows.length+3*(options.start-1))/idPairsPerPage));
    }
    if(tokens?.tiles.length) {
      const {tiles,first,stock}=tokens;
      if(stock.shape) add('Token labels · '+(stock.name||'Custom stock'),Math.ceil((tiles.length+first-1)/labelPositions(stock).length));
      else add('Tokens on plain paper',tokenLayouts(tokens).length);
    }
    if(kill) add('Kill table',1);
  }
  return {total,ranges};
}

// A private, on-demand review of the full job. Do not expose names on Home
// or count a replacement sheet as a complete game.
function gameNightChecklist(rows,options,tokens) {
  const lines=['Game night check'];
  const forces=new Map();
  for(const [key,n] of state.roster) {
    const {tile,side}=rosterEntry(key);
    if(!forces.has(side)) forces.set(side,[]);
    forces.get(side).push([tile,n]);
  }
  for(const [side,entries] of forces) {
    const cap=state.caps[side||'main'];
    const report=analyzeForce(entries,cap,state.exceptions);
    lines.push((sideTitles[side]||'Army')+' · '+report.total+'/'+cap+' pts'+
      (report.total>cap?' · over limit':'')+(report.corrections.length?' · review army checks':''));
  }
  const inventory=inventoryReview(state.roster,collection.owned);
  let done=0,needed=0,short=0,unknown=0;
  for(const row of inventory) {
    needed+=row.count;
    if(packed.has(row.key)) done+=row.count;
    short+=row.short;
    if(row.unknown) unknown++;
  }
  lines.push('Packing · '+done+'/'+needed+' tracked pieces packed'+(short?' · '+short+' short':'')+
    (unknown?' · '+unknown+' groups with unknown stock':''));
  const units=rows.filter(row=>!row.tile.blind);
  lines.push('Pieces · '+units.length+' units · '+units.filter(row=>row.blindPosition).length+' paired blinds');
  let missing=0;
  for(const [id,n] of suggestions) missing+=Math.max(0,n-(tokens?tokenQuantity(id):0));
  lines.push('Markers · '+(tokens?.tiles.length||0)+' included'+(missing?' · '+missing+' suggested markers missing':' · check supplies'));
  const preset=byPreset.get(state.loadedPreset);
  if(preset) {
    const changed=['blue','gray'].filter(side=>{
      const expected=Object.entries(preset[side].units);
      return expected.length!==forces.get(side)?.length ||
        expected.some(([id,n])=>state.roster.get(rosterKey(id,side))!==n);
    });
    lines.push('Scenario · '+(options.instructions?'briefing included':'bring briefing separately')+
      (changed.length?' · check '+changed.map(side=>sideTitles[side]).join(' and ')+' against scenario':' · both forces match'));
    lines.push('Table · '+(preset.custom?.board|| (missionGuides[preset.id]?.[0] ? missionGuides[preset.id][0]+' inches':'confirm size and terrain')));
  } else lines.push('Open game · agree on terrain, deployment and victory conditions.');
  lines.push('Save the prepared game before repacking. Bring dice and a ruler.');
  return lines;
}

// The report is a snapshot. Clear it without rebuilding the mounted sheets,
// changing the download scope or discarding manual placement history.
function invalidatePrintReview() {
  control('print-review').textContent='';
}

function reviewPrintJob() {
  const status=control('print-review');
  try {
    const issues=new Set();
    const options=workshopOptions(),pages=selectedSheets(),lines=reviewSheets(pages,options,issues);
    const reprint=Boolean(control('reprint').value);
    const tokens=!reprint&&state.includeTokens&&!control('export-tokens').disabled?readTokenSettings():undefined;
    const rows=reprint?[]:makeKeyRows(pages);
    const plan=packetPagePlan(pages,options,state.paper,state.includeKey,tokens,state.includeKill,reprint,rows);
    if(!plan.total) {status.textContent='No sheets to check. Add units in Armies or select tokens.';return;}
    const header=['PDF · '+plan.total+(plan.total===1?' page':' pages')+' · '+state.paper.toUpperCase()+' · print at 100%'];
    if(reprint) header.push('Reprint only · '+reprintDescription()+' · no keys, markers or briefing.');
    if(plan.ranges.some(range=>range.includes('Private'))) header.push('Keep private pages separate by side.');
    if(tokens?.tiles.length&&!tokens.stock.shape) header.push('Token paper · '+tokens.paper.toUpperCase());
    if(!reprint) {
      if(pages.length) header.push(...gameNightChecklist(rows,options,tokens));
      for(const note of componentIssues) issues.add(note);
      const unpaired=rows.filter(r=>!r.tile.blind&&!r.blindPosition).length;
      if(unpaired) issues.add(unpaired+' without matching blinds. If needed, enable Add matching blinds before arranging sheets.');
      if(!tokens&&suggestions.size) issues.add('Suggested markers are excluded. Check Add selected token sheets and marker quantities.');
      if(pages.length)
        lines.push(...reviewBlindPairs(rows,options.privateKey||state.includeKey,state.includeKey));
      if(state.includeKey&&pages.length) {
        const count=rows.length;
        lines.push('Avery 5160 · Letter · start '+options.start+' · '+Math.ceil(count/3)+' labels used.');
      }
      if(tokens) {
        const {tiles,stock,first}=tokens;
        if(tiles.length&&stock.shape) {
          lines.push('Token labels · '+stock.paper.toUpperCase()+' · start '+first+' · '+tiles.length+' positions.');
          if(tiles.some(tile=>tile.base)) lines.push('Wrecks or emplacements scale to the labels. Choose plain paper for full size.');
        }
      }
      if(pages.length>1&&!checked('condensed')) {
        const pieces=pages.flatMap(page=>page.slots.map(slot=>slot.tile));
        // An optional estimate must never move a placed piece or delay a large export.
        if(pieces.length<=150) {
          const saved=pages.length-PaperLayouts.arrange(pieces,state.paper,state.orientation,true).length;
          if(saved>0) lines.push('Condensed saves '+saved+' standee sheet'+(saved===1?'':'s')+'. Repacking changes positions and may rotate pieces.');
        }
      }
    }
    header.push(issues.size?'Review before printing · '+issues.size:'No issues flagged by sheet checks.');
    status.textContent=[...header,...issues,...plan.ranges,...lines].join('\n');
  } catch(error) {status.textContent=error.message;}
}

// Use the production stock coordinates, including partial first sheets.
// Print onto plain paper and hold the proof against unused stock.
async function labelProof(stock,first,options) {
  const pdf=await PDFLib.PDFDocument.create();
  const page=pdf.addPage(PaperLayouts.sizes[stock.paper]);
  const font=await pdf.embedFont(PDFLib.StandardFonts.Helvetica);
  const positions=labelPositions(stock);
  if(!Number.isInteger(first)||first<1||first>positions.length) throw Error('Choose a valid first label.');
  for(const [i,{x,y,w,h,shape}] of positions.entries()) {
    if(i<first-1) continue;
    const cx=x+w/2,cy=y+h/2;
    const border={borderColor:PDFLib.grayscale(.35),borderWidth:.4};
    if(shape==='circle') page.drawCircle({x:cx,y:cy,size:Math.min(w,h)/2,...border});
    else page.drawRectangle({x,y,width:w,height:h,...border});
    const number=String(i+1);
    const size=Math.min(10,h/3,w/(number.length+1));
    page.drawText(number,{x:cx-font.widthOfTextAtSize(number,size)/2,y:cy-size/3,size,font});
  }
  finishPages(pdf,{...options,registration:false});
  return pdf.save();
}

async function downloadProof(ids) {
  const status=control('print-review');
  try {
    const options=workshopOptions();
    const {stock,first}=ids?{stock:tokenStock['5160'],first:options.start}:readTokenSettings();
    if(!stock.shape) throw Error('Choose a label stock under Tokens first.');
    const bytes=await labelProof(stock,first,options);
    const link=element('a');
    link.href=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
    link.download='Firelock-Label-Proof-'+(ids?'5160':control('token-stock').value)+'-'+Date.now()+'.pdf';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    status.textContent='Print at 100% on plain '+stock.paper.toUpperCase()+' paper. Compare with the label sheet against a light.';
  } catch(error) {status.textContent=error.message;}
}

function mapOutputReview(m,format,side,attached=false) {
  const {w,h}=mapSize(m);
  const size=n=>Number(n.toFixed(3));
  if(format==='Project') return 'Private project · includes all layers. Reattach local images after opening.';
  const count=m.items.reduce((n,item)=>n+Number(visibleTerrain(item,side)),0);
  const lines=[side+' · '+count+' visible terrain pieces'];
  if(m.scenario&&format!=='Legend') {
    lines.push(attached?'Booklet image included':'No booklet image');
    if(!publishedSize(m)) lines.push('Custom table size · recheck deployment distances');
  }
  if(format==='Letter'||format==='A4') {
    const plan=tilePlan(m,format);
    lines.push(plan.cols+' columns × '+plan.rows+' rows · '+plan.cols*plan.rows+' sheets · '+(plan.pw>plan.ph?'landscape':'portrait'));
  }
  if(format==='PNG') {
    const [width,height]=mapPixels(m);
    lines.push(width+' × '+height+' pixels · playable area only');
  } else if(format!=='Legend') lines.push(size(w)+' × '+size(h)+' in including margins and reserves');
  if(side!=='Public') lines.push('Includes private terrain for this side.');
  return lines.join(' · ');
}
