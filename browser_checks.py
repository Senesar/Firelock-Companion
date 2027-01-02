"""Exercise temporary copies in installed browsers, using disposable profiles."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from subprocess import DEVNULL, Popen, TimeoutExpired, run
from tempfile import TemporaryDirectory
from threading import Event, Thread
from urllib.parse import unquote
import secrets

# The completion navigation also works for file: pages without relaxing CORS.
PROBE = """
<script>
(async () => {
  const assert = (test, label) => { if (!test) throw Error(label); };
  const result = value => location.replace('RESULT_URL' + encodeURIComponent(value));
  try {
    // Exercise real storage and startup twice, before the connectivity test.
    const phase=sessionStorage.getItem('backup-probe');
    if(!phase) {
      savePreference('theme','dark');
      const copy=captureBackup();
      copy.records.theme='contrast';
      copy.records.map={...blankMap(),title:'Recovery test'};
      copy.records.game=newBattle(byPreset.get('hackensack'),[]);
      copy.records.game.mode='Guided';
      copy.records.game.board.setupDone=['table'];
      copy.records.game.orders[0]='Private test';
      addPlayer(copy.records.game,0,'Blue teammate');
      const data=await decodeBackup(await encodeBackup(copy));
      stageBackup(data);
      assert(!canWriteHere(),'stale tab still writable');
      sessionStorage.setItem('backup-probe','restored');
      location.reload();
      return;
    }
    if(phase==='restored') {
      assert(document.documentElement.dataset.theme==='contrast','restored theme');
      assert(JSON.parse(readPreference(mapStorage)).title==='Recovery test','restored map');
      assert(battle?.orders[0]==='Private test','restored game');
      assert(!control('backup-undo').hidden,'missing recovery action');
      location.hash='#assistant';
      showView();
      const button=(parent,title)=>[...parent.querySelectorAll('button')].find(b=>b.textContent===title);
      const panel=control('session'), dialog=control('orders');
      assert(button(panel,'Done · Table'),'setup progress after reload');
      const guide=()=>panel.querySelector('.setup-step');
      assert(!guide().querySelector('details').open,'setup starts compact');
      button(guide(),'Complete Forces').click();
      assert(document.activeElement===guide().querySelector('h3')&&button(guide(),'Complete Terrain'),'next setup prompt');
      guide().querySelector('details').open=true;
      button(guide(),'Done · Forces').click();
      assert(guide().querySelector('details').open&&document.activeElement===button(guide(),'Mark done · Forces'),'correction focus');
      button(panel,'Mark done · Terrain').click();
      assert(battle.board.setupDone.join()==='table,terrain','skip forces');
      button(panel,'Done · Terrain').click();
      assert(battle.board.setupDone.join()==='table','correct setup');
      for(const seat of [0,1,2]) {
        passDevice(seat);
        assert(dialog.textContent.includes('Seat '+(seat+1))&&dialog.textContent.includes(battle.names[seat]),'handoff seat');
        assert(!/T[/]A-[23]/.test(dialog.textContent),'briefing before handoff');
        button(dialog,'Show my orders').click();
        assert(dialog.textContent.includes(seat===1?'T/A-3':'T/A-2'),'missing handout');
        assert(!dialog.textContent.includes(seat===1?'T/A-2':'T/A-3'),'wrong handout');
        button(dialog,'Hide and return').click();
        assert(!dialog.textContent&&!/T[/]A-[23]/.test(panel.textContent),'briefing left visible');
      }
      const originalTable=battle;
      assert(sideBriefings.size===8,'scenario coverage');
      for(const [id,pair] of sideBriefings) {
        const table=newBattle(byPreset.get(id),[]);
        addPlayer(table,1,'Gray teammate');
        table.mode='Guided';
        installBattle(table);
        button(panel,'Mark done · Table').click();
        installBattle(parseBattle(readPreference(battleKey)));
        assert(button(panel,'Done · Table'),id+' restored guide');
        if(id==='bauza') assert(!button(panel,'Resolve rolls'),'fixed initiative');
        for(const seat of [0,1,2]) {
          const side=seat===0?0:1;
          passDevice(seat);
          assert(pair.every(item=>!dialog.textContent.includes(item[2])),id+' premature reveal');
          button(dialog,'Show my orders').click();
          assert(dialog.textContent.includes(pair[side][2])&&!dialog.textContent.includes(pair[1-side][2]),id+' wrong handout');
          button(dialog,'Hide and return').click();
          assert(!dialog.textContent&&pair.every(item=>!panel.textContent.includes(item[2])),id+' disclosure');
        }
      }
      const endRound=newBattle(byPreset.get('hackensack'),[]);
      endRound.board.step=8;
      endRound.board.controlReport=['Gray','None','Blue'];
      endRound.board.fireTurns=[2,3];
      installBattle(endRound);
      const objectiveNotes=[...panel.querySelectorAll('label')].find(el=>el.textContent.startsWith('Objective ownership')).querySelector('input');
      objectiveNotes.value='Verify east crossing';
      const priorTable=readPreference(battleKey);
      const newer=JSON.stringify({...battle,table:'Other tab'});
      writeStored('firelock.'+battleKey,newer);
      window.dispatchEvent(new Event('pagehide'));
      assert(readPreference(battleKey)===newer,'stale pagehide');
      assert(!installBattle(newBattle(null,[]))&&!control('table-conflict').hidden,'stale replacement');
      assert(!persistBattle()&&readPreference(battleKey)===newer,'stale save');
      writeStored('firelock.'+battleKey,priorTable);
      assert(persistBattle()&&control('table-conflict').hidden,'save retry after conflict');
      const originalWrite=Storage.prototype.setItem;
      try {
        Storage.prototype.setItem=()=>{throw new DOMException('Full','QuotaExceededError');};
        objectiveNotes.dispatchEvent(new Event('change'));
        assert(!control('table-unsaved').hidden,'missing save warning');
        const download=HTMLAnchorElement.prototype.click;
        let rescue;
        try {
          HTMLAnchorElement.prototype.click=function(){rescue=this.href;};
          control('rescue-table').click();
        } finally {HTMLAnchorElement.prototype.click=download;}
        assert(rescue?.startsWith('blob:'),'private save missing');
        const live=battle;
        assert(!installBattle(newBattle(null,[]))&&battle===live,'failed replacement lost the live game');
        const leave=new Event('beforeunload',{cancelable:true});
        window.dispatchEvent(leave);
        assert(leave.defaultPrevented,'failed save did not request exit warning');
        assert(readPreference(battleKey)===priorTable,'overwrote prior save');
      } finally {Storage.prototype.setItem=originalWrite;}
      control('retry-table').click();
      assert(control('table-unsaved').hidden,'save warning after retry');
      assert(parseBattle(readPreference(battleKey)).board.objectives===objectiveNotes.value,'retry lost notes');
      control('game-night').click();
      button(panel.querySelector('.night-team'),'+1 VP').click();
      assert(panel.querySelector('.review-scores').textContent.includes('BLUFOR 1 VP'),'live review score');
      button(panel,'Undo').click();
      control('game-night').click();
      const outcome=panel.querySelector('.round-review select');
      assert(button(panel,'End game').disabled,'choose a result first');
      outcome.value='Draw';
      outcome.dispatchEvent(new Event('change'));
      button(panel,'End game').click();
      assert(battle.board.result==='Draw'&&panel.querySelector('.phase-actions').hidden,'record end');
      button(panel,'Undo').click();
      assert(!battle.board.result&&panel.querySelector('.round-review'),'undo end');
      button(panel,'Start round 2 · Initiative').click();
      const nextRound=parseBattle(readPreference(battleKey));
      assert(nextRound.board.round===2&&!nextRound.board.controlReport&&!nextRound.board.fireTurns,'round fields survived');
      assert(nextRound.board.objectives==='Verify east crossing','latest notes lost');
      button(panel,'Undo').click();
      assert(battle.board.controlReport[0]==='Gray','undo crossing control');
      button(panel,'Redo').click();
      assert(!battle.board.controlReport,'redo restored stale control');
      const largeTable=newBattle(null,[]);
      largeTable.units=playerArmy(largeTable,0,'999 FED_INF_PLT-1').units;
      largeTable.units[0].blind='shared-mark';
      largeTable.units[998].blind='SHARED-MARK';
      largeTable.units[0].blindPosition='11 / 20';
      largeTable.units[998].blindPosition='1 / 2';
      largeTable.mode='Advanced';
      largeTable.units[998].lost=true;
      largeTable.units[997].pins=2;
      largeTable.units[996].spent='1/0';
      largeTable.units[995].link={key:largeTable.units[994].key,kind:'Inside'};
      installBattle(largeTable);
      passDevice(0);
      button(dialog,'Show my orders').click();
      const exitOrders=button(dialog,'Hide and return');
      assert(document.activeElement===exitOrders,'lost focus after private reveal');
      dialog.scrollTop=dialog.scrollHeight;
      const exitRect=exitOrders.getBoundingClientRect();
      assert(dialog.scrollTop>0&&document.elementFromPoint(exitRect.left+12,exitRect.top+12)===exitOrders,'private exit unreachable');
      dialog.scrollTop=0;
      const privateCards=()=>dialog.querySelectorAll('.private-pieces details');
      assert(privateCards().length===40&&dialog.textContent.includes('duplicate blind IDs'),'large private list');
      button(dialog,'Next pieces').click();
      assert(privateCards()[0].textContent.includes('P1-41'),'roster page');
      const filterPieces=dialog.querySelector('.unit-details input[type=search]');
      button(dialog,'Find piece').click();
      assert(document.activeElement===filterPieces,'private search shortcut focus');
      const visibility=filterPieces.closest('section').querySelector('select');
      const filterBy=value=>{
        visibility.value=value;
        visibility.dispatchEvent(new Event('change'));
      };
      for(const [kind,count,key] of [['Casualties',1,'P1-999'],['Pinned',1,'P1-998'],['Spent',1,'P1-997'],['Transport links',2,'P1-995']]) {
        filterBy(kind);
        assert(privateCards().length===count&&privateCards()[0].textContent.includes(key),'private filter '+kind);
      }
      filterBy('Duplicate blind IDs');
      assert(privateCards().length===2&&privateCards()[1].textContent.includes('P1-999'),'duplicates across pages');
      filterPieces.value='1/2';
      filterPieces.dispatchEvent(new Event('input'));
      assert(privateCards().length===1&&privateCards()[0].textContent.includes('P1-999'),'exact compact position');
      filterBy('Concealed');
      privateCards()[0].open=true;
      button(privateCards()[0],'Reveal on dashboard').click();
      assert(!privateCards().length&&!panel.textContent.includes('SHARED-MARK'),'private filter after reveal');
      filterBy('Revealed');
      assert(privateCards().length===1&&privateCards()[0].querySelector('summary').textContent.includes('Revealed'),'revealed summary');
      button(privateCards()[0],'Conceal').click();
      button(dialog,'Clear search').click();
      assert(privateCards().length===40&&!filterPieces.value&&visibility.value==='All pieces','reset private filters');
      filterPieces.value='P1-999';
      filterPieces.dispatchEvent(new Event('input'));
      assert(privateCards().length===1&&privateCards()[0].textContent.includes('P1-999'),'search beyond page');
      button(dialog,'Hide and return').click();
      assert(!dialog.textContent&&!panel.textContent.includes('SHARED-MARK'),'large roster privacy');
      passDevice(0);
      assert(!dialog.textContent.includes('SHARED-MARK')&&document.activeElement===button(dialog,'Hide and return'),'reopened private view');
      button(dialog,'Show my orders').click();
      window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
      assert(!dialog.open&&!dialog.textContent,'private content retained on page hide');
      const replacement=newBattle(null,[]);
      replacement.mode='Advanced';
      replacement.board.step=3;
      const sergeantId=catalog.find(t=>t.name==='SERGEANT AT ARMS').id;
      replacement.units=playerArmy(replacement,0,'2 '+sergeantId).units;
      installBattle(replacement);
      passDevice(0);
      button(dialog,'Show my orders').click();
      const callers=()=>[...dialog.querySelectorAll('label')].filter(l=>l.textContent.includes('SERGEANT AT ARMS')&&l.textContent.includes('Unchecked'));
      assert(callers().length===2,'acting caller choices');
      const markCaller=value=>{
        const field=callers()[0].querySelector('select');
        field.value=value;
        field.dispatchEvent(new Event('change'));
      };
      markCaller('Called');
      assert(callers().length===1&&parseBattle(readPreference(battleKey)).units[0].calledRound===1,'acting call save');
      markCaller('Unchecked');
      assert(callers().length===2&&!battle.units[0].calledRound,'correct acting caller');
      hideOrders();
      assert(!panel.textContent.includes('SERGEANT AT ARMS'),'private replacement leaked');
      const liveTest=newBattle(null,[]);
      liveTest.mode='Advanced';
      liveTest.units=playerArmy(liveTest,0,'1 '+catalog.find(t=>t.name==='Node Team').id).units;
      installBattle(liveTest);
      const casualty=value=>{
        const field=[...dialog.querySelectorAll('label')].find(l=>l.textContent.startsWith('Status ')).querySelector('select');
        field.value=value;
        field.dispatchEvent(new Event('change'));
      };
      passDevice(0);
      button(dialog,'Show my orders').click();
      casualty('Casualty');
      assert(dialog.textContent.includes('Blue · 0')&&dialog.textContent.includes('No surviving TACOM'),'stale private preview');
      casualty('In play');
      assert(dialog.textContent.includes('Blue · 2')&&!dialog.textContent.includes('No surviving TACOM'),'restored commander');
      hideOrders();
      liveTest.board.step=3;
      startCommandRound(liveTest);
      passDevice(0);
      button(dialog,'Show my orders').click();
      const draft=dialog.querySelector('input[maxlength="100"]');
      draft.value='Private draft';
      casualty('Casualty');
      assert(draft.isConnected&&draft.value==='Private draft'&&dialog.textContent.includes('Blue · 2 remaining'),'casualty reset draft or pool');
      hideOrders();
      assert(!panel.textContent.includes('No surviving TACOM'),'command reminder leaked');
      const commandTest=newBattle(byPreset.get('manoel'),[]);
      addPlayer(commandTest,0,'Second Blue');
      commandTest.board.step=2;
      installBattle(commandTest);
      assert(panel.querySelector('.phase-actions').firstElementChild.dataset.tableAction==='advance','initiative action priority');
      button(panel,'Next phase · Support').click();
      assert(panel.querySelector('.phase-actions').firstElementChild.dataset.tableAction==='pass','support action priority');
      button(panel,'Undo').focus();
      button(panel,'Undo').click();
      assert(document.activeElement===button(panel,'Redo'),'empty undo focus');
      button(panel,'Redo').click();
      assert(document.activeElement===button(panel,'Undo'),'empty redo focus');
      const historySize=battle.past.length;
      passDevice(0);
      button(dialog,'Show my orders').click();
      const fieldFor=label=>[...dialog.querySelectorAll('label')].find(el=>el.textContent.startsWith(label)).querySelector('input');
      fieldFor('Mission and caller').value='Private support test';
      button(dialog,'Mission −1').click();
      button(dialog,'Withdraw').click();
      assert(dialog.textContent.includes('withdrawn')&&dialog.textContent.includes('Blue · 8 remaining'),'withdrawal refunded');
      button(dialog,'Restore call').click();
      assert(dialog.textContent.includes('Blue · 8 remaining'),'mission expenditure');
      button(dialog,'Undo Blue').click();
      assert(dialog.textContent.includes('Blue · 9 remaining'),'undo command');
      assert(!dialog.textContent.includes('Private support test'),'undone call still visible');
      button(dialog,'Redo Blue').click();
      assert(dialog.textContent.split('Private support test').length===2,'redo duplicated call');
      button(dialog,'Hide and return').click();
      assert(!panel.textContent.includes('8 remaining')&&battle.past.length===historySize,'command history leaked');
      installBattle(parseBattle(readPreference(battleKey)));
      passDevice(2);
      button(dialog,'Show my orders').click();
      assert(dialog.textContent.includes('Blue · 8 remaining'),'shared command restore');
      button(dialog,'Hide and return').click();
      passDevice(1);
      button(dialog,'Show my orders').click();
      assert(!dialog.textContent.includes('Blue · 8 remaining'),'other side command leaked');
      button(dialog,'Hide and return').click();
      assert(!panel.textContent.includes('Private support test'),'public mission disclosure');
      button(panel,'Next phase · Fire').click();
      assert(panel.querySelector('.turn-strip').textContent.includes(battle.names[battle.board.active]),'active seat strip');
      button(panel,'Open volley').click();
      assert(control('table-rules').open&&!control('volley').hidden,'fire shortcut');
      control('close-table-rules').click();
      assert(document.activeElement===button(panel,'Open volley'),'return to fire shortcut');
      passDevice(0);
      button(dialog,'Show my orders').click();
      fieldFor('Time to target').value='1';
      // Both the direct attack and the paid call have a timer.
      const fire=button(dialog,'Fire mission');
      fire.parentElement.querySelector('input').value='1';
      fire.click();
      assert(dialog.textContent.includes('Tokens left · 1'),'same-turn token removed');
      button(dialog,'Hide and return').click();
      const sessions=control('saved-sessions');
      control('session-name').value='Mid-fire';
      control('save-session').click();
      control('session-search').value='zzzz-no-game';
      control('session-search').dispatchEvent(new Event('input'));
      assert(!sessions.querySelector('button')&&!control('clear-session-filters').hidden,'empty session search');
      control('clear-session-filters').click();
      assert(sessions.textContent.includes('Mid-fire')&&control('clear-session-filters').hidden,'recover sessions');
      control('session-name').value='Copy';
      button(sessions,'Duplicate').click();
      button(sessions,'Archive').click();
      assert(button(sessions,'Unarchive')&&!sessions.textContent.includes('Private support test'),'snapshot archive');
      battle=null;
      button(sessions,'Open copy').click();
      assert(battle.board.step===4&&runningSince===null,'open snapshot');
      for(let n=0;n<3;n++) button(panel,'Pass turn to '+battle.names[nextPlayer(battle.board)]).click();
      passDevice(0);
      button(dialog,'Show my orders').click();
      assert(dialog.textContent.includes('Resolve now'),'due on next own turn');
      button(dialog,'Mark resolved').click();
      button(dialog,'Hide and return').click();
      installBattle(originalTable);
      const roll=values=>{
        const submit=button(panel,'Resolve rolls');
        const dice=submit.parentElement.querySelectorAll('select');
        assert(dice.length===values.length,'incorrect tie group');
        values.forEach((value,i)=>{dice[i].value=String(value);});
        submit.click();
      };
      roll([5,3,3]);
      roll([2,6]);
      assert(battle.board.order.join()==='0,2,1','physical tie order');
      button(panel,'Pass turn to '+battle.names[nextPlayer(battle.board)]).click();
      assert(battle.board.active===2,'individual turn');
      const extra=panel.querySelectorAll('.battle-sides section')[2];
      assert(button(extra,'Private view').getAttribute('aria-label').includes('Blue teammate'),'seat label');
      button(extra,'+1 VP').focus();
      button(extra,'+1 VP').click();
      assert(document.activeElement===button(panel.querySelectorAll('.battle-sides section')[2],'+1 VP'),'score focus');
      assert(battle.board.scores.join()==='1,0','shared score');
      passDevice(2);
      assert(!dialog.textContent.includes('Private test'),'handoff exposed orders');
      button(dialog,'Show my orders').click();
      assert(dialog.textContent.includes('Private test'),'team orders');
      dialog.querySelector('textarea').value='2 '+catalog.find(tile=>!tile.blind).id;
      button(dialog,'Check army').click();
      button(dialog,'Replace my pieces').click();
      assert(!dialog.open&&battle.units.length===2&&battle.units.every(u=>u.team===2),'private import');
      assert(!panel.textContent.includes('Private test'),'public disclosure');
      battle.mode='Advanced';
      passDevice(2);
      button(dialog,'Show my orders').click();
      button(dialog,'Desant').click();
      assert(dialog.textContent.includes('Exterior ')&&!panel.textContent.includes('Exterior '),'private exterior report');
      assert(parseBattle(readPreference(battleKey)).units[0].link.kind==='Desant','saved exterior link');
      button(dialog,'Embark').click();
      assert(!dialog.textContent.includes('Exterior '),'embark replaced desant');
      assert(dialog.textContent.includes('Seats '),'passenger report');
      const blindFields=[...dialog.querySelectorAll('label')].filter(l=>l.textContent.startsWith('Blind ID')).map(l=>l.querySelector('input'));
      const setBlind=(index,value)=>{
        blindFields[index].value=value;
        blindFields[index].dispatchEvent(new Event('change'));
      };
      setBlind(0,'Azure-42');
      setBlind(1,'azure-42');
      assert(dialog.textContent.includes('duplicate blind IDs'),'duplicate blind not flagged');
      setBlind(1,'Azure-43');
      const lookup=fieldFor('Find my unit');
      lookup.value='AZURE-42';
      lookup.dispatchEvent(new Event('input'));
      assert(blindFields[0].isConnected&&!blindFields[1].isConnected,'blind search');
      assert(!dialog.textContent.includes('duplicate blind IDs')&&!panel.textContent.includes('Azure-42'),'blind privacy');
      const saved=parseBattle(readPreference(battleKey));
      assert(saved.units[0].link.key===saved.units[1].key,'linked save');
      button(dialog,'Transfer all pieces').click();
      assert(battle.units.every(u=>u.team===2),'handoff before confirmation');
      button(dialog,'Transfer all pieces').click();
      assert(!dialog.open&&battle.units.every(u=>u.team===0)&&battle.units[0].link.key===battle.units[1].key,'linked roster handoff');
      assert(!panel.textContent.includes('Seats ')&&!dialog.textContent,'transport privacy');
      passDevice(0);
      button(dialog,'Show my orders').click();
      assert(dialog.textContent.includes('Private test'),'handoff before rules');
      assert(dialog.textContent.includes('Azure-42')&&!fieldFor('Find my unit').value,'blind handoff or search reset');
      location.hash='#reference';showView();
      const chooseGrade=(id,grade)=>{
        control(id).value=grade;
        control(id).dispatchEvent(new Event('change'));
      };
      chooseGrade('attack-second','4');
      control('ref-chart').click();
      chooseGrade('chart-strength','8');
      chooseGrade('chart-toughness','1');
      assert(control('chart-result').textContent.includes('++')&&control('attack-second').value==='4','chart preview changed volley');
      control('chart-apply').click();
      assert(document.activeElement===control('attack-strength')&&control('attack-strength').value==='8'&&control('attack-second').value==='Same'&&control('attack-toughness').value==='1','chart application');
      control('ref-chart').click();
      const chart=control('kill-image');
      await chart.decode();
      const armedTile=catalog.find(tile=>tile.profile?.lines.length&&!tile.blind);
      const referenceCard=profilePanel(armedTile,'reference');
      assert(referenceCard.querySelector('.equipment-list').textContent===recordEquipment(armedTile.profile.lines).textContent,'shared profile equipment');
      const zoomButton=control('chart-zoom'),chartWindow=control('chart-window');
      const gradeText=control('chart-result').textContent;
      zoomButton.click();
      const cell=control('chart-cursor').getBoundingClientRect(),viewportRect=chartWindow.getBoundingClientRect();
      assert(cell.height>=44&&cell.left>=viewportRect.left&&cell.right<=viewportRect.right&&cell.top>=viewportRect.top&&cell.bottom<=viewportRect.bottom,'enlarged grade visible');
      assert(control('chart-result').textContent===gradeText,'zoom preserves grade');
      zoomButton.click();
      assert(chartWindow.scrollWidth<=chartWindow.clientWidth+1,'chart fits again');
      assert(control('attack').querySelectorAll('.volley-group').length===3,'volley groups');
      const bounds=chart.getBoundingClientRect();
      chart.dispatchEvent(new MouseEvent('click',{clientX:bounds.left+bounds.width*1239/1266,clientY:bounds.top+bounds.height*49/929}));
      assert(control('chart-result').textContent.includes('7+')&&control('attack-toughness').value==='30'&&control('attack-strength').value==='1-','chart pointer mapping');
      control('ref-volley').click();
      control('clear-volley').click();
      control('attack-filling').click();
      control('rolls').value='1';
      control('physical').click();
      assert(control('resolution').textContent.includes('+2 pins'),'Air-Filling miss');
      control('attack-squad').click();
      control('rolls').value='6 6';
      control('physical').click();
      assert(control('resolution').textContent.includes('squad depleted'),'first squad kill');
      control('clear-volley').click();
      assert(!control('attack-squad').checked && !control('resolution').textContent,'reset volley');
      control('attack-second').value='1+';
      control('attack-half').click();
      assert(control('threshold').textContent.includes('S1+'),'second grade preserved');
      // A prepared expansion army must not change a core table. Favorites
      // and history remain stored so a later expansion table can use them.
      const coreUnits=battle.units;
      const oldExpanded=state.expanded;
      state.expanded=true;
      renderRules();
      const manualResults=control('results'),field=control('lookup');
      const firstRule=manualResults.querySelector('summary');
      const originalQuery=field.value;
      field.value=firstRule.querySelector('cite').textContent+' '+firstRule.firstChild.textContent;
      renderRules();
      const entry=manualResults.querySelector('details');
      assert(entry&&entry.querySelector('summary').textContent===firstRule.textContent,'manual page before title');
      entry.open=true;
      const favorite=entry.querySelector('button'),before=favorite.textContent;
      favorite.click();
      assert(entry.open&&entry.isConnected&&favorite.textContent!==before,'favorite preserves open rule');
      favorite.click();
      field.value=originalQuery;
      renderRules();
      assert(!control('results').textContent.includes('Mandate')&&control('option-immortals').hidden,'core rules isolation');
      assert(!findPublicEntries('Mandate','Rules',usesAntipodes(),true).length,'core lookup isolation');
      battle.units=[...coreUnits,{id:catalog.find(t=>t.antipodes&&!t.blind).id}];
      renderRules();
      assert(!control('option-immortals').hidden&&control('results').textContent.includes('Antipodes · Mandate'),'expansion label');
      control('attack-immortals').click();
      control('rolls').value='6 6 6';
      control('physical').click();
      assert(control('resolution').textContent.includes('1 prevented'),'Immortals save');
      control('clear-volley').click();
      battle.units=coreUnits;
      state.expanded=oldExpanded;
      control('attack-kraken').click();
      renderRules();
      assert(!control('attack-kraken').checked&&control('attack-kraken').disabled,'stale expansion modifier');
      assert(!dialog.open&&!dialog.textContent,'orders survived navigation');
      control('return-table').click();showView();
      control('game-night').click();
      control('teach-game').click();
      assert(panel.querySelectorAll('.night-team').length===2,'score per team');
      assert(!panel.textContent.includes('Private test')&&!button(panel,'Private view'),'public scoreboard');
      assert(!panel.querySelector('.phase-tools')&&!panel.querySelector('.private-return'),'public scoreboard tools');
      assert(panel.querySelector('.teach-question'),'teaching prompt');
      const tableTools=control('table-rules');
      const oldHash=location.hash;
      const oldBoard=JSON.stringify(battle.board);
      control('night-rules').focus();
      control('night-rules').click();
      assert(tableTools.open&&location.hash===oldHash&&!tableTools.contains(control('army-cards')),'public rules isolation');
      assert(!tableTools.textContent.includes('Private test'),'private data in table rules');
      control('pick-chart').click();
      control('chart-strength').value='3';
      control('chart-apply').click();
      assert(!control('volley').hidden&&control('attack-strength').value==='3','chart to volley');
      control('pick-manual').click();
      control('close-table-rules').click();
      assert(document.activeElement===control('night-rules')&&JSON.stringify(battle.board)===oldBoard,'table return');
      assert(control('reference').contains(control('volley'))&&!control('volley').hidden,'restore reference');
      assert(panel.querySelector('.night-player')&&panel.textContent.includes('Blue teammate'),'return to scoreboard');
      const handoff=()=>panel.querySelector('[data-table-action="pass"]');
      assert(handoff().textContent.includes(battle.names[nextPlayer(battle.board)]),'handoff recipient');
      assert(panel.querySelector('.night-player').textContent.includes(battle.names[battle.board.active]),'current player');
      assert(!control('results').childElementCount,'released manual cards');
      const originalPass=handoff();
      const clock=panel.querySelector('[data-table-action="clock"]');
      assert(displayTimer===null&&checkpointTimer===null,'idle timers');
      clock.click();
      assert(checkpointTimer!==null&&clock.textContent==='Pause','running checkpoint');
      assert(control('elapsed').textContent.startsWith('Running'),'running clock label');
      const checkpoint=checkpointTimer;
      control('assistant').hidden=true;
      syncBattleTimers();
      assert(displayTimer===null&&checkpointTimer===checkpoint,'hidden clock work');
      control('assistant').hidden=false;
      syncBattleTimers();
      assert(document.hidden||displayTimer!==null,'resume display');
      clock.click();
      assert(displayTimer===null&&checkpointTimer===null&&clock.isConnected,'pause without redraw');
      assert(control('elapsed').textContent.startsWith('Paused'),'paused clock label');
      const phaseBefore=battle.board.step;
      handoff().focus();
      handoff().click();
      assert(document.activeElement===handoff()&&battle.board.step===phaseBefore,'night turn focus');
      assert(battle.board.active===1,'scoreboard pass');
      assert(originalPass===handoff()&&handoff().textContent.includes(battle.names[nextPlayer(battle.board)]),'reuse turn button');
      assert(panel.querySelector('.night-player strong').textContent===battle.names[1],'updated active name');
      assert(panel.querySelectorAll('.night-team')[playerSide(battle,1)].classList.contains('acting'),'updated side');
      assert(panel.querySelector('.action-receipt').textContent.includes('Turn passed'),'visible feedback');
      button(panel,'Undo').click();
      assert(battle.board.active===2,'scoreboard undo');
      const phaseAction=panel.querySelector('[data-table-action="advance"]');
      const upcoming=advanceBoard(battle.board);
      assert(phaseAction.textContent.includes(battleSteps[upcoming.step][0]),'next phase label');
      phaseAction.click();
      assert(battle.board.step===upcoming.step&&battle.board.active===upcoming.active,'advance phase');
      button(panel,'Undo').click();
      const nightPoint=()=>button(panel.querySelectorAll('.night-team')[1],'+1 VP');
      const originalPoint=nightPoint();
      nightPoint().focus();
      nightPoint().click();
      assert(document.activeElement===nightPoint(),'night score focus');
      const feedback=control('table-feedback').textContent;
      assert(feedback.includes('GRAYFOR 1 VP')&&!feedback.includes('Private test'),'public score feedback');
      assert(battle.board.scores.join()==='1,1','night score');
      originalPoint.click();
      assert(originalPoint===nightPoint()&&battle.board.scores[1]===2,'increment live score');
      assert(panel.querySelector('.action-receipt').textContent.includes('GRAYFOR 2 VP'),'score receipt');
      assert(panel.querySelectorAll('.night-team strong')[1].getAttribute('aria-label')==='GRAYFOR 2 VP','accessible score');
      button(panel,'Undo').click();
      assert(battle.board.scores[1]===1,'undo in-place scoring');
      control('game-night').click();
      control('teach-game').click();
      assert(button(panel,'Private view')&&!dialog.open,'exit scoreboard');
      changeBoard('Result',{result:'Draw'});
      showSession();
      const summary=panel.querySelector('[aria-label="Public game summary"]');
      assert(summary.value.includes('Draw')&&!summary.value.includes('Private test')&&!summary.value.includes('P3-01'),'public result');
      button(panel,'Save for replay').click();
      assert(control('play-library').open&&control('session-name').value,'replay save shortcut');
      control('session-name').value='Final review';
      control('save-session').click();
      control('session-progress').value='finished';
      control('session-progress').dispatchEvent(new Event('change'));
      assert(sessions.textContent.includes('Final review')&&!sessions.textContent.includes('Mid-fire'),'game progress filter');
      assert(control('session-count').textContent.includes('0 in progress'),'filtered history totals');
      control('session-order').value='old';
      control('session-order').dispatchEvent(new Event('change'));
      sessions.querySelector('details').open=true;
      for(let i=0;i<40&&!sessions.querySelector('textarea');i++) await new Promise(done=>setTimeout(done,25));
      assert(sessions.querySelector('textarea').value===summary.value,'saved recap differs');
      const finishedSave=readPreference(libraryKey);
      button(sessions,'Play again').click();
      await decide('Play again',true);
      assert(battle.board.round===1&&!battle.board.result&&!battle.past.length&&battle.orders.every(v=>!v)&&
        battle.units.every(u=>!u.notes&&!u.lost&&!u.pins&&!u.revealed)&&readPreference(libraryKey)===finishedSave,'clean replay');
      // Use the restored slot so the normal backup rollback also cleans up this game.
      location.hash='#home';
      showView();
      const previousTable=battle, previousRoster=state.roster;
      control('first-game').open=true;
      control('first-scenario').click();
      showView();
      assert(location.hash==='#scenarios'&&control('preset').value==='hackensack'&&
        control('preset-side').value==='both'&&battle===previousTable&&state.roster===previousRoster,'first game preview');
      control('print-mission').click();
      showView();
      assert(control('equal-blinds').checked,'scenario blinds default');
      control('complete').click();
      const arranged=state.pages;
      {
        const before=readStored(storageKey), saved=readPreference(battleKey);
        writeStored('firelock.'+battleKey,JSON.stringify({...battle,table:'Other tab'}));
        control('preset').value='hill9';
        updatePresetDetails();
        const starting=loadScenario('#assistant');
        await decide('Replace army',true);
        await decide('Replace game',true);
        await starting;
        assert(state.pages===arranged&&battle===previousTable&&readStored(storageKey)===before&&
          state.loadedPreset==='hackensack'&&control('scenario-error').textContent.includes('Another tab'),'partial start');
        writeStored('firelock.'+battleKey,saved);
        control('edit-mission').click();
        const input=control('mission-fields').querySelector('textarea'),paste=control('mission-json');
        for(const field of [input,paste]) {field.value='Keep me';field.dispatchEvent(new Event('input'));}
        control('export-mission').click();
        await decide('Replace package',false);
        assert(paste.value==='Keep me','package cancellation');
        control('edit-mission').click();
        await decide('Replace draft',false);
        assert(input.value==='Keep me'&&paste.value==='Keep me','draft cancellation');
        control('preset').value='hackensack';
        updatePresetDetails();
        control('edit-mission').click();
        await decide('Replace draft',true);
        assert(!paste.value&&input.value!=='Keep me','replace draft');
      }
      const firstPrint=makeKeyRows(arranged)[0];
      const options=[...control('reprint').options];
      const findCut=position=>options.find(o=>o.textContent.split(' · ')[1]===position.replaceAll(' ',''));
      const single=findCut(firstPrint.position);
      assert(single.textContent.includes(firstPrint.id)&&findCut(firstPrint.blindPosition).textContent.includes(firstPrint.id),'print labels');
      control('reprint').value=single.value;
      assert(selectedSheets()[0].slots[0].tile===firstPrint.tile,'wrong printed piece');
      control('review-job').click();
      assert(control('print-review').textContent.includes(single.textContent),'reprint review');
      control('offset-x').dispatchEvent(new Event('input'));
      assert(!control('print-review').textContent&&control('reprint').value===single.value,'offset or reprint changed');
      control('reprint').value='0/0';
      assert(selectedSheets()[0].slots.length===1,'single piece reprint');
      control('complete').click();
      assert(selectedSheets()===arranged&&state.includeTokens&&state.includeKey&&state.includeKill,
        'complete packet left reprint active or repacked blinds');
      const keysBefore=JSON.stringify(makeKeyRows(arranged).map(r=>[r.id,r.position,r.blindPosition]));
      control('review-job').click();
      const review=control('print-review').textContent;
      assert(review.includes('Packing ·')&&review.includes('both forces match')&&review.includes('Markers ·')&&review.includes('print at 100%')&&review.includes('Keep private pages')&&review.includes('19 matched')&&
        keysBefore===JSON.stringify(makeKeyRows(state.pages).map(r=>[r.id,r.position,r.blindPosition])),'print readiness '+review.slice(0,120));
      {
        const cap=control('cap'),original=cap.value,report=control('print-review');
        cap.value='80';
        cap.onchange();
        assert(!report.textContent,'stale army limit');
        control('review-job').click();
        assert(report.textContent.includes('/80 pts'),'missing revised limit');
        cap.value=original;
        cap.onchange();
        control('review-job').click();
        control('exceptions').click();
        assert(!report.textContent,'stale composition checks');
        control('exceptions').click();
        assert(state.pages===arranged&&keysBefore===JSON.stringify(makeKeyRows(arranged).map(r=>[r.id,r.position,r.blindPosition])),'review changed printed IDs');
        const live=battle,checkpoint=readPreference(checkpointKey),active=readPreference(battleKey);
        control('prepared-name').value='Friday setup';
        control('save-prepared').click();
        const raw=readPreference(libraryKey),game=JSON.parse(raw).find(item=>item.name==='Friday setup');
        assert(game?.prepared&&game.game.units.length===19&&battle===live&&checkpoint===readPreference(checkpointKey)&&
          active===readPreference(battleKey),'save prepared '+control('prepared-status').textContent);
        control('prepared-name').value='Friday setup';
        control('save-prepared').click();
        assert(readPreference(libraryKey)===raw&&control('prepared-status').textContent.includes('unique'),'duplicate setup');
      }
      control('play-layout').click();
      await decide('Replace table',true);
      showView();
      assert(battle.missionId==='hackensack'&&battle.limit===6,'paired scenario launch');
      const key=makeKeyRows(state.pages).filter(row=>!row.tile.blind);
      assert(key.length===19&&key.length===battle.units.length&&key.every((row,i)=>row.id===battle.units[i].key&&
        row.tile.id===battle.units[i].id&&row.blindPosition&&row.blindPosition===battle.units[i].blindPosition),'printed blind mismatch');
      battle.orders[0]='PRIVATE-CROSSING';
      battle.units[0].notes='PRIVATE-UNIT';
      passDevice(0);
      button(dialog,'Show my orders').click();
      assert(dialog.textContent.includes('PRIVATE-CROSSING'),'missing private order');
      button(dialog,'Hide and pass to seat 2').click();
      assert(dialog.open&&dialog.textContent.includes('Seat 2')&&!dialog.textContent.includes('PRIVATE-')&&
        button(dialog,'Show my orders'),'handoff gate');
      button(dialog,'Hide and return').click();
      for(let round=1;round<=3;round++) playRound(round);
      control('checkpoint').click();
      const roundThree=readPreference(checkpointKey);
      assert(roundThree&&control('checkpoint').textContent==='Replace checkpoint','checkpoint feedback');
      advance();
      control('checkpoint').click();
      await decide('Replace checkpoint',false);
      assert(readPreference(checkpointKey)===roundThree,'cancel lost checkpoint');
      control('checkpoint').click();
      const otherTab=JSON.stringify(battle);
      writeStored('firelock.'+checkpointKey,otherTab);
      await decide('Replace checkpoint',true);
      assert(readPreference(checkpointKey)===otherTab&&control('checkpoint-status').textContent.includes('changed'),'concurrent checkpoint');
      writeStored('firelock.'+checkpointKey,roundThree);
      const write=Storage.prototype.setItem;
      try {
        Storage.prototype.setItem=()=>{throw new DOMException('Full','QuotaExceededError');};
        control('checkpoint').click();
        await decide('Replace checkpoint',true);
        assert(readPreference(checkpointKey)===roundThree&&control('checkpoint-status').textContent.includes('failed'),'failed checkpoint');
      } finally {Storage.prototype.setItem=write;}
      await restoreCheckpoint(false);
      assert(battle.board.round===4,'cancel replaced live game');
      await restoreCheckpoint(true);
      assert(battle.board.round===3&&battle.board.step===8,'checkpoint position');
      sessionStorage.setItem('backup-probe','crossings');
      location.reload();
      return;
    }
    function advance() {
      const next=control('session').querySelector('[data-table-action="advance"]');
      assert(next&&!next.disabled,'phase advance unavailable');
      next.click();
    }
    async function decide(label,accept) {
      const dialog=control('decision');
      assert(dialog.open&&control('accept').textContent===label,'expected '+label);
      const closed=new Promise(done=>dialog.addEventListener('close',done,{once:true}));
      dialog.querySelector(accept?'[value=yes]':'[value=no]').click();
      await closed;
    }
    async function restoreCheckpoint(accept) {
      control('play-controls').open=true;
      control('restore-table').click();
      await decide('Load save',accept);
    }
    function playRound(round) {
      if(round>1) advance();
      const panel=control('session');
      assert(battle.board.round===round&&!battle.board.controlReport,'round reset '+round);
      for(let step=round===1?0:2;step<8;step++) {
        assert(battle.board.step===step,'phase '+round+'/'+step);
        if(step===4) panel.querySelector('[data-table-action="pass"]').click();
        advance();
      }
      const report=['Blue','Gray',round===6?'Blue':'None'];
      controlSites.get('hackensack').forEach((site,i)=>{
        const target=panel.querySelector('button[aria-label="'+site+' · '+report[i]+'"]');
        assert(target,'missing crossing '+site);
        target.click();
      });
      assert(battle.board.controlReport.join()===report.join(),'control '+round);
    }
    if(phase==='crossings') {
      const panel=control('session');
      assert(battle.board.round===3&&battle.board.controlReport.join()==='Blue,Gray,None'&&
        battle.orders[0]==='PRIVATE-CROSSING'&&battle.units[0].notes==='PRIVATE-UNIT','reload checkpoint');
      assert(!control('orders').open&&!panel.textContent.includes('PRIVATE-'),'private reload');
      assert(!control('play-controls').open&&!control('saved-sessions').childElementCount,'defer hidden library');
      const samples=JSON.parse(readPreference(libraryKey));
      for(let i=0;i<21;i++) samples.push({name:'Batch '+i,archived:false,saved:Date.now()+i+1,game:newBattle(null,[])});
      assert(savePreference(libraryKey,JSON.stringify(samples)),'seed library');
      const libraryOpen=new Promise(done=>control('play-library').addEventListener('toggle',done,{once:true}));
      control('play-library').open=true;
      await libraryOpen;
      const list=control('saved-sessions');
      // Firefox can restore the Finished filter selected before reload.
      if(!control('clear-session-filters').hidden) control('clear-session-filters').click();
      const visibleRows=()=>list.querySelector('.session-rows')?.querySelectorAll('.battle-row').length;
      assert(visibleRows()===20&&!list.textContent.includes('Final review'),'initial snapshot batch '+visibleRows());
      control('session-order').value='old';
      control('session-order').dispatchEvent(new Event('change'));
      assert(list.textContent.includes('Final review')&&!list.textContent.includes('Batch 20'),'oldest snapshot batch');
      control('clear-session-filters').click();
      list.querySelector('.session-rows > button').click();
      assert(visibleRows()>20&&list.textContent.includes('Final review'),'expand snapshot batch');
      for(const term of ['Batch','Final review']) {
        control('session-search').value=term;
        control('session-search').dispatchEvent(new Event('input'));
      }
      assert(visibleRows()===1&&list.textContent.includes('Final review'),'search beyond first batch');
      control('show-prepared').click();
      assert(visibleRows()===1&&list.textContent.includes('Friday setup'),'prepared filter');
      const setup=samples.find(item=>item.name==='Friday setup').game;
      assert(setup.units.every((u,i)=>u.key===battle.units[i].key&&u.blindPosition===battle.units[i].blindPosition),'prepared IDs');
      [...list.querySelectorAll('button')].find(b=>b.textContent==='Start prepared game').click();
      await decide('Start prepared game',false);
      assert(battle.board.round===3,'cancel prepared game');
      control('clear-session-filters').click();
      control('play-library').open=false;
      for(let round=4;round<=6;round++) playRound(round);
      assert(panel.textContent.includes('Confirm Blue')&&!battle.board.result,'manual adjudication');
      control('game-night').click();
      [...panel.querySelectorAll('.night-team button')].find(b=>b.textContent==='+1 VP').click();
      assert(!panel.textContent.includes('PRIVATE-'),'Game Night disclosure');
      control('game-night').click();
      const outcome=panel.querySelector('.round-review select');
      outcome.value='BLUFOR victory';
      outcome.dispatchEvent(new Event('change'));
      panel.querySelector('.round-review button').click();
      const recap=panel.querySelector('[aria-label="Public game summary"]').value;
      assert(recap===publicRecap(parseBattle(readPreference(battleKey)))&&
        ['Round 6','BLUFOR victory','BLUFOR 1 VP','Hauer Bridge · Blue','Rutger’s Isle · Gray','Cornfield shallows · Blue']
          .every(line=>recap.includes(line))&&!recap.includes('PRIVATE-'),'saved public crossings');
      {
        const pages=state.pages, before=armySnapshot(), gameSave=readPreference(battleKey);
        const keys=()=>JSON.stringify(makeKeyRows(state.pages).map(r=>[r.id,r.position,r.blindPosition]));
        const printed=keys();
        control('clear-preview').click();
        assert(!selectedPreset()&&state.loadedPreset==='hackensack'&&!control('clear-scenario').hidden,'preview only');
        control('clear-scenario').click();
        const saved=JSON.parse(readStored(storageKey));
        assert(!saved.loadedPreset&&!saved.exceptions&&saved.loadedSide==='both'&&
          JSON.stringify(saved.roster)===JSON.stringify(before.roster)&&JSON.stringify(saved.caps)===JSON.stringify(before.caps),'detached roster');
        assert(!armySnapshot().preset&&!workshopOptions().instructions&&control('instructions').disabled&&
          state.pages===pages&&keys()===printed&&control('clear-scenario').hidden,'detached print layout');
        assert(state.pages.every(p=>p.slots.every(({tile})=>!tile.force||tile.force.label===sideTitles[tile.force.side])),'stale force labels');
        assert(battle.missionId==='hackensack'&&readPreference(battleKey)===gameSave,'detach changed game');
      }
      swapBackup();
      sessionStorage.setItem('backup-probe','recovered');
      location.reload();
      return;
    }
    assert(document.documentElement.dataset.theme==='dark'&&!battle,'recovery after reload');
    control('army-name').value='Test army';
    control('army-folder').value='Training';
    control('save-army').click();
    control('army-search').value='no_such_folder_999';
    control('army-search').dispatchEvent(new Event('input'));
    assert(control('delete-army').disabled&&control('load-army').disabled&&control('army-matches').textContent.includes('No matches'),'empty army search');
    control('army-search').value='train';
    control('army-search').dispatchEvent(new Event('input'));
    assert(control('saved-armies').selectedOptions[0].textContent==='Training / Test army','folder match');
    control('army-text').value='2 FED_INF_PLT-1';
    control('check-army').click();
    assert(control('list-feedback').textContent.includes('2 pieces'),'roster check');
    const legacyArmy={...armySnapshot(),preset:'custom-99',roster:{'blue:FED_INF_PLT-1':2}};
    control('army-text').value=JSON.stringify(legacyArmy);
    control('check-army').click();
    assert(control('list-feedback').textContent.includes('2 pieces'),'portable scenario army');
    assert(!armyQRText(legacyArmy).includes('custom-99'),'device-specific QR link');
    const originalRoster=state.roster;
    state.roster=new Map([['FED_INF_PLT-1',2]]);
    {
      const saved=control('saved-armies'), rev=control('revisions'), preview=control('saved-inventory');
      const owned=collection.owned, group=rosterEntry('FED_INF_PLT-1').tile.groupId;
      collection.owned={[group]:1};
      control('army-name').value='Zulu';
      control('save-army').click();
      state.roster=new Map([['FED_INF_PLT-1',1]]);
      control('save-army').click();
      preview.open=true;
      rev.onchange();
      assert(control('saved-gaps').textContent.includes('covered'),'covered revision');
      rev.value='1';
      rev.onchange();
      assert(control('saved-gaps').textContent.includes('1 short')&&state.roster.get('FED_INF_PLT-1')===1,'saved shortage changed draft');
      control('army-name').value='Draft';
      control('army-sort').value='name';
      control('army-sort').onchange();
      assert(saved.selectedIndex>0&&saved.value==='0'&&rev.value==='1'&&control('army-name').value==='Draft','sort lost selection');
      control('army-search').value='no_such_folder_999';
      control('army-search').oninput();
      assert(preview.hidden,'stale saved shortage');
      preview.open=false;
      collection.owned=owned;
      control('army-search').value='';
      control('army-search').oninput();
      state.roster=new Map([['FED_INF_PLT-1',2]]);
    }
    control('army-qr').click();
    const qrDialog=control('army-qr-dialog'),qrCanvas=control('army-qr-image');
    assert(qrDialog.open&&qrCanvas.width>300,'QR display');
    const qrPixels=qrCanvas.getContext('2d');
    assert(qrPixels.getImageData(0,0,1,1).data[0]===255&&qrPixels.getImageData(25,25,1,1).data[0]===0,'QR quiet zone');
    control('army-qr-close').click();
    for(let n=0;n<30&&qrCanvas.width;n++) await new Promise(done=>setTimeout(done,25));
    assert(!qrDialog.open&&!qrCanvas.width,'QR cleanup');
    state.roster=originalRoster;
    const previousHash=location.hash;
    control('find-open').click();
    assert(document.activeElement===control('find-text'),'lookup focus');
    control('find-text').value='air-filling';
    control('find-text').dispatchEvent(new Event('input'));
    assert(control('find-results').textContent.includes('Air-Filling'),'lookup results');
    const citation=control('find-results').querySelector('summary cite');
    assert(citation&&getComputedStyle(citation).fontStyle==='italic','lookup rule source');
    const lookupRule=citation.closest('details');
    lookupRule.open=true;
    assert(lookupRule.querySelectorAll('p').length===1,'single rule body');
    lookupRule.open=false;
    control('find-reset').click();
    assert(document.activeElement===control('find-text')&&!control('find-results').childElementCount,'clear lookup');
    control('find-kind').value='Units';
    control('find-kind').dispatchEvent(new Event('change'));
    const found=control('find-results');
    assert(found.children.length===20&&found.querySelector('summary small').textContent,'browse unit factions');
    control('find-more').click();
    assert(document.activeElement===found.children[20].querySelector('summary'),'next result focus');
    control('find-refine').click();
    assert(document.activeElement===control('find-text')&&control('quick-find').scrollTop===0,'refine lookup');
    control('find-close').click();
    assert(location.hash===previousHash,'lookup navigated');
    assert(/Build [a-f0-9]{12}/.test(control('build-info').textContent),'package identifier');
    // Use native hash changes, including the two routes sharing one main.
    async function visitWorkspace(hash) {
      if(location.hash===hash) return;
      const changed=new Promise(done=>window.addEventListener('hashchange',done,{once:true}));
      location.hash=hash;
      await changed;
    }
    await visitWorkspace('#builder');
    assert(document.querySelector('.brand').textContent.trim()==='TACOM 198X','shell name');
    assert([...document.querySelectorAll('.destinations a')].map(link=>link.textContent).join('|')===
      'Home|Armies|Print|Scenarios|Play|Reference','six destinations');
    control('pane-units').click();
    const originalPages=state.pages;
    const beforeFilters=JSON.stringify([...state.roster]);
    const filterPanel=control('catalog-filters');
    const showFilters=control('filter-toggle');
    assert(!filterPanel.open && !filterPanel.offsetHeight,'compact initial catalogue');
    showFilters.click();
    assert(filterPanel.open && control('faction-picker').offsetHeight,'factions in filter panel');
    control('faction-picker').open=true;
    const factionInputs=control('factions').querySelectorAll('input');
    factionInputs[0].click();
    factionInputs[1].click();
    const factionQuery=control('faction-query');
    factionQuery.value=factionInputs[1].value;
    factionQuery.dispatchEvent(new Event('input'));
    assert(factionInputs[0].closest('label').hidden&&factionInputs[0].checked&&state.selectedFactions.size===2,'search preserves faction selection');
    assert(!catalog.some(tile=>visibleInCatalog(tile)&&!state.selectedFactions.has(tile.faction)),'restrict faction results');
    control('reset-factions').click();
    control('faction-picker').open=false;
    control('ability-picker').open=true;
    control('ability-query').value='xyz-absent';
    control('ability-query').dispatchEvent(new Event('input'));
    assert(!control('ability-empty').hidden,'empty ability search');
    control('ability-query').value='';
    control('ability-query').dispatchEvent(new Event('input'));
    const abilityBox=control('abilities').querySelector('label:not([hidden]) input');
    abilityBox.click();
    assert(showFilters.textContent==='Filters (1)' && control('filter-done').textContent.startsWith('Show '),'live filter count');
    control('filter-done').click();
    assert(!filterPanel.open && abilityBox.checked,'collapse keeps selected ability');
    control('search').value='no-match-8492';
    control('search').dispatchEvent(new Event('input'));
    const filtersRow=control('active-filters');
    assert(control('catalog-page').textContent==='0 results'&&filtersRow.textContent.includes(abilityBox.value),'visible hidden filters');
    filtersRow.querySelector('[aria-label="Remove filter · no-match-8492"]').click();
    assert(!state.search&&abilityBox.checked,'remove just search');
    control('search').value='test';
    control('search').dispatchEvent(new Event('input'));
    filtersRow.lastElementChild.click();
    assert(!abilityBox.checked&&filtersRow.hidden&&document.activeElement===control('search'),'clear and return');
    assert(showFilters.textContent==='Filters','filter count reset');
    assert(JSON.stringify([...state.roster])===beforeFilters&&state.pages===originalPages,'preserve roster and sheets');
    control('build-sheets').click();
    assert(!control('sheet-controls').hidden&&control('unit-browser').hidden,'sheet mode');
    assert(location.hash==='#print' && control('route-picker').value==='print','direct print address');
    control('quick-review').click();
    assert(control('print-checks').open&&document.activeElement===control('print-review')&&control('print-review').textContent,'direct sheet review');
    control('print-checks').open=false;
    control('build-tokens').click();
    assert(!control('tokens').hidden&&control('sheet-panel').hidden,'token mode');
    assert(document.title.startsWith('Tokens')&&!control('status').closest('[hidden]'),'token title and feedback');
    assert(control('build-tokens').getAttribute('aria-controls')==='tokens','token switch target');
    control('build-army').click();
    assert(!control('unit-browser').hidden&&state.pages===originalPages&&location.hash==='#builder','shared builder state');
    const checkPager=prefix=>{
      const next=control(prefix+'-next'),previous=control(prefix+'-prev');
      assert(previous.disabled&&!next.disabled,prefix+' initial buttons');
      next.focus();
      for(let i=0;i<100&&!next.disabled;i++) next.click();
      assert(next.disabled&&document.activeElement===previous,prefix+' last page focus');
      for(let i=0;i<100&&!previous.disabled;i++) previous.click();
      assert(previous.disabled&&document.activeElement===next,prefix+' first page focus');
    };
    {
      const grid=control('catalog'), first=grid.querySelector('.unit-card');
      const before=grid.querySelectorAll('.unit-card').length;
      assert(!control('catalog-more').hidden && !document.getElementById('source'),'continuous catalogue without sheet picker');
      control('catalog-more').click();
      assert(grid.querySelectorAll('.unit-card').length>before && first===grid.querySelector('.unit-card'),'append without replacing earlier units');
      state.catalogPage=0;
      renderCatalog();
    }
    {
      const select=control('category'),savedOptions=[...select.children],savedValue=select.value;
      const filters=select.closest('details'),wasOpen=filters.open;
      filters.open=true;
      const folder=document.createElement('optgroup');
      folder.label='Training';
      for(let i=0;i<45;i++) folder.append(new Option('Sample sheet '+i,'demo-'+i));
      const excluded=new Option('Private hidden choice','hidden');
      excluded.hidden=true;
      const unavailable=new Option('Unavailable choice','disabled');
      unavailable.disabled=true;
      select.replaceChildren(folder,excluded,unavailable);
      await Promise.resolve();
      const trigger=control('category-search-options'),query=control('choice-query');
      const list=control('choice-results'),dialog=control('choice-search');
      const type=value=>{query.value=value;query.dispatchEvent(new Event('input'));};
      const key=value=>query.dispatchEvent(new KeyboardEvent('keydown',{key:value,cancelable:true}));
      assert(!select.offsetHeight&&trigger.offsetHeight&&trigger.textContent==='Sample sheet 0','one type picker');
      control('preset-search-options').click();
      type('72x48 river');
      assert(list.children.length===1&&list.textContent.includes('72 × 48'),'scenario terrain and dimensions');
      dialog.close();
      await new Promise(done=>setTimeout(done,30));
      trigger.focus();
      trigger.click();
      assert(dialog.open && document.activeElement===query && list.children.length===30,'choice initial batch');
      control('choice-groups').firstChild.click();
      assert(control('choice-groups').firstChild.getAttribute('aria-expanded')==='true','group disclosure');
      control('choice-more').click();
      assert(list.children.length===45 && !list.textContent.includes('hidden choice'),'progressive choices exclude unavailable rows');
      type('unmatched-name');
      assert(!list.children.length && control('choice-count').textContent.includes('No matches'),'empty search');
      control('choice-clear').click();
      type('42 SAM');
      assert(list.children.length===1,'partial term match');
      key('Escape');
      assert(!dialog.open && select.value==='demo-0' && document.activeElement===trigger,'choice cancel');
      trigger.click();
      type('sheet 4');
      key('ArrowDown');key('ArrowDown');key('ArrowUp');key('Enter');
      assert(!dialog.open && select.value==='demo-4' && trigger.textContent==='Sample sheet 4','commit existing change handler');
      trigger.click();
      const closedChoice=new Promise(done=>dialog.addEventListener('close',done,{once:true}));
      select.replaceChildren(...savedOptions);
      await closedChoice;
      assert(!dialog.open && !list.childElementCount && !query.value,'discard stale choices on refresh');
      select.value=savedValue;
      select.dispatchEvent(new Event('change'));
      await Promise.resolve();
      assert(trigger.hidden===(select.options.length<8),'reactive choice threshold');
      filters.open=wasOpen;
    }
    {
      const prior=collection;
      const filter=control('collection');
      const firstProfile=async()=>{
        const box=control('catalog').querySelector('.unit-details');
        const ready=new Promise(done=>box.addEventListener('toggle',done,{once:true}));
        box.open=true;
        await ready;
        return box;
      };
      const group=control('catalog').querySelector('.quantity-input').dataset.group;
      collection={favorite:[group],owned:{[group]:2},recent:[]};
      filter.closest('details').open=true;
      filter.value='owned';
      filter.onchange();
      const profile=await firstProfile();
      const owned=profile.querySelector('input[type=number]');
      owned.focus();
      control('print-review').textContent='old inventory';
      owned.value='3';
      owned.dispatchEvent(new Event('change'));
      assert(!control('print-review').textContent,'stale inventory');
      assert(profile.open&&document.activeElement===owned&&collection.owned[group]===3,'owned count closed profile');
      filter.closest('details').open=false;
      owned.value='0';
      owned.dispatchEvent(new Event('change'));
      assert(document.activeElement===filter&&!control('catalog').querySelector('.unit-card'),'empty owned focus');
      filter.value='favorite';
      filter.onchange();
      const favoriteBox=await firstProfile();
      [...favoriteBox.querySelectorAll('button')].find(b=>b.textContent==='Unfavorite').click();
      assert(document.activeElement===filter&&!collection.favorite.length,'empty favorites focus');
      collection=prior;
      storeCollection();
      filter.value='';
      filter.onchange();
    }
    {
      const before=state.roster, caps=state.caps;
      state.roster=new Map([['FED_INF_PLT-1',3],['blue:FED_INF_PLT-1',1]]);
      state.caps={main:145,blue:220,gray:100};
      const draftField=name=>[...control('mission-fields').querySelectorAll('label')].find(l=>l.textContent===name).querySelector('textarea');
      control('copy-force-blue').click();
      assert(draftField('BLUFOR list').value.startsWith('1 FED_INF_PLT-1')&&draftField('BLUFOR point limit').value==='220','mixed force copy');
      const draft=control('mission-fields').querySelectorAll('.draft-list')[0];
      const draftRow=draft.querySelector('.draft-unit');
      draftRow.querySelectorAll('button')[1].click();
      assert(draftField('BLUFOR list').value.startsWith('2 FED_INF_PLT-1')&&
        control('mission-fields').querySelector('.draft-total').textContent.includes('/ 220 pts'),'visual draft add');
      draft.querySelector('button').click();
      assert(draftField('BLUFOR list').value.startsWith('1 FED_INF_PLT-1'),'visual draft remove');
      draftField('GRAYFOR list').value='Existing draft';
      control('copy-force-gray').click();
      assert(draftField('GRAYFOR list').value==='Existing draft','missing source erased draft');
      control('draft-source-gray').value='';
      control('copy-force-gray').click();
      assert(draftField('GRAYFOR list').value.startsWith('3 FED_INF_PLT-1')&&draftField('GRAYFOR point limit').value==='145','explicit main force copy');
      state.roster=before;
      state.caps=caps;
      const limit=draftField('Turn limit');
      const packet=control('mission-json');
      draftField('Scenario title').value='Round limits';
      limit.value='6';
      draftField('Private BLUFOR notes').value='Private test order';
      control('export-mission').click();
      assert(JSON.parse(packet.value).fields.rounds==='6'&&!packet.value.includes('Private test order'),'public export');
      limit.value='1000';
      limit.dispatchEvent(new Event('input'));
      assert(!packet.value,'stale scenario export');
      control('export-mission').click();
      assert(!packet.value&&control('mission-status').textContent.includes('999'),'invalid round limit');
      packet.value='Unsaved incoming package';
      packet.dispatchEvent(new Event('input'));
      limit.value='5';
      limit.dispatchEvent(new Event('input'));
      assert(packet.value==='Unsaved incoming package','pasted package lost');
      const storedKey='firelock.'+missionStore;
      const initial=readStored(storedKey);
      writeStored(storedKey,'[]');
      control('save-mission').click();
      assert(control('mission-status').textContent.includes('Another tab')&&readStored(storedKey)==='[]','scenario conflict');
      if(initial===null) localStorage.removeItem(physicalKey(saveLocation.current,storedKey));
      else writeStored(storedKey,initial);
      const write=Storage.prototype.setItem;
      try {
        Storage.prototype.setItem=()=>{throw new DOMException('Full','QuotaExceededError');};
        control('save-mission').click();
      } finally {Storage.prototype.setItem=write;}
      assert(selectedPreset().preset.sessionOnly&&readStored(storedKey)===initial,'temporary scenario');
      control('save-mission').click();
      assert(selectedPreset().preset.id==='custom-0'&&JSON.parse(readStored(storedKey)).length===1,'scenario retry');
    }
    for(const [direction,hash] of [['back','#tokens'],['forward','#builder']]) {
      const moved=new Promise(done=>window.addEventListener('hashchange',done,{once:true}));
      history[direction]();
      await moved;
      assert(location.hash===hash && state.pages===originalPages && control('tokens').hidden===(hash==='#builder'),'tool history '+direction);
    }
    await visitWorkspace('#armies');
    assert(!control('unit-browser').hidden,'armies alias');
    await visitWorkspace('#play');
    assert(!control('assistant').hidden,'play alias');
    await visitWorkspace('#sheet-panel');
    assert(document.activeElement===control('sheet-panel'),'sheet jump focus');
    for(const name of routes) {
      await visitWorkspace('#'+name);
      const main=control(name==='print'?'builder':name);
      assert(document.title.endsWith('TACOM 198X') && control('route-picker').value===name,'title and picker '+name);
      assert(document.querySelectorAll('main:not([hidden])').length===1 &&
        document.querySelector('.routes [aria-current="page"]')===control('nav-'+name),'active workspace '+name);
      assert(document.activeElement===main&&main.getAttribute('aria-label')===control('nav-'+name).textContent,'workspace focus '+name);
      control('find-open').focus();
      control('skip-workspace').click();
      assert(document.activeElement===main,'skip focus '+name);
    }
    await visitWorkspace('#builder');
    const card=control('catalog').querySelector('.unit-details');
    const readyCard=new Promise(done=>card.addEventListener('toggle',done,{once:true}));
    card.open=true;
    await readyCard;
    const inline=card.querySelector('.profile-rules');
    inline.open=true;
    inline.querySelector('details').querySelector('summary').click();
    assert(inline.querySelector('details').open&&inline.querySelector('small').textContent.includes('FM ')&&location.hash==='#builder','inline unit rules');
    const ship=catalog.find(t=>unitBase(t)?.[1]==="50");
    const resized=bookletStandee(ship);
    const frame=previewStrips(resized,artworkSource(resized));
    assert(frame.children.length===3,"print face and two tabs");
    await frame.querySelector("img").decode();
    assert(resized.base===100 && ship.base===60,"catalog copy preserved");
    const enteredPrint=new Promise(done=>window.addEventListener('hashchange',done,{once:true}));
    location.hash='#print';
    await enteredPrint;
    control('print-roster-tab').click();
    assert(control('builder-roster').offsetHeight,'editable print roster');
    state.roster=new Map([['blue:FED_INF_PLT-1',2],['gray:FED_INF_PLT-1',1]]);
    renderRoster();
    const armyRow=side=>control('roster-items').querySelector('[data-side="'+side+'"]');
    const removeOne=side=>armyRow(side).querySelector('.stepper');
    assert(removeOne('blue').getAttribute('aria-label').includes('BLUFOR'),'blue roster label');
    assert(removeOne('gray').getAttribute('aria-label').includes('GRAYFOR'),'gray roster label');
    removeOne('blue').click();
    assert(document.activeElement===removeOne('blue'),'quantity edit focus');
    removeOne('blue').click();
    assert(document.activeElement===armyRow('gray').querySelector('.quantity-input'),'opposing row focus');
    const grayInput=armyRow('gray').querySelector('.quantity-input');
    for(const bad of ['','-1','1.5']) {
      grayInput.value=bad;
      grayInput.dispatchEvent(new Event('change'));
      assert(grayInput.value==='1' && control('quantity-result').textContent.includes('Kept'),'preserve invalid quantity');
    }
    const savedPositions=state.pages;
    removeOne('gray').click();
    assert(document.activeElement===control('edit-army'),'empty print roster focus');
    assert(!control('browse-units').hidden && control('sheet-prev').hidden &&
      control('sheet-next').hidden,'empty sheet navigation');
    const undoQuantity=control('quantity-undo'),redoQuantity=control('quantity-redo');
    undoQuantity.focus();
    undoQuantity.click();
    assert(control('browse-units').hidden && !control('sheet-prev').hidden &&
      !control('sheet-next').hidden,'undo restores sheet navigation');
    assert(state.pages===savedPositions && armyRow('gray') && !armyRow('blue'),'undo quantity and positions');
    assert(document.activeElement===redoQuantity && control('quantity-result').textContent.includes('Undone'),'undo feedback');
    redoQuantity.click();
    assert(!state.roster.size && document.activeElement===undoQuantity,'redo and return focus');
    repackRoster();
    assert(undoQuantity.disabled && redoQuantity.disabled,'repack invalidates quantity history');
    control('edit-army').focus();
    const pendingConfirmation=confirmAction('Replace this selection?');
    const cancelButton=control('decision').querySelector('[value="no"]');
    assert(document.activeElement===cancelButton,'safe default action');
    cancelButton.click();
    assert(!(await pendingConfirmation) && document.activeElement===control('edit-army'),'dialog cancel restores focus: '+document.activeElement.id);
    // Compare rendered sRGB colors, including theme overrides on white paper.
    function luminance(color) {
      const [r,g,b]=color.match(/[0-9.]+/g).slice(0,3).map(value=>{
        const channel=Number(value)/255;
        return channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4;
      });
      return .2126*r+.7152*g+.0722*b;
    }
    function contrast(foreground,background) {
      const a=luminance(foreground),b=luminance(background);
      return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    }
    {
      await visitWorkspace('#builder');
      const search=control('search');
      const find=value=>{search.value=value;search.dispatchEvent(new Event('input'));};
      find('6GZ1');
      assert(control('catalog').querySelector('.record-link'),'equipment search');
      find('Tusker-K');
      const link=[...control('catalog').querySelectorAll('.record-link')].find(node=>node.textContent.includes('“Tusker-K”'));
      assert(link,'Tusker-K search');
      const oldCap=control('cap').value;
      control('cap').value=200;
      control('cap').dispatchEvent(new Event('change'));
      link.click();
      const body=control('record-body');
      const chemical=catalog.find(t=>t.name==='Chemical Team' && t.profile);
      assert(recordEquipment(chemical.profile.lines).textContent.includes('by Chemical Weapons.'),'chemical prose wraps naturally');
      for(const [tile,trait,page] of [[chemical,'Chemical Weapon',76],
          [catalog.find(t=>t.name==='Atomic Pilgrims' && t.profile),'Nuclear',93]]) {
        recordBody(tile);
        const trigger=[...body.querySelectorAll('.equipment-line .rule-term')].find(t=>
          t.textContent===trait && t.parentNode.textContent.includes(trait+' ('));
        assert(trigger,'parameterized rule '+trait);
        trigger.click();
        const help=body.querySelector('.rule-tip:popover-open');
        assert(help && help.querySelector('strong').textContent===trait &&
          help.querySelector('cite').textContent.endsWith('p. '+page),'rule help and citation '+trait);
        help.querySelector('button').click();
        assert(!body.querySelector('.rule-tip:popover-open'),'close '+trait);
        trigger.dispatchEvent(new PointerEvent('pointerenter',{pointerType:'mouse'}));
        await new Promise(resolve=>setTimeout(resolve,650));
        assert(help.matches(':popover-open'),'hover '+trait);
        help.querySelector('button').click();
      }
      syncRecord(true);
      const team=catalog.find(t=>t.name==='Expeditionary R. R. Team' && t.profile);
      assert(profilePanel(team).querySelectorAll('.equipment-ammo strong').length===2,'Details distinguishes ammunition');
      const allProfiles=Object.values(details.profiles).flatMap(Object.values);
      for(const profile of allProfiles) {
        const rendered=recordEquipment(profile.lines);
        const rows=[...rendered.querySelectorAll('strong,.equipment-line')];
        assert(rows.map(row=>row.textContent).join(' ')===profile.lines.join(' '),'rendered equipment notation '+profile.source);
      }
      const hardnose=details.profiles.Federal['SiG-17 “Hardnose”'];
      const airStats=recordStats(hardnose.stats);
      assert([...airStats.querySelectorAll('dt')].some(label=>label.textContent==='Evasion' &&
        label.nextElementSibling.textContent==='0') && airStats.querySelector('.record-spare[aria-hidden="true"]'),'air record zero and blank');
      const gun=[...body.querySelectorAll('.equipment-weapon')].find(node=>node.querySelector('strong').textContent==='2K43 115mm Gun');
      assert(gun && gun.querySelector('.equipment-value').textContent==='R40”' &&
        gun.textContent.includes('Thermal Sights, Turret'),'range-first gun profile');
      assert(gun.nextElementSibling.classList.contains('equipment-ammo') &&
        gun.nextElementSibling.textContent.includes('115mm Sabot') && gun.nextElementSibling.textContent.includes('S14/21'),'ammunition hierarchy');
      assert(body.querySelector('.equipment-key').textContent.includes('Strength'),'weapon legend');
      const term=body.querySelector('.rule-term');
      assert(term,'linked equipment rule');
      term.dispatchEvent(new PointerEvent('pointerenter',{pointerType:'mouse'}));
      assert(!body.querySelector('.rule-tip:popover-open'),'no immediate hover popup');
      await new Promise(resolve=>setTimeout(resolve,650));
      assert(body.querySelector('.rule-tip:popover-open'),'delayed hover help');
      term.dispatchEvent(new PointerEvent('pointerleave',{pointerType:'mouse'}));
      await new Promise(resolve=>setTimeout(resolve,360));
      assert(!body.querySelector('.rule-tip:popover-open'),'hover dismissal');
      term.click();
      const help=body.querySelector('.rule-tip:popover-open');
      assert(help?.querySelector('cite').textContent.includes('FM ')&&help.querySelector('p').textContent,'rule explanation and source');
      help.querySelector('button').click();
      assert(!help.matches(':popover-open'),'dismiss rule');
      const expansionTiles=catalog.filter(t=>t.booklet?.artUrl);
      assert(expansionTiles.length && expansionTiles.every(t=>unitIllustration(t,true)!==t.booklet.artUrl),'no folding sheet in record');
      assert(expansionTiles.filter(t=>!t.profile?.illustrationUrl).every(t=>t.name.includes('AMPHORA')),'Antipodes portrait coverage');
      const duck=catalog.find(t=>t.name==='Type 52 “Duck”');
      const commandDuck=catalog.find(t=>t.name==='Type 52C “Duck-C”');
      assert(unitIllustration(duck)===unitIllustration(commandDuck),'command variant uses vehicle');
      const sampleTile=inspected.tile, originalPrint=sampleTile.artUrl;
      const bundled=sampleTile.profile.illustrationUrl;
      assert(!document.querySelector('.army-backdrop,.force-art')&&control('catalog').querySelector('img.thumbnail'),'one portrait per unit');
      const both=new Map([['blue:'+sampleTile.id,2],['gray:'+sampleTile.id,1]]);
      const shared=inventoryReview(both,{[sampleTile.groupId]:2})[0];
      assert(shared.short===1&&shared.count===3&&shared.line.includes('BLUFOR × 2 · GRAYFOR × 1'),'packing split');
      const reversed=new Map([...both].reverse());
      assert(inventoryReview(reversed,{})[0].key===shared.key,'order changed packing');
      reversed.set('blue:'+sampleTile.id,1);
      reversed.set('gray:'+sampleTile.id,2);
      assert(inventoryReview(reversed,{})[0].key!==shared.key,'changed allocation kept packing');
      assert(inventoryReview(both,{})[0].unknown&&inventoryReview(both,{[sampleTile.groupId]:0})[0].short===3&&
        inventoryReview(both,{[sampleTile.groupId]:3})[0].line.includes('covered'),'shared collection');
      assert(bundled?.endsWith('.webp') && unitIllustration(sampleTile)===bundled &&
        unitIllustration(sampleTile,true)===bundled && bundled!==originalPrint,'built-in profile illustration');
      assert(new Set(catalog.map(t=>t.profile?.illustrationUrl).filter(Boolean)).size===304,'unique illustrations');
      assert(body.querySelector('.record-piece').getAttribute('src')===assetSource(sampleTile.thumbUrl),'tabletop reference');
      assert(body.querySelector('.record-art img').getAttribute('src')===assetSource(bundled),'record uses bundled image');
      const sampleKey=unitArtKey(sampleTile);
      const sampleData=document.createElement('canvas').toDataURL('image/webp').split(',')[1];
      const savedArt=localUnitArt;
      try {
        localUnitArt=await readUnitArt({edition:game.version,illustrations:{[sampleKey]:sampleData}});
        assert(unitIllustration(sampleTile)===unitIllustration(sampleTile,true)&&unitIllustration(sampleTile).startsWith('data:image/webp;'),'local art in both views');
        assert(sampleTile.artUrl===originalPrint,'print artwork unaffected');
      } finally { localUnitArt=savedArt; }
      const heroImage=body.querySelector('.record-art img');
      await heroImage.decode();
      assert(heroImage.naturalWidth && getComputedStyle(heroImage).objectFit==='contain','uncropped record artwork');
      assert(body.querySelector('cite').textContent.includes('FM 100-1-8X') && body.textContent.includes('Spotting'),'record citation and stats');
      const recordFavorite=control('record-favorite');
      const wasFavorite=recordFavorite.getAttribute('aria-pressed');
      recordFavorite.click();
      assert(recordFavorite.getAttribute('aria-pressed')!==wasFavorite,'record favorite');
      recordFavorite.click();
      assert(recordFavorite.getAttribute('aria-pressed')===wasFavorite,'restore favorite');
      const plus=control('record-quantity').querySelector('.stepper:last-child');
      const minus=control('record-quantity').querySelector('.stepper');
      plus.click();plus.click();minus.click();
      const historyAction=control('catalog-history');
      assert(!historyAction.hidden&&historyAction.textContent==='Undo'&&control('catalog-feedback').textContent.includes('pts left'),'local edit feedback');
      historyAction.click();
      assert(historyAction.textContent==='Redo','local quantity redo');
      assert(control('record-cost').textContent.includes('100/200 pts · 2 in force (100 pts)') && control('record-quantity').querySelector('input').value==='2','live record undo');
      control('cap').value=100;
      control('cap').dispatchEvent(new Event('change'));
      assert(control('record-cost').textContent.includes('50 over'),'projected overage');
      const rosterBox=control('roster-items');
      assert(rosterBox.querySelector('.roster-subtotal').textContent==='100 pts' &&
        !rosterBox.querySelector('.force-budget.over'),'exact budget line');
      plus.click();
      assert(rosterBox.querySelector('.force-budget.over').textContent.includes('50 over limit') &&
        rosterBox.querySelector('.roster-subtotal').textContent==='150 pts','live roster overage');
      minus.click();
      control('record-back').click();
      assert(search.value==='Tusker-K','inspection preserves search');
      minus.click();minus.click();
      control('cap').value=oldCap;
      control('cap').dispatchEvent(new Event('change'));
      find('');
      // Use the same unit on both sides. A record opened from the roster
      // must switch the editable cap and the catalogue's stepper together.
      const before=armySnapshot();
      const mixed={...before,side:'blue',preset:'',exceptions:false,
        caps:{main:100,blue:200,gray:150},roster:{'blue:FED_INF_PLT-1':1,'gray:FED_INF_PLT-1':2}};
      await replaceArmy(parseArmy(armyText(mixed)));
      assert(inspected?.preview&&inspected.side==='blue'&&!control('pane-record').disabled,'replacement previews current side');
      const budgets=rosterBox.querySelectorAll('.force-budget');
      assert(budgets.length===2 && budgets[0].textContent.includes('BLUFOR') &&
        budgets[1].textContent.includes('GRAYFOR') && budgets[1].textContent.includes('/ 150 pts'),'grouped side budgets');
      const workspaceTop=control('army-workspace').getBoundingClientRect().top;
      control('force-options').open=true;
      control('advice-summary').click();
      assert(!control('force-options').open&&control('advice').open,'one toolbar panel');
      const summaries=control('warnings').querySelectorAll('.composition-force');
      assert(summaries.length===2&&[...summaries].every(section=>section.querySelector('dd').textContent.includes('pts')),'composition by force');
      for(const section of summaries) {
        const capacity=section.querySelectorAll('.transport-counts dd');
        assert(capacity.length===2&&capacity[0].textContent==='0'&&Number(capacity[1].textContent)>0,'transport seats and shortfall');
        assert(!section.textContent.includes('internal transport spaces'),'no duplicate transport note');
      }
      assert(control('army-workspace').getBoundingClientRect().top===workspaceTop,'toolbar stays in place');
      control('advice').open=false;
      budgets[0].click();
      assert(!budgets[0].parentElement.open&&budgets[1].parentElement.open,'collapse BLUFOR independently');
      armyRow('gray').querySelector('.record-link').click();
      assert(control('army-side').value==='gray' && control('cap').value==='150','roster sets edit side and cap');
      control('record-quantity').querySelector('.stepper:last-child').click();
      assert(state.roster.get('gray:FED_INF_PLT-1')===3 && state.roster.get('blue:FED_INF_PLT-1')===1,'isolated side change');
      assert(!armyRow('blue').closest('details').open&&armyRow('gray').closest('details').open,'force disclosure survives edit');
      armyRow('blue').closest('details').open=true;
      assert(armyRow('gray').classList.contains('quantity-changed') && !armyRow('blue').classList.contains('quantity-changed'),'only edited side marked');
      control('library-panel').open=true;
      control('army-name').value='Side review';
      control('save-army').click();
      control('record-quantity').querySelector('.stepper').click();
      const livePages=state.pages;
      const compareButton=control('compare-revision');
      compareButton.focus();
      compareButton.click();
      assert(control('revision-dialog').open && control('revision-diff').textContent.includes('GRAYFOR') &&
        control('revision-diff').textContent.includes('3 → 2'),'revision shows changed side');
      const closed=new Promise(done=>control('revision-dialog').addEventListener('close',done,{once:true}));
      control('revision-close').click();
      await closed;
      assert(!control('revision-diff').textContent && document.activeElement===compareButton &&
        state.pages===livePages && state.roster.get('gray:FED_INF_PLT-1')===2,'comparison leaves sheets and army intact');
      const qrButton=control('army-qr');
      const transferGroup=qrButton.closest('details');
      if(!transferGroup.open) transferGroup.querySelector('summary').click();
      assert(qrButton.getBoundingClientRect().height>=44,'visible QR action');
      qrButton.focus();
      qrButton.click();
      assert(control('army-qr-dialog').open,'multi-side QR dialog');
      control('army-qr-close').click();
      assert(document.activeElement===qrButton,'QR return focus');
      transferGroup.open=false;
      control('library-panel').open=false;
      control('pane-force').click();
      for(const accept of [false,true]) {
        const decision=control('decision');
        const dismissed=new Promise(done=>decision.addEventListener('close',done,{once:true}));
        control('clear-roster').click();
        assert(decision.open && control('accept').textContent==='Clear army' &&
          decision.querySelector('[value=no]')===document.activeElement,'confirm clear with cancel focused');
        decision.close(accept?'yes':'no');
        await dismissed;
        await Promise.resolve();
        assert(accept?(!state.roster.size && (!inspected||inspected.preview)):state.pages===livePages && state.roster.size===2,'clear decision');
      }
      await replaceArmy(validateArmy(before));
      await visitWorkspace('#print');
    }
    const savedScale=control('scale').value;
    try {
      for(const percent of [100,115,130]) {
        control('scale').value=String(percent);
        applyAppearance();
        const labelSize=parseFloat(getComputedStyle(control('nav-home')).fontSize);
        assert(Math.abs(labelSize-15*percent/100)<.1,'navigation text at '+percent+'%');
      }
    } finally {
      control('scale').value=savedScale;
      applyAppearance();
    }
    const currentTheme=document.documentElement.dataset.theme;
    for(const theme of ['light','dark','contrast']) {
      document.documentElement.dataset.theme=theme;
      const css=selector=>getComputedStyle(document.querySelector(selector));
      const probe=document.createElement('span');
      document.body.append(probe);
      const tokenColor=name=>{
        probe.style.color='var(--'+name+')';
        return getComputedStyle(probe).color;
      };
      for(const surface of ['paper','surface','offwhite']) {
        const background=tokenColor(surface);
        for(const role of ['ink','heading','muted','warning','line','focus']) {
          const minimum=['line','focus'].includes(role)?3:4.5;
          assert(contrast(tokenColor(role),background)>=minimum,theme+' '+role+' on '+surface);
        }
      }
      assert(contrast(tokenColor('on-action'),tokenColor('action'))>=4.5,theme+' primary action');
      for(const role of ['ink','heading','focus']) {
        assert(contrast(tokenColor(role),tokenColor('hover'))>=(role==='focus'?3:4.5),
          theme+' '+role+' on hover');
      }
      probe.remove();
      const paper=css('#paper-preview').backgroundColor;
      assert(contrast(css('.blank-paper').color,paper)>=4.5,theme+' blank paper text');
      assert(contrast(css('.print-boundary').borderTopColor,paper)>=3,theme+' margin guide');
      for(const selector of ['#edit-army','#find-open','#version','#catalog-more']) {
        const style=css(selector);
        assert(contrast(style.color,style.backgroundColor)>=4.5,theme+' control '+selector);
      }
      assert(contrast(css('#nav-home').color,css('.routes').backgroundColor)>=4.5,theme+' workspace link');
    }
    document.documentElement.dataset.theme=currentTheme;
    state.roster=originalRoster;
    repackRoster();
    renderRoster();
    saveState();
    const oldSheets=state.pages,oldIndex=state.sheetPage;
    const printTile=catalog.find(t=>!t.blind);
    state.pages=PaperLayouts.arrange(Array.from({length:24},(_,ordinal)=>({...printTile,ordinal})),'letter','portrait');
    state.sheetPage=0;
    renderSheet();
    control('print-preview-tab').click();
    checkPager('sheet');
    {
      const paper=control('paper-preview'), frame=control('preview-area'), pages=state.pages;
      const initial=paper.offsetWidth;
      control('sheet-width').click();
      assert(paper.offsetWidth>=initial&&paper.offsetWidth>=frame.clientWidth-40&&state.pages===pages,'sheet width preview');
      control('sheet-width').click();
      assert(paper.offsetWidth===initial,'restore sheet fit');
    }
    const strip=control('targets');
    assert(strip.querySelectorAll('[tabindex="0"]').length===1,'single sheet tab stop');
    for(const [key,index] of [['End',state.pages.length-1],['Home',0],['ArrowRight',1],['ArrowLeft',0]]) {
      strip.children[state.sheetPage].dispatchEvent(new KeyboardEvent('keydown',{key,cancelable:true}));
      assert(state.sheetPage===index && document.activeElement===strip.children[index] &&
        strip.children[index].tabIndex===0,'sheet keyboard navigation '+key);
    }
    const placedButtons=()=>control('paper-preview').querySelectorAll('.placed');
    const firstSlot=state.pages[0].slots[0];
    const pressSheet=key=>document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key,shiftKey:true,cancelable:true}));
    placedButtons()[0].focus();
    pressSheet('PageUp');
    assert(state.sheetPage===0&&state.pages[0].slots[0]===firstSlot,'first sheet boundary');
    control('print-review').textContent='old check';
    pressSheet('PageDown');
    assert(state.sheetPage===1&&state.pages[1].slots.includes(firstSlot),'keyboard sheet transfer');
    assert(document.activeElement===placedButtons()[state.pages[1].slots.indexOf(firstSlot)],'lost piece focus');
    assert(!control('print-review').textContent,'stale placement review');
    pressSheet('PageUp');
    assert(state.pages[0].slots.includes(firstSlot)&&state.pages.flatMap(p=>p.slots).length===24,'keyboard return');
    const geometry=()=>JSON.stringify(state.pages.map(p=>p.slots.map(s=>[s.tile.ordinal,s.x,s.y])));
    const returned=geometry();
    {
      const cap=control('cap'),original=cap.value;
      cap.value=original==='80'?'90':'80';
      cap.onchange();
      cap.value=original;
      cap.onchange();
      assert(geometry()===returned,'cap edit moved pieces');
    }
    control('placement-undo').click();
    assert(state.sheetPage===1&&geometry()!==returned,'undo page transfer');
    control('placement-redo').focus();
    control('placement-redo').click();
    assert(geometry()===returned&&state.sheetPage===0&&document.activeElement===control('placement-undo'),'redo and focus');
    control('tap-move').click();
    placedButtons()[0].click();
    assert(placedButtons()[0].getAttribute('aria-pressed')==='true'&&control('tap-place').disabled,'tap origin');
    control('tap-cancel').click();
    assert(geometry()===returned&&control('tap-tools').hidden,'cancel tap move');
    placedButtons()[0].click();
    placedButtons()[1].click();
    assert(geometry()!==returned&&control('tap-tools').hidden,'tap occupied standee');
    control('placement-undo').click();
    assert(geometry()===returned,'undo tapped swap');
    const tapped=state.pages[0].slots[0];
    placedButtons()[0].click();
    control('targets').children[1].click();
    assert(!control('tap-place').disabled,'choose destination sheet');
    control('tap-place').click();
    assert(state.pages[1].slots.includes(tapped)&&state.pages.flatMap(p=>p.slots).length===24,'tap transfer');
    control('placement-undo').click();
    assert(geometry()===returned,'undo tap transfer');
    control('tap-move').click();
    control('targets').children[1].click();
    assert(document.activeElement===control('targets').children[1],'lost sheet focus');
    {
      const prior=battle, arranged=state.pages;
      const storageKey=physicalKey(saveLocation.current,'firelock.'+battleKey);
      const savedTable=localStorage.getItem(storageKey);
      const ids=makeKeyRows(arranged).map(row=>row.id);
      battle=null;
      control('play-layout').click();
      assert(location.hash==='#assistant'&&state.pages===arranged&&battle.units.length===24&&
        JSON.stringify(battle.units.map(u=>u.key))===JSON.stringify(ids),'start from arranged print layout');
      renderHome();
      assert(control('home-table').parentElement.firstElementChild===control('home-table'),'resume priority');
      const current=battle;
      control('play-layout').click();
      const decision=control('decision');
      assert(decision.open,'replace layout confirmation');
      const dismissed=new Promise(resolve=>decision.addEventListener('close',resolve,{once:true}));
      decision.close('no');
      await dismissed;
      assert(current===battle,'cancel kept active game');
      battle=prior;
      tableBase=savedTable;
      tableSnapshot=prior?JSON.stringify(prior):null;
      if(savedTable===null) localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey,savedTable);
      renderHome();
    }
    state.pages=oldSheets;
    state.sheetPage=oldIndex;
    refreshReprints();
    renderSheet();
    await visitWorkspace('#maps');
    assert(location.hash==='#builder'&&control('maps').hidden&&!control('builder').hidden&&
      !document.querySelector('a[href="#maps"],#route-picker option[value=maps]')&&
      !control('terrain-tools').childElementCount&&control('link-table').hidden,'deferred map routing');
    // Mount the editor only inside this regression fixture for legacy saves.
    initializeMaps();
    control('builder').hidden=true;
    control('maps').hidden=false;
    control('map-format').value='Letter';
    control('map-format').dispatchEvent(new Event('change'));
    assert(control('map-output-review').textContent.includes('56 sheets'),'map print review');
    if(location.protocol==='http:') {
      const scripts=['pdf.min.mjs','pdf.worker.min.mjs','openjpeg.wasm','jbig2.wasm'];
      const requested=new Set(performance.getEntriesByType('resource').map(entry=>entry.name));
      assert(scripts.every(name=>!requested.has(new URL(control('renderer-'+name).textContent,location.href).href)),'early PDF import');
    }
    // Synthetic page verifies the crop and rotation without uploading rulebooks.
    const sampleBook=await PDFLib.PDFDocument.create();
    const samplePage=sampleBook.addPage([612,792]);
    samplePage.drawRectangle({x:0,y:0,width:612,height:396,color:PDFLib.rgb(1,0,0)});
    const bytesForCrop=await sampleBook.save();
    // Read the emitted PDF, including its actual text and column placement.
    {
      const seed=catalog.find(t=>t.faction==='Federal'&&!t.blind&&!t.scenario&&t.base===40);
      const parts=completeBlinds([{...seed,ordinal:0}],new Set());
      const sheets=PaperLayouts.arrange(parts,'letter','portrait');
      const [row]=makeKeyRows(sheets);
      const data=await makeStandeePdf(sheets,{includeKey:true,options:{privateKey:true,roster:true}});
      const reader=await loadMapRenderer();
      const task=reader.getDocument({data,isEvalSupported:false,useWorkerFetch:false});
      try {
        const report=await task.promise;
        assert(report.numPages===sheets.length+2,'one private page and one sticker page');
        const key=await report.getPage(sheets.length+1);
        const {items}=await key.getTextContent();
        const text=items.map(item=>item.str).join(' ');
        assert(text.includes('Unit key')&&text.includes('Army list')&&text.includes('Qty')&&text.includes('Cost')&&text.includes(row.id),'key and roster');
        assert(items.some(t=>t.str===row.position&&Math.abs(t.transform[4]-480)<1)&&
          items.some(t=>t.str===row.blindPosition&&Math.abs(t.transform[4]-533)<1),'unit and blind locations');
      } finally {await task.destroy();}
    }
    let rejected=false;
    try {await bookletImage(new File([bytesForCrop],'other.pdf'),false,1);}
    catch {rejected=true;}
    assert(rejected,'incorrect edition accepted');
    const crop=await renderBookletImage(bytesForCrop,1,mapPlates.ghent[0],'West');
    const previewCrop=new Image();
    previewCrop.src=crop;
    await previewCrop.decode();
    assert(previewCrop.width===1350&&previewCrop.height===1800,'half map dimensions');
    const pixel=document.createElement('canvas').getContext('2d');
    pixel.drawImage(previewCrop,0,0,1,1);
    const rgbSample=pixel.getImageData(0,0,1,1).data;
    assert(rgbSample[0]>240&&rgbSample[1]<20,'western half rotation');
    const croppedMap=scenarioTable(byPreset.get('ghent'));
    const proof=await PDFLib.PDFDocument.load(await mapPdf(croppedMap,'Plotter',crop));
    assert(proof.getPage(0).getWidth()===38*72&&!proof.getSubject().includes('jpeg'),'physical map width and clean project');
    assert(mapSvg(croppedMap,crop).includes('<image '),'map image missing');
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' +
      '<g transform="translate(10 5)" fill="#66945b"><rect width="10" height="10"/>' +
      '<path d="M10 10 Q20 0 30 10 L30 25 Z"/></g></svg>';
    const source = vectorSource(svg);
    assert(source.shapes.length === 2,'SVG paths');
    assert(source.shapes[0].points[0][0] === 10,'SVG transform');
    const file = new File([svg], 'woods.svg', {type:'image/svg+xml'});
    const input = document.getElementById('trace-file');
    const files = new DataTransfer();
    files.items.add(file);
    input.files = files.files;
    input.dispatchEvent(new Event('change'));
    for(let i=0;i<100 && document.getElementById('vector-tools').hidden;i++)
      await new Promise(done=>setTimeout(done,50));
    assert(!document.getElementById('vector-tools').hidden,'reference decoding');
    document.getElementById('map-convert').click();
    assert(JSON.parse(readPreference(mapStorage)).items.length===2,'vector import');
    document.getElementById('map-undo').click();
    assert(JSON.parse(readPreference(mapStorage)).items.length===0,'batch undo');
    control('map-redo').click();
    control('map-layers').value='0';
    control('map-layers').dispatchEvent(new Event('change'));
    const beforePoints=JSON.parse(readPreference(mapStorage)).items[0].vertices.length;
    control('map-remove-point').click();
    assert(JSON.parse(readPreference(mapStorage)).items[0].vertices.length===beforePoints-1,'edit imported polygon');
    control('work-name').value='Forest';
    control('map-save-stamp').click();
    control('map-use').click();
    assert(JSON.parse(readPreference(mapStorage)).items.length===3,'place workshop stamp');
    control('work-name').value='Table';
    control('map-save-project').click();
    control('map-new').click();
    control('map-use').click();
    assert(JSON.parse(readPreference(mapStorage)).items.length===3,'open map copy');
    {
      const before=state.roster, previousArmy=armySnapshot();
      state.roster=new Map([['FED_INF_PLT-1',2]]);
      control('work-name').value='Ready table';
      control('map-save-setup').click();
      assert(!control('map-open-setup').hidden,'paired map missing');
      state.roster=before;
      control('map-new').click();
      control('map-open-setup').click();
      await decide('Open map and army',false);
      assert(state.roster===before&&!JSON.parse(readPreference(mapStorage)).items.length,'setup cancel');
      control('map-open-setup').click();
      await decide('Open map and army',true);
      assert(state.roster.get('FED_INF_PLT-1')===2&&JSON.parse(readPreference(mapStorage)).items.length===3,'restore paired map');
      applyArmyRecord(validateArmy(previousArmy));
    }
    const scenarioFile=new DataTransfer();
    scenarioFile.items.add(new File([JSON.stringify(scenarioTable(byPreset.get('hackensack')))],'entry.json'));
    control('map-file').files=scenarioFile.files;
    control('map-file').dispatchEvent(new Event('change'));
    for(let i=0;i<100 && control('deployment-panel').hidden;i++)
      await new Promise(done=>setTimeout(done,25));
    const savedTable=readPreference(mapStorage);
    control('deployment-panel').open=true;
    control('entry-choice').value='2';
    control('entry-y').value='16';
    control('entry-preview').click();
    assert(control('entry-result').textContent.startsWith('Within'),'entry distance');
    assert(decodeURIComponent(control('map-preview').src).includes('#962354'),'entry highlight');
    assert(readPreference(mapStorage)===savedTable,'entry guide changed project');
    control('deployment-panel').open=false;
    for(let i=0;i<40&&control('entry-preview').checked;i++) await new Promise(done=>setTimeout(done,25));
    assert(!control('entry-preview').checked,'entry guide remained active');
    const measuredTable=scenarioTable(byPreset.get('tabchak'));
    deploymentPanel(measuredTable);
    referenceControls(measuredTable,true);
    assert(!control('entry-reference').hidden&&control('entry-end').hidden,'deployment point fields');
    control('entry-from').value='20';
    assert(checkEntry(measuredTable,0,20,44,readReference()).startsWith('Inside'),'exclusion radius');
    referenceControls(measuredTable,true);
    assert(control('entry-from').value==='','stale deployment reference');
    control('map-new').click();
    control('map-trace').click();
    assert(control('map-measure').disabled&&control('map-undo').disabled&&
      !control('map-cancel').hidden&&control('map-mode').textContent.includes('Trace'),'draft controls');
    control('trace-coordinates').open=true;
    const traceAt=(x,y)=>{
      control('vertex-x').value=x;
      control('vertex-y').value=y;
      control('map-add-point').click();
    };
    traceAt('',3);
    assert(control('trace-progress').textContent.includes('within'),'empty trace coordinate');
    traceAt(2.125,3);
    traceAt(2.125,3);
    assert(control('trace-progress').textContent.includes('matches'),'duplicate trace');
    traceAt(6.125,3);
    traceAt(6.125,7);
    assert(control('trace-progress').textContent.includes('Area 8 '),'trace area');
    const tableUnits=control('map-controls').querySelector('select');
    tableUnits.value='mm';tableUnits.dispatchEvent(new Event('change'));
    assert(control('trace-progress').textContent.includes('5161.28 mm'),'metric area');
    tableUnits.value='in';tableUnits.dispatchEvent(new Event('change'));
    control('map-back').click();
    assert(control('map-finish').disabled,'short polygon');
    traceAt(6.125,7);
    control('map-finish').click();
    const drawn=JSON.parse(readPreference(mapStorage)).items[0];
    assert(!control('map-measure').disabled&&control('map-cancel').hidden,'restore map tools');
    assert(drawn.x===4.125&&drawn.vertices.length===3&&control('trace-entry').hidden,'exact trace');
    const readTerrain=()=>JSON.parse(readPreference(mapStorage));
    const delta=readTerrain().snap||.125;
    assert(!control('map-position').hidden,'selected terrain shortcuts');
    control('map-measure').click();
    assert(control('map-position').hidden,'no moves in ruler mode');
    control('map-measure').click();
    control('map-east').click();
    assert(readTerrain().items[0].x===drawn.x+delta,'relative nudge');
    tableUnits.value='mm';tableUnits.dispatchEvent(new Event('change'));
    assert(control('map-location').textContent.includes('mm'),'metric position');
    control('map-west').click();
    assert(JSON.stringify(readTerrain().items[0])===JSON.stringify(drawn),'exact reverse move');
    control('map-undo').click();
    assert(readTerrain().items[0].x===drawn.x+delta&&control('map-position').hidden,'undo nudge');
    control('map-undo').click();
    control('map-undo').click();
    control('maps').hidden=true;
    showView();
    if(location.protocol==='http:') {
      const waitFor=async(test,seconds,label)=>{
        for(let n=0;n<seconds*10;n++) {
          if(test()) return;
          await new Promise(done=>setTimeout(done,100));
        }
        throw Error(label+' '+control('pack-status').textContent);
      };
      await waitFor(()=>!control('pack-save').hidden&&navigator.serviceWorker.controller,30,'worker registration');
      control('pack-save').click();
      assert(!control('pack-progress').hidden&&!control('pack-stop').hidden,'download progress');
      control('pack-stop').click();
      await waitFor(()=>!control('pack-save').disabled,10,'pause offline save');
      assert(control('pack-stop').hidden&&control('pack-save').textContent==='Resume download','pause feedback');
      const paths=JSON.parse(control('pack-files').textContent);
      const cache=await caches.open('firelock-pack:'+new URL('./',location.href).href);
      await cache.put(paths[0],new Response('partial'));
      control('pack-save').click();
      await waitFor(()=>!control('pack-save').disabled,180,'offline save');
      assert((await fileDigest(await (await cache.match(paths[0])).arrayBuffer())).startsWith(paths[0].slice(7,31)),'resume verified incomplete cache');
      assert(control('pack-progress').hidden,'download completion');
      assert(control('pack-badge').textContent==='Offline ready',control('pack-status').textContent);
      assert((await cache.keys()).length>=paths.length+4,'incomplete cache');
      // A stale entry can exist even though the file count is correct.
      // Exercise the real worker, then prove the repaired decoder works offline.
      const damaged=paths.find(path=>path.endsWith('.wasm'));
      await cache.put(damaged,new Response('damaged'));
      control('pack-save').click();
      assert(control('pack-badge').textContent!=='Offline ready','premature repair status');
      await waitFor(()=>!control('pack-save').disabled,180,'offline repair');
      assert(control('pack-badge').textContent==='Offline ready',control('pack-status').textContent);
      const repaired=await cache.match(damaged);
      assert((await fileDigest(await repaired.arrayBuffer())).startsWith(damaged.slice(7,31)),'repair decoder bytes');
      await fetch('/disconnect-test');
      const picture=await fetch(paths.find(path=>path.endsWith('.jpg')),{cache:'no-store'});
      assert(picture.ok&&picture.status===200,'cached artwork');
      const frame=document.createElement('iframe');
      // The parent is now the full-height Army workspace. Keep this test
      // viewport on screen so Chromium delivers ResizeObserver callbacks.
      frame.style.cssText='position:fixed;top:0;left:0;border:0;z-index:100';
      const loaded=new Promise(resolve=>frame.onload=resolve);
      frame.src='./index.html#settings';
      document.body.append(frame);
      await loaded;
      assert(frame.contentDocument.getElementById('pack-build')?.content===control('pack-build').content,
        'offline navigation '+frame.contentDocument.URL+' '+frame.contentDocument.title+' '+frame.contentDocument.body.innerText.slice(0,80));
      await waitFor(()=>frame.contentDocument.getElementById('pack-badge')?.textContent==='Offline ready',20,'offline startup');
      // The real cached page runs at phone, tablet and desktop widths. Report
      // the element extending furthest right rather than hiding overflow.
      const view=frame.contentWindow, doc=frame.contentDocument;
      const firstLoad=view.loadMapRenderer();
      assert(firstLoad===view.loadMapRenderer(),'duplicate renderer startup');
      assert((await firstLoad).getDocument,'cached PDF reader');
      for(const name of ['jbig2.wasm','openjpeg.wasm'])
        assert((await view.rendererBytes(name)).length>10000,'cached decoder '+name);
      const byId=id=>doc.getElementById(id);
      const go=route=>{view.location.hash='#'+route;view.showView();};
      // Exercise the dormant editor separately from public routes.
      function showMapFixture() {
        doc.querySelector('main:not([hidden])').hidden=true;
        byId('maps').hidden=false;
        byId('maps').setAttribute('aria-label','Maps');
      }
      const failures=[];
      const brand=doc.querySelector('.routes .brand');
      assert(brand.offsetHeight>0&&!doc.querySelector('.title-slot'),'inline permanent brand');
      assert(byId('settings').contains(byId('version')),'rules edition in settings');
      go('builder');
      const layout=doc.querySelector('#builder .workspace');
      const searchField=byId('search');
      byId('pane-units').click();
      const oldQuery=searchField.value;
      searchField.value='rotation';
      searchField.focus();
      const columns=()=>view.getComputedStyle(layout).gridTemplateColumns.split(' ').map(parseFloat);
      for(const [w,h,scale,count] of [[375,667,100,1],[1024,768,100,2],[768,1024,130,1],[3440,1440,100,3]]) {
        frame.style.width=w+'px';
        frame.style.height=h+'px';
        doc.documentElement.style.fontSize=scale+'%';
        await waitFor(()=>columns().length===count,3,'army columns '+w+' '+scale);
        assert(doc.activeElement===searchField && searchField.value==='rotation','rotation focus and query '+w);
      }
      assert(Math.abs(byId('builder').offsetWidth-doc.documentElement.clientWidth)<=1,'ultrawide workspace fills viewport');
      byId('pane-units').click();
      const trigger=byId('catalog').querySelector('.record-link');
      const firstRow=trigger.closest('.unit-card');
      const identity=firstRow.querySelector('.unit-identity');
      const quantity=firstRow.querySelector('.quantity');
      assert(!byId('force-options').open && byId('breakdown').offsetHeight,'compact force setup');
      assert(identity.getBoundingClientRect().right<=quantity.getBoundingClientRect().left,'wide row controls');
      assert(firstRow.querySelector('.thumbnail').offsetWidth>=56,'catalogue artwork size');
      const detailBox=firstRow.querySelector('.unit-details');
      assert(!byId('unit-record').hidden&&byId('record-body').querySelector('h2')&&trigger.getAttribute('aria-pressed')==='true','initial inspector');
      const detailRect=detailBox.getBoundingClientRect(),qtyRect=quantity.getBoundingClientRect();
      assert(detailRect.left>=qtyRect.right-1||detailRect.top>=qtyRect.bottom-1||detailRect.right<=qtyRect.left+1,'catalogue details clearance');
      detailBox.open=true;
      assert(detailBox.getBoundingClientRect().top>=identity.getBoundingClientRect().bottom,'expanded details below row');
      detailBox.open=false;
      trigger.click();
      assert(!byId('unit-record').hidden && byId('record-body').textContent,'mounted record');
      byId('record-quantity').querySelector('.stepper:last-child').click();
      const [left,centre,right]=columns();
      assert(left>=352 && right>=336 && centre>Math.max(left,right),'record pane proportions');
      for(const [width,height,scale,tracks] of [
        [320,568,100,1],[320,568,200,1],[375,667,130,1],[667,375,100,1],
        [768,1024,130,1],[1024,768,100,2],[1366,768,130,2],[1920,1080,100,3],[3440,1440,100,3]
      ]) {
        doc.documentElement.style.fontSize=scale+'%';
        frame.style.width=width+'px';
        frame.style.height=height+'px';
        await waitFor(()=>columns().length===tracks,3,'record columns '+width+' at '+scale);
        const record=byId('unit-record');
        const illustration=record.querySelector('.record-art img');
        const title=record.querySelector('.record-title');
        if(illustration) {
          const artBox=illustration.getBoundingClientRect(), nameBox=title.getBoundingClientRect();
          assert(artBox.bottom<=nameBox.top+1 || artBox.right<=nameBox.left+1,'record image clearance '+width);
          if(width===667 && height===375) assert(artBox.right<=nameBox.left+1,'landscape art beside name');
        }
        assert(record.offsetWidth && record.scrollWidth<=record.clientWidth+2,'record overflow '+width+' at '+scale);
        const current=record.querySelector('.record-current'), next=record.querySelector('.record-next');
        assert(next.getBoundingClientRect().top>=current.getBoundingClientRect().bottom,'separate cost lines '+width);
        assert(record.querySelector('.record-actions').offsetHeight<height/2 ||
          view.getComputedStyle(record.querySelector('.record-actions')).position==='static','record reading space '+width+' at '+scale);
        assert(Boolean(byId('unit-browser').offsetWidth)===(tracks>=2),'catalog visibility '+width);
        assert(Boolean(byId('sheet-panel').offsetWidth)===(tracks===3),'roster visibility '+width);
        if(tracks<3) byId('pane-force').click();
        const roster=byId('roster-items');
        const line=roster.querySelector('.roster-row');
        const step=line.querySelector('.quantity').getBoundingClientRect();
        const price=line.querySelector('.roster-subtotal').getBoundingClientRect();
        assert(roster.offsetWidth && roster.scrollWidth<=roster.clientWidth+2 && step.width>0,'roster fits '+width+' at '+scale);
        assert(price.bottom<=step.top+1 || price.right<=step.left+1,'price clearance '+width+' at '+scale);
        if(width===320 && scale===100) {
          const tabs=byId('army-panes');
          await waitFor(()=>parseFloat(view.getComputedStyle(byId('unit-browser')).scrollMarginTop)>=
            doc.querySelector('.routes').offsetHeight+tabs.offsetHeight,5,'phone tabs measured');
          byId('pane-units').click();
          const first=trigger.getBoundingClientRect();
          const searchTop=searchField.getBoundingClientRect().top;
          assert(searchTop>=tabs.getBoundingClientRect().bottom-1 && first.bottom<=view.innerHeight &&
            first.top>searchTop,'phone first unit visible '+JSON.stringify([searchTop,tabs.getBoundingClientRect().bottom,first.top,first.bottom,view.innerHeight,byId('unit-browser').scrollTop]));
          const start=first.top;
          byId('filter-toggle').click();
          assert(trigger.getBoundingClientRect().top>start && byId('faction-picker').offsetHeight,'phone filters expand');
          byId('filter-done').click();
          assert(trigger.getBoundingClientRect().bottom<=view.innerHeight,'phone return to matches');
        }
        if(tracks<3) byId('pane-record').click();
      }
      byId('record-quantity').querySelector('.stepper').click();
      byId('record-back').click();
      assert(doc.activeElement===trigger,'record return focus');
      searchField.value=oldQuery;
      searchField.blur();
      // Check rendered names and target sizes, including dynamic fields. A
      // select's options are not a label. Strip form contents from wrappers.
      function hasControlName(node) {
        if(node.getAttribute('aria-label')?.trim()) return true;
        if(node.getAttribute('aria-labelledby')?.split(/\\s+/).some(id=>byId(id)?.textContent.trim())) return true;
        if(node.matches('button,summary,a')) return Boolean(node.textContent.trim());
        return [...(node.labels||[])].some(label=>{
          const copy=label.cloneNode(true);
          copy.querySelectorAll('input,select,textarea').forEach(field=>field.remove());
          return Boolean(copy.textContent.trim());
        });
      }
      function auditControls(route,width,scale) {
        const workspace=doc.querySelector('main:not([hidden])');
        assert(workspace?.getAttribute('aria-label'),'workspace name '+route);
        for(const node of workspace.querySelectorAll('button,summary,select,textarea,input,a[href]')) {
          const rect=node.getBoundingClientRect();
          if(!rect.width||!rect.height) continue;
          const key=route+' '+(node.id||node.className||node.tagName);
          if(!hasControlName(node)) failures.push('missing label '+key);
          if(node.matches('button.button,button.stepper')&&rect.height<43.9)
            failures.push('short button '+key+' '+width+' '+scale);
          for(const id of (node.getAttribute('aria-controls')||'').split(/\\s+/))
            if(id&&!byId(id)) failures.push('missing target '+key+' '+id);
        }
      }
      go('assistant');
      assert(byId('play-controls').open && byId('new-table').offsetWidth && byId('restore-table').offsetWidth,'Play entry actions');
      assert(byId('restore-table').disabled && !byId('checkpoint-empty').hidden,'no checkpoint available');
      assert(!byId('checkpoint').offsetWidth && !byId('session').offsetHeight,'no empty table controls');
      byId('empty-table').click();
      assert(!byId('play-controls').open && byId('session').offsetHeight,'active game takes priority');
      assert(!byId('decision').open,'unexpected saved game before offline checks');
      byId('game-night').click();
      byId('teach-game').click();
      assert(byId('session').querySelector('.night-team'),'offline scoreboard');
      for(const [width,height,scale] of [[320,568,100],[375,667,100],[390,844,100],[768,1024,130],[768,1024,200],[1024,768,150],[1024,768,100],[1440,900,100],[3440,1440,100]]) {
        frame.style.width=width+'px';
        frame.style.height=height+'px';
        doc.documentElement.style.fontSize=scale+'%';
        for(const route of ['home','builder','print','tokens','scenarios','reference','assistant','settings']) {
          go(route==='tokens'?'builder':route);
          if(route==='tokens') byId('build-tokens').click();
          const root=doc.documentElement;
          auditControls(route,width,scale);
          if(route==='builder') {
            const bar=doc.querySelector('.routes');
            await waitFor(()=>Math.abs(parseFloat(view.getComputedStyle(doc.documentElement).getPropertyValue('--nav-height'))-bar.offsetHeight)<=1,10,'navigation measured');
            if(byId('army-menu').offsetHeight && byId('army-menu').getAttribute('aria-expanded')==='false') byId('army-menu').click();
            const pane=byId('unit-browser'),armyBox=byId('army-workspace').getBoundingClientRect();
            assert(view.getComputedStyle(pane).overscrollBehaviorY==='contain'&&view.getComputedStyle(byId('roster-items')).overscrollBehaviorY==='contain','local scroll '+width);
            assert(armyBox.height>0&&armyBox.bottom<=height+2,'bounded Army workspace '+width+' '+scale+' '+armyBox.bottom+' '+JSON.stringify([...doc.querySelectorAll('body > :not([hidden]),#builder > :not([hidden])')].filter(n=>n.offsetHeight).map(n=>[n.id||n.className,n.offsetHeight,n.offsetTop])));
            assert(!byId('jump').offsetHeight,'single Sheets action');
            for(const id of ['force-options','advice','library-panel']) {
              const tool=byId(id);
              if(tool.hidden) continue;
              tool.open=true;
              const panel=tool.querySelector('.army-flyout');
              await waitFor(()=>panel.getBoundingClientRect().bottom<=height+1,3,'visible tool '+id+' '+width);
              assert(panel.clientHeight>0&&panel.scrollWidth<=panel.clientWidth+2,'tool fits '+id+' '+width);
              assert(byId('army-workspace').getBoundingClientRect().top===armyBox.top,'stable open tool '+id);
              tool.open=false;
            }
            const field=byId('catalog').querySelector('.quantity-input');
            assert(byId('content-picker').offsetHeight>0,'content picker beneath search '+width);
            await waitFor(()=>parseFloat(view.getComputedStyle(field).scrollMarginTop)>=bar.offsetHeight,20,'catalog focus clearance '+width);
            const probe=doc.createElement('canvas').getContext('2d');
            const style=view.getComputedStyle(field);
            probe.font=style.fontSize+' '+style.fontFamily;
            assert(field.clientWidth>=probe.measureText('999').width+2,'three digit quantity '+width+' '+scale);
          }
          if(route==='print') {
            for(const [key,id] of [['roster','builder-roster'],['setup','print-setup'],['preview','print-canvas']]) {
              byId('print-'+key+'-tab').click();
              const box=byId(id), rect=box.getBoundingClientRect();
              assert(rect.height>0 && rect.bottom<=height+2 && box.scrollWidth<=box.clientWidth+2,
                'print pane '+key+' '+[width,scale,rect.height,rect.bottom,box.scrollWidth,box.clientWidth]);
              assert(byId('export-pdf').offsetHeight && byId('quick-review').offsetHeight,'print actions '+width);
            }
            const proof=byId('paper-preview').getBoundingClientRect();
            const frameBox=byId('preview-area').getBoundingClientRect();
            assert(proof.width>0 && proof.height>0 && proof.width<=frameBox.width+1 &&
              proof.height<=frameBox.height+1,'paper fits '+[width,scale,proof.width,proof.height,frameBox.width,frameBox.height]);
            byId('quick-review').click();
            assert(byId('print-setup').offsetHeight && byId('print-checks').open,'open checks from preview');
            byId('print-checks').open=false;
          }
          if(route==='tokens') {
            byId('token-view-catalog').click();
            assert(!byId('army-workspace').offsetHeight,'unused workspace collapsed');
            const search=byId('token-query');
            assert(search.offsetWidth && byId('token-catalog').offsetHeight,'token catalogue '+width);
            search.value='no-matches-zzzz';
            search.dispatchEvent(new Event('input'));
            assert(byId('token-catalog').textContent.includes('No matching'),'token search');
            search.value='';
            search.dispatchEvent(new Event('input'));
            byId('token-view-setup').click();
            assert(byId('token-stock').offsetWidth && byId('export-tokens').offsetWidth,'token setup '+width);
            byId('token-view-catalog').click();
          }
          if(route==='assistant') {
            assert(!byId('play-controls').offsetWidth && !byId('play-library').offsetWidth,'Game Night hides saves');
            byId('game-night').click();
            for(const id of ['play-controls','play-library']) {
              const panel=byId(id);
              panel.open=true;
              assert(panel.offsetWidth && panel.scrollWidth<=panel.clientWidth+2,'Play overflow '+id+' '+width);
              panel.open=false;
            }
            byId('game-night').click();
          }
          if(route==='settings') {
            assert(!byId('pack-panel').offsetWidth && byId('backup-export').offsetWidth,'backup without cache UI');
            for(const id of ['theme','scale']) {
              const choices=byId(id+'-choices'),field=byId(id);
              const buttons=Array.from(choices.querySelectorAll('button'));
              const selected=buttons.filter(button=>button.getAttribute('aria-pressed')==='true');
              assert(selected.length===1&&selected[0].value===field.value,'active appearance choice '+id);
              for(const button of buttons) {
                const box=button.getBoundingClientRect();
                assert(box.height>=44&&box.left>=0&&box.right<=width+2,'appearance choice fit '+width+' '+id);
              }
              if(width===375) {
                const prior=field.value;
                for(const button of buttons) {
                  button.click();
                  assert(field.value===button.value&&button.getAttribute('aria-pressed')==='true','apply '+id);
                  assert(id==='theme'?doc.documentElement.dataset.theme===button.value:doc.documentElement.style.fontSize===button.value+'%','live appearance '+id);
                }
                selected[0].click();
                assert(field.value===prior,'restore '+id);
              }
            }
            doc.documentElement.style.fontSize=scale+'%';
          }
          if(route==='reference') {
            for(const key of ['manual','profiles','volley','chart']) {
              byId('ref-'+key).click();
              assert(byId(key).offsetWidth && byId('ref-'+key).getAttribute('aria-pressed')==='true','reference selector '+key);
              auditControls(route,width,scale);
            }
            const chartBox=byId('chart-window'),zoom=byId('chart-zoom');
            await byId('kill-image').decode();
            zoom.click();
            const windowBox=chartBox.getBoundingClientRect(),grade=byId('chart-cursor').getBoundingClientRect();
            const x=grade.left+grade.width/2,y=grade.top+grade.height/2;
            assert(windowBox.left>=0&&windowBox.right<=width+2&&x>=windowBox.left&&x<=windowBox.right&&y>=windowBox.top&&y<=windowBox.bottom,'zoom viewport '+width);
            byId('kill-image').dispatchEvent(new view.MouseEvent('click',{clientX:x,clientY:y}));
            assert(byId('attack-strength').value===byId('chart-strength').value&&byId('attack-toughness').value===byId('chart-toughness').value,'zoom pointer grades '+width);
            zoom.click();
            byId('chart-apply').click();
            assert(byId('volley').offsetWidth && !byId('chart').offsetWidth,'chart to volley');
            byId('ref-manual').click();
            const query=byId('lookup'),reset=byId('rule-reset');
            query.value='zzzz-no-such-rule';
            query.dispatchEvent(new view.Event('input'));
            assert(!reset.hidden&&!byId('results').childElementCount,'empty manual '+width);
            reset.click();
            assert(reset.hidden&&query.value===''&&doc.activeElement===query&&
              byId('results').childElementCount,'manual search recovery '+width);
          }
          if(route==='scenarios') {
            const preset=byId('preset'),side=byId('preset-side');
            const original=[preset.value,side.value];
            preset.selectedIndex=1;
            preset.dispatchEvent(new view.Event('change'));
            for(const value of ['both','blue','gray']) {
              side.value=value;
              side.dispatchEvent(new view.Event('change'));
              assert(byId('scenario-actions').offsetHeight && byId('force-choice').offsetHeight,'scenario actions visible');
              const summary=byId('preset-details');
              const title=summary.querySelector('.scenario-title').textContent;
              const option=preset.selectedOptions[0].textContent;
              assert(title&&(option===title||option.endsWith(' · '+title)),'full scenario title');
              assert(summary.querySelectorAll('.scenario-force').length===(value==='both'?2:1),'scenario sides');
              const brief=byId('mission-summary');
              assert(brief.querySelectorAll('.briefing-force').length===(value==='both'?2:1)&&brief.querySelector('.briefing-roster li'),'force rosters');
              assert(brief.scrollWidth<=brief.clientWidth+2,'briefing fits '+width);
              const picker=byId('preset-search-options');
              if(picker&&!picker.hidden) assert(picker.textContent===option&&!preset.offsetHeight,'scenario picker value');
            }
            [preset.value,side.value]=original;
            preset.dispatchEvent(new view.Event('change'));
          }
          if(route==='home') {
            const homeArt=byId('home-art');
            await homeArt.decode();
            assert(homeArt.naturalWidth>=480&&['fixed','absolute'].includes(view.getComputedStyle(homeArt).position),'home artwork');
            const library=byId('home-library');
            const saved=byId('recent-armies').childElementCount;
            assert(library.hidden===(saved===0)&&Number(byId('home-count').textContent)===saved,'saved army count');
            for(const action of byId('home').querySelectorAll('#home .desk a.button')) {
              const box=action.getBoundingClientRect();
              assert(box.height>=44&&box.left>=0&&box.right<=width+2,'Home action fit '+width+' '+action.textContent);
            }
            const guide=byId('first-game');
            guide.open=true;
            assert(guide.textContent.includes('Start with this layout')&&guide.scrollWidth<=guide.clientWidth+2,'first game guide '+width);
            for(const link of guide.querySelectorAll('a')) assert(byId(link.hash.slice(1)),'guide destination');
            guide.open=false;
            byId('find-open').click();
            const lookup=byId('quick-find');
            byId('find-kind').value='Units';
            byId('find-kind').dispatchEvent(new view.Event('change'));
            assert(lookup.open&&lookup.scrollWidth<=lookup.clientWidth+2,'lookup overflow '+width);
            byId('find-close').click();
          }
          if(route==='assistant') {
            const primary=byId('session').querySelector('[data-table-action="pass"]');
            assert(primary.getBoundingClientRect().height>=56&&primary.getBoundingClientRect().top<byId('session').querySelector('.night-scores').getBoundingClientRect().top,'night action priority');
            const points=byId('session').querySelectorAll('.night-points button');
            assert(points.length===4&&[...points].every(el=>el.getBoundingClientRect().height>=44),'score targets '+width);
            assert(byId('session').querySelector('.teach-question'),'rotated teaching '+width);
            byId('night-rules').click();
            const tools=byId('table-rules'),body=byId('table-tool-body');
            for(const tool of ['manual','volley','chart']) {
              byId('pick-'+tool).click();
              assert(!byId(tool).hidden&&body.scrollWidth<=body.clientWidth+2,'table tool overflow '+tool+' '+width+' '+scale);
              body.scrollTop=body.scrollHeight;
              const exit=byId('close-table-rules').getBoundingClientRect();
              assert(exit.height>=44&&exit.top>=0&&exit.bottom<=height,'table tool exit '+width);
            }
            byId('close-table-rules').click();
          }
          if(root.scrollWidth>root.clientWidth+2) {
            const offender=[...doc.querySelectorAll('main:not([hidden]) *')].filter(n=>n.getBoundingClientRect().right>root.clientWidth+2)
              .sort((a,b)=>b.getBoundingClientRect().right-a.getBoundingClientRect().right)[0];
            failures.push(width+' '+scale+'% '+route+' '+root.scrollWidth+' '+(offender?.id||offender?.className||offender?.tagName));
          }
          assert(byId('route-picker').value===(route==='tokens'?'print':route),'workspace selection');
          if(width<1024) assert(byId('route-picker').getBoundingClientRect().height>=44,'compact navigation');
        }
      }
      assert(!failures.length,'layout or controls '+[...new Set(failures)].join(', '));
      view.initializeMaps();
      showMapFixture();
      for(const width of [320,768,1440]) {
        frame.style.width=width+'px';
        const root=doc.documentElement, scale=100;
        root.style.fontSize='100%';
        const reference=byId('map-reference');
        reference.open=true;
        const toggle=byId('trace-visible').parentElement;
        const checkToggle=()=>{
          const box=toggle.getBoundingClientRect();
          assert(box.height>=44 && box.left>=0 && box.right<=width+2 &&
            toggle.scrollWidth<=toggle.clientWidth+2,'reference toggle '+width+' '+root.style.fontSize);
        };
        checkToggle();
        if(width===320) {
          root.style.fontSize='200%';
          checkToggle();
          root.style.fontSize=scale+'%';
        }
        assert(byId('trace-page').offsetHeight<=byId('trace-angle').offsetHeight+2,'map field alignment');
        reference.open=false;
        byId('map-files').open=true;
        assert(byId('map-export').offsetHeight>=44,'map export reachable');
        byId('map-files').open=false;
        auditControls('deferred map',width,scale);
      }
      assert(!failures.length,'deferred map controls '+failures.join(', '));
      byId('map-brush').click();
      const preview=byId('map-preview');
      await preview.decode();
      const width=preview.getBoundingClientRect().width;
      const zoom=byId('map-zoom');
      zoom.value='200';
      zoom.dispatchEvent(new view.Event('change'));
      assert(preview.getBoundingClientRect().width>1.9*width&&byId('map-viewport').scrollWidth>width,'zoomed table');
      byId('map-pan').click();
      assert(view.getComputedStyle(preview).pointerEvents==='none','pan protects terrain');
      byId('map-pan').click();
      zoom.value='100';
      zoom.dispatchEvent(new view.Event('change'));
      const bounds=preview.getBoundingClientRect();
      preview.dispatchEvent(new view.PointerEvent('pointerdown',{pointerType:'touch',
        clientX:bounds.left+bounds.width/2,clientY:bounds.top+bounds.height/2,bubbles:true}));
      assert(JSON.parse(readPreference(mapStorage)).items.length===1,'touch stamp');
      byId('map-undo').click();
      byId('maps').hidden=true;

      // Exercise the real offline save path across independent documents.
      // The test server stays disconnected through both subsequent launches.
      frame.style.width='768px';
      frame.style.height='1024px';
      go('assistant');
      const score=page=>[...page.querySelectorAll('#session .night-team strong')]
        .map(node=>node.textContent).join(',');
      assert(score(doc)==='0,0','initial offline score');
      const award=[...doc.querySelectorAll('#session .night-team button')]
        .find(node=>node.textContent==='+1 VP');
      award.click();
      assert(score(doc)==='1,0','portrait score');
      frame.remove();

      async function resumeOffline(width,height,expected) {
        const next=document.createElement('iframe');
        next.style.cssText=frame.style.cssText;
        next.style.width=width+'px';
        next.style.height=height+'px';
        next.src='./index.html#assistant';
        document.body.append(next);
        await waitFor(()=>next.contentDocument?.getElementById('pack-badge')?.textContent==='Offline ready',
          20,'offline resume '+width);
        const page=next.contentDocument;
        const night=page.getElementById('game-night');
        if(night.getAttribute('aria-pressed')!=='true') night.click();
        assert(score(page)===expected,'restored score '+width+' '+score(page));
        return next;
      }
      function historyAction(next,action,expected) {
        const page=next.contentDocument;
        const target=page.querySelector('#session [data-table-action="'+action+'"]');
        assert(target&&!target.disabled,'offline history '+action);
        target.click();
        assert(score(page)===expected,'offline '+action+' '+score(page));
      }
      const landscape=await resumeOffline(1024,768,'1,0');
      // A failed update check and cancelled removal must preserve both the
      // current game and the cached entry point used for the next launch.
      const offline=landscape.contentDocument;
      offline.getElementById('pack-check').click();
      await waitFor(()=>offline.getElementById('pack-status').textContent.includes('Cannot check'),10,'offline update');
      offline.getElementById('pack-remove').click();
      const removal=offline.getElementById('decision');
      assert(removal.open&&offline.getElementById('accept').textContent==='Remove cache','cache confirmation');
      removal.querySelector('[value=no]').click();
      await waitFor(()=>!removal.open,5,'cancel cache removal');
      assert(score(offline)==='1,0'&&offline.getElementById('pack-badge').textContent==='Offline ready','cancel lost game or cache');
      historyAction(landscape,'undo','0,0');
      landscape.remove();
      const phone=await resumeOffline(390,844,'0,0');
      historyAction(phone,'redo','1,0');
      phone.remove();
    }
    result('passed');
  } catch(error) {result('failed '+String(error).slice(0,250));}
})();
</script>
"""


def installed_browsers():
    for family, names in [('Chrome', ('google-chrome', 'chromium', 'chromium-browser')),
                          ('Firefox', ('firefox', 'firefox-esr'))]:
        for name in names:
            path = which(name)
            if not path:
                continue
            try:
                if run([path, '--version'], stdout=DEVNULL, stderr=DEVNULL, timeout=10).returncode == 0:
                    yield family, path
                    break
            except (OSError, TimeoutExpired):
                continue
        else:
            print(f'Skipped {family} checks: no working executable on PATH.')


def check_browser(entry, hosted, family, executable):
    entry = Path(entry)
    token = '/' + secrets.token_hex(16) + '/'
    done = Event()
    responses = []
    disconnected = Event()

    class Handler(SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def do_GET(self):
            if self.path.startswith(token):
                responses.append(unquote(self.path[len(token):]))
                self.send_response(204)
                self.end_headers()
                done.set()
                return
            if self.path == '/disconnect-test':
                disconnected.set()
                self.send_response(204)
                self.end_headers()
                return
            if disconnected.is_set():
                self.send_error(503)
                return
            super().do_GET()

    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(entry.parent))) as server, \
            TemporaryDirectory() as profile:
        origin = f'http://127.0.0.1:{server.server_port}'
        probe = entry.with_name('probe.html')
        probe.write_text(entry.read_text('utf8').replace('</body>', PROBE.replace('RESULT_URL', origin+token) + '</body>'), 'utf8')
        url = origin + '/probe.html' if hosted else probe.as_uri()
        args = (['--headless', '--no-first-run', '--disable-dev-shm-usage', '--user-data-dir='+profile]
                if family == 'Chrome' else ['--headless', '--no-remote', '--profile', profile])
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with Popen([executable, *args, url], stdout=DEVNULL, stderr=DEVNULL) as browser:
                try:
                    if not done.wait(320 if hosted else 120):
                        raise RuntimeError(f'{family} timed out on {entry.name}')
                    if responses[0] != 'passed':
                        raise RuntimeError(f'{family} {entry.name}: {responses[0]}')
                    print('Passed', family, entry.name)
                finally:
                    browser.terminate()
                    try:
                        browser.wait(timeout=5)
                    except TimeoutExpired:
                        browser.kill()
        finally:
            server.shutdown()
