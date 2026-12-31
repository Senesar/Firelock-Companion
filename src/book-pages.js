// Page coordinates in PDF points, measured from the top left of FM 1-8X-2.
// Both layouts are printed sideways. Verify the local edition before cropping
// so a different pagination cannot expose an opposing force handout.
const mapPlates={
  hackensack:[[11,88.7,68.2,523.3,723.8],[12,88.1,69.1,523.9,722.7]],
  hill9:[[17,88.1,69.2,523.9,722.8],[18,88.7,70,523.3,722]],
  dowager:[[23,88.7,68.2,523.3,723.8],[24,88.3,70,523,722]],
  ghent:[[31,88.8,70.1,523.3,721.9],[32,88.7,70,523.3,722]],
  beast:[[37,88.7,70,523.3,722],[38,88.7,70,523.3,722]]
};
const bookHashes={
  demo:'1cb1381a1ca4fd8889f86e4054d1ee7d1afc0d164b75e9fb1b19976d14664eaa',
  scenarios:'26299aad32c158d2020c675e1a4f3d94fd43fb2f17be24b31d826bb64d476ffc'
};

async function bookletImage(file,demo,number,plate,half) {
  if(!file||file.size>64000000) throw Error('Choose the original PDF under 64 MB.');
  const data=new Uint8Array(await file.arrayBuffer());
  if(await fileDigest(data)!==(demo?bookHashes.demo:bookHashes.scenarios))
    throw Error('This PDF differs from the supported booklet. Use the original file for this edition.');
  return renderBookletImage(data,number,plate,half);
}

async function renderBookletImage(data,number,plate,half) {
  const lib=await loadMapRenderer();
  const task=lib.getDocument({data,isEvalSupported:false,useWorkerFetch:false,useWasm:true,
    BinaryDataFactory:MapBinaryData,useSystemFonts:true,maxImageSize:48000000});
  try {
    const page=await (await task.promise).getPage(number);
    const canvas=document.createElement('canvas');
    const scale=plate?4.15:2;
    const viewport=page.getViewport({scale});
    canvas.width=Math.ceil(viewport.width);
    canvas.height=Math.ceil(viewport.height);
    await page.render({canvas,viewport}).promise;
    if(!plate) return canvas.toDataURL('image/jpeg',.94);
    const [,x,y,right,bottom]=plate;
    const result=document.createElement('canvas');
    result.width=half?1350:2700;
    result.height=1800;
    const ctx=result.getContext('2d');
    ctx.translate(result.width,0);
    ctx.rotate(Math.PI/2);
    const span=(bottom-y)/(half?2:1);
    // After clockwise rotation the bottom of the source is the western edge.
    ctx.drawImage(canvas,x*scale,(half==='West'?y+span:y)*scale,(right-x)*scale,span*scale,
      0,0,result.height,result.width);
    return result.toDataURL('image/jpeg',.96);
  } finally {await task.destroy();}
}

function originalHandout(dialog,session,seat) {
  const id=session.missionId,side=playerSide(session,seat);
  const number=id==='hackensack'?9+side:sideBriefings.get(id)?.[side][0];
  if(!number) return;
  const box=element('details','unit-details');
  const label=element('label','',id==='bauza'?'Group Demo Packet PDF':'Scenario Compendium PDF');
  const file=element('input'),status=element('p'),image=element('img');
  file.type='file';file.accept='.pdf';
  image.hidden=true;image.alt='Private handout page '+number;
  image.style.width='100%';
  status.setAttribute('role','status');
  label.append(file);
  box.append(element('summary','','Open original handout · p. '+number),label,status,image);
  dialog.append(box);
  file.addEventListener('change',async()=>{
    const chosen=file.files[0];
    if(!chosen) return;
    image.hidden=true;
    file.disabled=true;
    status.textContent='Loading your page…';
    try {
      const src=await bookletImage(chosen,id==='bauza',number);
      if(!dialog.contains(box)) return;
      image.src=src;image.hidden=false;
      status.textContent='This page closes with Private view.';
    } catch(error) {status.textContent=error.message;}
    finally {file.disabled=false;file.value='';}
  });
}

// Keep the local booklet out of saves and public metadata. Only an explicitly
// selected map crop may enter rendered output, never a private handout.
function scenarioBackground(current,redraw) {
  const file=control('plate-file'),layout=control('plate-layout'),half=control('plate-half');
  const status=control('plate-status'),panel=control('plate-panel');
  let image=null,scenario=null,revision=0,loading=false;
  function clear() {
    revision++;
    loading=false;
    image=null;
    file.value='';
    status.textContent='';
  }
  function sync() {
    const m=current();
    panel.hidden=!Object.hasOwn(mapPlates,m.scenario);
    if(scenario!==m.scenario) {clear();scenario=m.scenario;}
    if(panel.hidden) return;
    control('plate-side').hidden=scenario!=='ghent';
    file.disabled=!publishedSize(m);
    if(file.disabled) {
      clear();
      status.textContent='Restore the published dimensions to load this map.';
    } else if(!image&&!file.files?.length) status.textContent='No booklet map attached.';
  }
  async function load() {
    const ticket=++revision,chosen=file.files[0];
    image=null;
    loading=Boolean(chosen&&!file.disabled&&!panel.hidden);
    if(!loading) {sync();redraw();return;}
    redraw();
    const plate=mapPlates[scenario][layout.selectedIndex];
    const side=scenario==='ghent'?half.value:null;
    status.textContent='Reading map…';
    try {
      const src=await bookletImage(chosen,false,plate[0],plate,side);
      if(ticket!==revision) return;
      loading=false;
      image=src;
      status.textContent='Page '+plate[0]+(side?' · '+side+' half':'')+' · included in map output.';
      redraw();
    } catch(error) {
      if(ticket===revision) {clear();status.textContent=error.message;redraw();}
    }
  }
  for(const input of [file,layout,half]) input.addEventListener('change',load);
  control('plate-clear').addEventListener('click',()=>{clear();sync();redraw();});
  return {sync,clear,src:()=>image,loading:()=>loading};
}
