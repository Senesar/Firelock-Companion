// FM 100-1-AP pp. 8–13, 24–25, 70, 74. Mandate is separate from
// printed C ratings. Political Officers compete but do not fill TACOM slots.
function printedMandate(tile) {
  return Number(tile.profile?.lines.join(' ').match(/\bMandate\s*\((\d+)\)/)?.[1]);
}

function mandateBreakdown(entries) {
  const levels=new Map();
  let witness=false,protectedTokens=0;
  for(const [tile,count] of entries) {
    if(!count||tile.faction!=='Sinh Lam Ta') continue;
    const value=printedMandate(tile);
    if(!value) continue;
    if(tile.name==='INNER COURT WITNESS') witness=true;
    levels.set(value,(levels.get(value)||0)+count);
    if(value<9&&tile.profile.tags.includes('Command')) protectedTokens+=value*count;
  }
  if(!levels.size) return null;
  // Witness has Mandate 9 but generates nothing itself. Higher Mandate
  // still competes normally. Multiple copies at one value cancel.
  let highest=0;
  for(const [value,count] of levels) {
    if(count!==1||witness&&value<=9) continue;
    highest=Math.max(highest,value);
  }
  const protectedTotal=witness?protectedTokens:0;
  const cancelled=[...levels].filter(([value,count])=>count>1&&(!witness||value>=9))
    .map(([value])=>value).sort((a,b)=>b-a);
  return {highest,protectedTotal,cancelled,witness,total:highest+protectedTotal};
}

function mandateCommand(entries) {
  return mandateBreakdown(entries)?.total??null;
}

function mandateSummary(result) {
  const {highest,protectedTotal,cancelled,witness,total}=result;
  const lines=['Mandate · '+total+' command before fixed ratings.'];
  if(cancelled.length) lines.push('Duplicate values cancelled: '+cancelled.join(', ')+'.');
  if(highest) lines.push('Highest contributing value: '+highest+'.');
  if(witness) lines.push('Witness contributes 0. Protected TACOMs below 9 contribute '+protectedTotal+'.');
  // The booklet gives the two rules separately without a combined example.
  if(highest>9&&protectedTotal) lines.push('Mixed fleet: this estimate adds both contributions. Confirm before Support.');
  lines.push('FM 100-1-AP pp. 11, 70, 74.');
  return lines.join(' ');
}

// FM 100-2-AP p. 23. A single Sergeant can take over when no TACOM
// remains. It never supplies a second command alongside a living TACOM.
function isActingCandidate(tile) {
  return tile.faction==='New Constitution Army'&&tile.name==='SERGEANT AT ARMS';
}

function fallbackCommand(entries) {
  let sergeant=false;
  for(const [tile,count] of entries) {
    if(!count) continue;
    if(tile.profile?.tags.includes('Command')) return 0;
    if(isActingCandidate(tile)) sergeant=true;
  }
  return Number(sergeant);
}

function unitBase(tile) {
  // Restrict matches to the unit's own base. Trap Team describes a marker.
  return tile.profile?.lines.join(' ').match(/uses a (\d+)x(\d+)mm (?:infantry )?base/i);
}
function footprintWarning(tile) {
  const size=unitBase(tile);
  if(!size||Number(size[1])===(tile.baseWidth||40)&&Number(size[2])===tile.base) return '';
  return tile.name+' · manual '+size[1]+' × '+size[2]+' mm, standee 40 × '+tile.base+' mm. Check the base before printing.';
}

// The folded base is the sum of two tabs. Keep both upright faces 40 mm
// high and apply overrides to print copies only, never to saved roster IDs.
function resizeStandee(tile,baseWidth,base) {
  if(base===tile.base && baseWidth===(tile.baseWidth||40)) return tile;
  return {...tile,originalBase:tile.originalBase??tile.base,baseWidth,base,
    w:(80+base)*pointsPerMm,h:baseWidth*pointsPerMm};
}

function bookletStandee(tile) {
  const match=unitBase(tile);
  if(!match || !['40x40','50x100'].includes(match[1]+'x'+match[2])) return tile;
  return resizeStandee(tile,Number(match[1]),Number(match[2]));
}

// Share source and destination strips between the preview and PDF. Only the
// tabs change length. The wider ship base has a 5 mm gutter on each side.
function standeeStrips(tile) {
  const from=tile.originalBase/2,to=tile.base/2;
  return [[0,from,0,to],[from,80,to,80],[from+80,from,to+80,to]];
}

// Both the army estimate and the private hitch report compare the highest
// facing, including its grade. The fractional offset preserves the existing
// ordering of minus, plain and plus grades. Unknown profiles stay unknown.
function towLoad(profile) {
  const facing=profile?.stats.match(/\bT([0-9+\-/]+)/)?.[1];
  if(!facing) return NaN;
  return Math.max(...facing.split('/').map(value=>{
    const grade=value.endsWith('+') ? .25 : value.endsWith('-') ? -.25 : 0;
    return parseInt(value,10)+grade;
  }));
}

// FM 1-8X, PC (X, Arcs). Only a rated compartment has a disembarkation
// arc. Desant limits and the space Pack Mules consume are not compartments.
function transportTraits(tile) {
  const text=tile.profile?.lines.join(' ')||'';
  const cuttle=tile.faction==='Hama Tyrannies'&&tile.name==='3/4 TONNE “CUTTLE”';
  const mules=tile.faction==='Hama Tyrannies'&&tile.name==='PACK MULES';
  const seats=cuttle?0:Number(text.match(/\bPC\s*\((\d+)\s*,/)?.[1]||0);
  const spaces=mules||/^Inf\s*\(S\)/.test(tile.profile?.stats)?2:1;
  const tow=text.match(/\bTow\s*\((\d+|∞)\)/)?.[1];
  const sandshell=tile.faction==='Sinh Lam Ta'&&tile.name==='VN/E.11 “SANDSHELL”';
  const barred=/\bMay not embark\b/i.test(text);
  return {seats,spaces,cuttle,mules,sandshell,barred,tow:tow==='∞'?Infinity:Number(tow||0)};
}

// FM 1-8X pp. 41, 44, 74. An exterior allowance is independent of PC
// compartments. Match the carrier's own exception, never a weapon stat.
function desantTraits(tile) {
  const stats=tile.profile?.stats||'';
  const text=tile.profile?.lines.join(' ')||'';
  const vehicle=stats.startsWith('Vec');
  const airborne=text.includes('Infantry may desant, even while airborne');
  const closed=/Infantry may not desant|cannot be targeted or carry desant/i.test(text);
  const special=text.match(/(?:may desant (?:up to|at)|carries up to) PC \((\d+)\)/i);
  return {
    capacity:closed?0:special?Number(special[1]):vehicle?2:null,
    airborne,
    exclusive:text.includes('Cannot have embarked units and desants'),
    mayFire:text.includes('May fire while carrying desant'),
    camouflage:text.includes('Active Camouflage'),
    eligible:stats.startsWith('Inf')&&!/may not (?:embark(?: or|,) )?desant/i.test(text)
  };
}
