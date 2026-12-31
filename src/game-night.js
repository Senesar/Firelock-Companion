// Presentation choices belong to this screen, never to the exported game.
// Only render public fields. Do not copy the roster or shared-screen history.
let gameNight=false;
let teaching=false;

const teachingQuestions=[
  'Can both sides point to the objectives and explain how to win?',
  'Where may each force enter, and which pieces start concealed?',
  'Who acts first in each phase this round?',
  'Has each side checked upkeep, resupply and mission calls?',
  'Which attacks land this turn? Resolve outstanding attacks before Maneuver.',
  'Which units can still move? Check passengers, terrain and charges.',
  'Which blinds now qualify for identification?',
  'Which engagements still need to be resolved?',
  'Who controls each objective? Check the victory conditions before moving on.'
];

function teachPhase(table) {
  const b=table.board;
  const [phase,page,guide]=battleSteps[b.step];
  const id=table.missionId;
  const demo=id==='bauza';
  const box=element('section','teach-phase');
  let explanation=guide, source='FM 1-8X p. '+page;
  // Only use published scenario summaries on the public display. Custom
  // briefings and free-text notes can contain material meant for the runner.
  if(setupPlans.has(id)&&[0,1,8].includes(b.step)) {
    explanation=b.step===0?missionGuides[id][2]:briefings[id][b.step===1?1:2];
    source=demo?'FM 1-8X-1 pp. 2–5':'FM 1-8X-2 pp. '+missionGuides[id][1];
  }
  if(demo&&[2,3,4,5].includes(b.step)) {
    explanation={
      2:'Blue has initiative throughout the demo. Skip the roll.',
      3:'Count living TACOMs for Maneuver team turns. Do not allocate ordinary command tokens.',
      4:'Blue acts first. Alternate team turns with equal numbers of actions. Fire team turns are unlimited.',
      5:'Check Blue reinforcements before other moves. Use the team turns counted in Support.'
    }[b.step];
    source='FM 1-8X-1 p. 5';
  }
  box.append(element('strong','',phase+' · '+source),element('p','',explanation),
    element('p','teach-question',teachingQuestions[b.step]));
  return box;
}

function showGameNight(panel,table,next,act) {
  const b=table.board;
  const current=playerSide(table,b.active);
  const phase=element('div','night-phase');
  phase.append(element('span','','Round '+b.round+(table.limit?' / '+table.limit:'')),
    element('h2','',battleSteps[b.step][0]));
  const player=element('div','night-player');
  player.append(element('span','',b.result?'Result':'Current turn · '+teamTitle(current)+' · Seat '+(b.active+1)),
    b.result?element('strong','',b.result):turnName(table.names[b.active]));
  const scores=element('div','night-scores');
  // Passing and scoring leave phase controls (including pending rolls) in
  // place. History navigation and phase changes still rebuild from the board.
  const teams=[];
  let updateReview;
  function refreshHistory() {
    for(const key of ['undo','redo']) {
      const button=panel.querySelector('[data-table-action="'+key+'"]');
      button.disabled=!(key==='undo'?table.past:table.future).length;
    }
    tickBattle();
  }
  function refreshTurn() {
    const seat=table.board.active;
    const side=playerSide(table,seat);
    player.firstElementChild.textContent='Current turn · '+teamTitle(side)+' · Seat '+(seat+1);
    player.lastElementChild.replaceWith(turnName(table.names[seat]));
    teams.forEach((card,i)=>card.classList.toggle('acting',i===side));
    refreshHistory();
  }
  for(const team of [0,1]) {
    const name=teamTitle(team);
    const card=element('section','night-team'+(!b.result&&team===current?' acting':''));
    const heading=element('h3','',name);
    const value=element('strong','',String(b.scores[team]));
    value.setAttribute('aria-label',name+' '+b.scores[team]+' VP');
    const buttons=element('div','night-points');
    for(const delta of [-1,1]) {
      const label=delta>0?'+1 VP':'−1 VP';
      const button=tableButton(buttons,'night-'+team+'-'+delta,label,()=>{
        const updated=table.board.scores.slice();
        updated[team]+=delta;
        changeBoard(name+' score '+updated[team],{scores:updated});
        value.textContent=String(updated[team]);
        value.setAttribute('aria-label',name+' '+updated[team]+' VP');
        updateReview?.();
        refreshHistory();
      });
      button.disabled=Boolean(b.result);
      button.setAttribute('aria-label',name+' '+label);
    }
    card.append(heading,value,buttons);
    teams.push(card);
    scores.append(card);
  }
  panel.append(phase,player);
  if(!b.result&&b.step===2&&table.missionId!=='bauza') {
    const initiative=initiativePanel(table,act);
    initiative.open=true;
    panel.append(initiative);
  }
  if(b.result) panel.append(postgameSummary(table));
  if(!b.result&&b.step===8) updateReview=roundReview(panel,table,act);
  tableActions(panel,b,next,act,refreshTurn);
  panel.append(scores);
  if(teaching&&!b.result) panel.append(teachPhase(table));
  if(!b.result&&table.missionId==='bauza') panel.append(element('p','night-order','Blue has initiative'));
  else if(!b.result&&(table.names.length>2||table.names.some(name=>name.length>36)))
    appendTurnOrder(panel,table,'Turn order');
  tickBattle();
}

