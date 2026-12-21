// Shared steps use the scenario overview and T/A-4 through T/A-6.
// Stable keys let saved tables survive changes to wording and display order.
const forceSetupStep=['players','Forces','Assign players under Table and players. Check each force against its handout using Private view. Finish imports and transfers before leaving Table setup.'];
const deploymentRollStep=['deploymentRoll','Deployment initiative','Before deploying, roll for initiative. Enter the dice below or set the order manually. Resolve ties before marking this step.'];
const hackensackSteps=[
  ['table','Table','Prepare a 72 × 48 inch field. Mark north and south. Blue enters from the south and Gray from the north.'],
  forceSetupStep,
  ['terrain','Terrain','Lay out the Hackensack River, hills and woods. Mark Hauer Bridge, Rutger’s Isle and the cornfield shallows. Use the buildable or canonical map in FM 1-8X-2, T/A-4 or T/A-5.'],
  deploymentRollStep,
  ['deployment','Deployment','Alternate deployments in initiative order. Gray infiltrators may deploy normally instead. Check the starting edges against T/A-6.'],
  ['roundRoll','First round','After deployment, roll initiative for round one. Record the order before Support. Check the three crossings at each round end.']
];
// Shared instructions use the deployment pages in briefings. Explicit keys
// preserve progress even if steps are reordered or their labels change.
const openingPlans=new Map([
  ['hill9',[
    ['terrain','Terrain','Mark the Height 3 summit of Hill 9 between the industrial lots. Identify the west and east edges.'],
    deploymentRollStep,
    ['deployment','Deployment','Alternate in initiative order. Blue enters from the west, Gray from the east. Neither side has special deployment.'],
    ['summit','Summit control','Prepare to record uncontested infantry control inside the summit for three consecutive rounds. Check the eight-round limit.']
  ]],
  ['dowager',[
    ['terrain','Terrain','Lay out the river from the south to the west. Mark 20″ from the southwest and northeast corners. Keep the barge off the table for now.'],
    ['infiltrate','Gray group 1','Gray goes first. Group 1 may infiltrate within 20″ of the southwest corner. Hold back any youths who decline.'],
    ['escort','Blue escort','Deploy all Blue units on the south edge within 6″ of the river. Use normal deployment movement.'],
    ['second','Gray group 2','Enter from the north or east edge within 20″ of the northeast corner. Remaining youths may join on foot, embarked or desanting. Use normal movement.'],
    ['third','Gray group 3','Place the group embarked and desanting on its transport at the table edge. Do not move it.'],
    ['fourth','Gray group 4','Enter anywhere on the north edge with normal deployment movement.'],
    ['barge','Prisoner barge','Place the barge on the river at the south edge without moving it. Its first 8″ move is in the Objective Phase, subject to blocking.']
  ]],
  ['ghent',[
    ['terrain','Half map','Use only the playable half. Mark both objective buildings beside the rural highway.'],
    deploymentRollStep,
    ['deployment','Deployment','Alternate deployments in initiative order. Blue enters from the south and Gray from the north.'],
    ['garrison','Garrisons','Track Blue garrison presence over consecutive rounds. Gray needs at least five rounds of survival and no Blue objective garrison to claim that victory.']
  ]],
  ['beast',[
    ['terrain','Roads','Mark the two eastern exits, the dashed road corridor and the northern and western entry points.'],
    ['defenders','Gray deployment','Place the entire Gray force on or between the roads inside the marked corridor. Reveal emplacements. No deployment move.'],
    ['column','Blue deployment','Enter from the marked west or north road points with normal deployment movement.'],
    ['totals','Road totals','Track cumulative Blue exit points separately from Gray surviving points. Check full base contact at marked exits in the Objective Phase. Compare totals at round eight.']
  ]],
  ['tabchak',[
    ['terrain','Search area','Mark six search buildings. Choose one southern road for the entire Gray force and measure the 28″ exclusion from its entry point.'],
    ['security','Blue group 1','Place unidentified units in garrison or base contact with structures outside the 28″ exclusion.'],
    ['support','Blue group 2','Deploy normally from the north and west. Hold Grupo de Interdicción in reserve.'],
    ['road','Gray deployment','Enter together from the selected southern road using normal deployment rules.'],
    ['profile','Guns down','Until Blue loses low-profile, Gray may fire only Smoke or Designators at Blue and may charge. Blue may neither fire at nor charge Gray. Check the triggers on p. 43.']
  ]],
  ['zaroj',[
    ['terrain','Six zones','Mark the river, shallows and eastern Height 1 boundary. Mark two northern zones worth 2 VP each, three middle zones worth 1 each and one southern zone worth 3.'],
    ['defenders','Blue blinds','Deploy the Pedes as blinds west of the river outside the shallows. No parachuting. Place a capture-capable unit in every zone.'],
    ['reserve','Reserves','Hold Suture-60 off the table. Start each Objective Phase with an empty tripwire pool.'],
    ['attack','Gray deployment','Set up inside the eastern Height 1 boundary. Eligible Paradrop units may instead parachute elsewhere under normal rules.']
  ]],
  ['manoel',[
    ['terrain','Pennants','Place seven Pennants as marked on p. 55. Locate the village walls, towers and areas 2–5.'],
    ['village','Village defenders','Place Blue group 1 inside the walls of Cerda Gorda in Area 1, outside garrisons.'],
    ['towers','Shot-callers','Place three identified shot-callers in towers before rolling deployment initiative.'],
    deploymentRollStep,
    ['deployment','Alternating deployment','No parachuting. Blue group 2 enters from the north or east within 28″ of the northeast corner. Gray airborne enters at the southwest corner and ground units from the marked west or south roads.'],
    ['misdirection','Before spotting','Give Blue the opportunity to declare misdirection after deployment and before spotting. Check p. 55 before repositioning.']
  ]],
  ['bauza',[
    ['terrain','Entrenchments','Assign a game runner. Mark five Gray-held entrenchments and the northern 20″ deployment strip. Check player-count adjustments on demo p. 5.'],
    ['defenders','Gray deployment','Gray sets up first within 20″ of the north edge. Start without towing, embarked units or desanting riders.'],
    ['coalition','Blue deployment','Blue enters identified from the south using normal movement. No Infiltrate or Paradrop.'],
    ['teamTurns','Team turns','Blue always has initiative. Use team activations with equal action counts. Fire turns are unlimited. Count living TACOMs in Support for Maneuver team turns instead of generating normal command.']
  ]]
]);
const setupPlans=new Map([['hackensack',hackensackSteps]]);
for(const [id,steps] of openingPlans) {
  const source=id==='bauza'?'FM 1-8X-1':'FM 1-8X-2';
  const table=['table','Table','Prepare a '+missionGuides[id][0]+' inch field. Check '+source+' pp. '+missionGuides[id][1]+'.'];
  const first=id==='bauza'?['firstTeam','First round','Blue acts first. Skip the initiative roll and coordinate the coalition as one team.']:
    ['roundRoll','First round','After deployment roll for round one, resolve ties and record the order before Support.'];
  setupPlans.set(id,[table,forceSetupStep,...steps,first]);
}

