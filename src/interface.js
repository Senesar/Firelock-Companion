// Keep one mounted roster and preview so navigation preserves hand-placed pieces.
const workspaces = ['home','builder','print','scenarios','assistant','reference'];
const routes = [...workspaces,'settings'];

// Decorative plates are independent of printable pieces and saved unit IDs.
function displayScene(id,name) {
  const node=control(id+'-art');
  const scene=library.scenes[name];
  const prefs=document.documentElement.dataset;
  if(!scene||prefs.reduceArt==='true'||prefs.theme==='contrast'||window.matchMedia?.('(forced-colors: active)').matches) {
    node.hidden=true;
    return;
  }
  const url=((id==='formation'&&window.devicePixelRatio<=1)||window.matchMedia?.('(max-width: 30rem)').matches)?scene.thumbUrl:scene.artUrl;
  node.style.setProperty('--focus',scene.focus+'%');
  node.hidden=false;
  if(node.dataset.asset===url) return;
  node.dataset.asset=url;
  node.onerror=()=>{node.hidden=true; delete node.dataset.asset;};
  node.src=assetSource(url);
}

// Only published scenario lists are public. Never inspect a player's private units.
function showTurnScene() {
  if(control('route-picker').value!=='assistant') return;
  const preset=battle&&presets.find(item=>item.id===battle.missionId);
  let scene='assembly';
  if(preset&&!battle.board.result) {
    const side=playerSide(battle,battle.board.active)===0?'blue':'gray';
    const factions=new Set(Object.keys(preset[side].units).map(id=>byId.get(id)?.faction));
    if(factions.size===1) scene=[...factions][0];
  }
  displayScene('turn',scene);
}

