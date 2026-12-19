// Shared steps use the scenario overview and T/A-4 through T/A-6.
// Stable keys let saved tables survive changes to wording and display order.
const hackensackSteps=[
  ['table','Table','Prepare a 72 × 48 inch field. Mark north and south. Blue enters from the south and Gray from the north.'],
  ['players','Forces','Assign players under Table and players. Check each force against its handout using Private view. Finish imports and transfers before leaving Table setup.'],
  ['terrain','Terrain','Lay out the Hackensack River, hills and woods. Mark Hauer Bridge, Rutger’s Isle and the cornfield shallows. Use the buildable or canonical map in FM 1-8X-2, T/A-4 or T/A-5.'],
  ['deploymentRoll','Deployment initiative','Before deploying, roll for initiative. Enter the dice below or set the order manually. Resolve ties before marking this step.'],
  ['deployment','Deployment','Alternate deployments in initiative order. Gray infiltrators may deploy normally instead. Check the starting edges against T/A-6.'],
  ['roundRoll','First round','After deployment, roll initiative for round one. Record the order before Support. Check the three crossings at each round end.']
];
function validSetup(id,b) {
  const keys=b.setupDone;
  return keys===undefined||(id==='hackensack'&&Array.isArray(keys)&&keys.length<=hackensackSteps.length&&
    new Set(keys).size===keys.length&&keys.every(key=>hackensackSteps.some(step=>step[0]===key)));
}

function showSetupGuide(panel,session) {
  const b=session.board;
  if(session.missionId!=='hackensack'||session.mode!=='Guided'||b.result||b.round!==1||b.step>2) return;
  const box=element('details','unit-details');
  box.open=true;
  const summary=element('summary');
  const hint=element('p');
  box.append(summary,hint);
  const controls=[];
  function refresh() {
    const done=session.board.setupDone||[];
    summary.textContent='Hackensack setup · '+done.length+' / '+hackensackSteps.length;
    const next=hackensackSteps.find(([key])=>!done.includes(key));
    hint.textContent=next?'Next suggested step · '+next[1]+'. Skip any item or tap again to correct it.':'Setup complete. Use the phase controls to continue.';
    controls.forEach(([key,label,button])=>{
      button.textContent=(done.includes(key)?'Done · ':'Mark done · ')+label;
      button.setAttribute('aria-pressed',String(done.includes(key)));
    });
  }
  for(const [key,label,description] of hackensackSteps) {
    const row=element('div','battle-row');
    const button=battleButton(row,label,()=>{
      const done=session.board.setupDone||[];
      const remove=done.includes(key);
      changeBoard((remove?'Reopened · ':'Completed · ')+label,
        {setupDone:remove?done.filter(item=>item!==key):[...done,key]});
      showSession();
    });
    controls.push([key,label,button]);
    row.append(element('span','',description));
    box.append(row);
  }
  refresh();
  panel.append(box);
}

// Render only after the receiving player accepts the handoff. Keep the text
// out of the shared briefing, print packet, board history and saved notes.
function showPrivateHandout(dialog,session,seat) {
  if(session.missionId!=='hackensack') return;
  const blue=playerSide(session,seat)===0;
  dialog.append(element('h3','',blue?'Empty Pockets · T/A-2':'Stumptails · T/A-3'),
    element('p','',blue?
      'Defend the Hackensack crossings from the south. Your 1st Platoon starts with 100 points and 3 command. The Appomattox carries your TACOM.':
      'Secure a route across the river from the north. Your 2e Section starts with 100 points and 3 command. The Company Chief is your TACOM.'),
    element('p','',blue?
      'Check the three Grumbles. Each carries States-Grenadiers, paired respectively with the recoilless rifle team, Intermarine Rangers and mortar team. Expect dismounted troops and possible ambushes along the banks.':
      'Each of your four groupes includes Chasseurs. Check the recoilless rifle team in the second, the Subaltern and guided missile teams in the third, and the Hima team in the fourth. Check Infiltrator eligibility before deployment.'));
}
