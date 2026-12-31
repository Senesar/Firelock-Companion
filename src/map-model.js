// Physical coordinates are inches from the playable northwest corner.
// Margins and deployment reserves never change terrain coordinates.
const terrainTypes=details.terrain;
const mapSides=['Public','Blue','Gray'];
const mapStorage='maps.'+game.version;
// Older projects always measured from both ends.
const markEdges=['North and south','North','South','West and east','West','East'];
function blankMap() {
  return {format:'Firelock map 1',version:game.version,title:'New battlefield',revision:1,
    width:72,height:48,margin:1,zone:0,mark:0,snap:1,items:[]};
}
function validateMap(m) {
  const range=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
  const name=s=>typeof s==='string'&&s.length<=100;
  if(m?.format!=='Firelock map 1'||m.version!==game.version||!name(m.title)||!Number.isSafeInteger(m.revision)||
    m.revision<1||!range(m.width,4,144)||!range(m.height,4,144)||!range(m.margin,.5,4)||
    !range(m.zone,0,20)||!range(m.mark,0,144)||!range(m.snap,0,12)||
    !Array.isArray(m.items)||m.items.length>500) throw Error('Check dimensions, map format and game edition.');
  const edge=m.markFrom??markEdges[0];
  const span=markEdges.indexOf(edge)>=3?m.width:m.height;
  if(!markEdges.includes(edge)||m.mark>span/(edge.includes(' and ')?2:1))
    throw Error('Check infiltration distance and edge.');
  if(m.scenario!==undefined&&(typeof m.scenario!=='string'||!Object.hasOwn(missionGuides,m.scenario)))
    throw Error('Unknown scenario table.');
  for(const o of m.items) {
    if(o?.vertices!==undefined&&(!Array.isArray(o.vertices)||o.vertices.length<3||o.vertices.length>256||
      !o.vertices.every(pair=>Array.isArray(pair)&&pair.length===2&&pair.every(n=>range(n,-1.000001,1.000001)))||
      polygonArea(o.vertices)===0)) throw Error('Invalid polygon.');
    if(!o||!Object.hasOwn(terrainTypes,o.type)||typeof o.type!=='string'||!terrainTypes[o.type].heights.includes(o.h)||
      !range(o.w,.05,m.width)||!range(o.d,.05,m.height)||!range(o.angle,-360,360)||!range(o.opacity,.1,1)||
      !name(o.label)||(o.group!==undefined&&!name(o.group))||!mapSides.includes(o.side)||typeof o.locked!=='boolean'||typeof o.oval!=='boolean'||
      !range(o.x,0,m.width)||!range(o.y,0,m.height)||mapVertices(o).some(([x,y])=>!range(x,-1e-6,m.width+1e-6)||!range(y,-1e-6,m.height+1e-6)))
      throw Error('Check terrain dimensions, height and placement inside the playable boundary.');
  }
  return m;
}
// Reuse normalized oval vertices during validation, dragging and export.
const ovalOutline=Array.from({length:48},(_,i)=>[Math.cos(i*Math.PI/24),Math.sin(i*Math.PI/24)]);
function mapVertices(o) {
  const a=o.angle*Math.PI/180;
  const cos=Math.cos(a),sin=Math.sin(a);
  const corners=o.vertices??(o.oval?ovalOutline:
    [[-1,-1],[1,-1],[1,1],[-1,1]]);
  return corners.map(([u,v])=>[o.x+(u*o.w*cos-v*o.d*sin)/2,
    o.y+(u*o.w*sin+v*o.d*cos)/2]);
}
function mapSize(m) {
  return {w:m.width+2*m.margin,h:m.height+2*(m.margin+m.zone),left:m.margin,top:m.margin+m.zone};
}
// Whitelist projected data. A public SVG or PDF must never embed private layers in metadata.
function visibleTerrain(item,side) {
  return item.side==='Public'||item.side===side;
}
function mapVariant(m,side) {
  const clean=blankMap();
  for(const k of Object.keys(clean)) if(k!=='items') clean[k]=m[k];
  if(m.markFrom) clean.markFrom=m.markFrom;
  if(m.scenario) clean.scenario=m.scenario;
  clean.items=m.items.filter(o=>visibleTerrain(o,side)).map(({type,x,y,w,d,h,angle,opacity,oval,locked,label,side,vertices,group})=>
    ({type,x,y,w,d,h,angle,opacity,oval,locked,label,side,...(vertices?{vertices}:{}),...(group?{group}:{})}));
  return clean;
}
function mapScene(m,background) {
  const {w,h,left,top}=mapSize(m), shapes=[];
  function rect(x,y,width,height,color) {
    shapes.push({points:[[x,y],[x+width,y],[x+width,y+height],[x,y+height]],color,opacity:1});
  }
  function text(x,y,s,size=.18) {shapes.push({x,y,s,size});}
  const ink='#28342c';
  rect(0,0,w,h,'#ffffff');
  if(m.zone) {
    rect(left,m.margin,m.width,m.zone,'#d0d5dc');
    rect(left,top+m.height,m.width,m.zone,'#c4ddef');
    text(left+.2,m.margin+m.zone/2,'GRAY');
    text(left+.2,top+m.height+m.zone/2,'BLUE');
  }
  rect(left,top,m.width,m.height,terrainTypes.Plains.color);
  if(background) shapes.push({background,x:left,y:top});
  for(const o of m.items) {
    shapes.push({points:mapVertices(o).map(([x,y])=>[left+x,top+y]),color:terrainTypes[o.type].color,opacity:o.opacity});
    const title=o.label||o.type+(o.h?' H'+o.h:'');
    const size=Math.min(.24,o.w/(title.length+2),o.d/3);
    if(size>.035) {
      const span=size*(title.length+1);
      rect(left+o.x-span/2,top+o.y-size*.8,span,size*1.5,'#fffcea');
      text(left+o.x-span/2+size*.4,top+o.y+size*.3,title,size);
    }
  }
  for(let i=0;i<=m.width;i+=6) {
    rect(left+i,m.margin-.14,.012,.14,ink);
    text(left+i-.1,m.margin-.2,String(i));
  }
  for(let i=0;i<=m.height;i+=6) text(.08,top+i,String(i),.14);
  // Put ticks in the margin or reserve, never on playable terrain.
  if(m.mark) {
    const edges=(m.markFrom??markEdges[0]).toLowerCase().split(' and ');
    const seen=new Set();
    for(const edge of edges) {
      const vertical=edge==='west'||edge==='east';
      const distance=edge==='east'?m.width-m.mark:edge==='south'?m.height-m.mark:m.mark;
      if(seen.has(distance)) continue;
      seen.add(distance);
      if(vertical) for(const y of [top-.4,top+m.height]) rect(left+distance-.02,y,.04,.4,'#bb3828');
      else for(const x of [left-.4,left+m.width]) rect(x,top+distance-.02,.4,.04,'#bb3828');
    }
  }
  rect(left,h-.32,1,.06,ink);
  text(left+1.15,h-.18,'1 in');
  text(left+3,h-.18,m.title+' / r'+m.revision+' / '+m.width+' x '+m.height+' in',Math.min(.18,(m.width-3)/(m.title.length+38)));
  return shapes;
}

// Normalize traced points against their bounding box so existing resize, rotate
// and translation controls can transform them without cumulative rounding.
function tracedShape(points) {
  if(points.length<3||points.length>256||polygonArea(points)<.001) throw Error('Trace 3–256 points enclosing an area.');
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const w=Math.max(...xs)-Math.min(...xs),d=Math.max(...ys)-Math.min(...ys);
  const x=Math.min(...xs)+w/2,y=Math.min(...ys)+d/2;
  return {x,y,w,d,angle:0,oval:false,vertices:points.map(([a,b])=>[2*(a-x)/w,2*(b-y)/d])};
}
function polygonArea(points) {
  return Math.abs(points.reduce((sum,[x,y],i)=>{
    const [a,b]=points[(i+1)%points.length];
    return sum+x*b-y*a;
  },0))/2;
}
function polygonContains(points,x,y) {
  let inside=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++) {
    const [a,b]=points[i],[c,d]=points[j];
    if((b>y)!==(d>y)&&x<a+(y-b)*(c-a)/(d-b)) inside=!inside;
  }
  return inside;
}