// PDF page numbers. Keep side-specific summaries out of public mission data.
// The demo uses its own packet. Blue is always index zero.
const sideBriefings=new Map([
  ['hill9',[
    [15,'Canebrakes','Company A has 200 points and 7 command. Check both TACOMs, the Appomattox and Razorback-MC. Distinguish the grenadiers inside the Bantams from the reservists riding outside. Only infantry can secure the summit.'],
    [16,'Kemp’s Picket','Company D has 200 points and 7 command. Check the Appomattox and Duck-C TACOMs. Each Grumble carries grenadiers and a recoilless rifle team. Check the Rangers with the Moose before moving east to west.']
  ]],
  ['dowager',[
    [21,'5e Compagnie','Your escort has 300 points and 12 command. Check the I.S. Escort TACOMs aboard the Mottes and the security troops in the Tanners. The barge cannot spot for you. Contest capture within 6″.'],
    [22,'Aloysius’s House Guard','Your 300 points provide 9 command. Keep the four numbered deployment groups distinct. Check Aloysius aboard the Kennel towing the Cherry. Capture needs infantry touching the barge and no Blue contest within 6″.']
  ]],
  ['ghent',[
    [29,'Woolsocks','First Platoon has 100 points and 3 command. Check the Appomattox TACOM, the two grenadier Grumbles and the scouts and mortar aboard the Bantam. Track your garrison at each round end.'],
    [30,'Jasper-15','Your 100 points provide 2 command. The Parallax carries the Node Team and Tactical Team. The Microwave carries the other Tactical Team and Smart Gun Team as riders. A Blue garrison prevents a survival win.']
  ]],
  ['beast',[
    [35,'Gunther’s Chain','The two platoons have 150 points and 4 command. Keep the Razorback-MC generating command even after it exits. Count only qualifying exits at the marked roads. You must beat the surviving Gray total.'],
    [36,'Revengers','Your force has 120 points and 3 command. Check the Baronial Tenant riding the Miséricorde, the Hexamer towing the Field Gun and the Steam Tractor towing the Pom-Pom. Equal surviving and exited points favor you.']
  ]],
  ['tabchak',[
    [41,'Office North and IX Grupo','Separate 205 active points and 7 command from 195 reserve points and 5 command. Federal and Santagrine commands cannot cross. Off-map TACOMs give no tokens but still count for survival. Insertion follows the first TACOM loss or theft.'],
    [42,'Eretria-26','Your 400 points provide 8 command. Check the Node Teams in their Candors. Choose the search order among eligible garrisons. Each failed search improves the next roll by one. Leave south or east carrying the case.']
  ]],
  ['zaroj',[
    [47,'Pedes and Suture-60','Separate 305 active points and 12 command from 270 reserve points and 6 command. Dummies cannot secure zones. Leave another capable Blue unit in a zone before moving its original defenders out. Off-map TACOMs provide no tokens.'],
    [48,'Sangre Marrón','Your company has 550 points and 13 command. Identify the Baron’s Bavieca and check the Tormenta clearing rules on p. 50. Calling the Bavieca adds a tripwire die even if withdrawn. Matching Blue zone points in round nine suffices.']
  ]],
  ['manoel',[
    [53,'Manoel Fortune’s Gang','Your bandits have 300 points and 9 command. Each shot-caller provides three tokens. For misdirection move exactly three group 2 ground units into Fields, Swamp or Dead Ground in a single area numbered 2–5, more than 6″ from enemies.'],
    [54,'El Arrancador’s Force','Your enforcers have 300 points and 9 command. Check the Don, Graf and Cataphract TACOMs. Garrison a shot-caller’s tower with infantry to clear it. Track Pennants consumed during Support separately from command losses.']
  ]],
  ['bauza',[
    [3,'Coalition Special Mission Group','Divide coalition lists among players. Each player activates one unit on a team turn, with brigading where allowed. At Maneuver start you may recall lost units from the south. Resolve their free move first and check the Rygonet exception before moving again.'],
    [4,'Fuerzas Regulares Bauzaleras','Check the Baronial Tenants and separate gun crews before deployment. Match the number of Blue actions on each team turn. You begin holding all five entrenchments. Three captured or contested by Blue end the defense.']
  ]]
]);

