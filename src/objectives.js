// FM 1-8X-2 pp. 13, 19, 33. Public control reports are independent of VP
// and private roster losses. Only players can declare the final result.
const controlSites=new Map([
  ['hackensack',['Hauer Bridge','Rutger’s Isle','Cornfield shallows']],
  ['hill9',['Uncontested infantry inside the Height 3 summit']],
  ['ghent',['BLUFOR garrison in either objective building']]
]);
function validControl(id,board) {
  const sites=controlSites.get(id);
  const {controlReport,previousHolds}=board;
  const valid=value=>['Blue','None',...(id==='ghent'?[]:['Gray'])].includes(value);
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
  if(!report||report.includes('')) return 'Record each objective to check control.';
  if(board.round>battleLimits[id]) return 'Past the scenario round limit. Review the result manually.';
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
  box.append(element('strong','','Round '+b.round+' control · FM 1-8X-2 p. '+briefings[id][0]));
  const report=b.controlReport||sites.map(()=>'');
  sites.forEach((site,index)=>{
    const row=element('div','battle-row');
    row.append(element('span','',site));
    for(const side of id==='ghent'?['Blue','None']:['Blue','Gray','None']) {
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
