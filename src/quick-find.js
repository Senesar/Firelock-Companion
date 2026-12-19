const foldLookup=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();

// Index only public catalog information. Do not index chosen quantities,
// current forces, private notes, saved armies or custom scenarios.
function findPublicEntries(query,category,expanded,scenario) {
  const terms=foldLookup(query.trim()).split(/\s+/);
  if(!terms[0]) return [];
  const results=[];
  function add(kind,title,lines) {
    if(category&&category!==kind) return;
    const heading=foldLookup(title);
    const haystack=heading+' '+foldLookup(lines.join(' '));
    if(!terms.every(term=>haystack.includes(term))) return;
    const rank=heading===terms.join(' ')?0:heading.startsWith(terms[0])?1:terms.every(t=>heading.includes(t))?2:3;
    results.push({kind,title,lines,rank});
  }
  for(const [name,[page,body]] of Object.entries(details.rules)) add('Rules',name,[body,ruleSource(page)]);
  for(const preset of presets) if(!preset.custom&&missionGuides[preset.id])
    add('Scenarios',preset.title,missionLines(preset));
  if(!category||category==='Units') {
    const seen=new Set();
    for(const tile of catalog) {
      if(tile.blind||tile.antipodes&&!expanded||tile.scenario&&!scenario||seen.has(tile.groupId)) continue;
      seen.add(tile.groupId);
      const p=tile.profile;
      add('Units',tile.name,[tile.faction+' · '+priceLabel(tile),...(p?
        [p.role,p.stats,p.tags.join(' · '),p.lines.join('\n'),p.source]:['No verified profile.'])]);
    }
  }
  return results.sort((a,b)=>a.rank-b.rank||a.title.localeCompare(b.title));
}

function initializeQuickFind() {
  const dialog=control('quick-find'),query=control('find-text'),category=control('find-kind');
  const results=control('find-results'),message=control('find-count');
  let matches=[],shown=0;
  function more() {
    for(const match of matches.slice(shown,shown+20)) {
      const box=element('details','unit-details');
      box.append(element('summary','',match.kind+' · '+match.title));
      for(const line of match.lines) box.append(element('p','',line));
      results.append(box);
      shown++;
    }
    control('find-more').hidden=shown>=matches.length;
    message.textContent=query.value.trim()?shown+' of '+matches.length+' results':'Uses the current Antipodes and scenario unit filters.';
  }
  function search() {
    matches=findPublicEntries(query.value,category.value,state.expanded,state.showScenario);
    shown=0;
    results.replaceChildren();
    more();
  }
  function open() {
    if(document.querySelector('dialog[open]')) return;
    query.value=category.value='';
    search();
    dialog.showModal();
    query.focus();
  }
  control('find-open').onclick=open;
  control('find-close').onclick=()=>dialog.close();
  control('find-more').onclick=more;
  query.oninput=category.onchange=search;
  dialog.addEventListener('close',()=>{
    matches=[];results.replaceChildren();query.value='';
  });
  window.addEventListener('keydown',event=>{
    if(!event.target.closest||event.key!=='/'||event.ctrlKey||event.metaKey||event.altKey||event.isComposing||
      event.target.isContentEditable||event.target.closest('input,select,textarea,dialog')) return;
    event.preventDefault();
    open();
  });
  control('skip-workspace').onclick=()=>{
    const view=control('route-picker').value;
    const root=control(view==='print'?'builder':view);
    root.tabIndex=-1;
    root.focus();
  };
}
