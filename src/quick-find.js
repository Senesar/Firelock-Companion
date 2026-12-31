const foldLookup=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();

// Index only public catalog information. Do not index chosen quantities,
// current forces, private notes, saved armies or custom scenarios.
function findPublicEntries(query,category,expanded,scenario) {
  const terms=foldLookup(query.trim()).split(/\s+/);
  // Browse a single public category without making the player type.
  if(!terms[0]&&!category) return [];
  const results=[];
  function add(kind,title,lines) {
    if(category&&category!==kind) return;
    if(!terms[0]) {
      results.push({kind,title,lines,rank:0});
      return;
    }
    const heading=foldLookup(title);
    const haystack=heading+' '+foldLookup(lines.join(' '));
    if(!terms.every(term=>haystack.includes(term))) return;
    const rank=heading===terms.join(' ')?0:heading.startsWith(terms[0])?1:terms.every(t=>heading.includes(t))?2:3;
    results.push({kind,title,lines,rank});
  }
  for(const [name,[page,body]] of Object.entries(details.rules)) {
    if(expanded||!expansionRule(page)) add('Rules',ruleTitle(name),[body,ruleSource(page)]);
  }
  for(const preset of presets) if(!preset.custom&&missionGuides[preset.id])
    add('Scenarios',preset.title,missionLines(preset));
  if(!category||category==='Units') {
    const seen=new Set();
    for(const tile of catalog) {
      if(tile.blind||tile.antipodes&&!expanded||tile.scenario&&!scenario||seen.has(tile.groupId)) continue;
      seen.add(tile.groupId);
      const p=tile.profile;
      add('Units',(tile.antipodes?'Antipodes · ':'')+tile.name,[tile.faction+' · '+priceLabel(tile),...(p?
        [p.role,p.stats,p.tags.join(' · '),p.lines.join('\n'),p.source]:['No verified profile.'])]);
    }
  }
  return results.sort((a,b)=>a.rank-b.rank||a.title.localeCompare(b.title));
}

function initializeQuickFind() {
  const dialog=control('quick-find'),query=control('find-text'),category=control('find-kind');
  const results=control('find-results'),message=control('find-count');
  let matches=[],shown=0;
  function more(moveFocus=false) {
    const start=shown;
    for(const match of matches.slice(shown,shown+20)) {
      const box=element('details','unit-details');
      const title=match.kind+' · '+match.title;
      const summary=match.kind==='Rules'?ruleHeading(title,match.lines[1]):element('summary','',title);
      if(match.kind==='Units') summary.append(element('small','',match.lines[0]));
      box.append(summary);
      const lines=match.kind==='Units'?match.lines.slice(1):match.kind==='Rules'?match.lines.slice(0,1):match.lines;
      for(const line of lines) box.append(element('p','',line));
      results.append(box);
      shown++;
    }
    control('find-more').hidden=shown>=matches.length;
    const searching=query.value.trim()||category.value;
    control('find-reset').disabled=!searching;
    message.textContent=!searching?'Choose a category to browse or search all categories.':
      matches.length?shown+' of '+matches.length+' results':
      'No matches. Try fewer words or another category. Check the current army and scenario filters.';
    if(moveFocus&&shown>start) results.children[start].querySelector('summary').focus();
  }
  function search() {
    dialog.scrollTop=control('find-body').scrollTop=0;
    matches=findPublicEntries(query.value,category.value,usesAntipodes(),state.showScenario);
    shown=0;
    results.replaceChildren();
    more();
  }
  function open() {
    if(document.querySelector('dialog[open]')) return;
    query.value=category.value='';
    search();
    openWorkspaceDialog(dialog);
    query.focus();
  }
  control('find-open').onclick=open;
  control('find-close').onclick=()=>dialog.close();
  control('find-more').onclick=()=>more(true);
  control('find-reset').onclick=()=>{
    query.value=category.value='';
    search();
    query.focus();
  };
  control('find-refine').onclick=()=>{
    dialog.scrollTop=control('find-body').scrollTop=0;
    query.focus();
    query.select();
  };
  query.oninput=category.onchange=search;
  dialog.addEventListener('close',()=>{
    if(dialog.open) return;
    matches=[];results.replaceChildren();query.value=category.value='';
  });
  window.addEventListener('keydown',event=>{
    if(!event.target.closest||event.key!=='/'||event.ctrlKey||event.metaKey||event.altKey||event.isComposing||
      event.target.isContentEditable||event.target.closest('input,select,textarea,dialog')) return;
    event.preventDefault();
    open();
  });
  control('skip-workspace').onclick=focusWorkspace;
}
