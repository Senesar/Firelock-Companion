// Interpret geometry only. Never mount the source SVG or copy its text, event
// handlers, styles or URLs into the editor. A closed outline is one piece.
function svgOutline(node) {
  const attr=key=>node.getAttribute(key)||'';
  const length=key=>{
    const raw=attr(key)||'0';
    if(!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?(?:px)?$/i.test(raw)) throw Error('Unsupported unit');
    return parseFloat(raw);
  };
  if(node.localName==='polygon') {
    const values=attr('points').trim().split(/[\s,]+/).map(Number);
    if(values.length%2) return [];
    return Array.from({length:values.length/2},(_,i)=>values.slice(i*2,i*2+2));
  }
  if(node.localName==='rect') {
    if(length('rx')||length('ry')) return [];
    const x=length('x'),y=length('y'),w=length('width'),h=length('height');
    if(w<=0||h<=0) return [];
    return [[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
  }
  if(['ellipse','circle'].includes(node.localName)) {
    const x=length('cx'),y=length('cy'),a=length(node.localName==='circle'?'r':'rx'),b=length(node.localName==='circle'?'r':'ry');
    if(a<=0||b<=0) return [];
    return Array.from({length:64},(_,i)=>[x+a*Math.cos(i*Math.PI/32),y+b*Math.sin(i*Math.PI/32)]);
  }
  const d=attr('d').trim();
  if(d.length>16000||!/[zZ]$/.test(d)||(d.match(/[mM]/g)||[]).length!==1) return [];
  // Keep exact corners for straight, absolute path data from the PDF converter.
  if(/^M[0-9eE.,+\sL-]+[Zz]$/.test(d)) {
    const values=d.slice(1,-1).trim().split(/[\s,L]+/).map(Number);
    if(values.length%2===0&&values.every(Number.isFinite))
      return Array.from({length:values.length/2},(_,i)=>values.slice(i*2,i*2+2));
  }
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('d',d);
  const total=path.getTotalLength();
  return Array.from({length:128},(_,i)=>{
    const p=path.getPointAtLength(total*i/128);
    return [p.x,p.y];
  });
}

function vectorSource(raw) {
  if(raw.length>8000000||/<!DOCTYPE|<!ENTITY/i.test(raw)) throw Error('Use an SVG under 8 MB without document type declarations.');
  const root=new DOMParser().parseFromString(raw,'image/svg+xml').documentElement;
  if(root.localName!=='svg'||!root.viewBox) throw Error('Cannot read SVG geometry.');
  const box=root.viewBox.baseVal;
  const width=box.width||root.width.baseVal.value,height=box.height||root.height.baseVal.value;
  if(!(width>0&&height>0)) throw Error('Set a valid SVG viewBox.');
  const nodes=root.querySelectorAll('rect,circle,ellipse,polygon,path');
  if(nodes.length>3000) throw Error('Simplify to 3,000 shapes or fewer.');
  const shapes=[];
  for(const node of nodes) {
    try {
      let fill='', matrix=new DOMMatrix(),depth=0;
      for(let current=node;current;current=current.parentElement) {
        if(++depth>40||current!==node&&current!==root&&current.localName!=='g'||
          current.hasAttribute('clip-path')||current.hasAttribute('mask')||current.style.transform||
          current.getAttribute('display')==='none'||current.style.display==='none') throw Error('Unsupported container');
        fill ||= current.style.fill||current.getAttribute('fill');
        const list=current.transform?.baseVal;
        if(list?.numberOfItems) {
          let local=new DOMMatrix();
          for(let i=0;i<list.numberOfItems;i++) {
            const {a,b,c,d,e,f}=list.getItem(i).matrix;
            local=local.multiply(new DOMMatrix([a,b,c,d,e,f]));
          }
          matrix=local.multiply(matrix);
        }
      }
      fill=(fill||'#000000').toLowerCase();
      if(fill==='none'||fill==='transparent'||fill.includes('url(')) continue;
      const rgb=fill.match(/^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/);
      if(rgb) fill='#'+rgb.slice(1).map(n=>Number(n).toString(16).padStart(2,'0')).join('');
      if(/^#[a-f0-9]{3}$/.test(fill)) fill='#'+fill.slice(1).split('').map(c=>c+c).join('');
      const points=svgOutline(node);
      if(points.length<3||points.length>256) continue;
      shapes.push({fill,points:points.map(([x,y])=>[matrix.a*x+matrix.c*y+matrix.e-box.x,matrix.b*x+matrix.d*y+matrix.f-box.y])});
    } catch {continue;}
  }
  return {width,height,shapes,skipped:nodes.length-shapes.length};
}

// Mirror the centered, aspect-preserving reference overlay in playable inches.
function importVectorTerrain(m,source,settings) {
  const {width,height}=source;
  const a=settings.angle*Math.PI/180,rotate=settings.angle%180!==0;
  const scale=settings.zoom*Math.min(m.width/(rotate?height:width),m.height/(rotate?width:height));
  const items=[];
  let skipped=source.skipped||0;
  for(const {fill,points} of source.shapes) {
    if(settings.fill && settings.fill!==fill) continue;
    const type=settings.fill?settings.type:Object.keys(terrainTypes).find(k=>terrainTypes[k].color===fill);
    if(!type) {skipped++;continue;}
    const projected=points.map(([x,y])=>{
      const u=(x-width/2)*scale,v=(y-height/2)*scale;
      return [m.width*(.5+settings.x)+u*Math.cos(a)-v*Math.sin(a),m.height*(.5+settings.y)+u*Math.sin(a)+v*Math.cos(a)];
    });
    try {
      const item={...tracedShape(projected),type,h:terrainTypes[type].heights[0],side:settings.side,
        locked:false,label:'',opacity:1};
      validateMap({...m,items:[item]});
      items.push(item);
    } catch {skipped++;}
  }
  if(!items.length) throw Error('No matching shapes fit. Check fill, size and alignment.');
  return {next:validateMap({...m,items:m.items.concat(items)}),skipped,count:items.length};
}
