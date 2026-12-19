// FM 1-8X pp. 33–34, 38–39. A mission follows the command payment through
// private undo/redo. Withdrawing the mission leaves its payment in place.
function validCalls(pool,count) {
  return pool.calls===undefined||Array.isArray(pool.calls)&&pool.calls.length<=200&&pool.calls.every(c=>
    c&&Number.isInteger(c.at)&&c.at>=0&&c.at<pool.values.length&&
    Number.isInteger(c.owner)&&c.owner>=0&&c.owner<count&&
    typeof c.name==='string'&&c.name.length<=100&&c.name.trim()&&
    (c.target===undefined||typeof c.target==='string'&&c.target.length<=100)&&
    ['called','withdrawn','fired','resolved'].includes(c.state)&&
    Number.isInteger(c.delay)&&c.delay>=0&&c.delay<=99&&
    Number.isSafeInteger(c.start)&&c.start>=0);
}

function passTurnPatch(b) {
  const active=nextPlayer(b);
  if(b.step!==4) return {active};
  const fireTurns=(b.fireTurns||playerOrder(b).map(()=>0)).slice();
  fireTurns[active]++;
  return {active,fireTurns};
}

function turnsLeft(c,b) {
  return Math.max(0,c.start+c.delay-(b.fireTurns?.[c.owner]||0));
}

function missionField(row) {
  const input=battleField(row,'Mission and caller (optional)','',()=>{});
  input.maxLength=100;
  return input;
}

function showFireSchedule(box,table,entry,side,seat,draw) {
  const b=table.board;
  if(!entry||b.step<3||b.result) return;
  const items=[];
  entry.pools.forEach((pool,i)=>{
    if((i===1?1:0)!==side) return;
    for(const call of pool.calls||[]) if(call.at<=pool.index) items.push(call);
  });
  const save=()=>{persistBattle();draw();};
  if(b.step===3) box.append(element('p','','Enter the caller and mission above before spending. One call per TACOM. Withdrawals do not refund command.'));
  if(b.step===4&&seat===b.active) {
    const row=element('div','battle-row');
    const name=battleField(row,'Other attack','',()=>{});
    name.maxLength=100;
    const delay=battleField(row,'Time to target',1,()=>{});
    const status=element('p','');
    battleButton(row,'Track attack',()=>{
      const pool=entry.pools[side];
      if(!name.value.trim()||!/^\d{1,2}$/.test(String(delay.value))||(pool.calls||[]).length>=200) {
        status.textContent='Enter an attack name and 0–99 tokens. Limit 200 entries per pool.';return;
      }
      (pool.calls??=[]).push({at:0,owner:seat,name:name.value.trim(),state:'fired',
        start:b.fireTurns?.[seat]||0,delay:Number(delay.value)});
      save();
    });
    box.append(row,status);
  }
  if(!items.length) return;
  box.append(element('h4','','Round '+b.round+' · Fire schedule'));
  if(b.step>=4) box.append(element('p','','At Fire end resolve remaining attacks in landing order. Equal times are simultaneous. Check pins and firer survival for delayed weapons.'));
  items.sort((a,c)=>turnsLeft(a,b)-turnsLeft(c,b));
  for(const c of items) {
    const row=element('div','battle-row');
    const left=turnsLeft(c,b);
    const state=c.state==='called'?(b.step===3?'Due in Fire':'Awaiting fire'):
      c.state==='fired'?(left?'Tokens left · '+left:'Resolve now'):c.state;
    row.append(element('strong','',table.names[c.owner]+' · '+c.name+(c.target?' → '+c.target:'')+' · '+state));
    if(b.step===3&&c.state==='called') {
      const target=battleField(row,'Target',c.target||'',v=>{c.target=v.trim();persistBattle();});
      target.maxLength=100;
    }
    if(b.step===3&&['called','withdrawn'].includes(c.state)) {
      battleButton(row,c.state==='called'?'Withdraw':'Restore call',()=>{
        c.state=c.state==='called'?'withdrawn':'called';save();
      });
    }
    if(b.step===4&&c.state==='called'&&b.active===c.owner) {
      const delay=battleField(row,'Time to target',0,()=>{});
      battleButton(row,'Fire mission',()=>{
        if(!/^\d{1,2}$/.test(String(delay.value))) {delay.value='';delay.placeholder='Enter 0–99';return;}
        c.start=b.fireTurns?.[c.owner]||0;c.delay=Number(delay.value);c.state='fired';save();
      });
    }
    if(b.step>=4&&(c.state==='fired'||(b.step>4&&c.state==='called'))) battleButton(row,left?'Resolve at Fire end':'Mark resolved',()=>{c.state='resolved';save();});
    if(b.step>=4&&c.state==='resolved') battleButton(row,'Reopen attack',()=>{c.state='fired';save();});
    if(b.step>4&&['called','fired'].includes(c.state)) row.append(element('span','','Fire ended. Review before continuing.'));
    box.append(row);
  }
}
