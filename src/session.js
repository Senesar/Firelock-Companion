// FM 1-8X chapter 5. Initiative is decided at the table, never by a timer.
const battleSteps = [
  ['Table setup',29,'Set out terrain, objectives and markers. Agree on victory conditions and assign sides.'],
  ['Deployment',32,'Check special deployment instructions. Roll initiative, rerolling ties unless the scenario overrides the order.'],
  ['Initiative',31,'Set the order for this round. Highest D6 acts first in each phase. Reroll matching results only.'],
  ['Support',33,'Alternate support calls in initiative order. Resolve scheduled missions and check reserves.'],
  ['Fire',36,'Check spotting, range, ammunition and pins. Resolve pending time-to-target attacks before leaving Fire.'],
  ['Maneuver',42,'Check command tokens, movement restrictions, transports and charges.'],
  ['Identification',45,'Check which blinds are identified. Reveal only the corresponding pieces.'],
  ['Close combat',46,'Resolve engagements in contact and check reforms, overruns and dogfights.'],
  ['Objective',48,'Check control, casualties, reinforcements and victory before continuing.']
];
const battleKey='battle.'+game.version;
const checkpointKey=battleKey+'.checkpoint';
const battleLimits={hackensack:6,hill9:8,beast:8,zaroj:9,manoel:5};
let battle=null, runningSince=null;
function freshUnit(key,id,team,blindPosition='') {
  return {key,id,team,blind:blindPosition?key:'',blindPosition,revealed:false,
    pins:0,ammo:'',condition:'',transport:'',notes:'',lost:false,spent:''};
}

// Allowlist printed identifiers only. A completed table contains private edits,
// transport links and histories that must never become the next setup.
function replayBattle(source) {
  const next=newBattle(byPreset.get(source.missionId),[]);
  next.title=source.title;
  next.brief=[...source.brief];
  next.limit=source.limit;
  next.units=source.units.map(u=>freshUnit(u.key,u.id,playerSide(source,u.team),u.blindPosition));
  return parseBattle(JSON.stringify(next));
}
function newBattle(preset,pages) {
  const custom=preset?.custom;
  const units=makeKeyRows(pages).filter(r=>!r.tile.blind).map(r=>
    freshUnit(r.id,r.tile.id,r.tile.force?.side==='gray'?1:0,r.blindPosition));
  const limit=Number(custom?.rounds || battleLimits[preset?.id] || 0);
  return {schema:1,version:game.version,title:preset?.title||'Open play',brief:preset?missionLines(preset):[],
    missionId:preset&&!custom?preset.id:"",
    orders:[custom?.blueNotes||'',custom?.grayNotes||''],units,mode:'Standard',clocks:false,
    names:['BLUFOR','GRAYFOR'],table:'',limit:Number.isInteger(limit)&&limit>0&&limit<=999?limit:0,
    elapsed:[0,0],past:[],future:[],board:{round:1,step:0,first:0,active:0,scores:[0,0],
      objectives:'',reserves:custom?.reserves||'',result:'',event:'Table setup'}};
}

function advanceBoard(board) {
  const next={...board,step:board.step+1,active:board.first};
  if(next.step===battleSteps.length) {next.round++; next.step=2; delete next.fireTurns; delete next.tripwires; carryControl(next);}
  return next;
}

// Clocks measure actual time. Correcting a score or phase must never rewind a clock.
function settleClock(now=Date.now()) {
  if(runningSince===null) return;
  battle.elapsed[battle.board.active]+=Math.max(0,now-runningSince);
  runningSince=now;
}
// Keep the original bytes for conflict detection, even if parsing upgraded a legacy save.
let tableBase=null, tableSnapshot=null;
function storeTable(next, idle=false) {
  const raw=JSON.stringify(next);
  if(idle&&raw===tableSnapshot) return true;
  try {
    if(!canWriteHere()||readStored('firelock.'+battleKey)!==tableBase) {
      control('table-conflict').hidden=false;
      return false;
    }
    writeStored('firelock.'+battleKey,raw);
  } catch {return false;}
  tableBase=tableSnapshot=raw;
  control('table-conflict').hidden=true;
  return true;
}
function persistBattle(idle=false) {
  settleClock();
  // Keep the warning separate from transient phase and action feedback.
  const saved=storeTable(battle,idle===true);
  control('table-unsaved').hidden=saved;
  return saved;
}
function changeBoard(event,changes) {
  settleClock();
  // A single score ledger survives the 100-action history cap. Undo hides
  // later scores for redo. A new branch discards those later scores.
  if(battle.roundScores) battle.roundScores=battle.roundScores.filter(row=>row.round<battle.board.round);
  if(changes.round>battle.board.round) {
    const ledger=battle.roundScores??=[];
    ledger.push({round:battle.board.round,scores:[...battle.board.scores]});
    if(ledger.length>1000) ledger.shift();
  }
  battle.past.push(battle.board);
  if(battle.past.length>100) battle.past.shift();
  battle.future=[];
  // A round transition is a complete board. Merging it into the previous
  // board would resurrect cleared control reports, fire turns and tripwires.
  const rollover=battle.board.step===8&&changes.step===2&&changes.round===battle.board.round+1;
  battle.board=rollover?{...changes,event}:{...battle.board,...changes,event};
  if(battle.board.step===3) startCommandRound(battle);
  if(battle.board.result) runningSince=null;
  return persistBattle();
}
function rewindBoard(redo=false) {
  const from=redo?battle.future:battle.past;
  if(!from.length) return;
  settleClock();
  (redo?battle.past:battle.future).push(battle.board);
  battle.board=from.pop();
  if(battle.board.result) runningSince=null;
  persistBattle();
}

