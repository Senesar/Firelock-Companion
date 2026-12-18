// Keep the three toughness-one grades distinct only for comparisons with each other.
const grades = ['1-', '1', '1+', ...Array.from({length:29}, (_,i)=>String(i+2))];
function killNumber(s,t) {
  const a = parseInt(s), b = parseInt(t);
  if (a===b) return 4-Math.sign(grades.indexOf(s)-grades.indexOf(t));
  if (a>b) return a>=8*b ? 0 : a>=4*b ? 1 : a>=2*b ? 2 : 3;
  return b>=4*a ? 7 : b>=2*a ? 6 : 5;
}

function combatTargets(c) {
  const base = killNumber(c.strength,c.toughness);
  const cover = Math.max(0,c.cover-c.ignore-Number(Boolean(c.scoped && c.infantry))-Number(Boolean(c.shaped && c.infantry)));
  const adjusted = Math.max(0,base-Number(Boolean(c.shaped && !c.infantry && base<4)));
  // Double kills retain their damage even when cover raises the threshold.
  const kill = base===7 ? 7 : Math.min(6,Math.max(1,adjusted)+cover);
  const blind = c.blind && !c.plane;
  const floor = c.radar || (c.scoped && (!c.smoke || c.thermal)) ? 4 : 6;
  const penalty = Math.floor(c.pins/(c.mclos ? 1 : 2));
  const bonus = c.half && !c.guided && !c.indirect && !c.plane;
  let hit = blind ? Math.max(c.accuracy,floor) : c.accuracy-Number(Boolean(bonus))+Number(Boolean(c.smoke && !(c.thermal && c.homing)));
  if (!blind && c.smoke && !c.pins) hit = Math.min(hit,6);
  return {hit:c.accuracy===0 ? 0 : Math.max(1,hit+penalty+(c.evasion||0)),kill,double:adjusted===0,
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
  if(targets.confirm) for(let i=0;i<hits;i++) if(roll('confirmation')<targets.hit) failed++;
  const confirmed=hits-failed;
  for(let i=0;i<confirmed;i++) {
    if(targets.kill===7 || roll('kill')<targets.kill) failed++;
    else kills+=targets.double ? 2 : 1;
  }
  const limit=targets.kill===7 ? 2 : 6;
  return {kills,misses,failed,added:Math.max(0,Math.min(limit-pins,misses+3*failed)),used:index};
}

function initializeCombat() {
  const form=control('attack'), fields={};
  function field(key,title,options) {
    const label=element('label','export-option',title+' ');
    const input=fields[key]=element(options?'select':'input');
    if(options) {
      for(const value of options) input.add(new Option(value,value));
      input.value=options[0];
    } else input.type='checkbox';
    label.append(input);
    form.append(label);
  }
  const levels=[0,1,2,3,4,5,6];
  field('strength','Strength',grades);
  field('toughness','Toughness',grades);
  field('accuracy','Accuracy (0 = ++)',[4,5,6,1,2,3,0]);
  field('count','Dice',Array.from({length:30},(_,i)=>i+1));
  for(const [key,title] of Object.entries({pins:'Attacker pins',target:'Target pins',cover:'Cover',ignore:'Other Ignore Cover'})) field(key,title,levels);
  field('evasion','Plane evasion applied',levels);
  for(const [key,title] of Object.entries({blind:'Unspotted',half:'Half range',smoke:'Smoke',scoped:'Scoped',thermal:'Thermal sights',homing:'Homing',shaped:'Shaped charge',infantry:'Infantry target',mclos:'MCLOS',indirect:'Indirect',guided:'Guided missile',plane:'Plane involved',air:'Ground vs airborne',radar:'Radar AA vs Air',tracking:'Tracking AA within 12″'})) field(key,title);
  function calculate(mode) {
    const c={};
    for(const [key,input] of Object.entries(fields)) c[key]=input.type==='checkbox' ? input.checked :
      ['strength','toughness'].includes(key) ? input.value : Number(input.value);
    const t=combatTargets(c);
    control('threshold').textContent='Hit '+(t.hit?t.hit+'+':'automatic')+(t.confirm?' · confirm hits':'')+
      ' · net cover '+t.cover+' · kill '+(t.kill===7?'7+ (impossible, pin ceiling 2)':t.kill+'+'+(t.double?' (double)':''));
    const result=control('resolution');
    result.textContent='';
    const input=control('rolls');
    if(!mode) {input.value=''; return;}
    try {
      const dice=mode==='digital' ? Array.from({length:c.count*3},()=>1+Math.floor(Math.random()*6)) :
        input.value.trim().split(/[ ,]+/).filter(Boolean).map(Number);
      if(dice.some(n=>!Number.isInteger(n)||n<1||n>6)) throw Error('Use D6 values 1 to 6.');
      const r=resolveAttack(t,c.count,c.target,dice);
      if(mode==='digital') input.value=dice.slice(0,r.used).join(' ');
      result.textContent=r.misses+' missed · '+r.failed+' failed · '+r.kills+' kills · +'+r.added+' pins ('+(c.target+r.added)+' total) · '+r.used+' dice used';
    } catch(error) {result.textContent=error.message;}
  }
  form.addEventListener('change',()=>calculate());
  for(const mode of ['physical','digital']) control(mode).addEventListener('click',()=>calculate(mode));
  // Normalize the supplied chart's cell bounds independently of its display size.
  control('kill-image').addEventListener('click',event=>{
    const rect=event.currentTarget.getBoundingClientRect();
    const col=Math.floor(((event.clientX-rect.left)*1266/rect.width-73)/37);
    const row=Math.floor(((event.clientY-rect.top)*929/rect.height-39)/20);
    if(!grades[col] || !grades[row]) return;
    fields.strength.value=grades[row];
    fields.toughness.value=grades[col];
    calculate();
    form.scrollIntoView({block:'center'});
  });
  calculate();
}
