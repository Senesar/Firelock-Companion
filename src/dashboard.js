// The public dashboard never renders a concealed roster or the private order fields.
function battleButton(parent,label,action,primary=false) {
  const button=element('button',primary?'button primary':'button',label);
  button.type='button';
  button.addEventListener('click',action);
  parent.append(button);
  return button;
}
function battleField(parent,title,value,update,options) {
  const label=element('label','',title+' ');
  const field=element(options?'select':'input');
  if(options) for(const name of options) field.add(new Option(name,name));
  field.maxLength=1000;
  field.value=value;
  field.addEventListener('change',()=>update(field.value));
  label.append(field);
  parent.append(label);
  return field;
}
function clockText(ms) {
  const seconds=Math.floor(ms/1000);
  return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
}
// Elapsed time is computed from timestamps. Only the display depends on
// visibility. Keep the running game's recovery checkpoint across workspaces.
let displayTimer=null, checkpointTimer=null;
function syncBattleTimers() {
  const running=battle!==null&&runningSince!==null;
  const visible=running&&!document.hidden&&!control('assistant').hidden;
  if(visible&&displayTimer===null) displayTimer=setInterval(tickBattle,1000);
  if(!visible&&displayTimer!==null) {
    clearInterval(displayTimer);
    displayTimer=null;
  }
  if(running&&checkpointTimer===null) checkpointTimer=setInterval(()=>persistBattle(true),30000);
  if(!running&&checkpointTimer!==null) {
    clearInterval(checkpointTimer);
    checkpointTimer=null;
  }
}

