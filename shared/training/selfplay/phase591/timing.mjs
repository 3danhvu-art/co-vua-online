// Run after the paired replay. Both engines are esbuild bundles in Node.
import { createRequire } from 'node:module';
import { resolve, join } from 'node:path';
import { build } from 'esbuild';
import { PerformanceObserver } from 'node:perf_hooks';
import { setImmediate } from 'node:timers/promises';
import { fixtures } from './fixtures.ts';

const folder = resolve(process.argv[2]);
const require = createRequire(import.meta.url);
const matched = process.argv[3] === 'matched';
const ids = [9037,12268,12514,12839,12842];
if(!matched) ids.push(12772);
const samples = fixtures('shared/training/selfplay',ids);
await build({entryPoints:['shared/src/weird/engine.ts'],platform:'node',bundle:true,outfile:join(folder,'candidate.cjs')});
const engines = ['baseline','candidate'].map(name=>require(join(folder,name+'.cjs')).analyseWeird);
const result=[];
let gcMs=0;
const observer=new PerformanceObserver(list=>{
  for(const e of list.getEntries()) gcMs+=e.duration;
});
observer.observe({entryTypes:['gc']});
const mb=()=>+(process.memoryUsage().heapUsed/1048576).toFixed(2);
for(let pass=-1;pass<4;pass++) for(const version of pass%2 ? [1,0]:[0,1]){
  global.gc();
  await setImmediate();
  await setImmediate();
  const before=mb(), rows=[];
  gcMs=0;
  for(const {id,state,played} of samples) {
    const cpu=process.cpuUsage(), t=performance.now();
    const r=engines[version](state,{played,mode:'review',profile:'browser',maxDepth:3,maxNodes:matched ? 32768 : 4096,now:()=>0});
    if(matched && r.depth!==3) throw Error('Incomplete: '+id);
    const wallMs=Math.round(performance.now()-t), used=process.cpuUsage(cpu);
    rows.push({id,depth:r.depth,nodes:r.nodes,hits:r.reusedLeaves??0,wallMs,cpuMs:Math.round((used.user+used.system)/1000)});
  }
  await setImmediate();
  await setImmediate();
  const gc=+gcMs.toFixed(1),end=mb();
  global.gc();
  if(pass>=0)result.push({pass,version:version?'5.9.1':'5.9',beforeMiB:before,endMiB:end,afterGCMiB:mb(),gcMs:gc,rows});
}
observer.disconnect();
console.log(JSON.stringify(result,null,2));
