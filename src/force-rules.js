// FM 100-1-AP pp. 8–13, 24–25, 70, 74. Mandate is separate from
// printed C ratings. Political Officers compete but do not fill TACOM slots.
function mandateCommand(entries) {
  const levels=new Map();
  let witness=false,protectedTokens=0;
  for(const [tile,count] of entries) {
    if(!count||tile.faction!=='Sinh Lam Ta') continue;
    const value=Number(tile.profile?.lines.join(' ').match(/\bMandate\s*\((\d+)\)/)?.[1]);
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
  return highest+(witness?protectedTokens:0);
}

// FM 100-2-AP p. 23. A single Sergeant can take over when no TACOM
// remains. It never supplies a second command alongside a living TACOM.
function fallbackCommand(entries) {
  let sergeant=false;
  for(const [tile,count] of entries) {
    if(!count) continue;
    if(tile.profile?.tags.includes('Command')) return 0;
    if(tile.faction==='New Constitution Army'&&tile.name==='SERGEANT AT ARMS') sergeant=true;
  }
  return Number(sergeant);
}

function footprintWarning(tile) {
  // Restrict matches to the unit's own base. Trap Team describes a marker.
  const size=tile.profile?.lines.join(' ').match(/uses a (\d+)x(\d+)mm (?:infantry )?base/i);
  if(!size||Number(size[1])===40&&Number(size[2])===tile.base) return '';
  return tile.name+' · manual '+size[1]+' × '+size[2]+' mm, standee 40 × '+tile.base+' mm. Check the base before printing.';
}