function tickBattle() {
  if(!battle) return;
  const active=battle.board.active;
  const extra=runningSince===null?0:Math.max(0,Date.now()-runningSince);
  const total=clockText(battle.elapsed.reduce((sum,n)=>sum+n,extra));
  const stateLabel=battle.board.result?'Final':runningSince===null?'Paused':'Running';
  const label=stateLabel+' · '+total+(battle.clocks?' · Active '+clockText(battle.elapsed[active]+extra):'');
  // Keep the full seat list off the live toolbar, even in a large game.
  const times=control('seat-times');
  times.hidden=!battle.clocks;
  if(battle.clocks&&control('table-display').open) {
    const lines=battle.elapsed.map((ms,i)=>'Seat '+(i+1)+' · '+battle.names[i]+' · '+
      clockText(ms+(i===active?extra:0))).join('\n');
    if(times.textContent!==lines) times.textContent=lines;
  } else if(times.textContent) times.textContent='';
  const output=control('elapsed');
  if(output.textContent!==label) output.textContent=label;
}
function hideOrders() {
  const dialog=control('orders');
  if(dialog.open) dialog.close();
  dialog.replaceChildren();
}
// Search the entire seat but build only one page of controls. Retain cards
// that still match so that editing a blind ID does not reset an open card.
function privateRosterSearch(dialog,toolbar,units,makeCard) {
  if(!units.length) return;
  const box=element('section','unit-details');
  const field=battleField(box,'Find my unit or blind','',()=>{});
  field.type='search';
  field.autocomplete='off';
  field.placeholder='Name, ID or sheet/cutout (2/3)';
  field.spellcheck=false;
  const filters=['All pieces','Duplicate blind IDs','Revealed','Concealed'];
  const advanced=battle.mode==='Advanced';
  const phase=battle.board.round+'/'+battle.board.step;
  if(advanced) filters.push('Ready','Spent','Pinned','Casualties','Transport links');
  const filter=battleField(box,'Show pieces',filters[0],()=>{start=0;refresh();},filters);
  battleButton(box,'Clear search',()=>{
    field.value='';
    filter.value=filters[0];
    start=0;
    refresh();
    field.focus();
  });
  // Keep lookup inside the private dialog. Closing it discards the query.
  const find=battleButton(toolbar,'Find piece',()=>{
    field.focus({preventScroll:true});
    field.select();
    field.scrollIntoView({block:'center'});
  });
  const status=element('p'),list=element('div','private-pieces');
  status.setAttribute('role','status');
  box.append(status);
  const size=40;
  let start=0;
  const previous=battleButton(box,'Previous pieces',()=>{start-=size;refresh();});
  const next=battleButton(box,'Next pieces',()=>{start+=size;refresh();});
  dialog.append(box,list);
  const entries=units.map(unit=>({unit,title:unit.key+' · '+byId.get(unit.id).name}));
  let mounted=new Map();
  function refresh() {
    const query=field.value.trim().toLowerCase();
    // Match exact cutout coordinates, so 1/2 never selects 11/20.
    const position=query.match(/^(\d+)\s*\/\s*(\d+)$/);
    const coordinate=position?Number(position[1])+'/'+Number(position[2]):'';
    const ids=new Set(),duplicates=new Set(),carriers=new Set();
    for(const u of units) if(u.link) carriers.add(u.link.key);
    for(const entry of entries) {
      const {unit}=entry;
      const id=unit.blind.trim().toLowerCase();
      if(id&&ids.has(id)) duplicates.add(id);
      ids.add(id);
    }
    // Check every piece before filtering, including duplicates on other pages.
    const matches=entries.filter(({unit,title})=>{
      const id=unit.blind.trim().toLowerCase();
      if(filter.value===filters[1]&&!duplicates.has(id)) return false;
      if(filter.value===filters[2]&&!unit.revealed) return false;
      if(filter.value===filters[3]&&unit.revealed) return false;
      switch(filter.value) {
        case 'Ready': if(unit.lost||unit.spent===phase) return false; break;
        case 'Spent': if(unit.lost||unit.spent!==phase) return false; break;
        case 'Pinned': if(unit.lost||!unit.pins) return false; break;
        case 'Casualties': if(!unit.lost) return false; break;
        case 'Transport links': if(!unit.link&&!carriers.has(unit.key)) return false; break;
      }
      const printed=unit.blindPosition||'';
      if(coordinate) return printed.replace(/\s/g,'')===coordinate||id===query;
      return !query||[title,id,printed].some(text=>text.toLowerCase().includes(query));
    });
    if(start>=matches.length) start=Math.max(0,Math.floor((matches.length-1)/size)*size);
    const current=new Map();
    for(const entry of matches.slice(start,start+size)) {
      const {unit,title}=entry;
      const view=mounted.get(unit)||makeCard(unit,refresh);
      const blind=unit.blind.trim();
      view.summary.textContent=title+(blind&&blind!==unit.key?' · blind '+blind:'')+
        (duplicates.has(blind.toLowerCase())?' · Duplicate ID':'')+
        (unit.revealed?' · Revealed':' · Concealed');
      if(advanced) {
        const flags=[unit.lost?'Casualty':unit.spent===phase?'Spent':'Ready',
          unit.pins?'Pins '+unit.pins:'',unit.link?unit.link.kind+' · '+unit.link.key:'',
          carriers.has(unit.key)?'Carrier / tower':''];
        view.summary.textContent+=' · '+flags.filter(Boolean).join(' · ');
      }
      current.set(unit,view);
    }
    // Avoid detaching focused controls when only a summary changed.
    const previousFocus=list.contains?.(document.activeElement)?document.activeElement:null;
    const old=[...mounted.keys()];
    if(old.length!==current.size||[...current.keys()].some((unit,i)=>unit!==old[i]))
      list.replaceChildren(...Array.from(current.values(),view=>view.card));
    if(previousFocus&&!previousFocus.isConnected&&list.isConnected) find.focus({preventScroll:true});
    mounted=current;
    const focused=document.activeElement;
    previous.hidden=next.hidden=matches.length<=size;
    previous.disabled=start===0;
    next.disabled=start+size>=matches.length;
    if(focused===next&&next.disabled) previous.focus();
    if(focused===previous&&previous.disabled) next.focus();
    const range=matches.length>size?(start+1)+'–'+(start+current.size)+' of ':'';
    status.textContent=range+matches.length+' matches · '+units.length+' pieces'+
      (duplicates.size?' · Check duplicate blind IDs: '+[...duplicates].join(', '):'');
  }
  field.addEventListener('input',()=>{start=0;refresh();});
  refresh();
  return refresh;
}

