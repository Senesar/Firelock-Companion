// The local HTML already contains every asset. Hosted builds opt in to a
// directory-scoped service worker and store only application resources.
async function fileDigest(bytes) {
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
}

async function fetchPack(summary=false,signal) {
  const response=await fetch(summary?'version.json':'pack.json',{cache:'no-store',signal});
  if(!response.ok) throw Error('Could not load the download list.');
  const pack=await response.json();
  if(!/^[a-f0-9]{20}$/.test(pack.revision)||!Number.isSafeInteger(pack.size)) throw Error('Invalid version.');
  if(summary) return pack;
  if(!/^[a-f0-9]{64}$/.test(pack.sha256)||
    !Array.isArray(pack.paths)||!pack.paths.length||!pack.paths.every(p=>/^assets\/[a-f0-9]{24}\.(?:jpg|webp|js|wasm)$/.test(p)))
    throw Error('Invalid download list.');
  return pack;
}

const installAssets=['manifest.webmanifest','field-192.png','field-512.png'];
async function savePack(cache,pack,url,progress,verifyExisting=false,signal) {
  const index=await fetch(url('index.html'),{cache:'no-store',signal});
  // Publish the exact bytes verified here, without buffering a second stream.
  const body=index.ok?await index.arrayBuffer():null;
  if(!body||await fileDigest(body)!==pack.sha256)
    throw Error('The hosted page changed. Check for updates and retry.');
  const existing=new Set((await cache.keys()).map(r=>r.url));
  const pending=pack.paths.filter(path=>verifyExisting||!existing.has(url(path)));
  const queue=[...pending,...installAssets];
  let done=pack.paths.length-pending.length, failure;
  const total=pack.paths.length+installAssets.length;
  async function download() {
    while(queue.length&&!failure&&!signal?.aborted) {
      const path=queue.pop();
      try {
        const asset=path.startsWith('assets/');
        // Explicit repair validates cached bytes locally. Never discard the
        // old entry until a replacement has passed the same check.
        const expected=path.slice(7,31);
        const valid=async response=>response?.ok&&
          (await fileDigest(await response.arrayBuffer())).startsWith(expected);
        const cached=asset&&existing.has(url(path));
        if(cached) {
          const intact=await cache.match(url(path)).then(valid).catch(()=>false);
          if(intact) {
            progress(++done,total);
            continue;
          }
        }
        let response=await fetch(url(path),{signal,cache:cached?'reload':asset?'force-cache':'no-store'});
        if(!response.ok) throw Error('Download interrupted. Retry to resume.');
        if(asset&&!await valid(response.clone())) {
          if(cached) throw Error('Asset verification failed. Retry the download.');
          response=await fetch(url(path),{cache:'reload',signal});
          if(!await valid(response.clone())) throw Error('Asset verification failed. Retry the download.');
        }
        await cache.put(url(path),response);
        progress(++done,total);
      } catch(error) {failure=error;}
    }
  }
  await Promise.all(Array.from({length:6},download));
  if(signal?.aborted) throw new DOMException('Download paused.','AbortError');
  if(failure) throw failure;
  const keys=new Set((await cache.keys()).map(r=>r.url));
  if(!pack.paths.concat(installAssets).every(p=>keys.has(url(p))))
    throw Error('Some files are missing. Check free storage and retry.');
  // Preserve the server's content type and security headers. Drop transfer
  // metadata because fetch has already decoded the HTML body.
  const headers=new Headers(index.headers);
  for(const name of ['content-encoding','content-length','vary']) headers.delete(name);
  headers.set('X-Firelock-Revision',pack.revision);
  if(signal?.aborted) throw new DOMException('Download paused.','AbortError');
  await cache.put(url('index.html'),new Response(body,{headers}));
}

