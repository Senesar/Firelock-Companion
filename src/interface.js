// Keep one mounted roster and preview so navigation preserves hand-placed pieces.
const workspaces = ['home','builder','print','assistant','reference','maps'];
const routes = [...workspaces,'scenarios','settings'];

// Show only public session information on the shared home screen.
function renderHome() {
  const board=battle?.board;
  const active=Boolean(board&&!board.result);
  const card=control('home-table');
  card.classList.toggle('resume-table',active);
  // DOM order should agree with the first visible action for keyboard users.
  const desk=card.parentElement;
  if(desk) {
    if(active) desk.prepend(card);
    else control('resume').parentElement.after(card);
  }
  control('home-game').textContent=board?
    [battle.title,'Round '+board.round,battleSteps[board.step][0],board.result?'Finished':runningSince===null?'Paused':'In play'].join(' · '):
    'Choose a scenario or start with your current roster.';
  control('home-game-link').textContent=board?'Return to table':'Set up a game';
  let map;
  try {map=validateMap(JSON.parse(readPreference(mapStorage)));} catch { /* No readable saved table. */ }
  control('home-map').textContent=map?
    map.title+' · Revision '+map.revision+' · '+map.width+' × '+map.height+' in':
    'Create a battlefield or open a map file.';
  control('home-map-link').textContent=map?'Resume map':'Open editor';
}

// Print shares the builder's mounted region. Give it the active workspace
// name even when Game Night hides the heading or the compact nav is in use.
function workspaceRoot(view) {
  return control(view==='print'?'builder':view);
}
function focusWorkspace() {
  const root=workspaceRoot(control('route-picker').value);
  root.focus({preventScroll:true});
  root.scrollIntoView?.({block:'start'});
}

// All three tools use one roster and one layout. Keep old print bookmarks
// and scenario links working without a second top-level workspace.
function showBuilderTool(tool) {
  const army=tool==='army', sheets=tool==='sheets';
  // All tools share a workspace. Identify the active one in the browser tab
  // without including private roster or scenario data.
  const destination=army?'builder':'print';
  const name=control('nav-'+destination).textContent;
  control('workspace-heading').textContent=name;
  document.title=(army?name:control('build-'+tool).textContent+' · '+name)+' · TACOM 198X';
  for(const key of ['army','sheets','tokens'])
    control('build-'+key).setAttribute('aria-pressed',String(key===tool));
  control('army-tools').hidden=control('unit-browser').hidden=!army;
  control('sheet-panel').hidden=tool==='tokens';
  control('sheet-controls').hidden=!sheets;
  control('tokens').hidden=tool!=='tokens';
  control('builder').classList.toggle('printing',!army);
}
function showView() {
  const hash = location.hash.slice(1);
  // Preserve original links, including the direct sheet focus target.
  const view = ['sheet-panel','tokens'].includes(hash)?'print':
    hash==='armies'?'builder':hash==='play'?'assistant':
    routes.includes(hash)?hash:'builder';
  control('route-picker').value=view;
  const root=workspaceRoot(view);
  root.tabIndex=-1;
  root.setAttribute('aria-label',control('nav-'+view).textContent);
  if(view==='home') renderHome();
  if(view==='scenarios') control('scenario-layout-hint').hidden=!state.pages.length;
  if(view!=='assistant') hideOrders();
  if(view!=='reference'&&!control('table-rules').open) {
    // Reference lists are rebuilt on entry. Release cards and their handlers.
    control('results').replaceChildren();
    control('army-cards').replaceChildren();
  }
  if(view==='reference') renderReference();
  for (const route of routes) {
    const active = route === view;
    const link = control('nav-' + route);
    link.setAttribute('aria-current', active ? 'page' : 'false');
    // Only one main exists for Armies and Print.
    if(route!=='print') control(route).hidden = workspaceRoot(route)!==root;
    if (active) {
      document.title = link.textContent + ' · TACOM 198X';
      link.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    }
  }
  if(view==='assistant') showSession();
  else syncBattleTimers();
  if(view==='builder') showBuilderTool('army');
  if(view==='print') showBuilderTool(hash==='tokens'?'tokens':'sheets');
  if (view === 'reference' && !control('kill-image').src) {
    control('kill-image').src = artworkSource(resources.killTable);
  }
  if (hash !== 'sheet-panel') window.scrollTo?.(0, 0);
}

