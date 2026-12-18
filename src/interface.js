// Keep one mounted roster and preview so navigation preserves hand-placed pieces.
const routes = ['home', 'builder', 'print', 'scenarios', 'reference', 'maps', 'assistant', 'settings'];

function showView() {
  const hash = location.hash.slice(1);
  const view = routes.includes(hash) ? hash : 'builder';
  if(view==='assistant') showSession();
  else hideOrders();
  if(view==='reference') renderReference();
  for (const route of routes) {
    const active = route === view;
    const link = control('nav-' + route);
    link.setAttribute('aria-current', active ? 'page' : 'false');
    if (route !== 'print') control(route).hidden = !active && !(route === 'builder' && view === 'print');
    if (active) {
      document.title = link.textContent + ' · Firelock 198X ' + game.version;
      link.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    }
  }
  const printing = view === 'print';
  control('workspace-heading').textContent = printing ? 'Print Workshop' : 'Army Builder';
  control('builder').classList.toggle('printing', printing);
  control('unit-browser').hidden = printing;
  control('jump').hidden = printing;
  control('tokens').hidden = !printing;
  if (view === 'reference' && !control('kill-image').src) {
    control('kill-image').src = artworkSource(resources.killTable);
  }
  if (hash !== 'sheet-panel') window.scrollTo?.(0, 0);
}

function confirmAction(question) {
  const dialog = control('decision');
  control('question').textContent = question;
  dialog.returnValue = 'no';
  return new Promise(resolve => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'yes'), { once: true });
    dialog.showModal();
  });
}

function savePreference(key, value) {
  try {
    if(key==='version') localStorage.setItem('firelock.version',value);
    else writeStored('firelock.'+key,value);
    return true;
  } catch {
    control('storage-note').hidden = false;
    return false;
  }
}

function applyAppearance() {
  const root = document.documentElement;
  root.dataset.theme = control('theme').value;
  root.style.fontSize = control('scale').value + '%';
  root.dataset.reduced = String(control('motion').checked);
}

function initializeInterface() {
  const selector = control('version');
  for (const version of versions) selector.add(new Option(version, version));
  selector.value = game.version;
  selector.onchange = async () => {
    const next = selector.value;
    selector.value = game.version;
    if (!versions.includes(next) || next === game.version) return;
    if (!await confirmAction('Switch rules? This reloads the page. Token selections and manual placements will reset.')) return;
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
  window.addEventListener('hashchange', showView);
  showView();
}