// Validate the entire timeline before replacing the live table, including redo records.
function parseBattle(raw) {
  const invalid=()=>{throw Error('Invalid game save or incompatible Firelock edition.');};
  if(typeof raw!=='string'||raw.length>12000000) invalid();
  const b=JSON.parse(raw);
  if(!b || typeof b!=='object') invalid();
  const str=v=>typeof v==='string'&&v.length<=30000;
  const list=(a,test,max=2)=>Array.isArray(a)&&a.length<=max&&a.every(test);
  const pair=(a,test)=>list(a,test)&&a.length===2;
  const side=v=>v===0||v===1;
  const count=b?.names?.length;
  const seat=v=>Number.isInteger(v)&&v>=0&&v<count;
  const seats=(values,test)=>list(values,test,count)&&values.length===count;
  if(!Number.isInteger(count)||count<2||count>64) invalid();
  if(b.teams===undefined?count!==2:(!seats(b.teams,side)||b.teams[0]!==0||b.teams[1]!==1)) invalid();
  const orderOK=x=>x.order===undefined?count===2:
    seats(x.order,seat)&&x.order[0]===x.first&&new Set(x.order).size===count;
  if(b.missionId!==undefined&&b.missionId!==""&&!presets.some(p=>p.id===b.missionId)) invalid();
  // Earlier builds kept valid Objective reports on subsequent phases.
  // Repair only that recognizable state on the parsed copy. Validate all
  // values (including history and redo) before dropping stale round data.
  function compatibleControl(x) {
    if(x.round>1&&x.step>=2&&x.step<8&&x.controlReport!==undefined) {
      if(!validControl(b.missionId,{...x,step:8})) return false;
      delete x.controlReport;
    }
    return validControl(b.missionId,x);
  }
  const board=x=>x&&(x.fireTurns===undefined||seats(x.fireTurns,n=>Number.isSafeInteger(n)&&n>=0))&&validSetup(b.missionId,x)&&validReinforcements(x,b.missionId)&&validSearch(b.missionId,x)&&compatibleControl(x)&&validMissionTotals(b.missionId,x)&&Number.isInteger(x.step)&&x.step>=0&&x.step<battleSteps.length&&
    Number.isSafeInteger(x.round)&&x.round>0&&seat(x.active)&&seat(x.first)&&orderOK(x)&&pair(x.scores,Number.isSafeInteger)&&
    [x.objectives,x.reserves,x.event,x.result].every(str);
  const unit=u=>u&&byId.has(u.id)&&!byId.get(u.id).blind&&seat(u.team)&&(u.blindPosition===undefined||str(u.blindPosition))&&[u.key,u.blind,u.ammo,u.condition,u.transport,u.notes,u.spent].every(str)&&
    Number.isInteger(u.pins)&&u.pins>=0&&u.pins<=6&&typeof u.lost==='boolean'&&typeof u.revealed==='boolean';
  if(b?.schema!==1||!validCommandRounds(b)||b.version!==game.version||!str(b.title)||!str(b.table)||!seats(b.names,str)||!pair(b.orders,str)||
    !list(b.brief,str,40)||!seats(b.elapsed,n=>Number.isSafeInteger(n)&&n>=0)||!list(b.units,unit,10000)||
    !['Standard','Guided','Advanced'].includes(b.mode)||typeof b.clocks!=='boolean'||
    !Number.isInteger(b.limit)||b.limit<0||b.limit>999||!board(b.board)||!list(b.past,board,100)||!list(b.future,board,100)) invalid();
  if(b.roundScores!==undefined&&(!list(b.roundScores,row=>row&&Number.isSafeInteger(row.round)&&row.round>0&&
    pair(row.scores,Number.isSafeInteger),1000)||b.roundScores.some((row,i)=>i&&row.round<=b.roundScores[i-1].round))) invalid();
  // A printed key must identify exactly one piece, even before its first hitch.
  if(b.units.some(u=>!u.key.trim()) || new Set(b.units.map(u=>u.key)).size!==b.units.length) invalid();
  if(b.units.some(u=>u.link!==undefined||u.calledRound!==undefined)) transportIndex(b.units);
  for(const snapshot of [b.board,...b.past,...b.future]) {
    if(snapshot.round<=1||snapshot.step<2) continue;
    if(snapshot.step<8) delete snapshot.tripwires;
    if(snapshot.step<4) delete snapshot.fireTurns;
  }
  return b;
}
