// A drop can move several pieces and remove a whole sheet. Store geometry
// and order together, sharing tile data so artwork changes apply to every step.
const placementPast=[], placementFuture=[];
function placementSnapshot(index) {
  return {index,pages:state.pages.map(page=>({...page,slots:page.slots.map(slot=>({...slot}))}))};
}
function placementControls() {
  control('placement-undo').disabled=!placementPast.length;
  control('placement-redo').disabled=!placementFuture.length;
}
function rememberPlacement(source) {
  clearQuantityEdit();
  cancelTapMove();
  placementPast.push(placementSnapshot(state.pages.indexOf(source)));
  if(placementPast.length>20) placementPast.shift();
  placementFuture.length=0;
  placementControls();
}
function placementFeedback(text) {
  control('placement-status').textContent=text;
}
function restorePlacement(redo) {
  const from=redo?placementFuture:placementPast;
  if(!from.length) return;
  const action=control(redo?'placement-redo':'placement-undo');
  const focused=document.activeElement===action;
  cancelTapMove();
  const saved=from.pop();
  (redo?placementPast:placementFuture).push(placementSnapshot(state.sheetPage));
  state.pages=saved.pages;
  state.sheetPage=saved.index;
  control('print-review').textContent='';
  refreshReprints();
  renderSheet();
  placementFeedback((redo?'Move redone':'Move undone')+' · Sheet '+(state.sheetPage+1)+'.');
  if(focused&&action.disabled) control(redo?'placement-undo':'placement-redo').focus({preventScroll:true});
}

// Store placement in PDF points. Convert to CSS percentages only for display.
function positionOnSheet(button, page, x, y, width, height) {
  button.style.left = `${x / page.width * 100}%`;
  button.style.top = `${y / page.height * 100}%`;
  button.style.width = `${width / page.width * 100}%`;
  button.style.height = `${height / page.height * 100}%`;
}

// Drag uses the original grab point. A tap on blank paper centers the
// standee on the finger. Both modes use the same margins and edge snapping.
function placementPoint(e,rect,dest,item,dx,dy) {
  function snap(axis, size, raw, limit) {
    const edges = [PaperLayouts.margin,limit-size];
    for (const other of dest.slots) {
      if (other===item) continue;
      const low=other[axis], high=low+other[axis==='x'?'w':'h'];
      edges.push(low,high,low-size,high-size);
    }
    const nearest = edges.reduce((a,b)=>Math.abs(b-raw)<Math.abs(a-raw)?b:a);
    return Math.min(limit-size,Math.max(PaperLayouts.margin,Math.abs(nearest-raw)<10*dest.width/rect.width?nearest:raw));
  }
  return {inside:e.clientX>=rect.left && e.clientX<=rect.right && e.clientY>=rect.top && e.clientY<=rect.bottom,
    x:snap('x',item.w,(e.clientX-rect.left-dx)*dest.width/rect.width,dest.width-PaperLayouts.margin),
    y:snap('y',item.h,(e.clientY-rect.top-dy)*dest.height/rect.height,dest.height - PaperLayouts.bottomMargin)};
}

let tapSelection=null;
function cancelTapMove() {
  if(tapSelection) control('paper-preview').querySelector('.placed[aria-pressed="true"]')?.setAttribute('aria-pressed','false');
  tapSelection=null;
  control('tap-tools').hidden=true;
  placementFeedback('');
}
function placeSelection(point) {
  if(!tapSelection) return;
  const {item,source}=tapSelection;
  const dest=state.pages[state.sheetPage];
  if(!dest||!state.pages.includes(source)||!source.slots.includes(item)) return cancelTapMove();
  moveStandee(item,source,dest,point);
  renderSheet();
  control('paper-preview').querySelectorAll('.placed')[dest.slots.indexOf(item)].focus({preventScroll:true});
}
function initializeTapPlacement() {
  const mode=control('tap-move');
  mode.onchange=()=>{
    cancelTapMove();
    renderSheet();
    placementFeedback(mode.checked?'Select a standee, then tap its destination.':'Drag to move standees.');
  };
  control('tap-place').onclick=()=>placeSelection(null);
  control('tap-cancel').onclick=()=>{
    cancelTapMove();
    renderSheet();
    mode.focus({preventScroll:true});
  };
  const preview=control('paper-preview');
  preview.onclick=event=>{
    if(!tapSelection||event.target.closest('.placed')) return;
    const rect=preview.getBoundingClientRect(), dest=state.pages[state.sheetPage];
    const {item}=tapSelection;
    const point=placementPoint(event,rect,dest,item,item.w*rect.width/dest.width/2,item.h*rect.height/dest.height/2);
    if(point.inside) placeSelection(point);
  };
}

