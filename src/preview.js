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

function makePlacedStandee(item, page, preview) {
  const button = element('button', 'placed');
  button.type = 'button';
  button.title = item.tile.blind ? item.tile.name : tabCaption(item.tile);
  const name=item.tile.name+' #'+(item.tile.ordinal+1);
  button.setAttribute('aria-label','Move '+name);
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
  if (!item.tile.blind) {
    const strip = element('span','preview-tab',tabCaption(item.tile));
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

  button.addEventListener('pointerdown', event => {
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
      function snap(axis, size, raw, limit) {
        const edges = [PaperLayouts.margin,limit-size];
        for (const other of dest.slots) {
          if (other===item) continue;
          const low=other[axis], high=low+other[axis==='x'?'w':'h'];
          edges.push(low,high,low-size,high-size);
        }
        const nearest = edges.reduce((a,b)=>Math.abs(b-raw)<Math.abs(a-raw)?b:a);
        return Math.min(limit-size,Math.max(PaperLayouts.margin,Math.abs(nearest-raw)<10*page.width/rect.width?nearest:raw));
      }
      return {inside:e.clientX>=rect.left && e.clientX<=rect.right && e.clientY>=rect.top && e.clientY<=rect.bottom,
        x:snap('x',item.w,(e.clientX-rect.left-dx)*page.width/rect.width,page.width-PaperLayouts.margin),
        y:snap('y',item.h,(e.clientY-rect.top-dy)*page.height/rect.height,page.height - PaperLayouts.bottomMargin)};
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
  control('targets').replaceChildren(...(state.pages.length>1?state.pages.map((_,index)=>{
    const b=element('button','button small filter',String(index+1));
    b.dataset.sheet=index;
    b.setAttribute('aria-label','Sheet '+(index+1));
    b.setAttribute('aria-pressed',String(index===state.sheetPage));
    b.onclick=()=>{
      state.sheetPage=index;
      renderSheet();
      control('targets').children[index].focus();
    };
    return b;
  }):[]));
  const preview = control('paper-preview');
  const page = state.pages[state.sheetPage];
  let display = page;
  if (!display) {
    const [w, h] = PaperLayouts.sizes[state.paper];
    display = state.orientation === 'portrait' ? { width: w, height: h } : { width: h, height: w };
  }
  preview.style.aspectRatio = `${display.width} / ${display.height}`;
  preview.style.width = `min(100%, ${350 * display.width / display.height}px)`;
  const boundary = element('div', 'print-boundary');
  positionOnSheet(boundary, display, PaperLayouts.margin, PaperLayouts.margin,
    display.width - 2 * PaperLayouts.margin, display.height - PaperLayouts.margin - PaperLayouts.bottomMargin);
  const children = page ? page.slots.map(item => makePlacedStandee(item, page, preview)) :
    [element('p', 'blank-paper', 'Your standees will appear here.')];
  preview.replaceChildren(boundary, ...children);
  control('sheet-page').textContent = page ? `Sheet ${state.sheetPage + 1} of ${state.pages.length} · ${page.width > page.height ? 'Landscape' : 'Portrait'}` : 'No sheets';
  control('sheet-prev').disabled = state.sheetPage === 0;
  control('sheet-next').disabled = state.sheetPage + 1 >= state.pages.length;
  control('repack').disabled = !page;
  refreshExportButtons();
}

function repackRoster() {
  // Paper, roster and component changes invalidate earlier sheet coordinates.
  placementPast.length=placementFuture.length=0;
  placementFeedback('');
  let ordinal = 0;
  const tiles = [...state.roster].flatMap(([key, count]) => {
    const { tile, side } = rosterEntry(key);
    const force = side ? { side, label: sideLabel(side), name: sideTitles[side] } : undefined;
    return Array.from({ length: count }, () => ({ ...tile, ordinal: ordinal++, force }));
  });
  state.pages = PaperLayouts.arrange(rebuildComponents(tiles), state.paper, state.orientation, control('condensed').checked);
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
