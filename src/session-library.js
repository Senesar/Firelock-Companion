// Named snapshots never alias the live game or its checkpoint. One storage
// write commits the whole catalog. Retain the previous view on failed writes.
const libraryKey=battleKey+'.sessions';
function validateSessions(records) {
  validateSessionHeaders(records);
  for(const item of records) parseBattle(JSON.stringify(item.game));
  return records;
}

function validateSessionHeaders(records) {
  if(!Array.isArray(records)) throw Error('Invalid session library.');
  const names=new Set();
  for(const item of records) {
    if(typeof item?.name!=='string'||!item.name.trim()||item.name.length>80||names.has(item.name)||
      typeof item.archived!=='boolean'||!Number.isSafeInteger(item.saved)||!Number.isFinite(new Date(item.saved).getTime()))
      throw Error('Invalid session record.');
    if(item.prepared!==undefined&&typeof item.prepared!=='boolean') throw Error('Invalid prepared game flag.');
    names.add(item.name);
  }
}

function matchesSession(item,query,progress) {
  const game=item.game;
  const stage=item.prepared?'prepared':game.board.result?'finished':'open';
  if(progress&&progress!==stage) return false;
  const term=query.trim().toLowerCase();
  return !term||[item.name,game.title,...game.names].some(value=>value.toLowerCase().includes(term));
}

// Sort a view once per library change. Keep the original storage order and
// game objects intact so actions still target the selected snapshot.
function sessionTimeline(records) {
  return records.slice().sort((a,b)=>a.saved-b.saved);
}