function makePlacedStandee(item, page, preview) {
  const button = element('button', 'placed');
  button.type = 'button';
  button.title = item.tile.blind ? item.tile.name : tabCaption(item.tile);
  const name=item.tile.name+' #'+(item.tile.ordinal+1);
  button.setAttribute('aria-label','Move '+name+(item.printId?' · '+item.printId:''));
  button.setAttribute('aria-describedby','placement-help');
  button.setAttribute('aria-keyshortcuts','Shift+PageUp Shift+PageDown');
  let art = item.tile.proxy ? element('div', 'proxy-art', item.tile.proxy) : element('img');
  if (!item.tile.proxy) {
    art.alt = '';
    art.draggable = false;
    art.src = artworkSource(item.tile);
    if(item.tile.originalBase) art=previewStrips(item.tile,art.src);
  }
  if (item.rotated) {
    art.classList.add('rotated');
    art.style.width = `${item.tile.w / item.tile.h * 100}%`;
    art.style.height = `${item.tile.h / item.tile.w * 100}%`;
  }
  button.append(art);
  if (!item.tile.blind || item.printId) {
    const caption=item.tile.blind?item.printId:[item.printId,tabCaption(item.tile)].filter(Boolean).join(' · ');
    button.title=caption;
    const strip = element('span','preview-tab',caption);
    strip.style.setProperty('--strip', (4.7/(80+item.tile.base)*100)+'%');
    if (item.rotated) strip.classList.add('horizontal');
    button.append(strip);
  }
  positionOnSheet(button, page, item.x, item.y, item.w, item.h);

  function move(x, y, commit) {
    const next = { ...item, x, y };
    const valid = PaperLayouts.canPlace(page, item, next);
    button.classList.toggle('invalid', !valid && !commit);
    if (valid && commit) {
      rememberPlacement(page);
      Object.assign(item, next);
      control('print-review').textContent='';
    }
    positionOnSheet(button, page, commit ? item.x : x, commit ? item.y : y, item.w, item.h);
    if (commit) placementFeedback(valid ? name+' · '+(item.x/pointsPerMm).toFixed(1)+' mm from left, '+(item.y/pointsPerMm).toFixed(1)+' mm from top.' : 'Keep standees within the margins and clear of other pieces.');
  }

  if(control('tap-move').checked) {
    button.setAttribute('aria-pressed',String(tapSelection?.item===item));
    button.onclick=()=>{
      if(tapSelection&&tapSelection.item!==item) {
        const x=Math.min(item.x,page.width-PaperLayouts.margin-tapSelection.item.w);
        const y=Math.min(item.y,page.height-PaperLayouts.bottomMargin-tapSelection.item.h);
        return placeSelection({x,y});
      }
      if(tapSelection) cancelTapMove();
      else {
        tapSelection={item,source:page};
        placementFeedback(name+' selected on sheet '+(state.sheetPage+1)+'. Tap a destination or choose another sheet.');
      }
      renderSheet();
      preview.querySelectorAll('.placed')[page.slots.indexOf(item)].focus({preventScroll:true});
    };
  }
  button.addEventListener('pointerdown', event => {
    if(control('tap-move').checked) return;
    if (!event.isPrimary || event.button !== 0 || preview.hasPointerCapture(event.pointerId)) return;
    event.preventDefault();
    const origin = state.sheetPage;
    const initial = button.getBoundingClientRect();
    const dx = event.clientX - initial.left, dy = event.clientY - initial.top;
    const ghost = button.cloneNode(true);
    ghost.classList.add('moving');
    Object.assign(ghost.style, {position:'fixed',pointerEvents:'none',opacity:'.82',zIndex:200,
      width:initial.width+'px',height:initial.height+'px'});
    document.body.append(ghost);
    preview.setPointerCapture(event.pointerId);
    const controller = new AbortController();
    const options = {signal:controller.signal};
    let timer, hovering, targetPage, moved = false;
    function track(e) {
      if (e.pointerId !== event.pointerId) return;
      moved ||= Math.hypot(e.clientX-event.clientX,e.clientY-event.clientY)>3;
      const target = document.elementFromPoint(e.clientX,e.clientY)?.closest('#sheet-prev,#sheet-next,[data-sheet]');
      if (target !== hovering) {
        clearTimeout(timer);
        hovering = target;
        // Resolve navigation once. Releasing after the hover delay must
        // not advance a second page.
        targetPage = target && !target.disabled ? destination(target) : undefined;
        if (targetPage !== undefined) timer = setTimeout(() => {
          state.sheetPage = targetPage;
          renderSheet();
        }, 450);
      }
      const pos = coordinates(e);
      const rect = preview.getBoundingClientRect();
      ghost.style.left = (pos.inside ? rect.left+pos.x*rect.width/page.width : e.clientX-dx)+'px';
      ghost.style.top = (pos.inside ? rect.top+pos.y*rect.height/page.height : e.clientY-dy)+'px';
    }
    function destination(target) {
      return Number(target.dataset.sheet ?? Math.max(0, Math.min(state.pages.length-1,
        state.sheetPage + (target.id==='sheet-next'?1:-1))));
    }
    function coordinates(e) {
      const rect = preview.getBoundingClientRect();
      const dest = state.pages[state.sheetPage];
      return placementPoint(e,rect,dest,item,dx,dy);
    }
    function finish(e) {
      if (e.pointerId!==event.pointerId) return;
      clearTimeout(timer);
      controller.abort();
      ghost.remove();
      // A second touch may have restored a different layout during a drag.
      if(!state.pages.includes(page)||!page.slots.includes(item)) return;
      const pos=coordinates(e);
      if (moved && e.type==='pointerup' && (pos.inside || targetPage !== undefined)) {
        if (targetPage !== undefined) state.sheetPage = targetPage;
        moveStandee(item,page,state.pages[state.sheetPage],pos.inside?pos:null);
      } else state.sheetPage=origin;
      renderSheet();
    }
    preview.addEventListener('pointermove',track,options);
    for (const type of ['pointerup','pointercancel','lostpointercapture']) preview.addEventListener(type,finish,options);
    track(event);
  });
  button.addEventListener('keydown', event => {
    if(event.ctrlKey||event.altKey||event.metaKey) return;
    if(event.shiftKey&&(event.key==='PageUp'||event.key==='PageDown')) {
      event.preventDefault();
      if(event.repeat) return;
      const index=state.pages.indexOf(page);
      const dest=state.pages[index+(event.key==='PageDown'?1:-1)];
      if(!dest) {
        placementFeedback('No adjacent sheet in that direction.');
        return;
      }
      // Dropping on a page may remove the source sheet or displace pieces.
      // Locate the same slot after renumbering, even with identical copies.
      const displaced=moveStandee(item,page,dest,null);
      renderSheet();
      preview.querySelectorAll('.placed')[dest.slots.indexOf(item)].focus();
      placementFeedback(name+' moved to sheet '+(state.sheetPage+1)+'.'+
        (displaced?' Repositioned '+displaced+' other pieces.':''));
      return;
    }
    const steps = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (!Object.hasOwn(steps, event.key)) return;
    event.preventDefault();
    const [dx, dy] = steps[event.key];
    const stride = event.shiftKey ? 8 : 2;
    move(item.x + dx * stride, item.y + dy * stride, true);
  });
  return button;
}

