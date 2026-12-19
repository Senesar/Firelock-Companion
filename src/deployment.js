// FM 1-8X-2 pp. 13,19,25,33,39,43,49,55 and demo packet p.5.
// These are entry points before deployment movement, not end-of-move limits.
// A missing geometric test means the map diagram or a unit trait is required.
const entryChecks={
  hackensack:[['Blue south','S'],['Gray north','N'],['Gray infiltrators','N16','Check occluding or infantry ambush terrain. No subsequent move. Normal north entry remains available. FM 100-2-8X p. 69.']],
  hill9:[['Blue west','W'],['Gray east','E']],
  dowager:[['Gray 1 infiltration','SW20'],['Blue river entry','S','Check the six-inch river restriction.'],
    ['Gray 2','NE20'],['Gray 3',null,'Check transport placement at the table edge.'],['Gray 4','N']],
  ghent:[['Blue south','S'],['Gray north','N']],
  beast:[['Gray corridor',null,'Use the marked eastern road corridor. Reveal emplacements.'],
    ['Blue road entry','NW','Check the marked road entry point.']],
  tabchak:[['Blue 1',null,'Check structure contact or garrison and the 28-inch exclusion around Gray entry.'],
    ['Blue 2','NW'],['Gray road','S','Choose one southern road for the force.']],
  zaroj:[['Blue blinds',null,'West of the river, outside shallows. Check objective coverage.'],
    ['Gray',null,'Use the eastern Height 1 boundary. Check Paradrop exceptions.']],
  manoel:[['Blue defenders',null,'Inside the village walls and outside garrisons. Check shot-callers separately.'],
    ['Blue bandits','NE28'],['Gray airborne','SW'],['Gray ground','SWedges','Check the two marked road entries.']],
  bauza:[['Gray north strip','N20'],['Blue south','S','No Infiltrate or Paradrop.']]
};

function checkEntry(m,index,x,y) {
  const [,rule,note]=entryChecks[m.scenario][index];
  if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>m.width||y>m.height) return 'Outside the playable table.';
  if(!rule) return 'Diagram check required. '+note;
  const east=m.width-x,south=m.height-y;
  const matches={
    N:y===0,S:south===0,W:x===0,E:east===0,NW:y===0||x===0,
    SW:x===0&&south===0,SWedges:x===0||south===0,N16:y<=16,N20:y<=20,
    SW20:Math.hypot(x,south)<=20,NE20:(y===0||east===0)&&east+y<=20,
    NE28:(y===0||east===0)&&east+y<=28
  };
  return (matches[rule]?'Within the entry boundary.':'Outside the entry boundary.')+(note?' '+note:'');
}

function deploymentPanel(m) {
  const panel=control('deployment-panel'), menu=control('entry-choice');
  if(menu.dataset.scenario!==m.scenario) control('entry-preview').checked=false;
  panel.hidden=!m.scenario;
  if(!m.scenario) {menu.dataset.scenario='';return;}
  if(menu.dataset.scenario===m.scenario) return;
  menu.dataset.scenario=m.scenario;
  menu.replaceChildren();
  entryChecks[m.scenario].forEach(([name],i)=>menu.add(new Option(name,i)));
  menu.value='0';
  control('entry-x').value=0;
  control('entry-y').value=0;
  control('entry-result').textContent='';
}

// Entry geometry is preview-only. Diagram-dependent roads and villages have
// no inferred outlines. Coordinates are relative to the playable corner.
function entryPreview(m,index,x,y) {
  const rule=entryChecks[m.scenario]?.[index]?.[1];
  const {left,top}=mapSize(m), w=m.width,h=m.height;
  const north='M0 0 H'+w,south='M0 '+h+' H'+w,west='M0 0 V'+h;
  const ne=n=>'M'+(w-Math.min(n,w))+' 0 H'+w+' V'+Math.min(n,h);
  const strip=n=>north+' V'+Math.min(n,h)+' H0 Z';
  const path={N:north,S:south,E:'M'+w+' 0 V'+h,W:west,NW:north+west,SWedges:south+west,
    NE20:ne(20),NE28:ne(28),N16:strip(16),N20:strip(20),
    SW20:w>=20&&h>=20?'M0 '+h+' h20 a20 20 0 0 0 -20 -20 Z':''}[rule];
  const zone=['N16','N20','SW20'].includes(rule);
  let svg='<g transform="translate('+left+' '+top+')" stroke="#962354" stroke-width=".22" fill="none">';
  if(path) svg+='<path d="'+path+'"'+(zone?' fill="#962354" fill-opacity=".16"':'')+'/>';
  if(rule==='SW') svg+='<circle cx="0" cy="'+h+'" r=".34"/>';
  if(Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&y>=0&&x<=w&&y<=h)
    svg+='<circle cx="'+x+'" cy="'+y+'" r=".28" fill="white" stroke="#153b71"/>';
  return svg+'</g>';
}