function initializeSessions() {
  const panel=control('saved-sessions'),status=control('library-status');
  const name=control('session-name');
  const search=control('session-search'),progress=control('session-progress');
  const order=control('session-order'), count=control('session-count');
  let raw,records,timeline;
  function setRecords(next) {
    timeline=sessionTimeline(next);
    records=next;
  }
  function read() {
    raw=readStored('firelock.'+libraryKey);
    setRecords(validateSessions(JSON.parse(raw??'[]')));
  }
  function commit(next,feedback=status) {
    try {
      if(readStored('firelock.'+libraryKey)!==raw) throw Error('Library changed. Reload before editing.');
      // Read and copy validate each private game. Archive and delete only
      // change metadata, and opening a game always creates a separate copy.
      validateSessionHeaders(next);
      const value=JSON.stringify(next);
      if(!savePreference(libraryKey,value)) throw Error('Save failed. Existing sessions retained.');
      raw=value;setRecords(next);
      if(feedback===status) name.value='';
      render();
      feedback.textContent='Library saved.';
      return true;
    } catch(error) {feedback.textContent=error.message;}
  }
  function copy(game,prepared=false,field=name,feedback=status) {
    const title=field.value.trim();
    if(!title||records.some(item=>item.name===title)) {
      feedback.textContent='Enter a new, unique session name.';
      return;
    }
    try {
      const snapshot=parseBattle(JSON.stringify(game));
      const entry={name:title,saved:Date.now(),archived:false,game:snapshot};
      if(prepared) entry.prepared=true;
      return commit([...records,entry],feedback);
    } catch(error) {feedback.textContent=error.message;}
  }
  const batchSize=20;
  function render() {
    panel.replaceChildren();
    const active=[], archivedRows=[];
    let preparedCount=0;
    let finished=0;
    for(const item of timeline) {
      if(!matchesSession(item,search.value,progress.value)) continue;
      (item.archived?archivedRows:active).push(item);
      if(item.prepared) preparedCount++;
      else if(item.game.board.result) finished++;
    }
    const shown=active.length+archivedRows.length;
    count.hidden=control('session-filters').hidden=!records.length;
    count.textContent=shown+' of '+records.length+' snapshots · '+finished+' finished · '+preparedCount+' prepared · '+(shown-finished-preparedCount)+' in progress · '+archivedRows.length+' archived';
    control('clear-session-filters').hidden=!records.length||(!search.value&&!progress.value&&!order.value);
    if(!records.length) {
      search.value=progress.value=order.value='';
      panel.append(element('p','','No snapshots yet. Open a game, enter a session name and choose Save snapshot.'));
    } else if(!shown) panel.append(element('p','','No matching sessions. Try another name or clear the filters.'));
    for(const archived of [false,true]) {
      const group=archived?archivedRows:active;
      if(order.value==='old') group.reverse();
      if(!group.length) continue;
      panel.append(element('h3','',archived?'Archived':'Saved sessions'));
      // Search the entire library, then mount only the first matching
      // entries. Append subsequent batches without closing open recaps.
      let remaining=group.length;
      const rows=element('div','session-rows');
      panel.append(rows);
      function appendBatch() {
        const stop=Math.max(0,remaining-batchSize);
        while(remaining>stop) rows.append(sessionRow(group[--remaining]));
        if(remaining) {
          const more=battleButton(rows,'Show '+Math.min(remaining,batchSize)+' more · '+remaining+' remaining',()=>{
            more.remove();
            appendBatch();
          });
        }
      }
      appendBatch();
    }
  }
  function sessionRow(item) {
    const {archived}=item;
    const row=element('div','battle-row');
    row.append(element('strong','',item.name+' · Round '+item.game.board.round+' · '+new Date(item.saved).toLocaleString()));
    row.append(element('span','',item.game.title+' · '+(item.prepared?'Prepared · '+item.game.units.length+' units':item.game.board.result||'In progress')));
    if(item.game.board.result) {
      row.append(element('span','',publicScores(item.game.board)));
      const recap=element('details','unit-details');
      recap.append(element('summary','','Review result'));
      recap.addEventListener('toggle',()=>{
        if(recap.open&&recap.children.length===1) recap.append(postgameSummary(item.game));
      });
      row.append(recap);
      battleButton(row,'Play again',async()=>{
        if(!await confirmAction('Replace the active table with a fresh two-side game from '+item.name+'? Keep the briefing, round limit, final roster and printed IDs. Re-enter players, reserves and private orders. The saved result stays in the library.', 'Play again')) return;
        if(!installBattle(replayBattle(item.game),true)) {
          status.textContent='Could not start replay. Current game retained.';
          return;
        }
        control('battle-status').textContent='Fresh setup. Check forces and reserves before passing the device.';
      });
    }
    const openLabel=item.prepared?'Start prepared game':'Open copy';
    battleButton(row,openLabel,async()=>{
      if(battle&&!await confirmAction('Replace the current table with a copy of '+item.name+'? Save current progress first.', openLabel)) return;
      if(!installBattle(parseBattle(JSON.stringify(item.game)),true)) {
        status.textContent='Cannot open. Current game retained.';
        return;
      }
      status.textContent='Opened '+item.name+' with clocks paused.';
      if(item.prepared) {
        control('battle-status').textContent='Prepared game loaded. Check the printed keys before handing over the device.';
        control('assistant').scrollIntoView({block:'start'});
      }
    });
    battleButton(row,'Duplicate',()=>copy(item.game,item.prepared));
    battleButton(row,archived?'Unarchive':'Archive',()=>commit(records.map(r=>r===item?{...r,archived:!archived}:r)));
    if(archived) battleButton(row,'Delete',async()=>{
      if(await confirmAction('Permanently remove '+item.name+' from this library?', 'Delete snapshot', true)) commit(records.filter(r=>r!==item));
    });
    return row;
  }
  // Avoid parsing private snapshots and building hidden rows on every launch.
  // Direct save actions must also work before the first toggle event.
  function ensureLibrary() {
    if(records) return true;
    try {read();render();return true;}
    catch {
      status.textContent='Library unavailable. Existing data preserved. Export the current game from Game setup and saves.';
      return false;
    }
  }
  const library=control('play-library');
  control('show-prepared').onclick=()=>{
    search.value=order.value='';
    progress.value='prepared';
    library.open=true;
    filter();
    library.scrollIntoView({block:'start'});
    progress.focus({preventScroll:true});
  };
  // Build an independent setup from the same full sheets as Start with this
  // layout. Never install it, settle a clock or touch the active checkpoint.
  control('save-prepared').onclick=()=>{
    const field=control('prepared-name'), feedback=control('prepared-status');
    if(!ensureLibrary()) {feedback.textContent=status.textContent;return;}
    const setup=battleFromBuilder();
    if(!setup.units.length) {feedback.textContent='Add units before saving.';return;}
    if(copy(setup,true,field,feedback)) {
      field.value='';
      feedback.textContent='Saved '+setup.units.length+' units. Open Play → Prepared games to start.';
    }
  };
  library.addEventListener('toggle',()=>{if(library.open) ensureLibrary();});
  if(library.open) ensureLibrary();
  control('clear-session-filters').onclick=()=>{
    search.value=progress.value=order.value='';
    filter();
  };
  function filter() {if(records) render();else ensureLibrary();}
  search.addEventListener('input',filter);
  order.addEventListener('change',filter);
  progress.addEventListener('change',filter);
  control('save-session').addEventListener('click',()=>{
    if(!battle) {status.textContent='Open a game first.';return;}
    if(ensureLibrary()) {settleClock();copy(battle);}
  });
}
