// Run from the repository root with a trusted baseline layout file.
const fs = require("node:fs");
const assert = require("node:assert/strict");
function readLayout(path) {
  return new Function(fs.readFileSync(path,"utf8")+"\nreturn PaperLayouts;")();
}
const layouts = [readLayout(process.argv[2]),readLayout("src/layout.js")];
let seed=491;
function random(limit) {
  seed=(1664525*seed+1013904223)>>>0;
  return seed%limit;
}
function job(count,mix) {
  return Array.from({length:count},(_,ordinal)=>{
    const base=mix===0?40:random(100)<48?60:40;
    const h=(random(33)===0 && mix?50:40)*72/25.4;
    return {base,w:(80+base)*72/25.4,h,faction:mix===2?String(random(5)):"A",ordinal};
  });
}
for(let i=0;i<240;i++) {
  const orientation=["auto","portrait","landscape"][Math.floor(i/3)%3];
  const tiles=job(random(80)+1,i%3);
  const results=layouts.map(layout=>layout.arrange(tiles,i%2?"letter":"a4",orientation,true));
  assert.deepEqual(results[1],results[0],"Placement mismatch in job "+i);
}
console.log("240 jobs matched. Median milliseconds per job, baseline and current");
for(const [mix,name] of ["uniform","mixed sizes","mixed factions"].entries()) {
  const tiles=job(180,mix);
  const samples=[[],[]];
  for(let batch=0;batch<9;batch++) {
    for(const index of [batch%2,1-batch%2]) {
      const start=performance.now();
      for(let i=0;i<8;i++) layouts[index].arrange(tiles,"letter","auto",true);
      samples[index].push((performance.now()-start)/8);
    }
  }
  console.log(name,samples.map(times=>times.sort((a,b)=>a-b)[4]));
}