// Native dialogs handle Escape, inert siblings and normal focus return.
// Recover only when a browser dropped focus and the opener still exists.
function openWorkspaceDialog(dialog) {
  const opener=document.activeElement;
  if(opener && opener!==document.body) {
    dialog.addEventListener('close',()=>{
      if(!dialog.open && document.activeElement===document.body && opener.isConnected && !opener.disabled)
        opener.focus({preventScroll:true});
    },{once:true});
  }
  dialog.showModal();
}

function confirmAction(question) {
  const dialog = control('decision');
  control('question').textContent = question;
  dialog.returnValue = 'no';
  return new Promise(resolve => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'yes'), { once: true });
    openWorkspaceDialog(dialog);
  });
}

function savePreference(key, value, showStorageNotice=true) {
  try {
    if(key==='version') localStorage.setItem('firelock.version',value);
    else writeStored('firelock.'+key,value);
    return true;
  } catch {
    if(showStorageNotice) control('storage-note').hidden = false;
    return false;
  }
}

// Build direct choices from the same options used by saved preferences.
function appearanceChoices(id) {
  const field=control(id),label=field.closest('label');
  const group=element('fieldset','appearance-options');
  group.id=id+'-choices';
  group.append(element('legend','',label.firstChild.textContent.trim()));
  for(const option of field.options) {
    const button=element('button','button',option.textContent);
    button.type='button';
    button.value=option.value;
    button.onclick=()=>{
      field.value=option.value;
      field.dispatchEvent(new Event('change'));
    };
    group.append(button);
  }
  label.after(group);
  label.hidden=true;
}

function applyAppearance() {
  const root = document.documentElement;
  root.dataset.theme = control('theme').value;
  root.style.fontSize = control('scale').value + '%';
  root.dataset.reduced = String(control('motion').checked);
  for(const id of ['theme','scale']) {
    for(const button of document.querySelectorAll('#'+id+'-choices button')) {
      button.setAttribute('aria-pressed',String(button.value===control(id).value));
    }
  }
}

// Font scaling and a wrapped workspace selector can change the sticky bar
// height without a window resize. Keep sheet and catalog controls below it.
function trackNavigationHeight() {
  if(typeof ResizeObserver==='undefined') return;
  const bar=document.querySelector('.workspace-bars');
  const measure=()=>document.documentElement.style.setProperty('--nav-height',Math.ceil(bar.getBoundingClientRect().height)+'px');
  measure();
  new ResizeObserver(measure).observe(bar,{box:'border-box'});
  const panes=control('army-panes');
  new ResizeObserver(()=>{
    control('builder').style.setProperty('--pane-height',panes.offsetHeight+'px');
  }).observe(panes,{box:'border-box'});
  // Each pager wraps independently as text size and tablet orientation change.
  for(const [id,target] of [['catalog-prev','catalog'],['sheet-prev','paper-preview']]) {
    const pager=control(id).parentElement;
    new ResizeObserver(()=>{
      control(target).style.setProperty('--pager-height',pager.offsetHeight+'px');
    }).observe(pager,{box:'border-box'});
  }
}

