// Groups are scoped to a single side. A public edit cannot move hidden terrain.
function groupMembers(m,index) {
  const item=m.items[index];
  if(!item) throw Error('Select a terrain piece.');
  return item.group?m.items.filter(o=>o.side===item.side&&o.group===item.group):[item];
}

function transformGroup(m,index,action,dx=0,dy=0) {
  const members=groupMembers(m,index);
  if(members.some(o=>o.locked)) throw Error('Unlock all members before moving the group.');
  const anchor=m.items[index];
  const bounds=o=>{
    const points=mapVertices(o);
    const axis=['Left','Right'].includes(action)?0:1;
    const values=points.map(p=>p[axis]);
    return ['Left','Top'].includes(action)?Math.min(...values):Math.max(...values);
  };
  const group=new Set(members);
  const copies=[];
  const items=m.items.map(o=>{
    if(!group.has(o)) return o;
    switch(action) {
      case 'Move': return {...o,x:o.x+dx,y:o.y+dy};
      case 'Horizontal centers': return {...o,y:anchor.y};
      case 'Vertical centers': return {...o,x:anchor.x};
      case 'Left': case 'Right': return {...o,x:o.x+bounds(anchor)-bounds(o)};
      case 'Top': case 'Bottom': return {...o,y:o.y+bounds(anchor)-bounds(o)};
      case 'Ungroup': return {...o,group:''};
      case 'Duplicate':
        copies.push({...o,x:o.x+dx,y:o.y+dy});
        return o;
      default: throw Error('Choose a group action.');
    }
  });
  if(copies.length) {
    let n=1;
    while(items.some(o=>o.side===anchor.side&&o.group==='Copy '+n)) n++;
    for(const copy of copies) copy.group='Copy '+n;
  }
  return validateMap({...m,items:items.concat(copies)});
}

// Intersect a finite ruler with the displayed polygon edges. This is geometry
// only. The players apply spotting, elevation and special weapon rules.
function sightCrossings(m,from,to) {
  const dx=to.x-from.x,dy=to.y-from.y;
  const hits=[];
  for(const o of m.items) {
    const points=mapVertices(o);
    let first=polygonContains(points,from.x,from.y)?0:Infinity;
    for(let i=0;i<points.length&&first!==0;i++) {
      const [x,y]=points[i], [a,b]=points[(i+1)%points.length];
      const ex=a-x,ey=b-y,det=dx*ey-dy*ex;
      // A ruler starting along the boundary already touches the terrain,
      // even if it stops before reaching either adjacent edge.
      const cross=(x-from.x)*ey-(y-from.y)*ex;
      if(Math.abs(cross)<1e-10&&(from.x-x)*(from.x-a)+(from.y-y)*(from.y-b)<=0) {
        first=0;
        break;
      }
      if(Math.abs(det)<1e-10) continue;
      const t=cross/det;
      const u=((x-from.x)*dy-(y-from.y)*dx)/det;
      if(t>=0&&t<=1&&u>=0&&u<=1) first=Math.min(first,t);
    }
    if(Number.isFinite(first)) hits.push({item:o,distance:first*Math.hypot(dx,dy)});
  }
  return hits.sort((a,b)=>a.distance-b.distance);
}

function publishedSize(m) {
  return missionGuides[m.scenario]?.[0]===m.width+' × '+m.height;
}
function scenarioMapHelp(id) {
  const plates=mapPlates[id];
  if(!plates) return 'Blank table only. Use the published diagram to place terrain and verify deployment. A tracing reference stays out of exports.';
  return 'Booklet map · Buildable p. '+plates[0][0]+' or Canonical p. '+plates[1][0]+
    (id==='ghent'?' · select the playable half':'')+'. Attach the original Compendium PDF to include the image.';
}
function scenarioTable(preset) {
  const guide=missionGuides[preset.id];
  if(!guide) throw Error('Select a published scenario for a table template.');
  const [width,height]=guide[0].split(' × ').map(Number);
  return validateMap({...blankMap(),scenario:preset.id,title:preset.title.slice(0,100),width,height});
}

