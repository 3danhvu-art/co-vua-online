const fs=require('fs'),p=require('path'),{createRequire}=require('module'),crypto=require('crypto');
const refs=['3ee0e95','6079986','e66b78f','7033b55'],dirs=Object.fromEntries(refs.map(r=>[r,process.env['SRC_'+r]||p.join(process.cwd(),r)]));
const stable=o=>o===null||typeof o!=='object'?o:Array.isArray(o)?o.map(stable):Object.fromEntries(Object.keys(o).sort().map(k=>[k,stable(o[k])]));
const sha=o=>crypto.createHash('sha256').update(JSON.stringify(stable(o))).digest('hex');
const api={};
for(const [ref,dir] of Object.entries(dirs)){
 const f=require('esbuild').buildSync({stdin:{resolveDir:dir+'/shared/src/weird',contents:"export * from './game'; export * from './loadout'; export {DECK_PRESETS} from './cards/catalog';"},platform:'node',format:'cjs',bundle:true,nodePaths:[process.cwd()+'/node_modules'],write:false}).outputFiles[0].text;
 const m={exports:{}}; new Function('require','module','exports',f)(createRequire(p.resolve('node_modules/esbuild/package.json')),m,m.exports); api[ref]=m.exports;
}
const old=api['3ee0e95'],loads={w:old.presetFor('w',old.PRESETS[0]),b:old.presetFor('b',old.PRESETS[0])};
const castles=['b1c3','h7h6','d2d3','h6h5','c1e3','h5h4','d1d2','g7g6','e1c1','d1d1'].map((s,i)=>({from:s.slice(0,2),to:s.slice(2),...(i===8?{via:'forceCastle'}:{})}));
const cases=[];
for(const n of [8,9,10])cases.push({id:'castle-v2-'+['before','pending','pass'][n-8],v:2,white:loads.w,black:loads.b,moves:castles.slice(0,n)});
const rows=JSON.parse(fs.readFileSync(process.env.ICE_PROBES||'ice-inputs.json'));
for(const row of rows)cases.push({id:'ice-v3-'+row.seed,...row.saved});
for(const rules of [2,3]){
 const decks={w:old.DECK_PRESETS[1].deck,b:old.DECK_PRESETS[0].deck};
 let chosen=false;
 for(let seed=1;seed<300 && !chosen;seed++){
 const x=old.newWeirdGame(loads,{seed,decks,cardRules:rules}); if(x.weather.kind==='ice')continue;
 const hand=x.cards.w.hand.indexOf('fog'); if(hand<0)continue;
 const steps=[{card:'fog',hand},{from:'e7',to:'e5'},{from:'e2',to:'e4'}]; try{old.replayWeird(loads,steps,seed,decks,rules)}catch{continue}
 for(const n of [0,1,3])cases.push({id:'fog-r'+rules+'-'+n,v:3,white:loads.w,black:loads.b,decks,cardRules:rules,seed,moves:steps.slice(0,n)}); chosen=true;
 }if(!chosen)throw new Error('no fog fixture for '+rules);
}
const run=(ref,c)=>{
 const a=api[ref],s=a.newWeirdGame({w:c.white,b:c.black},{seed:c.seed,decks:c.decks,cardRules:c.cardRules});
 let state=s, events=[], notes=[];for(let i=0;i<c.moves.length;i++){const x=a.playAction(state,c.moves[i]); if(!x||x==='forbidden'){return {ok:false,index:i+1,action:c.moves[i]}}state=x.state;events.push(x.events);notes.push(x.notation)}
 let whole=a.replayWeird({w:c.white,b:c.black},c.moves,c.seed,c.decks,c.cardRules); if(sha(whole.state)!==sha(state)||whole.played.length!==c.moves.length)throw Error('incremental mismatch');
 const {board,cards,turn,castling,ep,weather,extra,halfmove,fullmove}=state;
 return {ok:true,projected:sha({board,cards,turn,castling,ep,weather,extra,halfmove,fullmove,events,notes}),board:sha(board),cards:sha(cards),weather:sha(weather),events:sha(events),turn,extra,cardRules:cards?.rules??null,canPass:a.weirdCanPass(state),handW:cards?.w?.hand,handB:cards?.b?.hand,weatherKind:weather?.kind};
}
const results=cases.map(({id,...save})=>({id,save,results:Object.fromEntries(refs.map(ref=>[ref,run(ref,save)]))}));
fs.writeFileSync('native.json',JSON.stringify(results,null,2)+'\n');
for(const {id,save,results:r} of results)console.log([id,save.seed??'-',...Object.values(r).map(x=>x.ok?[x.projected.slice(0,10),x.turn,x.canPass]:[x.index, x.action.from+x.action.to])]);
