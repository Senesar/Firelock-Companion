// Read only the active select. Never send private labels to global lookup.
function initializeChoiceSearch() {
  if(typeof MutationObserver==='undefined') return;
  const dialog=control('choice-search'), query=control('choice-query');
  const results=control('choice-results'), groups=control('choice-groups');
  const more=control('choice-more'), status=control('choice-count');
  const batch=30;
  let current=null, rows=[], matches=[], active=-1, group='', limit=batch;

  function readOptions(select) {
    return Array.from(select.options).filter(option=>!option.matches(':disabled,[hidden],optgroup[hidden] option')).map(option=>{
      let label=option.label;
      const scenario=select.id==='preset' && byPreset.get(option.value);
      if(scenario) {
        // Search public metadata only. Private orders stay out of the picker.
        const size=scenario.custom?'Custom':missionGuides[scenario.id]?.[0];
        const rounds=scenario.custom?.rounds||battleLimits[scenario.id];
        const summary=[size,rounds && rounds+' rounds'].filter(Boolean).join(' · ');
        const terrain=scenario.custom?'':missionGuides[scenario.id]?.[2]||'';
        const key=[label,summary,size?.replace(' × ','x'),terrain,scenario.blue.name,scenario.gray.name].join(' ').toLocaleLowerCase();
        return {option,label:label+' · '+summary,section:size,key};
      }
      let section=option.closest('optgroup')?.label || '';
      if(!section && select.id==='saved-armies' && label.includes(' / ')) section=label.split(' / ')[0];
      if(!section && select.id==='reprint' && label.includes(' · ')) section=label.split(' · ')[0];
      return {option,label,section,key:(section+' '+label).toLocaleLowerCase()};
    });
  }

  function highlight(index) {
    results.children[active]?.setAttribute('aria-selected','false');
    active=index;
    const item=results.children[index];
    if(!item) return query.removeAttribute('aria-activedescendant');
    item.setAttribute('aria-selected','true');
    query.setAttribute('aria-activedescendant',item.id);
    item.scrollIntoView({block:'nearest'});
  }

  function appendBatch() {
    for(let i=results.childElementCount;i<Math.min(limit,matches.length);i++) {
      const row=matches[i];
      const item=element('div','choice-option',row.label);
      item.id='choice-row-'+i;
      item.setAttribute('role','option');
      item.setAttribute('aria-selected','false');
      item.setAttribute('aria-posinset',i+1);
      item.setAttribute('aria-setsize',matches.length);
      if(row.option.selected) item.setAttribute('aria-current','true');
      item.onclick=()=>commit(i);
      results.append(item);
    }
    more.hidden=results.childElementCount>=matches.length;
    status.textContent=matches.length?results.childElementCount+' of '+matches.length+' choices':'No matches. Clear the search or try another term.';
  }

  function filter() {
    const text=query.value.trim().toLocaleLowerCase();
    const position=current?.id==='reprint'&&text.match(/^(\d+)\s*\/\s*(\d+)$/);
    const terms=text.split(/\s+/);
    const found=rows.filter(row=>position?
      row.label.split(' · ')[1]===Number(position[1])+'/'+Number(position[2]):
      terms.every(term=>row.key.includes(term)));
    const counts=new Map();
    for(const row of found) if(row.section) counts.set(row.section,(counts.get(row.section)||0)+1);
    if(!counts.has(group)) group='';
    groups.replaceChildren();
    for(const [name,count] of counts) {
      const button=element('button','button',name+' ('+count+')');
      button.type='button';
      button.setAttribute('aria-controls',results.id);
      button.setAttribute('aria-expanded',String(name===group));
      button.onclick=()=>{
        group=group===name?'':name;
        filter();
        query.focus();
      };
      groups.append(button);
    }
    matches=group?found.filter(row=>row.section===group):found;
    results.replaceChildren();
    results.scrollTop=0;
    limit=batch;
    appendBatch();
    highlight(-1);
  }

  function commit(index) {
    const row=matches[index], select=current;
    if(!row || !select || select.disabled || !select.contains(row.option) || row.option.matches(':disabled')) return;
    const changed=!row.option.selected;
    select.selectedIndex=row.option.index;
    dialog.close();
    if(changed) {
      select.dispatchEvent(new Event('input',{bubbles:true}));
      select.dispatchEvent(new Event('change',{bubbles:true}));
    }
  }

  query.oninput=filter;
  query.onkeydown=event=>{
    if(event.isComposing) return;
    if(event.key==='Escape') {
      event.preventDefault();
      dialog.close();
      return;
    }
    if(!matches.length) return;
    if(event.key==='Enter') {
      event.preventDefault();
      commit(Math.max(0,active));
    } else if(event.key==='ArrowDown'||event.key==='ArrowUp') {
      event.preventDefault();
      const index=event.key==='ArrowDown'?Math.min(active+1,matches.length-1):Math.max(0,active-1);
      if(index>=limit) { limit+=batch; appendBatch(); }
      highlight(index);
    }
  };
  more.onclick=()=>{
    const next=results.childElementCount;
    limit+=batch;
    appendBatch();
    query.focus({preventScroll:true});
    highlight(next);
  };
  control('choice-clear').onclick=()=>{query.value=group='';filter();query.focus();};
  control('choice-cancel').onclick=()=>dialog.close();
  function reset() {
    current=null;
    rows=matches=[];
    query.value=group=status.textContent=control('choice-heading').textContent='';
    results.replaceChildren();
    groups.replaceChildren();
    highlight(-1);
  }
  dialog.addEventListener('close',()=>{if(!dialog.open) reset();});
  window.addEventListener('hashchange',()=>{if(dialog.open) dialog.close();});

  for(const id of ['preset','category','saved-armies','revisions','printer','reprint',
    'token-stock','token-faction','ready-label-stock','ready-label-page','work-list','map-layers','boundary-point','entry-choice']) {
    const select=control(id);
    if(select.closest('#maps')) continue;
    const label=select.labels[0];
    const field=select.closest('label')||select;
    const trigger=element('button','button choice-open','Search');
    trigger.type='button';
    trigger.id=id+'-search-options';
    trigger.setAttribute('aria-haspopup','dialog');
    trigger.setAttribute('aria-controls',dialog.id);
    const name=label?.firstChild?.textContent.trim()||select.getAttribute('aria-label')||id;
    trigger.setAttribute('aria-label','Search '+name);
    trigger.onclick=()=>{
      // A touch click does not focus buttons in every browser.
      trigger.focus({preventScroll:true});
      current=select;
      rows=readOptions(select);
      group=query.value='';
      control('choice-heading').textContent='Search '+name;
      if(id==='preset') control('choice-heading').textContent='Find a scenario by title, table size, force or terrain';
      filter();
      openWorkspaceDialog(dialog);
      query.focus();
    };
    const integrated=['category','preset'].includes(id);
    if(integrated) {
      trigger.classList.add('catalog-choice');
      select.after(trigger);
      select.addEventListener('change',()=>updateCatalogChoice(select));
    }
    function sync() {
      if(current===select && dialog.open) dialog.close();
      trigger.hidden=select.options.length<8 || select.hidden || field.hidden;
      trigger.disabled=select.disabled;
      if(integrated) {
        select.classList.toggle('choice-replaced',!trigger.hidden);
        label.htmlFor=trigger.hidden?id:trigger.id;
        updateCatalogChoice(select);
        return;
      }
      if(!trigger.hidden && !trigger.isConnected) {
        const wrap=element('div','choice-field');
        field.before(wrap);
        wrap.append(field,trigger);
      }
    }
    new MutationObserver(sync).observe(select,{childList:true,subtree:true,characterData:true,
      attributes:true,attributeFilter:['disabled','hidden','label','value']});
    if(field!==select) new MutationObserver(sync).observe(field,{attributes:true,attributeFilter:['hidden']});
    sync();
  }
}