function validSetup(id,b) {
  const keys=b.setupDone, steps=setupPlans.get(id);
  return keys===undefined||(steps&&Array.isArray(keys)&&keys.length<=steps.length&&
    new Set(keys).size===keys.length&&keys.every(key=>steps.some(step=>step[0]===key)));
}

function showSetupGuide(panel,session) {
  const b=session.board;
  const steps=setupPlans.get(session.missionId);
  if(!steps||session.mode!=='Guided'||b.result||b.round!==1||b.step>2) return;
  const done=b.setupDone||[];
  const next=steps.find(([key])=>!done.includes(key));
  const box=element('section','setup-step');
  const review=element('details','unit-details');
  review.append(element('summary','','All setup checks · '+done.length+' / '+steps.length));
  function toggle(key,label,fromReview) {
    const remove=done.includes(key);
    changeBoard((remove?'Reopened · ':'Completed · ')+label,
      {setupDone:remove?done.filter(item=>item!==key):[...done,key]});
    showSession();
    // Keep corrections local. A sequential check moves to the next prompt.
    const section=panel.querySelector?.('.setup-step');
    if(!section) return;
    if(fromReview) {
      section.querySelector('details').open=true;
      section.querySelector('[data-check="'+key+'"]').focus();
    } else section.querySelector('h3').focus();
  }
  const title=element('h3','',next?'Setup · '+next[1]:'Setup complete');
  title.tabIndex=-1;
  box.append(title);
  if(next) {
    const [key,label,description]=next;
    box.append(element('p','',description));
    const actions=element('div','battle-row');
    battleButton(actions,'Complete '+label,()=>toggle(key,label,false),true);
    box.append(actions);
  }
  for(const [key,label,description] of steps) {
    const row=element('div','battle-row');
    const checked=done.includes(key);
    const button=battleButton(row,(checked?'Done · ':'Mark done · ')+label,()=>toggle(key,label,true));
    button.dataset.check=key;
    button.setAttribute('aria-pressed',String(checked));
    row.append(element('span','',description));
    review.append(row);
  }
  box.append(review);
  panel.append(box);
}

// Render only after the receiving player accepts the handoff. Keep the text
// out of the shared briefing, print packet, board history and saved notes.
function showPrivateHandout(dialog,session,seat) {
  const pair=sideBriefings.get(session.missionId);
  if(pair) {
    const [page,title,text]=pair[playerSide(session,seat)];
    const book=session.missionId==='bauza'?'FM 1-8X-1':'FM 1-8X-2';
    dialog.append(element('h3','',title+' · '+book+' p. '+page),element('p','',text));
    return;
  }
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