async function initializeOffline() {
  const meta=control('pack-build');
  if(!meta.content) {control('pack-badge').hidden=true;return;}
  const badge=control('pack-badge'), status=control('pack-status');
  const save=control('pack-save'), check=control('pack-check'), reload=control('pack-reload');
  // Preserve the directory-scoped cache across updates.
  const progress=control('pack-progress');
  const say=message=>{status.textContent=message;};
  if(!window.isSecureContext||!navigator.serviceWorker||!window.caches||!/^https?:$/.test(location.protocol)) {
    badge.textContent='Web only';
    say('Offline download needs HTTPS or localhost and browser storage. For local use, open the standalone HTML.');
    return;
  }
  const base=new URL('./',location.href).href;
  const url=path=>base+path;
  let cache,busy=false,installPrompt;
  const install=control('pack-install'), remove=control('pack-remove');
  window.addEventListener('beforeinstallprompt',event=>{
    event.preventDefault();
    installPrompt=event;
    install.hidden=false;
  });
  install.addEventListener('click',async()=>{
    if(installPrompt) await installPrompt.prompt();
    install.hidden=true;
    installPrompt=null;
  });
  function displayState(ready) {
    badge.textContent=ready?'Offline ready':'Web only';
    save.textContent=ready?'Repair download':'Save for offline use';
    save.hidden=check.hidden=false;
    remove.hidden=!ready;
  }
  async function inspect() {
    const stored=await cache.match(url('index.html'));
    const revision=stored?.headers.get('X-Firelock-Revision');
    reload.hidden=!revision||revision===meta.content;
    if(!reload.hidden) {
      badge.textContent='Reload available';
      say('A different edition is saved. Reload when ready.');
      return;
    }
    const keys=new Set((await cache.keys()).map(r=>r.url));
    const ready=Boolean(revision)&&[...JSON.parse(control('pack-files').textContent),...installAssets].every(path=>keys.has(url(path)));
    displayState(ready);
    say(ready?'This browser has the complete download.':('Save the page and artwork before disconnecting. '+meta.dataset.size+' MB.'));
    if(!ready&&keys.size) {
      badge.textContent='Incomplete';
      save.textContent='Resume download';
      remove.hidden=false;
      say('Offline files are incomplete. Resume to verify saved files or remove them to free space.');
    }
    if(ready&&navigator.onLine) await checkRelease(true);
  }
  async function checkRelease(silent=false) {
    if(busy) return;
    try {
      const pack=await fetchPack(true);
      if(busy) return;
      if(pack.revision!==meta.content) {
        badge.textContent='Update available';
        save.textContent='Download update';
        say('A new build is available. Your current session stays open until you reload.');
      } else if(!silent) say('Current build. Download size '+Math.ceil(pack.size/1000000)+' MB.');
    } catch {if(!silent) say('Cannot check for updates while disconnected.');}
  }
  check.addEventListener('click',()=>checkRelease());
  remove.addEventListener('click',async()=>{
    if(busy||!await confirmAction('Remove cached pages and artwork? Saved armies, games and maps will remain. You will need a connection to reopen the site.', 'Remove cache', true)) return;
    try {
      await caches.delete('firelock-pack:'+base);
      cache=await caches.open('firelock-pack:'+base);
      reload.hidden=true;
      displayState(false);
      say('Offline files removed from this browser.');
    } catch {say('Could not remove the download.');}
  });
  const stop=control('pack-stop');
  let transfer;
  stop.addEventListener('click',()=>{
    if(!transfer) return;
    stop.disabled=true;
    transfer.abort();
  });
  save.addEventListener('click',async()=>{
    if(busy) return;
    busy=save.disabled=check.disabled=remove.disabled=true;
    transfer=new AbortController();
    stop.hidden=stop.disabled=false;
    reload.disabled=true;
    progress.removeAttribute('value');
    progress.hidden=false;
    badge.textContent='Checking files…';
    say('Checking files…');
    try {
      const pack=await fetchPack(false,transfer.signal);
      // A partial download may have assets but no committed index.
      const repair=Boolean(await cache.match(url('index.html')));
      await savePack(cache,pack,url,(n,total)=>{
        if(n%10!==0&&n!==total) return;
        progress.max=total;
        progress.value=n;
        say((repair?'Checking ':'Saving ')+n+' of '+total+' files…');
      },true,transfer.signal);
      displayState(true);
      reload.hidden=pack.revision===meta.content;
      say(reload.hidden?'Download complete. You can close and reopen the page offline.':'Update saved. Reload after play to switch builds.');
    } catch(error) {
      const paused=transfer.signal.aborted;
      remove.hidden=!(await cache.keys().catch(()=>[])).length;
      badge.textContent=paused?'Paused':'Check download';
      save.textContent=paused?'Resume download':'Retry download';
      const reason=error.name==='QuotaExceededError'?'Storage full. Back up games and free space before retrying.':error.message;
      say((paused?'Download paused.':'Save incomplete. '+reason)+' Verified files can be reused.');
    } finally {
      transfer=null;
      stop.hidden=progress.hidden=true;
      reload.disabled=false;
      busy=save.disabled=check.disabled=remove.disabled=false;
    }
  });
  reload.addEventListener('click',async()=>{
    if(battle&&!battle.board.result) {
      if(!await confirmAction('Save the current table and reload? The clock will pause.', 'Save and reload')) return;
    }
    if(battle&&!persistBattle()) {
      say('Reload canceled. Export a private save from Play before leaving.');
      return;
    }
    location.reload();
  });
  try {
    const existing=await navigator.serviceWorker.getRegistration(base);
    if(existing?.scope!==base||existing.active?.scriptURL!==url('sw.js'))
      await navigator.serviceWorker.register('sw.js',{scope:'./',updateViaCache:'none'});
    const registration=await navigator.serviceWorker.ready;
    if(!navigator.serviceWorker.controller) registration.active?.postMessage('firelock-claim');
    cache=await caches.open('firelock-pack:'+base);
    await inspect();
  } catch {badge.textContent='Web only';say('Offline storage unavailable. Check browser permissions.');}
}