function passDevice(team) {
  const dialog=control('orders');
  const heading=element('h2','handoff-name','Pass to '+battle.names[team]);
  const recipient=teamTitle(playerSide(battle,team))+' · Seat '+(team+1);

  const prompt=element('p','','Hand over the device. Only the named player should reveal orders.');
  const toolbar=element('div','private-return');
  dialog.replaceChildren(toolbar,heading,element('strong','handoff-seat',recipient));
  const hide=battleButton(toolbar,'Hide and return',hideOrders);
  hide.classList.add('hide-orders');
  dialog.append(prompt);
  const reveal=battleButton(dialog,'Show my orders',()=>{
    // The reveal button disappears. Keep the exit reachable by keyboard
    // and never move focus directly into concealed information.
    hide.focus();
    reveal.remove();
    prompt.remove();
    heading.textContent='Private view · '+battle.names[team];
    // Viewing another seat's orders does not pass the turn or run timers.
    const order=playerOrder(battle.board);
    const next=order[(order.indexOf(team)+1)%order.length];
    battleButton(toolbar,'Hide and pass to seat '+(next+1),()=>passDevice(next));
    const refreshCommand=showCommand(dialog,battle,team);
    showPrivateHandout(dialog,battle,team);
    originalHandout(dialog,battle,team);
    dialog.append(element('p','',battle.orders[playerSide(battle,team)]||'No private orders.'));
    if(battle.board.step===0&&!battle.board.result) playerImport(dialog,team);
    const refreshLinks=battle.mode==='Advanced'?privateLogistics(dialog,battle,team,()=>refreshPieces()):()=>{};
    const teammates=battle.names.map((name,i)=>({name,i})).filter(p=>
      p.i!==team&&playerSide(battle,p.i)===playerSide(battle,team));
    rosterHandoff(dialog,battle,team,teammates);
    const refreshPieces=privateRosterSearch(dialog,toolbar,battle.units.filter(u=>u.team===team),(u,refresh)=>{
      const tile=byId.get(u.id);
      const card=element('details','unit-details');
      const summary=element('summary');
      card.append(summary,
        element('p','',[tile.faction,tile.profile?.stats,...(tile.profile?.lines||[])].filter(Boolean).join(' · ')));
      if(u.blindPosition) card.append(element('p','','Printed blind · sheet / cutout '+u.blindPosition));
      const disclose=battleButton(card,u.revealed?'Conceal':'Reveal on dashboard',()=>{
        u.revealed=!u.revealed;
        disclose.textContent=u.revealed?'Conceal':'Reveal on dashboard';
        persistBattle();
        showSession();
        refresh();
      });
      if(battle.mode==='Advanced') {
        const phase=battle.board.round+'/'+battle.board.step;
        for(const [key,label] of Object.entries({pins:'Pins',ammo:'Ammunition',condition:'Conditions',transport:'Transport / passengers',notes:'Notes',blind:'Blind ID'})) {
          battleField(card,label,u[key],v=>{u[key]=key==='pins'?Number(v):v; persistBattle();if(key==='pins') refreshLinks();if(key==='blind'||key==='pins') refresh();},key==='pins'?[0,1,2,3,4,5,6]:null);
        }
        battleField(card,'Status',u.lost?'Casualty':'In play',v=>{
          u.lost=v==='Casualty';
          persistBattle();
          refreshLinks();
          refreshCommand();
          refresh();
        },['In play','Casualty']);
        battleField(card,'Activation',u.spent===phase?'Spent':'Ready',v=>{u.spent=v==='Spent'?phase:''; persistBattle();refresh();},['Ready','Spent']);
      }
      if(battle.board.step===0&&!battle.board.result) for(const player of teammates) {
        battleButton(card,'Assign to '+player.name,()=>{
          const count=transferGroup(battle,u,player.i);
          persistBattle(); hideOrders(); showSession();
          control('battle-status').textContent=count+' piece(s) assigned to '+player.name+'.';
        });
      }
      return {card,summary};
    });
  },true);
  reveal.classList.add('reveal-orders');
  reveal.setAttribute('aria-label','Show my orders · '+battle.names[team]+' · '+recipient);
  if(!dialog.open) dialog.showModal();
  dialog.scrollTop=0;
  hide.focus({preventScroll:true});
}

function publicScores(board) {
  return board.scores.map((vp,i)=>teamTitle(i)+' '+vp+' VP').join(' · ');
}