function renderSheet() {
  placementControls();
  const targets=control('targets');
  targets.replaceChildren(...(state.pages.length>1?state.pages.map((_,index)=>{
    const b=element('button','button small filter',String(index+1));
    b.dataset.sheet=index;
    b.tabIndex=index===state.sheetPage?0:-1;
    b.onkeydown=event=>{
      if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey) return;
      const last=state.pages.length-1;
      const destination={ArrowLeft:index-1,ArrowUp:index-1,ArrowRight:index+1,
        ArrowDown:index+1,Home:0,End:last}[event.key];
      if(destination===undefined) return;
      event.preventDefault();
      if(destination!==index) targets.children[destination]?.click();
    };
    b.setAttribute('aria-label','Sheet '+(index+1));
    b.setAttribute('aria-pressed',String(index===state.sheetPage));
    b.onclick=()=>{
      state.sheetPage=index;
      renderSheet();
      targets.children[index].focus();
    };
    return b;
  }):[]));
  // Paging or moving a piece can also change the selected sheet. Scroll
  // only the number strip so the preview and the outer page stay put.
  const current=targets.children[state.sheetPage];
  if(current && targets.clientHeight) {
    const strip=targets.getBoundingClientRect(), button=current.getBoundingClientRect();
    if(button.top<strip.top) targets.scrollTop+=button.top-strip.top;
    else if(button.bottom>strip.bottom) targets.scrollTop+=button.bottom-strip.bottom;
  }
  const preview = control('paper-preview');
  const page = state.pages[state.sheetPage];
  control('tap-tools').hidden=!tapSelection;
  control('tap-place').disabled=tapSelection?.source===page;
  let display = page;
  if (!display) {
    const [w, h] = PaperLayouts.sizes[state.paper];
    display = state.orientation === 'portrait' ? { width: w, height: h } : { width: h, height: w };
  }
  preview.style.aspectRatio = `${display.width} / ${display.height}`;
  preview.style.width = `var(--preview-width, min(100%, calc(var(--sheet-height, 350px) * ${display.width / display.height})))`;
  const boundary = element('div', 'print-boundary');
  positionOnSheet(boundary, display, PaperLayouts.margin, PaperLayouts.margin,
    display.width - 2 * PaperLayouts.margin, display.height - PaperLayouts.margin - PaperLayouts.bottomMargin);
  const children = page ? page.slots.map(item => makePlacedStandee(item, page, preview)) :
    [element('p', 'blank-paper', 'Choose units in Armies to preview a sheet.')];
  preview.replaceChildren(boundary, ...children);
  control('sheet-page').textContent = page ? `Sheet ${state.sheetPage + 1} of ${state.pages.length} · ${page.width > page.height ? 'Landscape' : 'Portrait'}` : 'No sheets';
  if(page) {
    const blinds=page.slots.filter(s=>s.tile.blind).length;
    control('sheet-page').textContent+=' · '+(page.slots.length-blinds)+' units · '+blinds+' blinds';
  }
  control('browse-units').hidden=!!page;
  control('sheet-prev').hidden=control('sheet-next').hidden=!page;
  control('sheet-prev').disabled = state.sheetPage === 0;
  control('sheet-next').disabled = state.sheetPage + 1 >= state.pages.length;
  control('repack').disabled = !page;
  refreshExportButtons();
}

