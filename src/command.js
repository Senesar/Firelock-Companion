// FM 1-8X pp. 33–34, 42. Snapshot living command at Support. Spending is
// confidential, so it cannot create a public event or change public Undo.
function commandLabels(id) {
  return id==='bauza'?['Blue team turns','Gray team turns']:
    id==='tabchak'?['Federal','Gray','Santagrine']:['Blue','Gray'];
}

function commandAllocation(table) {
  const {missionId:id,board:b}=table;
  const totals=commandLabels(id).map(()=>0);
  const living=[[],[]];
  let nodes=0, lostNodes=0;
  for(const unit of table.units) {
    if(unit.lost) {
      if(id==='zaroj'&&!playerSide(table,unit.team)&&byId.get(unit.id).name==='Node Team') lostNodes++;
      continue;
    }
    const tile=byId.get(unit.id);
    living[playerSide(table,unit.team)].push([tile,1]);
    const rating=Number(tile.profile?.stats?.match(/\bC(\d+)\b/)?.[1]);
    if(!rating) continue;
    const side=playerSide(table,unit.team);
    // Demo p. 5 counts living TACOMs, regardless of their printed C rating.
    if(id==='bauza') totals[side]++;
    else if(id==='tabchak'&&!side&&tile.faction==='Santagria') {
      if(b.insertion==='deployed') totals[2]+=rating;
    } else if(id==='zaroj'&&!side&&tile.name==='Node Team') nodes++;
    else totals[side]+=rating;
  }
  if(id!=='bauza') living.forEach((units,side)=>{
    totals[side]+=(mandateCommand(units)??0)+fallbackCommand(units);
  });
  // FM 1-8X-2 pp. 47–50. Task units 1–3 each bring a C2 Node Team.
  // They share one catalog ID. Count surviving teams up to the arrival limit.
  if(id==='zaroj') totals[0]+=2*Math.min(nodes,Math.max(0,(b.arrivals||[]).filter(n=>n<=3).length-lostNodes));
  if(id==='manoel') {
    const remaining=3-(b.gang?.cleared||0);
    totals[0]=remaining?3*remaining:b.gang?.destroyed?0:1;
  }
  return totals;
}

// Separate round records make phase rewind safe. Retain enough rounds for
// the 100-action public timeline. Re-entering Support cannot refill twice.
function startCommandRound(table) {
  const b=table.board;
  if(b.step<3) return;
  const rounds=table.commandRounds??=[];
  if(rounds.some(entry=>entry.round===b.round)) return;
  rounds.push({round:b.round,cleared:b.gang?.cleared||0,
    pools:commandAllocation(table).map(amount=>({values:[amount],index:0}))});
  if(rounds.length>101) rounds.shift();
}

function validCommandRounds(table) {
  const rounds=table.commandRounds;
  if(rounds===undefined) return true;
  const size=commandLabels(table.missionId).length;
  return Array.isArray(rounds)&&rounds.length<=101&&rounds.every(entry=>
    entry&&Number.isSafeInteger(entry.round)&&entry.round>0&&
    Number.isInteger(entry.cleared)&&entry.cleared>=0&&entry.cleared<=3&&
    Array.isArray(entry.pools)&&entry.pools.length===size&&entry.pools.every(pool=>
      pool&&Array.isArray(pool.values)&&validCalls(pool,table.names.length)&&pool.values.length<=101&&
      Number.isInteger(pool.index)&&pool.index>=0&&pool.index<pool.values.length&&
      pool.values.every(n=>Number.isSafeInteger(n)&&n>=0)))&&
    new Set(rounds.map(entry=>entry.round)).size===rounds.length;
}

// A cleared shot-caller removes three immediately. Derive the deduction
// from the public report so correcting or undoing that report reverses it.
function commandLoss(table,entry,i) {
  return table.missionId==='manoel'&&i===0?
    3*Math.max(0,(table.board.gang?.cleared||0)-entry.cleared):0;
}

function recordCommand(pool,value) {
  if(!Number.isSafeInteger(value)||value<0) return false;
  if(pool.calls) pool.calls=pool.calls.filter(c=>c.at<=pool.index);
  pool.values=pool.values.slice(0,pool.index+1);
  pool.values.push(value);
  if(pool.values.length>101) {
    pool.values.shift();
    for(const call of pool.calls||[]) call.at=Math.max(0,call.at-1);
  }
  pool.index=pool.values.length-1;
  return true;
}

// Recalculate for the viewing team only. The Support snapshot and spent
// tokens remain unchanged when a casualty changes the next allocation.
function livingMandate(table,side) {
  const entries=table.units.filter(unit=>!unit.lost&&playerSide(table,unit.team)===side)
    .map(unit=>[byId.get(unit.id),1]);
  return mandateBreakdown(entries);
}