// A board update replaces the session DOM. Restore keyboard focus by action
// and seat, never by player name or a label that changes with the phase.
const turnTaps=new WeakMap();
function tableButton(parent,key,label,action,primary=false) {
  const button=battleButton(parent,label,event=>{
    // A phase change rebuilds the bar and may put Pass under the second tap.
    // Share the guard across both controls, never across games or score edits.
    if((key==='pass'||key==='advance')&&event?.detail>0) {
      const last=turnTaps.get(battle);
      if(last&&event.timeStamp-last.time<350&&event.timeStamp>=last.time&&
          Math.hypot(event.clientX-last.x,event.clientY-last.y)<16) return;
      turnTaps.set(battle,{time:event.timeStamp,x:event.clientX,y:event.clientY});
    }
    const focused=document.activeElement===button;
    action();
    const board=battle.board;
    const actor=battle.names[board.active];
    const turn=board.result||(actor.length>24?'Seat '+(board.active+1):actor)+' active';
    control('table-feedback').textContent=[
      'Round '+board.round,battleSteps[board.step][0],turn,
      publicScores(board),
      key==='clock'?(runningSince===null?'Clock paused':'Clock running'):''
    ].filter(Boolean).join(' · ');
    const receipt=control('session').querySelector('.action-receipt');
    if(receipt) {
      receipt.textContent=key==='pass'?'Turn passed · '+turn:
        key==='advance'?battleSteps[board.step][0]+' · '+turn+' · Undo to go back':
        key==='clock'?(runningSince===null?'Clock paused':'Clock running'):
        key.startsWith('night-')||key.startsWith('score-')?
          publicScores(board):label+' applied';
    }
    if(!focused) return;
    const find=id=>control('session').querySelector('[data-table-action="'+id+'"]');
    let target=find(key);
    // The last undo or redo disables itself. Offer the reverse action.
    if(target?.disabled&&(key==='undo'||key==='redo')) target=find(key==='undo'?'redo':'undo');
    target?.focus();
  },primary);
  button.dataset.tableAction=key;
  return button;
}

function turnName(name) {
  const full=element('strong','',name);
  const letters=Array.from(name);
  if(letters.length<=24) return full;
  const details=element('details','turn-name');
  details.append(element('summary','',letters.slice(0,16).join('')+'…'),full);
  return details;
}

function appendTurnOrder(parent,table,title) {
  const order=playerOrder(table.board).map(i=>table.names[i]).join(' → ');
  if(order.length<52) {
    parent.append(element('p','turn-order',title+' · '+order));
    return;
  }
  const list=element('details','turn-order');
  list.append(element('summary','',title+' · '+table.names.length+' seats'),element('p','',order));
  parent.append(list);
}

function phaseTools(panel,b) {
  if(gameNight||b.result||b.step<3||b.step>7) return;
  const tools=element('div','battle-row phase-tools');
  const orders=battleButton(tools,'Private view · Seat '+(b.active+1),()=>passDevice(b.active));
  orders.setAttribute('aria-haspopup','dialog');
  if(b.step===4||b.step===7) {
    const volley=battleButton(tools,'Open volley',()=>{volley.focus();control('night-rules').click();});
    volley.setAttribute('aria-haspopup','dialog');
  }
  panel.append(tools);
}

function passTurnLabel(seat) {
  const name=battle.names[seat];
  // Use the seat for ambiguous names and keep very long rosters out of the action bar.
  if(name.length>36) return 'Pass turn to '+teamTitle(playerSide(battle,seat))+' · Seat '+(seat+1);
  return 'Pass turn to '+name+(battle.names.indexOf(name)!==battle.names.lastIndexOf(name)?' · Seat '+(seat+1):'');
}

function tableActions(panel,b,next,act,refreshTurn) {
  const actions=element('div','battle-row phase-actions');
  const utility=element('div','battle-row night-utility');
  const receiver=nextPlayer(b);
  const passLabel=passTurnLabel(receiver);
  const nextPhase=battleSteps[next.step][0];
  const advanceLabel=next.round!==b.round?'Start round '+next.round+' · '+nextPhase:'Next phase · '+nextPhase;
  const clock=tableButton(utility,'clock',runningSince===null?'Resume clock':'Pause',()=>{
    settleClock();
    runningSince=runningSince===null?Date.now():null;
    persistBattle();
    clock.textContent=runningSince===null?'Resume clock':'Pause';
    syncBattleTimers();
    tickBattle();
  });
  clock.disabled=Boolean(b.result);
  const pass=tableButton(actions,'pass',passLabel,()=>{
    const patch=passTurnPatch(battle.board);
    if(!refreshTurn) return act('Pass turn',patch);
    changeBoard('Pass turn',patch);
    refreshTurn();
    pass.textContent=passTurnLabel(nextPlayer(battle.board));
  },b.step>=3&&b.step<8);
  pass.disabled=Boolean(b.result);
  const advance=tableButton(actions,'advance',advanceLabel,()=>{
    // Notes can change without redrawing the controls. Advance the live board.
    act(battleSteps[next.step][0],advanceBoard(battle.board));
    if(control('announce').checked && window.speechSynthesis) window.speechSynthesis.speak(new SpeechSynthesisUtterance(battleSteps[next.step][0]));
  },b.step<3||b.step===8);
  advance.disabled=Boolean(b.result);
  if(b.step<3||b.step===8) actions.replaceChildren(advance,pass);
  for(const redo of [false,true]) tableButton(utility,redo?'redo':'undo',redo?'Redo':'Undo',()=>{
    rewindBoard(redo); showSession();
  }).disabled=!(redo?battle.future:battle.past).length;
  const receipt=element('small','action-receipt');
  receipt.setAttribute('aria-hidden','true'); // Full announcement is in table-feedback.
  actions.hidden=Boolean(b.result);
  panel.append(actions,receipt,utility);
  phaseTools(panel,b);
}

