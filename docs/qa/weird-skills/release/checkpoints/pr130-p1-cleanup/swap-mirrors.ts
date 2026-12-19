import {setup,at} from './shared/src/weird/test-utils';
import {parseSquare} from './shared/src/weird/board';
import {playAction} from './shared/src/weird/game';
import {resolveMove,hiddenFrom} from './shared/src/weird/cards/hidden';
import {withCards} from './shared/src/weird/cards/test-utils';
import {weirdView} from './shared/src/weird/view';
const rows = [];
for (const color of ['b','w'] as const) for (const fog of [false,true]) for (const equipped of [false,true]) for (const ruleset of [undefined,4] as const) {
 const opp = color==='b'?'w':'b', from=color==='b'?'a5':'a4', to=color==='b'?'a3':'a6', between=color==='b'?'a4':'a5', fen=color==='b'?'7k/8/8/r7/P7/r7/8/7K b - - 0 1':'7k/8/R7/p7/R7/8/8/7K w - - 0 1';
 const s=withCards({...setup(fen,equipped?{[from]:['swap']}:{}),ruleset},c=>({...c,fog:fog?{color:opp,left:6}:null}));
 const before=JSON.stringify(s), chosen={from:parseSquare(from)!,to:parseSquare(to)!,kind:'swap' as const};
 const res=resolveMove(s,chosen),a=playAction(s,{from,to,via:'swap'}),visible=!hiddenFrom(s,color).has(parseSquare(between)!), view=weirdView(s,color);
 const should=ruleset===4&&equipped, success=!!a&&a!=='forbidden', consistent=should===success&&(should?res.kind==='real'&&a&&a!=='forbidden'&&at(a.state,to)?.id===at(s,from)?.id&&at(a.state,from)?.id===at(s,to)?.id&&a.state.turn===opp&&!a.events.some(e=>e.type==='bump'):res.kind==='forbidden')&&visible===!fog&&!!at(view,between)===visible&&before===JSON.stringify(s);
 rows.push({color,ruleset:ruleset??'legacy',fog,equipped,expected:should?'swap':'reject',applied:success,visible,ok:!!consistent});
}
console.log(JSON.stringify(rows,null,2)); if(rows.some(r=>!r.ok))process.exit(1);
