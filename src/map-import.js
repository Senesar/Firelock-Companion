// Standalone copies carry base64. Hosted copies reference immutable files
// that are also included in the explicit offline download.
let mapRenderer;
async function rendererBytes(name) {
  const source=control('renderer-'+name).textContent;
  if(!/^assets\/[a-f0-9]{24}\.(js|wasm)$/.test(source))
    return Uint8Array.from(atob(source),c=>c.charCodeAt(0));
  const response=await fetch(source,{cache:'force-cache'});
  if(!response.ok) throw Error('PDF reader unavailable. Connect or repair the offline download.');
  const bytes=new Uint8Array(await response.arrayBuffer());
  if(!(await fileDigest(bytes)).startsWith(source.slice(7,31)))
    throw Error('PDF reader verification failed. Repair the offline download.');
  return bytes;
}

async function startMapRenderer() {
  const [main,worker]=await Promise.all(['pdf.min.mjs','pdf.worker.min.mjs'].map(rendererBytes));
  const script=bytes=>URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}));
  const url=script(main);
  try {
    const lib=await import(url);
    lib.GlobalWorkerOptions.workerSrc=script(worker);
    return lib;
  } finally {URL.revokeObjectURL(url);}
}

function loadMapRenderer() {
  // Share concurrent imports and allow a later retry after a failed fetch.
  return mapRenderer??=startMapRenderer().catch(error=>{mapRenderer=null;throw error;});
}