// Only shared information belongs here. Let the players adjudicate victory
// and retain an explicit option to continue past a scenario's round limit.
function roundReview(panel,table,act) {
  const box=element('section','round-review');
  const b=table.board;
  const limit=table.limit&&b.round>=table.limit;
  box.append(element('h3','',limit?'Round limit reached':'Round review'),
    element('p','','Check objectives, casualties and pending arrivals before continuing.'));
  if(gameNight&&controlSites.has(table.missionId)) {
    const note=b.controlReport?controlOutcome(table.missionId,b):'Check objective control in standard Play.';
    box.append(element('p','',note));
  }
  const scores=element('strong','review-scores');
  box.append(scores);
  function refresh() {
    scores.textContent=publicScores(table.board);
  }
  refresh();
  const row=element('div','battle-row');
  const choice=battleField(row,'Result','Choose outcome',()=>{record.disabled=choice.selectedIndex<1;},
    ['Choose outcome',teamTitle(0)+' victory',teamTitle(1)+' victory','Draw']);
  const record=battleButton(row,'End game',()=>{
    if(choice.selectedIndex<1) return;
    act('Result',{result:choice.value});
    control('table-feedback').textContent='Game ended · '+choice.value;
    control('session').querySelector?.('[data-table-action="undo"]')?.focus();
  });
  record.disabled=true;
  box.append(row);
  panel.append(box);
  return refresh;
}

