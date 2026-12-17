// Linux only. Throttle our own isolated Chromium process group, not just
// the page's main thread. Check the achieved ratio inside a dedicated Worker.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fixtures } from './fixtures.ts';

const ids = [12711,12977,13383,13457,12268,12772];
const samples = fixtures('shared/training/selfplay',ids);
const folder = resolve(process.argv[2] ?? '.');
const repeats = Number(process.argv[3] ?? 1);
const rates = process.argv.slice(4).map(Number);
const source = (await build({entryPoints:[resolve(folder,'web/src/weird/analysis.worker.ts')],
  alias:{shared:resolve(folder,'shared/src/index.ts')},bundle:true,platform:'browser',
  format:'iife',write:false,logLevel:'silent'})).outputFiles[0].text;
const server = await chromium.launchServer({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
const pid = server.process().pid;
const results = [];
// A short on/off cycle simulates a scheduling quota, not a mobile CPU.
function pace(rate) {
  if (rate===1) return ()=>{};
  assert([2,4,6].includes(rate));
  const group = Number(readFileSync('/proc/'+pid+'/stat','utf8').split(') ')[1].split(' ')[2]);
  assert(pid>1 && group===pid);
  let timer;
  function run() {
    process.kill(-pid,'SIGCONT');
    timer = setTimeout(()=>{
      process.kill(-pid,'SIGSTOP');
      timer = setTimeout(run,5*(rate-1));
    },5);
  }
  run();
  return ()=>{clearTimeout(timer);process.kill(-pid,'SIGCONT');};
}
try {
  const browser = await chromium.connect(server.wsEndpoint());
  const page = await browser.newPage();
  page.setDefaultTimeout(20000);
  async function calibrate(){
    return page.evaluate(async()=>{
      const url=URL.createObjectURL(new Blob([`onmessage=()=>{
        let x=13;
        const t=performance.now();
        for(let i=0;i<50000000;i++) x=(Math.imul(x,1664525)+1013904223)|0;
        postMessage([performance.now()-t,x]);
      }`],{type:'text/javascript'}));
      const w=new Worker(url);
      const times=[];
      try {
        for(let i=0;i<4;i++) {
          const [ms] = await new Promise((resolve,reject)=>{
            w.onmessage=e=>resolve(e.data); w.onerror=e=>reject(Error(e.message)); w.postMessage(0);
          });
          if(i)times.push(ms);
        }
        return Math.round(times.sort((a,b)=>a-b)[1]*10)/10;
      } finally {w.terminate();URL.revokeObjectURL(url);}
    });
  }
  const reference=await calibrate();
  for(const rate of rates.length ? rates : [1,2,4,6]){
    const release=pace(rate);
    try {
      const ms=await calibrate();
      const ratio=+(ms/reference).toFixed(2);
      console.error({rate,reference,ms,ratio});
      assert(rate===1 || ratio>1+(rate-1)*0.55,'Worker throttling not confirmed');
      const rows=[];
      for(let pass=0;pass<repeats;pass++) for(const {id,state,played} of samples) {
        const metrics=await page.evaluate(async({source,state,played})=>{
          const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
          let last=await new Promise(resolve=>requestAnimationFrame(resolve));
          const frames=[];
          let raf, timer, firstMs, third;
          function frame(t){frames.push(t-last);last=t;raf=requestAnimationFrame(frame);}
          raf=requestAnimationFrame(frame);
          const start=performance.now();
          const w=new Worker(url);
          try{
            const result=await new Promise((resolve,reject)=>{
              timer=setTimeout(()=>reject(Error('Worker timeout')),20000);
              w.onerror=e=>reject(Error(e.message));
              w.onmessage=({data})=>{
                firstMs??=Math.round(performance.now()-start);
                if(data.depth===3)third=[data.score,data.playedScore];
                if(!data.searching)resolve(data);
              };
              w.postMessage({state,played,mode:'review',progress:true});
            });
            const ms=Math.round(performance.now()-start);
            await new Promise(resolve=>requestAnimationFrame(resolve));
            frames.sort((a,b)=>a-b);
            const quantile=q=>+frames[Math.ceil(frames.length*q)-1].toFixed(1);
            const hits=result.reusedLeaves??0;
            return {firstMs,ms,depth:result.depth,nodes:result.nodes,hits,visits:result.nodes+hits,third,
              fps:+(frames.length*1000/frames.reduce((a,b)=>a+b,0)).toFixed(1),
              p95:quantile(.95),p99:quantile(.99),over50:frames.filter(t=>t>50).length};
          }finally{clearTimeout(timer);cancelAnimationFrame(raf);w.terminate();URL.revokeObjectURL(url);}
        },{source,state,played});
        assert(metrics.nodes<=120000);
        rows.push({pass,id,...metrics});
        console.error(rate,pass,id,metrics.ms,metrics.depth);
      }
      results.push({rate,reference,ms,ratio,rows});
    } finally {release();}
  }
  console.log(JSON.stringify({chromium:browser.version(),results},null,2));
  await browser.close();
} finally {await server.close();}
