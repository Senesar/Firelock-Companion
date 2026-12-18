// Merge collinear segments. A shared edge should only receive one blade pass.
function cutTemplate(page, markers, options) {
  const segments = new Map(), circles = [];
  function edge(axis, fixed, from, to) {
    const key = axis + fixed.toFixed(4);
    if (!segments.has(key)) segments.set(key,[]);
    segments.get(key).push([from,to]);
  }
  for (const {x,y,w,h,tile} of page.slots) {
    if (markers && !tile.base && tile.labelArt !== 'square') {
      circles.push('<circle cx="'+(x+w/2)+'" cy="'+(y+h/2)+'" r="'+w/2+'"/>');
      continue;
    }
    edge('H',y,x,x+w);
    edge('H',y+h,x,x+w);
    edge('V',x,y,y+h);
    edge('V',x+w,y,y+h);
  }
  const commands = [];
  for (const [key,list] of segments) {
    const axis = key[0], fixed = key.slice(1);
    const merged = [];
    for (const [start,end] of list.sort((a,b) => a[0]-b[0])) {
      const last = merged[merged.length-1];
      if (last && start <= last[1]+0.001) last[1]=Math.max(last[1],end);
      else merged.push([start,end]);
    }
    for (const [start,end] of merged) {
      const point = axis === 'H' ? start+' '+fixed : fixed+' '+start;
      commands.push('M'+point+axis+end);
    }
  }
  const {width,height} = page;
  const path = commands.length ? '<path d="'+commands.join(' ')+'"/>' : '';
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+(width/pointsPerMm)+'mm" height="'+
    (height/pointsPerMm)+'mm" viewBox="0 0 '+width+' '+height+'"><g id="Cut" fill="none" stroke="black" stroke-width=".2" transform="translate('+
    options.dx*pointsPerMm+' '+options.dy*pointsPerMm+')">'+path+circles.join('')+'</g></svg>';
}

function downloadCutTemplate() {
  try {
    const markers = control('cut-kind').value === 'tokens';
    const index = markers ? Number(control('cut-page').value)-1 : state.sheetPage;
    let page = control('reprint').value ? selectedSheets()[0] : state.pages[index];
    if (markers) {
      const settings = readTokenSettings();
      if (settings.stock.shape) throw Error('Choose plain paper for token cut templates.');
      page = tokenLayouts(settings)[index];
    }
    if (!page) throw Error('Select a populated sheet first.');
    const link = element('a');
    link.download = 'Firelock_'+(markers?'Tokens':'Standees')+'_Cut_'+(index+1)+'_'+Date.now()+'.svg';
    link.href = URL.createObjectURL(new Blob([cutTemplate(page,markers,workshopOptions())],{type:'image/svg+xml'}));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href),30000);
    message('Cut template ready. Use the full sheet size at 100%.');
  } catch (error) { message(error.message); }
}
