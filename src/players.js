// Existing two-player saves index every field by side. Additional seats keep
// independent clocks and roster ownership while scoring for one of two sides.
const playerSide=(table,index)=>table.teams?.[index]??index;
const teamTitle=index=>index===0?'BLUFOR':'GRAYFOR';
const playerOrder=board=>board.order||[board.first,1-board.first];
function nextPlayer(board) {
  const order=playerOrder(board);
  return order[(order.indexOf(board.active)+1)%order.length];
}

function addPlayer(table,team,name) {
  if(table.board.step!==0||table.board.round!==1||table.board.result) throw Error('Add players during table setup.');
  if(![0,1].includes(team)||!name.trim()||table.names.includes(name.trim())) throw Error('Choose a side and a distinct player name.');
  const index=table.names.length;
  if(index>=64) throw Error('This table already has 64 players.');
  function extend(board) {return {...board,order:[...playerOrder(board),index]};}
  table.teams=[...(table.teams||[0,1]),team];
  table.names.push(name.trim());
  table.elapsed.push(0);
  table.board=extend(table.board);
  table.past=table.past.map(extend);
  table.future=[];
}

// FM 1-8X p. 31. Sort only within each unresolved tie. A six on a
// tie-break cannot overtake someone who already won the original roll.
function resolveInitiative(groups,rolls) {
  return groups.flatMap(group=>{
    if(group.length===1) return [group];
    const bins=Array.from({length:6},()=>[]);
    for(const player of group) {
      const roll=rolls[player];
      if(!Number.isInteger(roll)||roll<1||roll>6) throw Error('Enter a D6 result for every listed player.');
      bins[6-roll].push(player);
    }
    return bins.filter(bin=>bin.length);
  });
}

function initiativePanel(table,apply) {
  const box=element('details','unit-details');
  box.open=table.board.step===2;
  const body=element('div');
  const order=playerOrder(table.board).map(i=>table.names[i]).join(' → ');
  box.append(element('summary','','Enter initiative rolls'),
    element('p','','Current order · '+order),body,element('small','','FM 1-8X p. 31'));
  let groups=[playerOrder(table.board)];
  function draw() {
    body.replaceChildren();
    const inputs=[];
    for(const group of groups) {
      if(group.length===1) {
        body.append(element('p','',table.names[group[0]]+' · order fixed'));
        continue;
      }
      const row=element('div','battle-row');
      for(const i of group) {
        inputs[i]=battleField(row,table.names[i],'—',()=>{},['—',1,2,3,4,5,6]);
      }
      body.append(row);
    }
    const status=element('p');
    status.setAttribute('role','status');
    battleButton(body,'Resolve rolls',()=>{
      try {
        groups=resolveInitiative(groups,inputs.map(input=>Number(input.value)));
        if(groups.some(group=>group.length>1)) {
          draw();
          body.append(element('p','','Reroll only the players still tied in each group.'));
        } else {
          const order=groups.flat();
          apply('Initiative rolls',{order,first:order[0],active:order[0]});
        }
      } catch(error) {status.textContent=error.message;}
    },true);
    battleButton(body,'Reset rolls',()=>{groups=[playerOrder(table.board)];draw();});
    body.append(status);
  }
  draw();
  return box;
}

function playerSetup(table,setup) {
  if(table.board.step!==0||table.board.result) return;
  const row=element('div','battle-row');
  const name=battleField(row,'New player','',()=>{});
  const side=battleField(row,'Team','BLUFOR',()=>{},['BLUFOR','GRAYFOR']);
  const status=element('p');
  status.setAttribute('role','status');
  battleButton(row,'Add player',()=>{
    try {
      addPlayer(table,side.value==='GRAYFOR'?1:0,name.value);
      persistBattle();
      showSession();
    } catch(error) {status.textContent=error.message;}
  });
  setup.append(row,status,element('p','','Players share team scores and orders. Use Private view to load an individual army or assign pieces to a teammate.'));
}