// Arm on startup, even when the pointer happens to start over the title.
function initializeTitleBar() {
  const slot=document.querySelector?.('.title-slot');
  if(!slot) return;
  let timer, hovering=false, startY=null;
  function schedule() {
    clearTimeout(timer);
    if(document.hidden || hovering || slot.contains(document.activeElement)) return;
    timer=setTimeout(()=>slot.dataset.idle='true',3000);
  }
  function reveal() {
    delete slot.dataset.idle;
    schedule();
  }
  slot.addEventListener('focusin',reveal);
  slot.addEventListener('focusout',()=>queueMicrotask(schedule));
  slot.addEventListener('pointerleave',()=>{
    hovering=false;
    schedule();
  });
  document.addEventListener('pointermove',event=>{
    if(event.pointerType!=='mouse') return;
    hovering=slot.contains(event.target);
    if(hovering || event.clientY<=6) reveal();
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Home' && !event.target.closest('input,textarea,select,[contenteditable]')) reveal();
  });
  document.addEventListener('touchstart',event=>{
    startY=event.touches.length===1 ? event.touches[0].clientY : null;
  },{passive:true});
  document.addEventListener('touchmove',event=>{
    if(startY!==null && startY<=40 && event.touches.length===1 && event.touches[0].clientY-startY>=28) {
      startY=null;
      reveal();
    }
  },{passive:true});
  document.addEventListener('visibilitychange',()=>{
    hovering=false;
    schedule();
  });
  window.addEventListener('pageshow',schedule);
  schedule();
}

function initializeInterface() {
  initializeTitleBar();
  trackNavigationHeight();
  control('quick-review').onclick=()=>{
    control('print-checks').open=true;
    reviewPrintJob();
    const status=control('print-review');
    status.focus({preventScroll:true});
    status.scrollIntoView({block:'center'});
  };
  // Update the same mounted workspace synchronously. Back/forward dispatch
  // hashchange, while the local tool switch keeps focus on the button.
  function switchTool(tool) {
    const hash={army:'#builder',sheets:'#print',tokens:'#tokens'}[tool];
    if(location.hash!==hash) {
      try { history.pushState(null,'',hash); }
      catch { location.hash=hash; }
    }
    showView();
  }
  for(const tool of ['army','sheets','tokens'])
    control('build-'+tool).onclick=()=>switchTool(tool);
  for(const [id,tool] of [['jump','sheets'],['edit-army','army']]) {
    control(id).onclick=()=>{
      switchTool(tool);
      control('build-'+tool).focus({preventScroll:true});
      control('builder').scrollIntoView?.({block:'start'});
    };
  }
  const picker=control('route-picker');
  for(const route of routes) picker.add(new Option(control('nav-'+route).textContent,route));
  picker.addEventListener('change',()=>{location.hash='#'+picker.value;});
  const selector = control('version');
  for (const version of versions) selector.add(new Option(version, version));
  selector.value = game.version;
  selector.onchange = async () => {
    const next = selector.value;
    selector.value = game.version;
    if (!versions.includes(next) || next === game.version) return;
    if (!await confirmAction('Switch rules? This reloads the page. Token selections and manual placements will reset.')) return;
    if(battle&&!persistBattle()) {
      location.hash='#assistant';
      return;
    }
    if (savePreference('version', next)) location.reload();
  };

  for (const [id, choices] of Object.entries({ theme: ['dark', 'light', 'contrast'], scale: ['100', '115', '130'] })) {
    const saved = readPreference(id);
    control(id).value = choices.includes(saved) ? saved : choices[0];
  }
  control('motion').checked = readPreference('motion') === 'true';
  for (const id of ['theme', 'scale', 'motion']) {
    const field = control(id);
    field.onchange = () => {
      applyAppearance();
      const saved = savePreference(id, id === 'motion' ? field.checked : field.value);
      control('settings-status').textContent = saved ? 'Settings saved.' : 'Applied for this session.';
    };
  }
  appearanceChoices('theme');
  appearanceChoices('scale');
  applyAppearance();

  const button = control('fullscreen');
  button.hidden = !document.fullscreenEnabled;
  document.addEventListener('fullscreenchange', () => {
    button.textContent = document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen';
  });
  button.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      control('settings-status').textContent = 'Fullscreen unavailable in this browser.';
    }
  };
  control('reference-download').onclick = () => downloadPdf('reference');
  window.addEventListener('hashchange',()=>{
    showView();
    if(location.hash==='#sheet-panel') control('sheet-panel').focus();
    else workspaceRoot(picker.value).focus({preventScroll:true});
  });
  showView();
}
