// Generated SVGs contain data, never executable markup from a loaded file.
function mapPayload(m) {
  return 'FirelockMap1:'+encodeURIComponent(JSON.stringify(m)).replace(/'/g,'%27');
}
function mapSvg(m) {
  const {w,h}=mapSize(m);
  const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const elements=mapScene(m).map(o=>o.points?
    '<polygon points="'+o.points.map(p=>p.join(',')).join(' ')+'" fill="'+o.color+'" opacity="'+o.opacity+'" stroke="#334236" stroke-width=".012"/>':
    '<text x="'+o.x+'" y="'+o.y+'" font-family="sans-serif" font-size="'+o.size+'">'+escape(o.s)+'</text>');
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'in" height="'+h+'in" viewBox="0 0 '+w+' '+h+'"><metadata>'+
    mapPayload(m)+'</metadata>'+elements.join('')+'</svg>';
}
async function readMapFile(file) {
  if(file.size>16000000) throw Error('Map files must be under 16 MB.');
  let payload;
  if(/\.pdf$/i.test(file.name)) payload=(await PDFLib.PDFDocument.load(await file.arrayBuffer())).getSubject();
  else {
    const raw=await file.text();
    if(raw.trimStart().startsWith('{')) return validateMap(JSON.parse(raw));
    payload=raw.match(/<metadata>(FirelockMap1:[^<]+)<\/metadata>/)?.[1];
  }
  if(!payload?.startsWith('FirelockMap1:')) throw Error('Use a Map Workshop project, SVG or PDF with editable map data.');
  return validateMap(JSON.parse(decodeURIComponent(payload.slice(13))));
}
function tilePlan(m,paper) {
  const {w,h}=mapSize(m);
  const [width,height]=paper==='Letter'?[612,792]:[210*72/25.4,297*72/25.4];
  // Half-inch gutters, quarter-inch shared image at every join.
  function layout(pw,ph) {
    const dx=pw-90,dy=ph-90;
    return {pw,ph,dx,dy,cols:Math.ceil((w*72-18)/dx),rows:Math.ceil((h*72-18)/dy)};
  }
  const portrait=layout(width,height), landscape=layout(height,width);
  return portrait.cols*portrait.rows<=landscape.cols*landscape.rows?portrait:landscape;
}
async function mapPdf(m,paper) {
  const {PDFDocument,rgb,StandardFonts}=PDFLib;
  const pdf=await PDFDocument.create();
  const {w,h}=mapSize(m);
  const page=pdf.addPage([w*72,h*72]);
  const font=await pdf.embedFont(StandardFonts.Helvetica);
  for(const o of mapScene(m)) {
    if(o.points) {
      if(o.color==="#ffffff") continue; // The PDF paper supplies the outer white margin.
      const path='M'+o.points.map(([x,y])=>x*72+' '+y*72).join(' L')+' Z';
      const [r,g,b]=o.color.slice(1).match(/../g).map(hex=>parseInt(hex,16)/255);
      page.drawSvgPath(path,{x:0,y:h*72,color:rgb(r,g,b),opacity:o.opacity,borderWidth:.8,borderColor:rgb(.2,.26,.21)});
    } else page.drawText(printable(o.s),{x:o.x*72,y:(h-o.y)*72,size:o.size*72,font});
  }
  pdf.setSubject(mapPayload(m));
  if(paper==='Plotter') return pdf.save();
  const tiled=await PDFDocument.create();
  tiled.setSubject(mapPayload(m));
  const {pw,ph,dx,dy,cols,rows}=tilePlan(m,paper);
  // Reuse one embedded vector map. Clip each sheet independently to its gutters.
  // Materialize deferred font resources before copying the page to another document.
  await pdf.flush();
  const art=await tiled.embedPage(page);
  for(let row=0;row<rows;row++) for(let col=0;col<cols;col++) {
    const sheet=tiled.addPage([pw,ph]);
    sheet.pushOperators(PDFLib.pushGraphicsState(),PDFLib.rectangle(36,36,pw-72,ph-72),PDFLib.clip(),PDFLib.endPath());
    sheet.drawPage(art,{x:36-col*dx,y:ph-36-h*72+row*dy});
    sheet.pushOperators(PDFLib.popGraphicsState());
    sheet.drawText('Row '+(row+1)+'/'+rows+'    Column '+(col+1)+'/'+cols+'    100% scale    0.25 inch overlap',{x:36,y:16,size:10});
    for(const x of [36,pw-36]) for(const y of [36,ph-36]) {
      sheet.drawLine({start:{x,y:y<ph/2?20:ph-20},end:{x,y},thickness:.5});
      sheet.drawLine({start:{x:x<pw/2?20:pw-20,y},end:{x,y},thickness:.5});
    }
  }
  return tiled.save();
}
async function mapPng(m) {
  const canvas=document.createElement('canvas'),image=new Image();
  const {w,h,left,top}=mapSize(m);
  const scale=Math.min(150,8192/Math.max(m.width,m.height),Math.sqrt(32000000/(m.width*m.height)));
  canvas.width=Math.round(m.width*scale);
  canvas.height=Math.round(m.height*scale);
  image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(mapSvg(m));
  await image.decode();
  canvas.getContext('2d').drawImage(image,-left*scale,-top*scale,w*scale,h*scale);
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Reduce the map dimensions.'))));
}
