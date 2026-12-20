// FM 1-8X-2 pp. 13, 19, 33, 49. Public control reports are independent of VP
// and private roster losses. Only players can declare the final result.
// Zone ownership and the presence of BLUFOR units for tripwires are separate.
const zarojWeights=[2,2,1,1,1,3];
// FM 1-8X-1 demo and FM 1-8X-2 p. 25. These reports reset each round.
function controlChoices(id) {
  if(id==='bauza') return ['Captured by Blue','Contested','Other'];
  if(id==='dowager') return ['Yes','No'];
  return id==='ghent'?['Blue','None']:['Blue','Gray','None'];
}
const controlSites=new Map([
  ['bauza',Array.from({length:5},(_,i)=>'Entrenchment '+(i+1))],
  ['dowager',['Gray infantry touching the barge','Blue contesting within 6″','Barge fully touching the west edge']],
  ['zaroj',['North 1 · 2 VP','North 2 · 2 VP','Middle 1 · 1 VP','Middle 2 · 1 VP','Middle 3 · 1 VP','South · 3 VP']],
  ['hackensack',['Hauer Bridge','Rutger’s Isle','Cornfield shallows']],
  ['hill9',['Uncontested infantry inside the Height 3 summit']],
  ['ghent',['BLUFOR garrison in either objective building']]
]);
function validControl(id,board) {
  const sites=controlSites.get(id);
  const {controlReport,previousHolds}=board;
  const valid=value=>controlChoices(id).includes(value);
  return (controlReport===undefined||(sites&&board.step===8&&Array.isArray(controlReport)&&
    controlReport.length===sites.length&&controlReport.every(v=>v===''||valid(v)))) &&
    (previousHolds===undefined||(sites?.length===1&&Array.isArray(previousHolds)&&
      previousHolds.length<=Math.min(2,board.round-1)&&previousHolds.every(valid)));
}

// Carry completed rounds only. Repeated corrections in one phase cannot
// lengthen a streak. Missing reports break continuity.
function carryControl(next) {
  const report=next.controlReport;
  if(report?.length===1&&report[0]) next.previousHolds=[...(next.previousHolds||[]),report[0]].slice(-2);
  else delete next.previousHolds;
  delete next.controlReport;
}

function controlOutcome(id,board) {
  const report=board.controlReport;
  if(id==='bauza') {
    const held=(report||[]).filter(v=>v==='Captured by Blue'||v==='Contested').length;
    return held+' of 5 captured or contested by Blue.'+(held>=3?' Confirm Blue victory.':'');
  }
  if(!report||report.includes('')) return 'Record each objective to check control.';
  if(id==='dowager') {
    const [contact,contest,west]=report;
    if(contact==='Yes'&&contest==='No') return 'Confirm Gray victory by capture.';
    return west==='Yes'?'Confirm Blue victory at the west edge.':'Continue escorting the barge.';
  }
  if(board.round>battleLimits[id]) return 'Past the scenario round limit. Review the result manually.';
  if(id==='zaroj') {
    const total=side=>report.reduce((sum,value,i)=>sum+(side===value?zarojWeights[i]:0),0);
    const blue=total('Blue'),gray=total('Gray');
    return 'Zone VP · Blue '+blue+' · Gray '+gray+
      (board.round===9?' · Confirm '+(blue>gray?'Blue':'Gray')+' victory.':'');
  }
  if(id==='hackensack') {
    const count=side=>report.filter(value=>value===side).length;
    const blue=count('Blue'),gray=count('Gray');
    const winner=(Math.max(blue,gray)===3||board.round===6)&&blue!==gray;
    return 'Blue '+blue+' · Gray '+gray+(winner?' · Confirm '+(blue>gray?'Blue':'Gray')+' victory.':
      board.round===6?' · No objective lead. Review TACOM losses.':'');
  }
  const side=report[0];
  if(side==='None') return id==='ghent'&&board.round>=5?
    'Confirm Gray victory if Gray survived through this round.':'No qualifying control this round.';
  const needed=id==='hill9'?3:2;
  let streak=1;
  for(const prior of [...(board.previousHolds||[])].reverse()) {
    if(prior!==side) break;
    streak++;
  }
  return side+' · '+Math.min(streak,needed)+' of '+needed+' consecutive rounds.'+
    (streak>=needed?' Confirm '+side+' victory.':'');
}

