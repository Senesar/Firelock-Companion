// Keep the three toughness-one grades distinct only for comparisons with each other.
const grades = ['1-', '1', '1+', ...Array.from({length:29}, (_,i)=>String(i+2))];
function killNumber(s,t) {
  const a = parseInt(s), b = parseInt(t);
  if (a===b) return 4-Math.sign(grades.indexOf(s)-grades.indexOf(t));
  if (a>b) return a>=8*b ? 0 : a>=4*b ? 1 : a>=2*b ? 2 : 3;
  return b>=4*a ? 7 : b>=2*a ? 6 : 5;
}

function combatTargets(c) {
  // FM 1-8X pp. 36, 80. Shaped Charge uses the second value by target, regardless of range.
  const squad = Boolean(c.squad);
  const infantry = !c.kraken && (c.infantry || squad || c.desant);
  const useSecond = c.shaped ? infantry && !c.desant : c.half;
  const strength = c.strength!=='None' && useSecond && grades.includes(c.second) ? c.second : c.strength;
  const base = strength==='None' ? null : killNumber(strength,c.toughness);
  const cover = Math.max(0,c.cover-c.ignore-Number(Boolean(c.scoped && infantry))-Number(Boolean(c.shaped && infantry)));
  const adjusted = Math.max(0,base-Number(Boolean(c.shaped && !infantry && base<4)));
  // Double kills retain their damage even when cover raises the threshold.
  const kill = base===null ? null : base===7 ? 7 : Math.min(6,Math.max(1,adjusted)+cover);
  const blind = c.blind && !c.plane;
  const floor = c.radar || (c.scoped && (!c.smoke || c.thermal)) ? 4 : 6;
  const penalty = Math.floor(c.pins/(c.mclos ? 1 : 2));
  const bonus = c.half && !c.guided && !c.indirect && !c.plane;
  let hit = blind ? Math.max(c.accuracy,floor) : c.accuracy-Number(Boolean(bonus))+Number(Boolean(c.smoke && !(c.thermal && c.homing)));
  if (!blind && c.smoke && !c.pins) hit = Math.min(hit,6);
  return {hit:c.accuracy===0 ? 0 : Math.max(1,hit+penalty+(c.evasion||0)),kill,double:kill!==null && adjusted===0,
    strength,squad:squad||c.kraken,kraken:c.kraken,immortals:c.immortals,
    active:c.protection==='Active',decoy:c.protection==='Decoy',missPins:kill===null ? 0 : c.filling && kill!==7 ? 2 : 1,
    confirm:hit>0 && c.accuracy!==0 && c.air && !c.radar && !c.tracking && !c.guided,cover};
}

function resolveAttack(targets, count, pins, dice) {
  let index=0, misses=0, failed=0, kills=0;
  function roll(goal) {
    if (index>=dice.length) throw Error('Enter '+goal+' rolls next. Used '+index+' dice.');
    return dice[index++];
  }
  let hits=count;
  if (targets.hit) for(let i=0;i<count;i++) if(roll('hit')<targets.hit) misses++;
  hits-=misses;
  // FM 1-8X pp. 38 and 71. Never require two confirmations of the same hit.
  for(let i=0;i<hits;i++) {
    const goal=targets.active&&i===0 ? 6 : targets.confirm||targets.decoy ? targets.hit : 0;
    if(goal && roll('confirmation')<goal) failed++;
  }
  const confirmed=hits-failed;
  // Strengthless effects stop at hits. Automatic kills consume no physical dice.
  if(targets.kill===null) return {confirmed,misses,failed,kills,used:index,added:0};
  for(let i=0;i<confirmed;i++) {
    if(targets.kill===7 || targets.kill>1 && roll('kill')<targets.kill) failed++;
    else kills+=targets.double ? 2 : 1;
  }
  // FM 100-1-AP p. 70. Each successful ++ attack permits only one save.
  let saved=0;
  if(targets.immortals) {
    const attempts=kills/(targets.double?2:1);
    for(let i=0;i<attempts;i++) if(roll('Immortals')===6) saved++;
    kills-=saved;
  }
  const limit=targets.kill===7 ? 2 : 6;
  // pp. 37, 39, 76. Only a surviving depleted squad needs the first-kill pins.
  const depleted=targets.squad && kills===1;
  const removed=targets.squad && kills>=2;
  const earned=misses*targets.missPins+3*failed+(depleted ? 3 : 0);
  return {confirmed,kills,saved,misses,failed,depleted,removed,
    added:removed ? 0 : Math.max(0,Math.min(limit-pins,earned)),used:index};
}