function rosterComponents(roster=state.roster, preview=false) {
  let ordinal = 0;
  const tiles = [...roster].flatMap(([key, count]) => {
    const { tile, side } = rosterEntry(key);
    const force = side ? { side, label: sideLabel(side), name: sideTitles[side] } : undefined;
    return Array.from({ length: count }, () => ({ ...tile, ordinal: ordinal++, force }));
  });
  return rebuildComponents(tiles,preview);
}

function repackRoster(prepared=null) {
  clearQuantityEdit();
  // Paper, roster and component changes invalidate earlier sheet coordinates.
  cancelTapMove();
  placementPast.length=placementFuture.length=0;
  const pieces=rosterComponents();
  state.pages = Array.isArray(prepared) ? prepared : PaperLayouts.arrange(pieces, state.paper, state.orientation, control('condensed').checked);
  refreshReprints();
  state.sheetPage = Math.min(state.sheetPage, Math.max(0, state.pages.length - 1));
  renderSheet();
}


// Preserve every displaced piece, spilling onto a fresh sheet only as a last resort.
function moveStandee(item,source,dest,pos) {
  rememberPlacement(source);
  const remove = (page,slot) => page.slots.splice(page.slots.indexOf(slot),1);
  const old = {x:item.x,y:item.y};
  remove(source,item);
  function free(page,slot,preferred) {
    const xs = [PaperLayouts.margin,...page.slots.map(s=>s.x+s.w)];
    const ys = [PaperLayouts.margin,...page.slots.map(s=>s.y+s.h)];
    const candidates = [preferred,...ys.flatMap(y=>xs.map(x=>({x,y})))];
    return candidates.find(p=>p && PaperLayouts.canPlace(page,slot,{...slot,...p}));
  }
  const point = pos || free(dest,item,old) || old;
  const displaced = dest.slots.filter(s=>s.x<point.x+item.w-.001 && point.x<s.x+s.w-.001 &&
    s.y<point.y+item.h-.001 && point.y<s.y+s.h-.001);
  for (const s of displaced) remove(dest,s);
  Object.assign(item,{x:point.x,y:point.y});
  dest.slots.push(item);
  for (const slot of displaced) {
    let placed=false;
    for (const sheet of new Set([source,dest,...state.pages])) {
      const next=free(sheet,slot,old);
      if (!next) continue;
      sheet.slots.push(Object.assign(slot,next));
      placed=true;
      break;
    }
    if (!placed) state.pages.push({width:dest.width,height:dest.height,slots:[Object.assign(slot,{x:PaperLayouts.margin,y:PaperLayouts.margin})]});
  }
  state.pages=state.pages.filter(p=>p.slots.length);
  state.sheetPage=state.pages.indexOf(dest);
  refreshReprints();
  placementFeedback(item.tile.name+' moved to sheet '+(state.sheetPage+1)+'.'+
    (displaced.length?' Repositioned '+displaced.length+' other pieces.':''));
  return displaced.length;
}

function previewStrips(tile,src) {
  const frame=element('span','strip-frame');
  for(const [start,length,at,width] of standeeStrips(tile)) {
    const strip=element('span');
    strip.style.left=100*at/(80+tile.base)+'%';
    strip.style.width=100*width/(80+tile.base)+'%';
    strip.style.height=4000/tile.baseWidth+'%';
    const img=element('img');
    img.alt='';
    img.draggable=false;
    img.src=src;
    img.style.width=100*(80+tile.originalBase)/length+'%';
    img.style.left=-100*start/length+'%';
    strip.append(img);
    frame.append(strip);
  }
  return frame;
}