// PDF.js 5.6 normalizes path geometry to these five opcodes. Reject unknown
// paint operations rather than dropping labels, masks, clipping or imagery.
function vectorPage(ops,viewport,constants) {
  const names=Object.fromEntries(Object.entries(constants).map(([k,v])=>[v,k]));
  const stack=[], paths=[];
  let style={matrix:viewport.transform,fill:'#000000',stroke:'#000000',width:1,cap:'butt',join:'miter',limit:10};
  const fail=()=>{throw Error('This page requires raster output.');};
  const num=n=>Number.isFinite(n)?n:fail();
  function transform([a,b,c,d,e,f],[g,h,i,j,k,l]) {
    return [a*g+c*h,b*g+d*h,a*i+c*j,b*i+d*j,a*k+c*l+e,b*k+d*l+f].map(num);
  }
  for(let i=0;i<ops.fnArray.length;i++) {
    const op=names[ops.fnArray[i]], args=ops.argsArray[i]||[];
    switch(op) {
      case 'save': stack.push({...style}); break;
      case 'restore': style=stack.pop()||fail(); break;
      case 'transform': style.matrix=transform(style.matrix,args); break;
      case 'setFillRGBColor': case 'setStrokeRGBColor':
        if(!/^#[\da-f]{6}$/i.test(args[0])) fail();
        style[op==='setFillRGBColor'?'fill':'stroke']=args[0]; break;
      case 'setLineWidth': style.width=num(args[0]); break;
      case 'setLineCap': style.cap=['butt','round','square'][args[0]]||fail(); break;
      case 'setLineJoin': style.join=['miter','round','bevel'][args[0]]||fail(); break;
      case 'setMiterLimit': style.limit=num(args[0]); break;
      case 'setDash': style.dash=Array.from(args[0],num).join(' '); style.offset=num(args[1]); break;
      case 'setGState':
        for(const [key,value] of args[0]) {
          if(!['ca','CA'].includes(key)) fail();
          style[key]=num(value);
        }
        break;
      case 'constructPath': {
        const paint=names[args[0]], data=args[1][0];
        if(!data||!['stroke','fill','eoFill','fillStroke','eoFillStroke','closeStroke','closeFillStroke','closeEOFillStroke'].includes(paint)) fail();
        let d='';
        for(let j=0;j<data.length;) {
          const code=data[j++], letter='MLCQZ'[code];
          if(!letter) fail();
          d+=letter;
          for(let k=0;k<[2,2,6,4,0][code];k++) d+=num(data[j++])+' ';
        }
        if(paint.startsWith('close')) d+='Z';
        const fill=/fill/i.test(paint)?style.fill:'none',stroke=/stroke/i.test(paint)?style.stroke:'none';
        if(stroke!=='none'&&!style.width) fail();
        paths.push('<path transform="matrix('+style.matrix.join(' ')+')" d="'+d+'" fill="'+fill+'" stroke="'+stroke+
          '" fill-rule="'+(/eo/i.test(paint)?'evenodd':'nonzero')+'" fill-opacity="'+(style.ca??1)+'" stroke-opacity="'+(style.CA??1)+
          '" stroke-width="'+style.width+'" stroke-linecap="'+style.cap+'" stroke-linejoin="'+style.join+'" stroke-miterlimit="'+style.limit+
          '" stroke-dasharray="'+(style.dash||'none')+'" stroke-dashoffset="'+(style.offset||0)+'"/>');
        break;
      }
      default: fail();
    }
  }
  if(!paths.length) fail();
  return pageWrapper(viewport,paths.join(''));
}
function pageWrapper({width,height},content) {
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'pt" height="'+height+'pt" viewBox="0 0 '+width+' '+height+'">'+content+'</svg>';
}
function traceScale(w,h) {
  return Math.min(3,6144/Math.max(w,h),Math.sqrt(16000000/(w*h)));
}
// The scenario compendium uses JPEG 2000. Serve its decoder to the worker
// directly from the packaged HTML, including when opened via file://.
class MapBinaryData {
  async fetch({kind,filename}) {
    if(kind!=='wasmUrl'||!['openjpeg.wasm','jbig2.wasm'].includes(filename)) throw Error('Unbundled PDF resource.');
    return rendererBytes(filename);
  }
}
async function renderReferencePage(file,number) {
  const lib=await loadMapRenderer();
  const task=lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,
    useWorkerFetch:false,useWasm:true,BinaryDataFactory:MapBinaryData,useSystemFonts:true,maxImageSize:48000000});
  try {
    const pdf=await task.promise;
    if(!Number.isInteger(number)||number<1||number>pdf.numPages) throw Error('Choose a page from 1 to '+pdf.numPages+'.');
    const page=await pdf.getPage(number);
    const box=page.getViewport({scale:1});
    let svg;
    try {svg=vectorPage(await page.getOperatorList(),box,lib.OPS);} catch {svg=null;}
    const canvas=document.createElement('canvas');
    const viewport=page.getViewport({scale:traceScale(box.width,box.height)});
    canvas.width=Math.ceil(viewport.width);
    canvas.height=Math.ceil(viewport.height);
    await page.render({canvas,viewport}).promise;
    const src=canvas.toDataURL();
    if(!svg) return {src,vector:false,pages:pdf.numPages,svg:pageWrapper(box,
      '<image width="'+box.width+'" height="'+box.height+'" href="'+src+'"/>')};
    return {src,svg,vector:true,pages:pdf.numPages};
  } finally {await task.destroy();}
}