// Check command units separately from token totals. A Witness can lead
// without generating tokens, while a Relay Team generates one without leading.
function commandLossReminder(table,side) {
  if(table.missionId||table.board.result) return '';
  let lostLeader=false;
  for(const unit of table.units) {
    if(playerSide(table,unit.team)!==side) continue;
    const tile=byId.get(unit.id);
    if(!tile.profile?.tags.includes('Command')&&!isActingCandidate(tile)) continue;
    if(!unit.lost) return '';
    lostLeader=true;
  }
  if(!lostLeader) return '';
  return 'No surviving TACOM recorded on this side. Check replacements and scenario exceptions at round end. Under standard rules losing all TACOMs means defeat, or a tie if neither side has one. FM 1-8X p. 20.';
}

function showCommand(dialog,table,seat) {
  const {board:b,missionId:id}=table;
  const demo=id==='bauza';
  const side=playerSide(table,seat);
  const labels=commandLabels(id);
  let entry=table.commandRounds?.find(item=>item.round===b.round);
  const previews=new Map();
  const live=element('div');
  live.setAttribute('role','status');
  // Update only derived text. Rebuilding the schedule loses draft mission
  // names and must never reset a pool that has already reached Support.
  const refreshLiving=()=>{
    if(previews.size) {
      const totals=commandAllocation(table);
      for(const [i,node] of previews) node.textContent=labels[i]+' · '+totals[i];
    }
    live.replaceChildren();
    const mandate=!demo&&livingMandate(table,side);
    if(mandate) live.append(element('p','','Living units now · '+mandateSummary(mandate)));
    const reminder=commandLossReminder(table,side);
    if(reminder) live.append(element('p','',reminder));
  };
  const box=element('section','unit-details');
  dialog.append(box);
  const draw=()=>{
    box.replaceChildren();
    previews.clear();
    box.append(element('h3','',demo?'Maneuver team turns':'Private command · round '+b.round));
    if(!entry||b.step<3) {
      box.append(element('p','',b.step<3?'Allocation at Support · preview only':'Older save · verify remaining amounts before spending.'));
      if(b.step>=3&&!b.result) battleButton(box,'Initialize this round',()=>{
        startCommandRound(table);
        entry=table.commandRounds.find(item=>item.round===b.round);
        persistBattle();
        draw();
      });
    }
    for(const [i,label] of labels.entries()) {
      if((i===1?1:0)!==side) continue;
      const pool=b.step>=3&&entry?.pools[i];
      if(!pool) {
        const preview=element('p');
        previews.set(i,preview);
        box.append(preview);
        continue;
      }
      const loss=commandLoss(table,entry,i);
      const left=Math.max(0,pool.values[pool.index]-loss);
      const row=element('div','battle-row');
      const status=element('strong','',label+' · '+left+' remaining');
      status.setAttribute('role','status');
      row.append(status);
      box.append(row);
      if(b.result) continue;
      const update=()=>{persistBattle();draw();};
      if(demo?b.step===5:[3,5].includes(b.step)) {
        const actions=demo?['Spend team turn']:b.step===3?['Mission','Close-in fire']:['Move','Pass'];
        const field=b.step===3?missionField(row):null;
        for(const action of actions) battleButton(row,action+' −1',()=>{
          const name=action==='Mission'?field.value.trim():'';
          if(name&&pool.calls?.length>=200) {status.textContent='Schedule full.';return;}
          if(!left||!recordCommand(pool,left-1+loss)) return;
          if(name) (pool.calls??=[]).push({name,owner:seat,at:pool.index,state:'called',delay:0,start:0});
          update();
        }).disabled=!left;
      }
      battleButton(row,'Undo '+label,()=>{pool.index--;update();}).disabled=!pool.index;
      battleButton(row,'Redo '+label,()=>{pool.index++;update();}).disabled=pool.index===pool.values.length-1;
      const correction=element('div','battle-row');
      const input=battleField(correction,'Correct remaining',left,()=>{});
      input.inputMode='numeric';
      battleButton(correction,'Apply '+label,()=>{
        const value=String(input.value).trim();
        if(!/^\d+$/.test(value)||!recordCommand(pool,Number(value)+loss)) {
          status.textContent='Enter a nonnegative whole number.';
          return;
        }
        update();
      });
      box.append(correction);
    }
    box.append(element('p','',demo?'Fire team turns are unlimited. Maneuver uses living TACOMs counted at Support.':
      'Spend once per mission, close-in fire, move or paid pass. Withdrawal does not refund a token. Unused tokens expire each round.'));
    box.append(live);
    refreshLiving();
    showFireSchedule(box,table,entry,side,seat,draw);
    if(id==='beast'&&!side) box.append(element('p','','Keep an exited Razorback-MC in play for command.'));
    if(id==='zaroj'&&!side) box.append(element('p','','Only arrivals 1–3 add command. Mark casualties on deployed Node Teams only.'));
    if(!demo) box.append(element('p','','Check living TACOMs before Support. Correct totals for unlisted ratings or special rules.'));
  };
  draw();
  return refreshLiving;
}