function previewGuides(m,index,grid,line) {
  const {left,top}=mapSize(m);
  let svg='';
  if(grid&&m.snap>0) {
    // Limit line density on small screens and tiny metric snap intervals.
    const step=m.snap*Math.max(1,Math.ceil(Math.max(m.width,m.height)/(100*m.snap)));
    svg+='<defs><pattern id="mesh" patternUnits="userSpaceOnUse" x="'+left+'" y="'+top+'" width="'+step+'" height="'+step+'">'+
      '<path d="M0 '+step+' V0 H'+step+'" stroke="#23332a" stroke-opacity=".45" stroke-width=".06" fill="none"/></pattern></defs>'+
      '<rect x="'+left+'" y="'+top+'" width="'+m.width+'" height="'+m.height+'" fill="url(#mesh)"/>';
  }
  if(m.items[index]) for(const o of groupMembers(m,index)) {
    const points=mapVertices(o).map(([x,y])=>[left+x,top+y].join(',')).join(' ');
    svg+='<polygon points="'+points+'" stroke="'+(o===m.items[index]?'#bf2024':'#164d91')+'" stroke-width=".12" fill="none"/>';
  }
  if(line) svg+='<line x1="'+(left+line.start.x)+'" y1="'+(top+line.start.y)+'" x2="'+(left+line.end.x)+
    '" y2="'+(top+line.end.y)+'" stroke="#b51d48" stroke-width=".15" stroke-linecap="round"/>';
  return svg;
}

// Edit in table coordinates so rotated outlines keep every untouched point.
// Rebuild the bounding box only after the new outline passes validation.
function editBoundary(piece,index,action,point) {
  if(!piece?.vertices || piece.locked) throw Error('Select an unlocked polygon.');
  const points=mapVertices(piece);
  if(!Number.isInteger(index)||!points[index]) throw Error('Select a point.');
  if(action==='remove') points.splice(index,1);
  else if(action==='insert') points.splice(index+1,0,point);
  else points[index]=point;
  if(points.length<3||points.length>256) throw Error('Use 3–256 points.');
  const turn=([x,y],[a,b],[c,d])=>(a-x)*(d-y)-(b-y)*(c-x);
  const overlap=(a,b,c,d)=>Math.max(Math.min(a,b),Math.min(c,d))<=Math.min(Math.max(a,b),Math.max(c,d))+1e-8;
  for(let i=0;i<points.length;i++) {
    const a=points[i],b=points[(i+1)%points.length];
    if(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6) throw Error('Separate adjacent points.');
    for(let j=i+2;j<points.length;j++) {
      if(!i && j===points.length-1) continue;
      const c=points[j],d=points[(j+1)%points.length];
      if(a.every((v,k)=>overlap(v,b[k],c[k],d[k])) &&
        turn(a,b,c)*turn(a,b,d)<=0 && turn(c,d,a)*turn(c,d,b)<=0)
        throw Error('Polygon edges cannot cross.');
    }
  }
  return {...piece,...tracedShape(points)};
}

// Copy geometry only. Labels, ownership and group identifiers stay on the source map.
function terrainStamp(piece,x,y,side) {
  const {type,h,w,d,angle,opacity,oval,vertices}=piece;
  return {type,h,w,d,angle,opacity,oval,vertices,x,y,side,label:'',group:'',locked:false};
}

function validateWorkshop(entries,available=byPreset) {
  if(!Array.isArray(entries)) throw Error('Invalid workshop library.');
  for(const entry of entries) {
    if(typeof entry?.name!=='string'||!entry.name.trim()||entry.name.length>80)
      throw Error('Use a name of 1–80 characters.');
    if('army' in entry) {
      if(entry.kind!=='Project') throw Error('Only maps can include armies.');
      validateArmy(entry.army,available);
    }
    if(entry.kind==='Project') validateMap(entry.map);
    else if(entry.kind==='Stamp' && entry.piece)
      validateMap({...blankMap(),width:144,height:144,items:[entry.piece]});
    else throw Error('Unknown workshop entry.');
  }
  return entries;
}