function initializeTracing(size) {
  const overlay=control('trace-image'), output=control('trace-save'), note=control('trace-status');
  let reference=null, generation=0;
  const fills=control('vector-fill'), types=control('vector-type');
  for(const type of Object.keys(terrainTypes)) types.add(new Option(type,type));
  types.value='Forest';
  fills.addEventListener('change',()=>{types.disabled=!fills.value;});
  function align() {
    const {left,top,w,h}=size();
    const zoom=Number(control('trace-zoom').value)/100;
    const width=100*(1-2*left/w), height=100*(1-2*top/h);
    const angle=Number(control('trace-angle').value);
    const sw=angle%180?height*h/w:width, sh=angle%180?width*w/h:height;
    Object.assign(overlay.style,{width:sw*zoom+'%',height:sh*zoom+'%',transform:'rotate('+angle+'deg)',
      left:50-sw*zoom/2+Number(control('trace-x').value)*width/100+'%',
      top:50-sh*zoom/2+Number(control('trace-y').value)*height/100+'%',
      opacity:Number(control('trace-alpha').value)/100});
    overlay.hidden=!reference||!control('trace-visible').checked;
  }
  for(const key of ['angle','zoom','x','y','alpha','visible']) control('trace-'+key).addEventListener('input',align);
  function clear() {
    generation++;
    if(reference?.url) URL.revokeObjectURL(reference.url);
    reference=null;
    control('vector-tools').hidden=true;
    overlay.src='';
    overlay.hidden=true;
    output.disabled=true;
    note.textContent='';
  }
  control('trace-clear').addEventListener('click',()=>{clear();control('trace-file').value='';});
  async function open() {
    const file=control('trace-file').files[0];
    clear();
    if(!file) return;
    const ticket=generation;
    note.textContent='Loading reference…';
    try {
      if(file.size>64000000) throw Error('Use a reference under 64 MB.');
      let result;
      if(/\.pdf$/i.test(file.name)) result=await renderReferencePage(file,Number(control('trace-page').value));
      else {
        if(!/\.(svg|png|jpe?g|webp)$/i.test(file.name)) throw Error('Choose PDF, SVG, PNG, JPEG or WebP.');
        // SVG is loaded exclusively as a browser image, never inserted into the document.
        const url=URL.createObjectURL(file);
        result={url,src:url};
      }
      if(ticket!==generation) {if(result.url) URL.revokeObjectURL(result.url);return;}
      reference=result;
      overlay.src=result.src;
      await overlay.decode();
      if(ticket!==generation) return;
      control('trace-visible').checked=true;
      align();
      output.disabled=!result.svg;
      output.textContent=result.vector?'Save vector SVG':'Save raster SVG';
      note.textContent=result.svg?result.pages+' pages · '+(result.vector?'Vector paths available.':'Raster SVG embeds a page image.'):
        'Image loaded for tracing.';
      if(result.vector||(/\.svg$/i.test(file.name)&&file.size<=8000000)) {
        try {
          const raw=result.vector?result.svg:await file.text();
          if(ticket!==generation) return;
          const source=vectorSource(raw);
          result.source=source;
          fills.replaceChildren();
          fills.add(new Option('Automatic · exact colors',''));
          const counts=new Map();
          for(const {fill} of source.shapes) counts.set(fill,(counts.get(fill)||0)+1);
          for(const [fill,n] of counts) fills.add(new Option(fill+' ('+n+')',fill));
          fills.value='';
          types.disabled=true;
          control('vector-tools').hidden=!source.shapes.length;
          note.textContent+=' '+source.shapes.length+' closed shapes available.';
        } catch(error) {note.textContent+=' '+error.message;}
      }
    } catch(error) {
      if(ticket===generation) {clear();note.textContent=error.message;}
    }
  }
  control('trace-file').addEventListener('change',()=>{control('trace-page').value=1;open();});
  control('trace-page').addEventListener('change',open);
  output.addEventListener('click',()=>{
    if(!reference?.svg) return;
    const link=element('a');
    link.href=URL.createObjectURL(new Blob([reference.svg],{type:'image/svg+xml'}));
    link.download='Page-'+control('trace-page').value+(reference.vector?'-vector.svg':'-raster.svg');
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  });
  control('pdf-license').addEventListener('click',()=>{
    const link=element('a');
    const licenses=['LICENSE','LICENSE_OPENJPEG','LICENSE_PDFJS_OPENJPEG','LICENSE_JBIG2','LICENSE_PDFJS_JBIG2'];
    const data=licenses.flatMap(name=>[name+'\n',Uint8Array.from(atob(control('renderer-'+name).textContent),c=>c.charCodeAt(0)),'\n']);
    link.href=URL.createObjectURL(new Blob(data,{type:'text/plain'}));
    link.download='PDFjs-LICENSE.txt';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  });
  return {align,convert(m,side) {
    if(!reference?.source) throw Error('Load a vector reference first.');
    const percent=id=>Number(control('trace-'+id).value)/100;
    return importVectorTerrain(m,reference.source,{side,fill:fills.value,type:types.value,
      x:percent('x'),y:percent('y'),zoom:percent('zoom'),angle:Number(control('trace-angle').value)});
  }};
}