// Parse a list independently of the builder. IDs for imported pieces must
// stay distinct from printed key IDs and previously transferred pieces.
function playerArmy(table,owner,text) {
  const army=parseArmy(text);
  const units=table.units.filter(u=>u.team!==owner);
  const sides=new Set([...army.roster.keys()].map(key=>rosterEntry(key).side));
  if(sides.size!==1) throw Error('Import one force at a time.');
  const reserved=new Set(units.map(u=>u.key));
  const added=[];
  let serial=0;
  for(const [key,count] of army.roster) {
    const {tile}=rosterEntry(key);
    if(tile.blind) continue;
    if(units.length+added.length+count>10000) throw Error('Table exceeds 10,000 pieces.');
    for(let n=0;n<count;n++) {
      let id;
      do {id='P'+(owner+1)+'-'+String(++serial).padStart(2,'0');} while(reserved.has(id));
      added.push({key:id,id:tile.id,team:owner,blind:'',revealed:false,pins:0,ammo:'',condition:'',transport:'',notes:'',lost:false,spent:''});
    }
  }
  if(!added.length) throw Error('Choose a list containing units.');
  return {units:units.concat(added),added};
}

function playerImport(dialog,owner) {
  const table=battle;
  const box=element('details','unit-details');
  box.append(element('summary','','Import my army'),element('p','','Use a single force. This replaces only your pieces. Imported IDs are local to this game. Enter printed blind IDs in Advanced mode.'));
  const text=element('textarea');
  text.rows=5;
  text.placeholder='Paste army text or JSON';
  text.setAttribute('aria-label','Army text or JSON');
  const file=element('input');
  file.type='file';
  file.accept='.txt,.json';
  file.setAttribute('aria-label','Open army file');
  const status=element('p');
  status.setAttribute('role','status');
  box.append(text,file,status);
  let preview;
  function reset() {preview=null;accept.disabled=true;status.textContent='';}
  text.addEventListener('input',reset);
  file.addEventListener('change',async()=>{
    reset();
    const selected=file.files[0];
    if(!selected) return;
    try {
      if(selected.size>1000000) throw Error('Choose an army file under 1 MB.');
      text.value=await selected.text();
      reset();
    } catch(error) {status.textContent=error.message;}
  });
  battleButton(box,'Check army',()=>{
    reset();
    try {
      preview=playerArmy(table,owner,text.value);
      const factions=new Set(preview.added.map(u=>byId.get(u.id).faction));
      status.textContent=preview.added.length+' pieces · '+[...factions].join(', ');
      accept.disabled=false;
    } catch(error) {status.textContent=error.message;}
  });
  const accept=battleButton(box,'Replace my pieces',()=>{
    if(!preview||battle!==table||!dialog.open) return;
    table.units=preview.units;
    persistBattle();hideOrders();showSession();
    control('battle-status').textContent='Player roster updated.';
  },true);
  accept.disabled=true;
  dialog.append(box);
}

// Reassign an entire private roster without splitting transport chains.
// Keep the sender's player seat, clock and initiative position unchanged.
function rosterHandoff(dialog,table,owner,teammates) {
  const units=table.units.filter(u=>u.team===owner);
  if(!units.length||!teammates.length||table.board.step!==0||table.board.result) return;
  const box=element('details','unit-details');
  box.append(element('summary','','Transfer my roster'),
    element('p','','Transfers all pieces, including blind IDs and private unit notes. Your player seat stays at the table.'));
  const choices=teammates.map(p=>(p.i+1)+' · '+p.name);
  const select=battleField(box,'Recipient',choices[0],()=>{pending=null;prompt.textContent='';},choices);
  const prompt=element('p','');
  prompt.setAttribute('role','status');
  let pending=null;
  battleButton(box,'Transfer all pieces',()=>{
    if(battle!==table||!dialog.open||table.board.step!==0||table.board.result) return;
    const to=teammates[choices.indexOf(select.value)];
    if(!to||playerSide(table,to.i)!==playerSide(table,owner)) return;
    if(pending!==to) {
      pending=to;
      prompt.textContent='Press again to give '+units.length+' pieces to '+to.name+'.';
      return;
    }
    const next={...table,units:table.units.map(u=>u.team===owner?{...u,team:to.i}:u)};
    settleClock();
    if(!savePreference(battleKey,JSON.stringify(next))) {
      prompt.textContent='Could not save. No pieces moved.';
      pending=null;
      return;
    }
    control('table-unsaved').hidden=true;
    table.units=next.units;
    hideOrders();showSession();
    control('battle-status').textContent='Roster transferred to '+to.name+'.';
  });
  box.append(prompt);
  dialog.append(box);
}