// The printed chart and its cursor share the source image coordinate system.
// Keep browsing separate from the current volley until the player applies it.
function chartResult(strength,toughness) {
  const target=killNumber(strength,toughness);
  const description=target===0?'++ (automatic double kill)':target===1?'1+ (automatic)':
    target===7?'7+ (impossible)':target+'+';
  return 'Strength '+strength+' vs toughness '+toughness+' · '+description+' before modifiers';
}

function initializeChart(apply) {
  const strength=control('chart-strength'),toughness=control('chart-toughness');
  const cursor=control('chart-cursor');
  const zoom=control('chart-zoom'), viewport=control('chart-window');
  function centerGrade() {
    if(!viewport.classList.contains('enlarged')) return;
    // Scroll only the chart, leaving the table dialog and page in place.
    viewport.scrollLeft=cursor.offsetLeft+(cursor.offsetWidth-viewport.clientWidth)/2;
    viewport.scrollTop=cursor.offsetTop+(cursor.offsetHeight-viewport.clientHeight)/2;
  }
  zoom.addEventListener('click',()=>{
    const enlarged=viewport.classList.toggle('enlarged');
    zoom.setAttribute('aria-pressed',String(enlarged));
    zoom.textContent=enlarged?'Fit chart':'Enlarge chart';
    centerGrade();
  });
  const width=1266,height=929,left=73,top=39,cellWidth=37,cellHeight=20;
  function preview() {
    const row=grades.indexOf(strength.value),col=grades.indexOf(toughness.value);
    cursor.style.left=(left+col*cellWidth)*100/width+'%';
    cursor.style.top=(top+row*cellHeight)*100/height+'%';
    control('chart-result').textContent=chartResult(strength.value,toughness.value);
  }
  for(const field of [strength,toughness]) {
    for(const grade of grades) field.add(new Option(grade,grade));
    field.value='1';
    field.addEventListener('change',()=>{ preview(); centerGrade(); });
  }
  cursor.style.width=cellWidth*100/width+'%';
  cursor.style.height=cellHeight*100/height+'%';
  preview();
  control('chart-apply').addEventListener('click',()=>apply(strength.value,toughness.value));
  control('kill-image').addEventListener('click',event=>{
    const rect=event.currentTarget.getBoundingClientRect();
    const col=Math.floor(((event.clientX-rect.left)*width/rect.width-left)/cellWidth);
    const row=Math.floor(((event.clientY-rect.top)*height/rect.height-top)/cellHeight);
    if(!grades[col]||!grades[row]) return;
    strength.value=grades[row];
    toughness.value=grades[col];
    preview();
    apply(strength.value,toughness.value);
  });
}

