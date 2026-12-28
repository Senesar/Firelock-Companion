// FM 1-8X-2 pp. 43, 49–50. Keep public events in the board history.
// Never derive a public prompt from a concealed casualty or a private roster.
function validReinforcements(board,missionId) {
  // These fields belong only to their named scenario, including undo/redo.
  if(board.insertion!==undefined && missionId!=='tabchak') return false;
  if((board.arrivals!==undefined || board.tripwires!==undefined) && missionId!=='zaroj') return false;
  const t=board.tripwires;
  return (board.insertion===undefined||['pending','deployed'].includes(board.insertion)) &&
    (board.arrivals===undefined||(Array.isArray(board.arrivals)&&board.arrivals.length<=4&&
      new Set(board.arrivals).size===board.arrivals.length&&board.arrivals.every(n=>[1,2,3,4].includes(n)))) &&
    (t===undefined||(t&&Number.isInteger(t.empty)&&t.empty>=0&&t.empty<=6&&
      [t.incursion,t.bavieca,t.tacom].every(v=>typeof v==='boolean')));
}

function tripwireDice(round,t) {
  return t.empty+Number(t.incursion)+Number(t.bavieca)+Number(round>=5);
}

function showReinforcements(panel,session,act) {
  const b=session.board;
  if(b.result||b.step<2) return;
  const box=element('section','unit-details');
  const note=text=>box.append(element('p','',text));
  const row=()=>{const line=element('div','battle-row'); box.append(line); return line;};
  if(session.missionId==='tabchak'&&b.insertion!=='deployed') {
    box.append(element('strong','','D’anthes’ insertion · FM 1-8X-2 p. 43'));
    if(!b.insertion) {
      const triggers=row();
      for(const trigger of b.step===8?['First BLUFOR TACOM lost']:['First BLUFOR TACOM lost','Intelligence taken']) {
        battleButton(triggers,trigger,()=>act(trigger,trigger==='Intelligence taken'?{insertion:'pending',intelligence:'taken'}:{insertion:'pending'}));
      }
    } else {
      note('At the end of the Objective Phase, deploy the entire Escuadron identified from the north or west. Make a standard move without Paradrop. Finish outside close combat.');
      if(b.step===8) battleButton(row(),'Confirm insertion',()=>act('Escuadron deployed',{insertion:'deployed'}));
    }
  } else if(session.missionId==='zaroj') {
    if(b.round===9&&b.step===3) note('Final confrontation · Both sides must call their planes on missions if possible.');
    const arrivals=b.arrivals||[];
    const remaining=[1,2,3,4].filter(n=>!arrivals.includes(n));
    if(b.step===8&&remaining.length) {
      box.append(element('strong','','Suture-60 · FM 1-8X-2 pp. 49–50'));
      if(b.round>=8) {
        note('Deploy all remaining Task Units without rolling at the end of round eight.');
        battleButton(row(),'Confirm all remaining arrivals',()=>act('Suture-60 fully deployed',{arrivals:[1,2,3,4]}));
      } else {
        const t=b.tripwires||{empty:0,incursion:false,bavieca:false,tacom:false};
        const fields=row();
        battleField(fields,'Zones without BLUFOR',String(t.empty),value=>
          act(value+' zones without BLUFOR',{tripwires:{...t,empty:Number(value)}}),['0','1','2','3','4','5','6']);
        for(const [key,label] of [['incursion','GRAYFOR inside Blue deployment zone'],['bavieca','Bavieca called, even if withdrawn'],['tacom','GRAYFOR TACOM lost in Fire']]) {
          const button=battleButton(fields,label+(t[key]?' · Yes':' · No'),()=>
            act(label+(t[key]?' · No':' · Yes'),{tripwires:{...t,[key]:!t[key]}}));
          button.setAttribute('aria-pressed',String(t[key]));
        }
        const dice=tripwireDice(b.round,t);
        note((dice?'Roll '+dice+'D6. One or more 4+ results bring one Task Unit.':'No tripwire dice.')+
          (b.round>=5?' Includes one die for round five or later.':'')+
          (t.tacom?' One automatic reinforcement for the TACOM loss.':''));
        note('Roll D6 per arrival. 1–2 → Unit 1, 3–4 → Unit 2, 5 → Unit 3, 6 → Unit 4. On a repeat, choose any remaining unit.');
      }
      note('Enter from the west at Objective Phase end with a standard move. Finish more than 8″ from enemies. Remaining units · '+remaining.join(', '));
      const choices=row();
      for(const n of remaining) battleButton(choices,'Confirm Unit '+n,()=>act('Task Unit '+n+' deployed',{arrivals:[...arrivals,n]}));
    }
  }
  if(box.children.length) panel.append(box);
}

// FM 1-8X-2 pp. 43–44. Players choose the search order and roll at the table.
// Only count removed tokens. The physical map identifies the remaining sites.
function validSearch(id,b) {
  return (b.failedSearches===undefined||(id==='tabchak'&&Number.isInteger(b.failedSearches)&&
    b.failedSearches>=0&&b.failedSearches<=5)) &&
    (b.intelligence===undefined||(id==='tabchak'&&b.insertion!==undefined&&
      ['taken','exited'].includes(b.intelligence)));
}
function showSearch(panel,session,act) {
  const b=session.board;
  if(session.missionId!=='tabchak'||b.result||b.step<2||(!b.intelligence&&b.step!==8)) return;
  const box=element('section','unit-details');
  box.append(element('strong','','Intelligence briefcase · FM 1-8X-2 pp. 43–44'));
  if(b.intelligence==='exited') {
    box.append(element('p','','Confirm Gray victory by extraction.'));
  } else if(b.intelligence==='taken') {
    box.append(element('p','','Remove the other objective tokens. Blue loses low-profile. Gray must leave through the south or east edge with the briefcase.'));
    battleButton(box,'Carrier exited south or east',()=>act('Briefcase extracted',{intelligence:'exited'}));
  } else {
    const misses=b.failedSearches||0;
    box.append(element('p','','Gray chooses a garrisoned objective building. '+(6-misses)+' remaining. '+
      (misses===5?'The last search succeeds automatically.':'Roll '+(6-misses)+'+ on a D6. Remove the token on a miss.')));
    if(misses<5) battleButton(box,'Search failed',()=>act('Search failed · '+(misses+1),{failedSearches:misses+1}));
    battleButton(box,'Briefcase found',()=>act('Intelligence taken',{intelligence:'taken',insertion:b.insertion||'pending'}));
  }
  panel.append(box);
}