function showSession() {
  showTurnScene();
  syncBattleTimers();
  const panel=control('session');
  control('table-feedback').textContent='';
  panel.replaceChildren();
  for(const id of ["checkpoint","export-table"]) control(id).disabled=!battle;
  control('battle-live').hidden=!battle;
  control('save-session').disabled=!battle;
  control('new-table').textContent=state.pages.length?'Start from builder':'Build an army';
  control('builder-hint').textContent=state.pages.length
    ?'Use the current list and printed blind IDs. An unassigned army joins BLUFOR.'
    :'Choose units in Armies first, or start an empty table to import each side.';
  control('assistant').classList.toggle('night-mode',Boolean(battle&&gameNight));
  control('game-night').textContent=gameNight?'Exit Game Night':'Game Night';
  control('game-night').setAttribute('aria-pressed',String(gameNight));
  control('teach-game').textContent=teaching?'Teaching on':'Teaching off';
  control('teach-game').setAttribute('aria-pressed',String(teaching));
  panel.hidden=!battle;
  if(!battle) {
    control('play-controls').open=true;
    return;
  }
  const b=battle.board;
  const [phase,page,guide]=battleSteps[b.step];
  const next=advanceBoard(b);
  function act(event,patch) {changeBoard(event,patch); showSession();}
  if(gameNight) return showGameNight(panel,battle,next,act);

  const banner=element('div','battle-banner');
  const turn=element('div','turn-strip');
  turn.setAttribute('role','heading');
  turn.setAttribute('aria-level','2');
  turn.append(element('span','','Round '+b.round+(battle.limit?' / '+battle.limit:'')+' · '+phase),
    b.result?element('strong','',b.result):turnName(battle.names[b.active]));
  if(!b.result) turn.append(element('span','turn-seat',teamTitle(playerSide(battle,b.active))+' · Seat '+(b.active+1)));
  turn.append(element('span','turn-scores',publicScores(b)));
  panel.append(turn);
  banner.append(element('small','',[battle.title,battle.table].filter(Boolean).join(' · ')));
  appendTurnOrder(banner,battle,'Initiative');
  const fixedInitiative=battle.missionId==='bauza';
  const scriptedDeployment=openingPlans.has(battle.missionId)&&
    !openingPlans.get(battle.missionId).some(([key])=>key==='deploymentRoll');
  if(!teaching&&fixedInitiative&&b.step<=2) {
    banner.append(element('p','','Gray deploys first. Blue always has initiative. Use team turns under FM 1-8X-1 p. 5.'));
  } else if(!teaching&&scriptedDeployment&&b.step===1) {
    banner.append(element('p','',briefings[battle.missionId][1]));
  } else if(!teaching&&(battle.mode==='Guided'||b.step<3)) banner.append(element('p','',guide+' (FM 1-8X p. '+page+')'));
  if(!b.result&&[3,4].includes(b.step)) banner.append(element('p','',b.step===3?
    'Private view · Record calls and withdrawals before Fire.':
    'Private view · Check due attacks. Pass turn advances the next player’s timers. Resolve all attacks before Maneuver.'));
  if(!b.result&&b.step===8) roundReview(panel,battle,act);
  const commands=element('div','turn-actions');
  tableActions(commands,b,next,act);
  const desk=element('div','turn-desk');
  desk.append(commands,banner);
  panel.append(desk);
  if(teaching&&!b.result) panel.append(teachPhase(battle));
  if(b.result) {
    const summary=postgameSummary(battle);
    battleButton(summary,'Save for replay',()=>{
      control('play-library').open=true;
      if(!control('clear-session-filters').hidden) control('clear-session-filters').click();
      const field=control('session-name');
      if(!field.value.trim()) field.value=(battle.title+' · Round '+b.round).slice(0,80);
      field.focus();
      field.select();
      control('library-status').textContent='Choose a unique name and save the snapshot. Play again keeps the finished result.';
    });
    panel.append(summary);
  }
  showSetupGuide(panel,battle);
  if(!fixedInitiative&&(!scriptedDeployment||b.step===2)&&b.step<=2&&!b.result) panel.append(initiativePanel(battle,act));
  if(battle.brief.length) {
    const briefing=element('details','unit-details');
    briefing.open=false;
    briefing.append(element('summary','','Scenario briefing'));
    for(const line of battle.brief) briefing.append(element('p','',line));
    panel.append(briefing);
  }
  const reminders=element('div','turn-notes');
  function updateReminders() {
    reminders.replaceChildren();
    if(battle.board.objectives) reminders.append(element('p','','Control · '+battle.board.objectives));
    if(battle.board.reserves) reminders.append(element('p','','Reinforcements · '+battle.board.reserves));
  }
  updateReminders();
  panel.append(reminders);
  showSearch(panel,battle,act);
  showReinforcements(panel,battle,act);
  showObjectiveCheck(panel,battle,act);
  showMissionTotals(panel,battle,act);
  const sides=element('div','battle-sides');
  battle.names.forEach((name,i)=>{
    const side=element('section',i===b.active?'acting':'');
    const team=playerSide(battle,i);
    const label=battle.names.length>2?name+' · '+teamTitle(team):name;
    side.append(element('h3','',label+' · '+b.scores[team]+' VP'));
    const seatLabel=label+' · Seat '+(i+1);
    for(const n of [-1,1]) {
      const change=n>0?'+1 VP':'−1 VP';
      tableButton(side,'score-'+i+'-'+n,change,()=>{
        const scores=b.scores.slice();
        scores[team]+=n;
        act(name+' score '+scores[team],{scores});
      }).setAttribute('aria-label',change+' · '+seatLabel);
    }
    if(!fixedInitiative||team===0) tableButton(side,'initiative-'+i,'Set initiative',()=>{
      const order=[i,...playerOrder(b).filter(id=>id!==i)];
      act(name+' initiative',{first:i,active:i,order});
    }).setAttribute('aria-label','Set initiative · '+seatLabel);
    const orders=battleButton(side,'Private view',()=>passDevice(i));
    orders.setAttribute('aria-label','Private view · '+seatLabel);
    orders.setAttribute('aria-haspopup','dialog');
    for(const u of battle.units) if(u.team===i&&u.revealed) side.append(element('p','',u.key+' · '+byId.get(u.id).name));
    sides.append(side);
  });
  panel.append(sides);
  const statusLine=control('battle-status');
  const fields=element('div','battle-row');
  for(const [key,title] of Object.entries({objectives:'Objective ownership',reserves:'Reinforcements',result:'Result'})) {
    const target=key==='result'?element('details','unit-details'):fields;
    if(key==='result') {
      target.append(element('summary','','Custom result'));
      fields.append(target);
    }
    battleField(target,title,b[key],v=>{
      const saved=changeBoard(title,{[key]:v});
      if(key==='result') showSession();
      else {
        updateReminders();
        panel.querySelector('[data-table-action="undo"]').disabled=false;
        panel.querySelector('[data-table-action="redo"]').disabled=true;
        statusLine.textContent=title+(saved?' saved.':' updated in memory.');
        panel.querySelector('.action-receipt').textContent=statusLine.textContent;
      }
    });
  }
  panel.append(fields);
  const setup=element('details','unit-details');
  setup.open=b.step===0;
  setup.append(element('summary','','Table and players'));
  battleField(setup,'Mode',battle.mode,v=>{battle.mode=v; persistBattle(); showSession();},['Standard','Guided','Advanced']);
  battle.names.forEach((name,i)=>battleField(setup,teamTitle(playerSide(battle,i))+' · '+(i+1),name,v=>{
    battle.names[i]=v.trim()||name; persistBattle(); showSession();
  }));
  playerSetup(battle,setup);
  battleField(setup,'Map / table',battle.table,v=>{battle.table=v; persistBattle(); showSession();});
  battleField(setup,'Round limit (0 = none)',battle.limit,v=>{
    if(Number.isInteger(+v)&&+v>=0&&+v<=999) battle.limit=+v;
    persistBattle(); showSession();
  });
  battleField(setup,'Player clocks',battle.clocks?'On':'Off',v=>{battle.clocks=v==='On'; persistBattle(); tickBattle();},['Off','On']);
  if(b.step===0&&!b.result) {
    // Keep player assignment next to the opening checks.
    const anchor=panel.querySelector?.('.setup-step')||panel.querySelector?.('.night-utility');
    if(anchor) anchor.after(setup);
    else panel.append(setup);
  } else panel.append(setup);
  const history=element('details','unit-details');
  history.append(element('summary','','Recent table actions'));
  for(const entry of [...battle.past,b].reverse()) history.append(element('p','','R'+entry.round+' · '+battleSteps[entry.step][0]+' · '+entry.event));
  panel.append(history);
  tickBattle();
}

