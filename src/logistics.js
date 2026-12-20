// Links use printed keys, not catalog IDs. Several copies can share artwork.
// Keep links inside one player's private roster so imports cannot orphan them.
function transportIndex(units) {
  const index=new Map(), children=new Map();
  for(const u of units) {
    if(index.has(u.key)) throw Error('Duplicate unit key.');
    index.set(u.key,u);
    children.set(u,[]);
    if(u.calledRound!==undefined && (!Number.isSafeInteger(u.calledRound)||u.calledRound<1))
      throw Error('Invalid caller round.');
  }
  for(const u of units) if(u.link!==undefined) {
    const parent=index.get(u.link?.key);
    if(!parent||parent.team!==u.team||!['Inside','Desant','Tow'].includes(u.link.kind))
      throw Error('Choose a carrier or tower from your own roster.');
    children.get(parent).push(u);
  }
  // Process leaves first. This both detects cycles and handles long chains
  // without recursion or repeatedly scanning the entire roster.
  const left=new Map(units.map(u=>[u,children.get(u).length]));
  const order=units.filter(u=>!left.get(u));
  for(const u of order) if(u.link) {
    const parent=index.get(u.link.key);
    left.set(parent,left.get(parent)-1);
    if(!left.get(parent)) order.push(parent);
  }
  if(order.length!==units.length) throw Error('A transport chain cannot loop back on itself.');
  return {index,children,order};
}

function setTransport(units,u,key,kind) {
  const before=u.link;
  if(kind) u.link={key,kind};
  else delete u.link;
  try {transportIndex(units);}
  catch(error) {
    if(before) u.link=before;
    else delete u.link;
    throw error;
  }
}

function transferGroup(table,u,owner) {
  if(playerSide(table,u.team)!==playerSide(table,owner)) throw Error('Choose a teammate.');
  const {index,children}=transportIndex(table.units);
  let root=u;
  while(root.link) root=index.get(root.link.key);
  const group=[root];
  for(const member of group) {
    member.team=owner;
    group.push(...children.get(member));
  }
  return group.length;
}

