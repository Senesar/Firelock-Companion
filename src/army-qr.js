// Share the same stable IDs as a JSON file. The byte encoder takes one
// byte per character, so escape non-ASCII UTF-16 code units before sizing.
function armyQRText(snapshot) {
  const army=validateArmy(snapshot);
  if(!army.roster.size) throw Error('Add units before sharing an army.');
  if(byPreset.get(army.preset)?.custom) throw Error('Share the custom scenario package with its roster instead.');
  const {schema,version,caps,exceptions,preset,side,roster}=army;
  const text=JSON.stringify({schema,version,caps,exceptions,preset,side,roster:Object.fromEntries(roster)})
    .replace(/[^\x20-\x7e]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
  // Leave headroom below version 40 at medium correction. Never truncate.
  if(text.length>2000) throw Error('This list is too large for one QR code. Use Download JSON or Copy army text.');
  return text;
}

function initializeArmyQR() {
  const dialog=control('army-qr-dialog'),canvas=control('army-qr-image');
  control('army-qr-close').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{if(!dialog.open) canvas.width=0;});
  const dismiss=()=>{if(dialog.open) dialog.close();};
  window.addEventListener('hashchange',dismiss);
  document.addEventListener('visibilitychange',()=>{if(document.hidden) dismiss();});
  return ()=>{
    const text=armyQRText(armySnapshot());
    const matrix=armyQRMatrix(text);
    // Four clear modules around every edge, with no antialiased borders.
    const scale=6;
    canvas.width=canvas.height=(matrix.length+8)*scale;
    const context=canvas.getContext('2d');
    context.fillStyle='white';
    context.fillRect(0,0,canvas.width,canvas.height);
    context.fillStyle='black';
    matrix.forEach((row,y)=>row.forEach((dark,x)=>{
      if(dark) context.fillRect((x+4)*scale,(y+4)*scale,scale,scale);
    }));
    dialog.showModal();
  };
}
