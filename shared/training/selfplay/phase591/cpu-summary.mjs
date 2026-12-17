import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const runs=process.argv.slice(2).map(file=>JSON.parse(readFileSync(file,'utf8')));
assert(runs.length>0);
function stats(values) {
  const a=values.slice().sort((x,y)=>x-y);
  const mid=Math.floor(a.length/2);
  return {min:a[0],median:a.length%2?a[mid]:(a[mid-1]+a[mid])/2,max:a.at(-1)};
}
const summary=[];
for(const rate of [1,2,4,6]){
  const tests=runs.map(run=>run.results.find(r=>r.rate===rate));
  const rows=tests.flatMap(t=>t.rows);
  assert(tests.every(t=>rate===1 || t.ratio>1+(rate-1)*0.55));
  const ids=[12711,12977,13383,13457,12268,12772];
  const positions=ids.map(id=>{
    const group=rows.filter(r=>r.id===id);
    assert.equal(group.length,rows.length/ids.length);
    for(const r of group){
      assert(r.nodes<=120000 && r.depth<=16 && r.hits<=4096);
      assert.equal(r.visits,r.nodes+r.hits);
      if(r.depth>=3){
        assert(r.third);
        if([12711,13383].includes(id)) assert.equal(r.third[0],99997);
        if([12977,13457,12772].includes(id)) assert.equal(r.third[1],-99996);
      }
    }
    const measure=key=>stats(group.map(r=>r[key]));
    return {id,firstMs:measure('firstMs'),ms:measure('ms'),depth:measure('depth'),fps:measure('fps')};
  });
  summary.push({rate,workerRatios:tests.map(t=>t.ratio),runs:rows.length,
    reachedThree:rows.filter(r=>r.depth>=3).length,
    fps:stats(rows.map(r=>r.fps)),firstMs:stats(rows.map(r=>r.firstMs)),elapsed:stats(rows.map(r=>r.ms)),
    worstP95:Math.max(...rows.map(r=>r.p95)),worstP99:Math.max(...rows.map(r=>r.p99)),
    over50:rows.reduce((n,r)=>n+r.over50,0),positions});
}
console.log(JSON.stringify(summary,null,2));