// FM 1-8X pp. 74–75. Capacity and movement exceptions are advisory.
// Players resolve damage, desanting, special hitches and aircraft state.
function transportReport(units) {
  const {children,order}=transportIndex(units), loads=new Map(), lines=[];
  const profile=u=>byId.get(u.id).profile;
  for(const u of order) {
    const p=profile(u), traits=transportTraits(byId.get(u.id));
    const riders=children.get(u).filter(v=>v.link.kind==='Inside');
    const tows=children.get(u).filter(v=>v.link.kind==='Tow');
    const arc=p?.stats.match(/\bT([0-9+\-/]+)/)?.[1];
    const own=arc?Math.max(...arc.split('/').map(v=>parseInt(v)+(v.endsWith('+') ? .25 : v.endsWith('-') ? -.25 : 0))):NaN;
    const load=tows.reduce((total,v)=>total+loads.get(v),0);
    loads.set(u,own+load);
    if(!children.get(u).length) continue;
    const parts=[u.key+' '+byId.get(u.id).name];
    // FM 100-3-AP p. 35. The extra space belongs to the towing unit.
    const rearSeat=!u.lost&&tows.some(v=>!v.lost&&transportTraits(byId.get(v.id)).cuttle);
    if(rearSeat) parts.push('Cuttle adds one rear seat. Resolve a kill on its occupants if destroyed.');
    if(riders.length) {
      const capacity=traits.seats+Number(rearSeat);
      let seats=0,invalid=false;
      for(const rider of riders) {
        const passenger=transportTraits(byId.get(rider.id)),p=profile(rider);
        // FM 100-1-AP p. 47. Only non-watercraft vehicles use this allowance.
        if(traits.sandshell&&p?.stats.startsWith('Vec')&&!p.lines.join(' ').includes('Watercraft')) {
          seats+=4;
          parts.push(rider.key+' · vehicle uses four spaces');
        } else {
          seats+=passenger.spaces;
          if(passenger.barred) parts.push(rider.key+' cannot embark · '+p.source);
          if(passenger.barred||!p?.stats.startsWith('Inf')) invalid=true;
        }
      }
      if(traits.cuttle) parts.push('Assign the passenger to the towing unit.');
      parts.push('Inside '+riders.map(v=>v.key).join(', '),'Seats '+seats+' / '+(capacity||'?'));
      if(!capacity||seats>capacity||invalid) parts.push('Check passenger eligibility and capacity');
    }
    const outside=children.get(u).filter(v=>v.link.kind==='Desant');
    if(outside.length) {
      const host=desantTraits(byId.get(u.id));
      let spaces=0;
      for(const rider of outside) {
        const tile=byId.get(rider.id);
        spaces+=transportTraits(tile).spaces;
        if(!desantTraits(tile).eligible)
          parts.push(rider.key+(tile.profile?' cannot desant · '+tile.profile.source:' · check infantry eligibility'));
      }
      parts.push('Desant '+outside.map(v=>v.key).join(', '),'Exterior '+spaces+' / '+(host.capacity??'?'));
      if(host.airborne) parts.push('May carry riders even while airborne. Confirm capacity with players.');
      else if(host.capacity===0||p?.stats.startsWith('Air')) parts.push('Cannot carry exterior riders.');
      else if(host.capacity===null) parts.push('Check carrier eligibility.');
      else if(spaces>host.capacity) parts.push('Exterior capacity exceeded.');
      if(host.exclusive&&riders.length) parts.push('Choose either embarked or exterior riders, never both.');
      if(host.capacity) {
        parts.push(host.mayFire?'Carrier may fire with riders.':'Carrier cannot fire with real exterior riders.');
        if(host.camouflage) parts.push('Riders share Active Camouflage · FM 100-3-8X p. 69');
      }
      if(p?.source) parts.push(p.source);
    }
    if(tows.some(v=>profile(v)?.lines.join(' ').includes('Leviathan'))) parts.push('Leviathans cannot be towed · FM 100-4-8X p. 72');
    if(tows.length) {
      const rating=traits.tow;
      if(!p?.stats.startsWith('Air')&&!p?.lines.join(' ').includes('Watercraft')&&
         tows.some(v=>profile(v)?.lines.join(' ').includes('Watercraft')))
        parts.push('Watercraft require a watercraft or aircraft to tow them · FM 1-8X p. 75');
      const limit=rating===Infinity?'∞':rating||'?';
      parts.push('Tow '+tows.map(v=>v.key).join(', '),'Chain load '+(Number.isFinite(load)?load:'?')+' / '+limit);
      if(!rating||!Number.isFinite(load)||load>rating||tows.length>1||tows.some(v=>!/^(Vec|Air)/.test(profile(v)?.stats))) parts.push('Check hitch and Tow rating');
      if(rating===Infinity&&u.link?.kind!=='Tow') parts.push('Stationary link needs a towing unit to move.');
      if(p?.stats.startsWith('Air')) {
        parts.push('Hitch and unhitch airborne. No landing while towing.');
        if(u.link?.kind==='Tow'||tows.some(v=>children.get(v).some(child=>child.link.kind==='Tow')))
          parts.push('Aircraft cannot form tow chains.');
      }
      if(tows.some(v=>profile(v)?.stats.startsWith('Air'))) parts.push('Only landed aircraft can be towed.');
    }
    if(u.lost||children.get(u).some(v=>v.lost)) parts.push('Casualty linked. Resolve survivors and detach manually');
    lines.push(parts.join(' · '));
  }
  return lines;
}