function refreshScenes(view) {
  if(view==='assistant') showTurnScene();
  if(view==='home') displayScene('home','home');
  if(view==='scenarios') {
    const mission=control('preset').value==='dowager'?'dowager':'missions';
    displayScene('scenario',control('draft-editor').open?'orders':mission);
  }
  if(view==='builder') {
    const sides=new Set();
    for(const key of state.roster.keys()) {
      const {tile,side}=rosterEntry(key);
      if(side===state.catalogSide&&!tile.blind) sides.add(tile.faction);
      if(sides.size>1) break;
    }
    const group=sides.size?sides:state.selectedFactions;
    displayScene('formation',group.size===1?[...group][0]:group.size?'':'assembly');
    control('formation-art').classList.toggle('assembled',state.roster.size>0);
  }
}
// Show only public session information on the shared home screen.
function renderHome() {
  // Never derive a shared Home illustration from a player's saved force.
  const board=battle?.board;
  const active=Boolean(board&&!board.result);
  const card=control('home-table');
  card.classList.toggle('resume-table',active);
  // DOM order should agree with the first visible action for keyboard users.
  const desk=card.parentElement;
  if(desk) {
    const guide=control('first-game');
    if(!board&&!state.roster.size) desk.before(guide);
    else desk.after(guide);
    if(active) desk.prepend(card);
    else control('resume').parentElement.after(card);
  }
  control('home-edit').textContent=state.roster.size?'Edit army':'Build an army';
  const prepared=Boolean(state.pages.length);
  control('home-edit').classList.toggle('primary',!prepared&&!active);
  control('home-print').classList.toggle('primary',prepared&&!active);
  control('home-game-link').classList.toggle('primary',active);
  control('home-print').href=state.pages.length?'#ready':'#print';
  control('home-print').textContent=state.pages.length?'Game night check':'Print sheets';
  control('home-layout').hidden=Boolean(board)||!state.pages.length;
  control('home-game').textContent=board?
    [battle.title,'Round '+board.round,battleSteps[board.step][0],board.result?'Finished':runningSince===null?'Paused':'In play'].join(' · '):
    state.pages.length?'Use the current sheet layout to keep its unit and blind IDs. Check them against any printed keys.':
      'New here? Review Hackensack in First game, or set up an empty table.';
  control('home-game-link').textContent=board?(board.result?'Review result':'Return to table'):'Set up a game';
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
function showPrintPane(pane) {
  control('sheet-panel').dataset.printPane=pane;
  for(const name of ['preview','setup','roster'])
    control('print-'+name+'-tab').setAttribute('aria-pressed',String(name===pane));
}

function showBuilderTool(tool) {
  const army=tool==='army', sheets=tool==='sheets';
  // All tools share a workspace. Identify the active one in the browser tab
  // without including private roster or scenario data.
  control('build-sheets').textContent=army?'Print sheets':'Sheets';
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
  if(sheets && !control('sheet-panel').dataset.printPane)
    showPrintPane(typeof matchMedia==='function' && matchMedia('(min-width:56rem)').matches?'setup':'preview');
}
function showView() {
  // Retired map bookmarks return to the user's force without changing saves.
  if(location.hash==='#maps') history.replaceState(history.state,'','#builder');
  const hash = location.hash.slice(1);
  // Preserve original links, including the direct sheet focus target.
  const view = ['sheet-panel','tokens','ready'].includes(hash)?'print':
    hash==='armies'?'builder':hash==='play'?'assistant':
    routes.includes(hash)?hash:'builder';
  control('route-picker').value=view;
  const root=workspaceRoot(view);
  root.tabIndex=-1;
  root.setAttribute('aria-label',control('nav-'+view).textContent);
  if(view==='home') renderHome();
  if(view!=='assistant') refreshScenes(view); // showSession refreshes the public turn.
  if(view==='scenarios') control('scenario-layout-hint').hidden=!selectedPreset()||!state.pages.length;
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
  if(view==='assistant') { updateCheckpointAvailability(); showSession(); }
  else syncBattleTimers();
  if(view==='builder') showBuilderTool('army');
  if(view==='print') showBuilderTool(hash==='tokens'?'tokens':'sheets');
  if (view === 'reference' && !control('kill-image').src) {
    control('kill-image').src = artworkSource(resources.killTable);
  }
  if(hash==='ready') {control('quick-review').click();return;}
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

function confirmAction(question, action, destructive = false) {
  const dialog = control('decision');
  control('question').textContent = question;
  const accept = control('accept');
  accept.textContent = action;
  accept.classList.toggle('destructive', destructive);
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
  const field=control(id),group=control(id+'-choices');
  for(const option of field.children) {
    const button=element('button','button',option.textContent);
    button.type='button';
    button.value=option.value;
    button.onclick=()=>{
      field.value=option.value;
      field.dispatchEvent(new Event('change'));
    };
    group.append(button);
  }
}

function applyAppearance() {
  const root = document.documentElement;
  root.dataset.theme = control('theme').value;
  root.style.fontSize = control('scale').value + '%';
  root.dataset.reduceArt=String(control('reduce-art').checked);
  refreshScenes(control('route-picker').value);
  root.dataset.reduced = String(control('motion').checked);
  for(const id of ['theme','scale']) {
    for(const button of control(id+'-choices').children) {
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
  // Wrapped summaries and notices can move the toolbar without a resize.
  const tools=control('army-tools');
  const fitTools=()=>{
    if(tools.offsetHeight) tools.style.setProperty('--tools-bottom',Math.ceil(tools.getBoundingClientRect().bottom)+'px');
  };
  const toolObserver=new ResizeObserver(fitTools);
  for(const node of [bar,tools,control('status'),document.querySelector('#builder .intro')])
    toolObserver.observe(node,{box:'border-box'});
  const panes=control('army-panes');
  new ResizeObserver(()=>{
    control('builder').style.setProperty('--pane-height',panes.offsetHeight+'px');
  }).observe(panes,{box:'border-box'});
  // Each pager wraps independently as text size and tablet orientation change.
  for(const [id,target] of [['sheet-prev','paper-preview']]) {
    const pager=control(id).parentElement;
    new ResizeObserver(()=>{
      control(target).style.setProperty('--pager-height',pager.offsetHeight+'px');
    }).observe(pager,{box:'border-box'});
  }
}

function initializeInterface() {
  control('draft-editor').addEventListener('toggle',()=>refreshScenes(control('route-picker').value));
  if(typeof matchMedia==='function') matchMedia('(max-width: 30rem)').addEventListener('change',()=>refreshScenes(control('route-picker').value));
  trackNavigationHeight();
  for(const name of ['preview','setup','roster'])
    control('print-'+name+'-tab').onclick=()=>showPrintPane(name);
  control('quick-review').onclick=()=>{
    showPrintPane('setup');
    control('print-checks').open=true;
    reviewPrintJob();
    const status=control('print-review');
    status.focus({preventScroll:true});
    status.scrollIntoView({block:'start'});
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
  control('browse-units').onclick=browseUnits;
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
    if (!await confirmAction('Switch rules? This reloads the page. Token selections and manual placements will reset.', 'Switch rules')) return;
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
  control('reduce-art').checked=readPreference('reduce-art')==='true';
  control('reduce-art').onchange=()=>{
    applyAppearance();
    savePreference('reduce-art',control('reduce-art').checked);
  };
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
    else if(location.hash!=='#ready') workspaceRoot(picker.value).focus({preventScroll:true});
  });
  showView();
}

function downloadTextFile(filename,text) {
  const link=element('a');
  link.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
  link.download=filename;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
