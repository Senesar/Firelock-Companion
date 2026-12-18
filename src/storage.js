// Existing saves use their original keys until the first restore. Stage restored
// data under a fresh prefix, then publish it with one atomic localStorage write.
// The prior prefix remains intact for recovery, even if the browser closes.
function readRaw(key) {
  try {return localStorage.getItem(key);} catch {return null;}
}
function storagePointer(version) {
  const key='firelock.restore.'+version;
  const raw=readRaw(key);
  if(raw===null) return {key,raw,current:'',previous:null};
  let current,previous;
  try {({current,previous}=JSON.parse(raw));} catch { /* Preserve the original keys below. */ }
  const valid=id=>typeof id==='string'&&(!id||/^[a-f0-9]{32}$/.test(id));
  if(!valid(current)||!valid(previous)||current===previous) return {key,raw,current:'',previous:null,damaged:true};
  return {key,raw,current,previous};
}
function physicalKey(id,key) {
  return id?'firelock.slot.'+id+'.'+key:key;
}
function readStored(key) {
  return localStorage.getItem(physicalKey(saveLocation.current,key));
}
function canWriteHere() {
  return localStorage.getItem(saveLocation.key)===saveLocation.raw;
}
function writeStored(key,value) {
  // A stale tab's pagehide handler must never overwrite the recovery copy.
  if(saveLocation.damaged||!canWriteHere()) throw Error('Storage changed in another tab. Reload before saving.');
  localStorage.setItem(physicalKey(saveLocation.current,key),value);
}