// Check the whole allied force, but never return another seat's unit IDs.
// Called marks an actual call, not a permanent appointment or token spend.
function actingCallerOptions(table,owner) {
  const side=playerSide(table,owner);
  const allies=table.units.filter(u=>!u.lost&&playerSide(table,u.team)===side);
  if(!fallbackCommand(allies.map(u=>[byId.get(u.id),1]))) return [];
  const candidates=allies.filter(u=>isActingCandidate(byId.get(u.id)));
  const called=candidates.filter(u=>u.calledRound===table.board.round);
  return (called.length?called:candidates).filter(u=>u.team===owner);
}

function privateLogistics(dialog,table,owner) {
  const units=table.units.filter(u=>u.team===owner);
  if(!units.length) return ()=>{};
  const box=element('details','unit-details'), report=element('div'), calls=element('div');
  box.append(element('summary','','Transport and TACOM checks'));
  const choices=units.map(u=>u.key+' · '+byId.get(u.id).name);
  box.append(element('p','','Embark inside a carrier or Desant on its exterior. Hitch connects a tow.'));
  const cargo=battleField(box,'Passenger or towed unit',choices[0],()=>{},choices);
  const host=battleField(box,'Carrier or tower',choices[1]||choices[0],()=>{},choices);
  const message=element('p','');
  message.setAttribute('role','status');
  function refresh() {
    report.replaceChildren();
    for(const line of transportReport(units)) report.append(element('p','',line));
    calls.replaceChildren(element('h3','','Living TACOMs · your pieces'));
    const leaders=units.filter(u=>!u.lost&&byId.get(u.id).profile?.tags.includes('Command'));
    const acting=leaders.length?[]:actingCallerOptions(table,owner);
    if(acting.length) calls.append(element('p','','One Sergeant at Arms may act for the entire side. Mark only the one who called. FM 100-2-AP p. 23.'));
    else if(!leaders.length) calls.append(element('p','','No available TACOM here. Check teammates and scenario rules.'));
    if(leaders.some(u=>byId.get(u.id).name==='DISTRICT CAPTAIN'))
      calls.append(element('p','','Paid District Captain deputies cannot call missions. Check the army list before marking a caller. FM 100-2-AP p. 8.'));
    for(const u of [...leaders,...acting]) {
      const name=u.key+' · '+byId.get(u.id).name;
      if(table.board.step===3&&!table.board.result&&table.missionId!=='bauza') {
        battleField(calls,name,u.calledRound===table.board.round?'Called':'Unchecked',value=>{
          if(value==='Called') u.calledRound=table.board.round;
          else delete u.calledRound;
          persistBattle();
          if(acting.length) {
            refresh();
            calls.querySelector('select')?.focus();
          }
        },['Unchecked','Called']);
      } else calls.append(element('p','',name));
    }
    if(table.board.step===3) calls.append(element('p','','Check caller eligibility and LOS. One call per TACOM. This checklist does not spend command or schedule attacks. FM 1-8X p. 33.'));
    if(table.board.step===3) {
      const pins=units.filter(u=>!u.lost&&u.pins).map(u=>u.key+' · '+u.pins+' pins, '+(byId.get(u.id).profile?.stats.match(/\bQ\d+/)?.[0]||'check Quality'));
      calls.append(element('p','','Upkeep · Reduce pins by Quality including reserves. Clear previous fire and command markers. Check lingering effects. Update pins manually. FM 1-8X p. 33.'));
      if(pins.length) calls.append(element('p','',pins.join(' / ')));
    }
  }
  for(const [label,kind] of [['Embark','Inside'],['Desant','Desant'],['Hitch','Tow'],['Detach',null]]) battleButton(box,label,()=>{
    try {
      const u=units[choices.indexOf(cargo.value)];
      setTransport(units,u,units[choices.indexOf(host.value)].key,kind);
      persistBattle();refresh();
      message.textContent=u.key+(kind?' linked.':' detached.');
    } catch(error) {message.textContent=error.message;}
  });
  box.append(message,report,element('p','','Linking replaces the previous assignment. Setup transfers include every linked unit. Check capacity, arcs and movement at the table. FM 1-8X pp. 41, 44, 74–75.'),calls);
  dialog.append(box);
  refresh();
  return refresh;
}