function initializeGameNight() {
  const toggle=control('game-night');
  const coach=control('teach-game');
  toggle.addEventListener('click',()=>{
    hideOrders();
    gameNight=!gameNight;
    showSession();
    toggle.focus();
  });
  coach.addEventListener('click',()=>{
    teaching=!teaching;
    showSession();
    coach.focus();
  });
  initializeTableRules();
}

// Build the public recap from an explicit field list. Never serialize the
// working game, private logistics, player orders or command history here.
function publicRecap(table) {
  const b=table.board;
  // Only the public control selections for the current Objective Phase
  // belong here. Never derive a result from private units or earlier rounds.
  const sites=controlSites.get(table.missionId);
  const controlLines=sites&&b.step===8&&b.controlReport?
    sites.map((site,i)=>site+' · '+(b.controlReport[i]||'Unreported')):[];
  // Only report totals entered on the shared board. Never calculate
  // surviving points from concealed pieces or infer the winning side.
  if(b.step===8&&table.missionId==='beast'&&b.roadPoints) {
    const [exited,alive]=b.roadPoints;
    controlLines.push('Blue points exited · '+(exited??'Unreported'),'Gray points alive · '+(alive??'Unreported'));
  }
  if(b.step===8&&table.missionId==='manoel'&&b.gang) {
    const {consumed,cleared,destroyed}=b.gang;
    controlLines.push('Pennants consumed · '+consumed,'Shot-callers cleared · '+cleared,
      'Man-at-Arms destroyed · '+(destroyed?'Yes':'No'));
  }
  return [table.title,table.table,'Result · '+b.result,
    'Round '+b.round+' · '+battleSteps[b.step][0],
    'BLUFOR '+b.scores[0]+' VP · GRAYFOR '+b.scores[1]+' VP',
    ...(table.roundScores||[]).filter(row=>row.round<b.round).map(row=>
      'End of round '+row.round+' · BLUFOR '+row.scores[0]+' · GRAYFOR '+row.scores[1]),
    b.objectives&&'Objectives · '+b.objectives,
    ...controlLines,
    'Time played · '+clockText(table.elapsed.reduce((sum,time)=>sum+time,0)),
    ...[0,1].map(side=>teamTitle(side)+' · '+table.names.filter((_,i)=>playerSide(table,i)===side).join(', '))
  ].filter(Boolean).join('\n');
}

function postgameSummary(table) {
  const box=element('section','unit-details');
  const text=publicRecap(table);
  const output=element('textarea');
  output.readOnly=true;
  output.rows=8;
  output.value=text;
  output.setAttribute('aria-label','Public game summary');
  box.append(element('h3','','Game summary'),output);
  const status=element('p','');
  status.setAttribute('role','status');
  battleButton(box,'Copy summary',async()=>{
    try {
      await navigator.clipboard.writeText(text);
      status.textContent='Summary copied.';
    } catch {
      output.focus();output.select();
      status.textContent='Text selected. Use your device’s Copy command.';
    }
  });
  battleButton(box,'Download summary',()=>{
    const link=element('a');
    link.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
    link.download='Firelock-Result-'+new Date().toISOString().replace(/[.:]/g,'-')+'.txt';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  });
  box.append(status);
  return box;
}