function showObjectiveCheck(panel,session,act) {
  const {missionId:id,board:b}=session;
  const sites=controlSites.get(id);
  if(!sites||b.step!==8||b.result) return;
  const box=element('section','unit-details');
  const source=id==='bauza'?'FM 1-8X-1 pp. 2, 4–5':'FM 1-8X-2 p. '+briefings[id][0];
  box.append(element('strong','','Round '+b.round+' control · '+source));
  if(id==='dowager') box.append(element('p','','Move the barge 8″ downriver toward the west edge. Pass through friendlies. Stop at enemy contact and remain stopped while blocked. Report positions at phase end.'));
  const report=b.controlReport||sites.map(()=>'');
  sites.forEach((site,index)=>{
    const row=element('div','battle-row');
    row.append(element('span','',site));
    for(const side of controlChoices(id)) {
      const selected=report[index]===side;
      const button=battleButton(row,side,()=>{
        const updated=report.slice();
        updated[index]=side;
        act(site+' · '+side,{controlReport:updated});
      },selected);
      button.setAttribute('aria-pressed',String(selected));
      button.setAttribute('aria-label',site+' · '+side);
    }
    box.append(row);
  });
  const status=element('p','',controlOutcome(id,b));
  status.setAttribute('role','status');
  box.append(status);
  panel.append(box);
}

// FM 1-8X-2 pp. 39 and 55. Store cumulative public totals in the board so
// undo, checkpoints and replay use the same figures as the players saw.
function validMissionTotals(id,b) {
  const {roadPoints,gang}=b;
  const count=(value,max)=>Number.isInteger(value)&&value>=0&&value<=max;
  return (roadPoints===undefined||(id==='beast'&&Array.isArray(roadPoints)&&roadPoints.length===2&&
    roadPoints.every(n=>n===null||count(n,Number.MAX_SAFE_INTEGER)))) &&
    (gang===undefined||(id==='manoel'&&gang&&count(gang.consumed,7)&&
      count(gang.cleared,3)&&typeof gang.destroyed==='boolean'));
}

function roadOutcome(b) {
  const [exited,alive]=b.roadPoints||[];
  if(b.round!==8) return 'Compare the totals at the end of round eight.';
  if(exited==null||alive==null) return 'Enter both totals, including any zeroes.';
  return 'Confirm '+(exited>alive?'Blue':'Gray')+' victory.'+(exited===alive?' Gray wins ties.':'');
}

function gangOutcome(b,gang) {
  if(gang.cleared===3&&gang.destroyed) return 'All shot-callers cleared and Man-at-Arms destroyed. Confirm Gray victory.';
  if(gang.consumed>=4) return 'Four or more Pennants consumed. Confirm Gray victory.';
  if(b.round===5&&b.step===8) return 'Confirm Blue victory if the defenders survived through round five.';
  return gang.cleared===3?'The surviving Man-at-Arms provides one command token in Support.':'';
}

function showMissionTotals(panel,session,act) {
  const {missionId:id,board:b}=session;
  if(b.result||b.step<2||b.round>battleLimits[id]) return;
  const box=element('section','unit-details');
  const row=element('div','battle-row');
  const status=element('p','');
  status.setAttribute('role','status');
  if(id==='beast'&&b.step===8) {
    box.append(element('strong','','Eastern road exits · FM 1-8X-2 p. 39'),
      element('p','','Count units that ended movement at a marked exit and remain in full base contact with the edge at round end. An exited Razorback-MC still generates command tokens.'));
    const totals=b.roadPoints||[null,null];
    // Apply both fields together to avoid a dashboard refresh between inputs.
    const inputs=['Blue points exited so far','Gray points still alive'].map((label,i)=>{
      const field=battleField(row,label,totals[i]??'',()=>{});
      field.inputMode='numeric';
      return field;
    });
    battleButton(row,'Save road totals',()=>{
      const values=inputs.map(field=>String(field.value).trim());
      if(values.some(v=>v!==''&&(!/^\d+$/.test(v)||!Number.isSafeInteger(Number(v))))) {
        status.textContent='Use nonnegative whole points or leave an unknown total blank.';
        return;
      }
      const roadPoints=values.map(v=>v===''?null:Number(v));
      act('Road totals · '+roadPoints.map(n=>n??'unknown').join(' / '),{roadPoints});
    });
    status.textContent=roadOutcome(b);
  } else if(id==='manoel'&&[3,8].includes(b.step)) {
    const gang=b.gang||{consumed:0,cleared:0,destroyed:false};
    box.append(element('strong','','Manoel’s Gang · FM 1-8X-2 p. 55'),
      element('p','',(7-gang.consumed)+' Pennants remaining. Count only Pennants consumed during Support.'));
    for(const [key,title,max] of [['consumed','Pennants consumed',7],['cleared','Shot-callers cleared',3]]) {
      battleField(row,title,String(gang[key]),value=>act(title+' · '+value,{gang:{...gang,[key]:Number(value)}}),
        Array.from({length:max+1},(_,i)=>String(i)));
    }
    battleButton(row,gang.destroyed?'Restore Man-at-Arms':'Mark Man-at-Arms destroyed',()=>
      act(gang.destroyed?'Man-at-Arms restored':'Man-at-Arms destroyed',{gang:{...gang,destroyed:!gang.destroyed}}));
    status.textContent=gangOutcome(b,gang);
  } else return;
  box.append(row,status);
  panel.append(box);
}