function installBattle(next, requireSave=false) {
  // Keep a running game and its private state intact if the replacement
  // cannot be stored. A fresh table can still start in memory-only mode.
  const saved=storeTable(next);
  if(!saved&&(battle||requireSave||!control('table-conflict').hidden)) {
    control('battle-status').textContent=battle
      ?'Could not save the replacement. Current game kept. Export a private save and check storage.'
      :'Could not open the snapshot. Check storage and retry.';
    return false;
  }
  hideOrders();
  runningSince=null;
  gameNight=false;
  battle=next;
  control('play-controls').open=false;
  control('play-library').open=false;
  control('table-unsaved').hidden=saved;
  showSession();
  control('checkpoint-status').textContent='';
  control('battle-status').textContent=saved?'Table loaded. Clock paused.':'Playing in memory. Export a private save before leaving.';
  return true;
}
function updateCheckpointAvailability() {
  const available=readPreference(checkpointKey)!==null;
  control('restore-table').disabled=!available;
  control('checkpoint-empty').hidden=available;
  control('checkpoint-present').hidden=!available;
  control('checkpoint').textContent=available?'Replace checkpoint':'Save checkpoint';
}

function battleFromBuilder() {
  return newBattle(byPreset.get(state.loadedPreset),state.pages);
}

function initializeDashboard() {
  updateCheckpointAvailability();
  control('play-controls').addEventListener('toggle',()=>{
    if(control('play-controls').open) updateCheckpointAvailability();
  });
  control('table-display').addEventListener('toggle',tickBattle);
  initializeSessions();
  initializeGameNight();
  const status=control('battle-status');
  control('retry-table').addEventListener('click',()=>{
    status.textContent=persistBattle()?'Table saved.':'Save failed. Export a private save.';
  });
  const saved=tableBase=readPreference(battleKey);
  if(saved) {
    try {battle=parseBattle(saved); tableSnapshot=JSON.stringify(battle);}
    catch {status.textContent='Saved table could not be restored.';}
  }
  control('play-controls').open=!battle;
  control('empty-table').addEventListener('click',async()=>{
    if(battle&&!await confirmAction('Replace the current table with an empty game?', 'Start empty game')) return;
    installBattle(newBattle(null,[]));
  });
  // Preserve manual sheet order and blind pairing. Loading the preset
  // again would generate a different layout and potentially different IDs.
  async function startFromBuilder() {
    if(battle&&!await confirmAction('Replace this table with the current builder list?', 'Replace table')) return;
    if(!installBattle(battleFromBuilder())) return;
    if(location.hash!=='#assistant') location.hash='#assistant';
  }
  control('new-table').addEventListener('click',()=>{
    if(state.pages.length) return startFromBuilder();
    location.hash='#builder';
  });
  control('play-layout').addEventListener('click',startFromBuilder);
  control('home-layout').addEventListener('click',startFromBuilder);
  const checkpointStatus=control('checkpoint-status');
  control('checkpoint').addEventListener('click',async()=>{
    if(!battle) return;
    checkpointStatus.textContent='';
    const key='firelock.'+checkpointKey;
    const current=battle;
    try {
      const previous=readStored(key);
      if(previous!==null&&!await confirmAction('Replace the saved checkpoint with the current game? This cannot be undone.', 'Replace checkpoint', true)) return;
      if(current!==battle||readStored(key)!==previous) {
        checkpointStatus.textContent='The game or checkpoint changed. Nothing was replaced.';
      } else {
        settleClock();
        const value=JSON.stringify(current);
        // Only replace the recovery copy with a game the importer can reopen.
        parseBattle(value);
        writeStored(key,value);
        checkpointStatus.textContent='Checkpoint saved.';
        persistBattle();
      }
    } catch {
      checkpointStatus.textContent='Checkpoint failed. Export a private save before leaving.';
    }
    updateCheckpointAvailability();
  });
  async function restore(raw) {
    try {
      const next=parseBattle(raw);
      if(!battle||await confirmAction('Replace the current game with this save?', 'Load save')) installBattle(next);
    } catch {status.textContent='Cannot load this save. Check the file and game edition.';}
  }
  control('restore-table').addEventListener('click',()=>restore(readPreference(checkpointKey)));
  control('load-table').addEventListener('change',async event=>{
    const file=event.target.files[0];
    event.target.value='';
    if(!file) return;
    if(file.size>12000000) {status.textContent='File exceeds 12 MB.'; return;}
    try {await restore(await file.text());} catch {status.textContent='Cannot read this file.';}
  });
  control('rescue-table').addEventListener('click',()=>control('export-table').click());
  control('export-table').addEventListener('click',()=>{
    persistBattle();
    const link=element('a');
    link.href=URL.createObjectURL(new Blob([JSON.stringify(battle)],{type:'application/json'}));
    link.download='Firelock-game-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  });
  control('orders').addEventListener('close',()=>{if(!control('orders').open) control('orders').replaceChildren();});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden) {hideOrders(); if(battle) persistBattle(true);}
    else if(!control('assistant').hidden) tickBattle();
    syncBattleTimers();
  });
  window.addEventListener('beforeunload',event=>{
    if(battle&&!control('table-unsaved').hidden&&!persistBattle()) {
      event.preventDefault();
      event.returnValue=true;
    }
  });
  window.addEventListener('pagehide',()=>{hideOrders(); if(battle) persistBattle(true);});
  const full=control('table-full');
  full.hidden=!document.fullscreenEnabled;
  document.addEventListener('fullscreenchange',()=>{
    full.textContent=document.fullscreenElement?'Exit fullscreen':'Fullscreen';
  });
  full.addEventListener('click',async()=>{
    try {
      if(document.fullscreenElement) await document.exitFullscreen();
      else await control('assistant').requestFullscreen();
    } catch {status.textContent='Fullscreen unavailable.';}
  });
  const awake=control('keep-awake');
  awake.hidden=!window.navigator?.wakeLock;
  let lock;
  awake.addEventListener('click',async()=>{
    try {
      if(lock) return await lock.release();
      lock=await navigator.wakeLock.request('screen');
      awake.textContent='Allow sleep';
      lock.addEventListener('release',()=>{lock=null; awake.textContent='Keep awake';});
    } catch {status.textContent='Screen wake lock unavailable.';}
  });
}