// Clear a previously selected supplement modifier when changing tables.
let syncVolleyRules=()=>{};
function initializeCombat() {
  const form=control('attack'), fields={}, supplementLabels={};
  function field(key,title,options) {
    const heading={strength:'Weapon and target',pins:'Modifiers and protection',immortals:'Attack conditions'}[key];
    if(heading) form.append(element('h3','volley-group',heading));
    const label=element('label','export-option',title+' ');
    const input=fields[key]=element(options?'select':'input');
    if(options) {
      for(const value of options) input.add(new Option(value,value));
      input.value=options[0];
    } else input.type='checkbox';
    input.id='attack-'+key;
    if(key==='immortals'||key==='kraken') { label.id='option-'+key; supplementLabels[key]=label; }
    label.append(input);
    form.append(label);
  }
  const levels=[0,1,2,3,4,5,6];
  field('strength','Strength',[...grades,'None']);
  field('second','Second strength',['Same',...grades]);
  field('toughness','Toughness',grades);
  field('accuracy','Accuracy (0 = ++)',[4,5,6,1,2,3,0]);
  field('count','Dice',Array.from({length:30},(_,i)=>i+1));
  for(const [key,title] of Object.entries({pins:'Attacker pins',target:'Target pins',cover:'Cover',ignore:'Other Ignore Cover'})) field(key,title,levels);
  field('evasion','Plane evasion applied',levels);
  field('protection','Protection used',['None','Active','Decoy']);
  field('immortals','Antipodes · Immortals');
  field('kraken','Antipodes · Fresh Kraken');
  for(const [key,title] of Object.entries({blind:'Unspotted',half:'Half range',smoke:'Smoke',scoped:'Scoped',thermal:'Thermal sights',homing:'Homing',shaped:'Shaped charge',infantry:'Infantry target',squad:'Fresh infantry squad',desant:'Desanting infantry',filling:'Air-Filling',mclos:'MCLOS',indirect:'Indirect',guided:'Guided missile',plane:'Plane involved',air:'Ground vs airborne',radar:'Radar AA vs Air',tracking:'Tracking AA within 12″'})) field(key,title);
  function calculate(mode) {
    const c={};
    for(const [key,input] of Object.entries(fields)) c[key]=input.type==='checkbox' ? !input.disabled&&input.checked :
      ['strength','second','toughness','protection'].includes(key) ? input.value : Number(input.value);
    if(c.kraken && (c.infantry||c.squad||c.desant||c.immortals)) {
      control('threshold').textContent='Clear infantry traits before resolving a Kraken.';
      control('resolution').textContent='';
      control('rolls').value='';
      return;
    }
    const t=combatTargets(c);
    control('threshold').textContent='Hit '+(t.hit?t.hit+'+':'automatic')+(t.active?' · confirm one hit at 6+':'')+
      (t.confirm||t.decoy&&t.hit?' · confirm '+(t.active?'remaining ':'')+'hits at '+t.hit+'+':'')+
      (t.kill===null ? ' · no kill roll or pins' : ' · S'+t.strength+' · net cover '+t.cover+' · kill '+(t.kill===7?'7+ (impossible, pin ceiling 2)':(t.kill===1?'automatic':t.kill+'+')+(t.double?' (double)':''))+
      ' · '+t.missPins+' pin'+(t.missPins===1?'':'s')+' per miss');
    const result=control('resolution');
    result.textContent='';
    const input=control('rolls');
    if(!mode) {input.value=''; return;}
    try {
      const dice=mode==='digital' ? Array.from({length:c.count*4},()=>1+Math.floor(Math.random()*6)) :
        input.value.trim().split(/[ ,]+/).filter(Boolean).map(Number);
      if(dice.some(n=>!Number.isInteger(n)||n<1||n>6)) throw Error('Use D6 values 1 to 6.');
      const r=resolveAttack(t,c.count,c.target,dice);
      if(mode==='digital') input.value=dice.slice(0,r.used).join(' ');
      const outcome=t.kill===null ? 'resolve effect separately' :
        (r.saved?r.saved+' prevented · ':'')+r.kills+' kills · '+(r.removed ? (t.kraken?'Kraken removed':'squad removed') :
          (r.depleted?(t.kraken?'Kraken depleted · ':'squad depleted · '):'')+'+'+r.added+' pins ('+(c.target+r.added)+' total)');
      result.textContent=r.misses+' missed · '+r.confirmed+' confirmed hits · '+outcome+' · '+r.used+' dice used';
    } catch(error) {result.textContent=error.message;}
  }
  control('clear-volley').addEventListener('click',()=>{
    for(const input of Object.values(fields)) {
      if(input.type==='checkbox') input.checked=false;
      else input.selectedIndex=0;
    }
    calculate();
  });
  syncVolleyRules=enabled=>{
    let reset=false;
    for(const key of ['kraken','immortals']) {
      supplementLabels[key].hidden=!enabled;
      fields[key].disabled=!enabled;
      if(!enabled&&fields[key].checked) {
        fields[key].checked=false;
        reset=true;
      }
    }
    control('ap-volley-note').hidden=control('ap-roll-order').hidden=!enabled;
    if(reset) calculate();
  };
  syncVolleyRules(usesAntipodes());
  form.addEventListener('change',()=>calculate());
  for(const mode of ['physical','digital']) control(mode).addEventListener('click',()=>calculate(mode));
  initializeChart((strength,toughness)=>{
    fields.strength.value=strength;
    fields.second.value='Same';
    fields.toughness.value=toughness;
    // Both the image and grade selectors apply to the same volley.
    if(control('table-rules').open) control('pick-volley').click();
    fields.strength.focus({preventScroll:true});
    calculate();
    fields.strength.scrollIntoView({block:'center'});
  });
  calculate();
}
