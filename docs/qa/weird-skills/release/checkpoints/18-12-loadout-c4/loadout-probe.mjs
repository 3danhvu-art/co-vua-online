// Run from a clean checkout of 7033b55d910241110c26567e7fc1e34aa8a5b473:
//   node --import tsx /path/to/loadout-probe.mjs > results.json
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {execSync} from "node:child_process";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
const sha=execSync("git rev-parse HEAD",{encoding:"utf8"}).trim();
assert.equal(sha,"7033b55d910241110c26567e7fc1e34aa8a5b473");
assert.equal(execSync("git status --porcelain -- shared/src",{encoding:"utf8"}).trim(),"");
const M=await import(pathToFileURL(resolve("shared/src/weird/index.ts")));
const {loadoutErrors,mirrorLoadout,newWeirdGame,playAction,weirdLegalMoves,parseSquare,nameOf,deckErrors,DECK_PRESETS,ABILITY_CODES,replayWeird}=M;
const obj=a=>({from:a.slice(0,2),to:a.slice(2,4)});
const apply=(s,a)=>{const r=playAction(s,a);assert.ok(r&&r!=="forbidden",JSON.stringify(a));return r};
const dest=(s,sq)=>[...new Set(weirdLegalMoves(s).filter(m=>m.from===parseSquare(sq)&&m.kind!=="pass").map(m=>nameOf(m.to)))].sort();
const move=x=>({from:nameOf(x.from),to:nameOf(x.to),via:x.kind,...(x.promotion?{promotion:x.promotion}:{})});
const other=(s,excluded=[])=>{for(const m of weirdLegalMoves(s)){if(m.kind==="pass"||excluded.includes(nameOf(m.from))||excluded.includes(nameOf(m.to)))continue;const a=move(m),r=playAction(s,a);if(r&&r!=="forbidden")return [a,r.state]}throw Error("No other move")};
const digest=s=>createHash("sha256").update(JSON.stringify(s)).digest("hex");
const compact=p=>p?{id:p.id,type:p.type,color:p.color,wait:p.wait,spent:p.spent,labWard:p.labWard??null,labQuiet:!!p.labQuiet,labStun:!!p.labStun}:null;
const d=DECK_PRESETS[0].deck;assert.deepEqual(deckErrors(d),[]);
const rs=[];
for(const side of ["w","b"])for(const p of ["r","n"])for(const att of ["plain","break"])for(const seed of [7,29,145]) {
 const startW=p==="r"?"a1":"b1",defBase={c2:["boom"],d2:["zombie"],e2:["bash"],f2:["fear"],[startW]:["shield"],f1:["break"],e1:["quick"],h1:["castle"]};
 const atkBase=att==="break"?{c2:["boom"],d2:["zombie"],e2:["bash"],f2:["fear"],a1:["castle"],b1:["jump"],e1:["quick"],f1:["break"]}:{c2:["boom"],d2:["zombie"],e2:["bash"],f2:["fear"],b1:["break"],a1:["castle"],e1:["quick"],h1:["jump"]};
 const loadouts=side==="w"?{w:defBase,b:mirrorLoadout(atkBase)}:{w:atkBase,b:mirrorLoadout(defBase)};
 assert.deepEqual(loadoutErrors("w",loadouts.w),[]);assert.deepEqual(loadoutErrors("b",loadouts.b),[]);
 const tc={w:{r:["a2a4","e7e5","a1a3","f8a3"],n:["b1c3","e7e6","a2a3","f8b4","h2h3","b4c3"]},b:{r:["h2h3","a7a5","e2e4","a8a6","f1a6"],n:["h2h3","b8c6","e2e3","a7a6","f1b5","h7h6","b5c6"]}}[side][p];
 const cap=obj(tc.at(-1)),idx=parseSquare(cap.to),decks={w:d,b:d};
 let s=newWeirdGame(loadouts,{seed,decks});assert.equal(s.board.filter(q=>q?.labWard).length,0);
 for(const a of tc.slice(0,-1)){s=apply(s,obj(a)).state;assert.equal(s.board.filter(q=>q?.labWard).length,0);}
 const target=s.board[idx];assert.ok(target.abilities.includes("shield"));const entry=s.board[parseSquare(cap.from)];assert.equal(entry.abilities.includes("break"),att==="break");const main=apply(s,cap);
 assert.equal(digest(replayWeird(loadouts,tc.map(obj),seed,decks).state),digest(main.state));
 const ts=main.state.board[idx],ordinary=dest(main.state,cap.to);
 if(att==="plain"){assert.equal(ts.id,target.id);assert.equal(ts.wait,1);assert.deepEqual(ordinary,[]);assert.equal(ts.labQuiet,undefined);}
 else {assert.equal(ts.id,entry.id);assert.equal(ts.labStun,undefined);assert.ok(ts.spent.includes("break"));}
 const [otherMove]=other(main.state,[cap.to,cap.from]);
 const lab=[];
 for(const ward of ["shield","rebound"]){
   // Same pre-capture board and seed, BUT replace real legacy skill with a fixture-only ward. Not player reachable.
   const board=[...s.board];board[idx]={...target,abilities:target.abilities.filter(x=>x!=="shield"),labWard:ward};
   const r=apply({...s,board},cap),after=r.state.board[idx],a=att==="break"?cap.to:cap.from;
   const row={injected:ward,victimSurvived:after.id===target.id,destinationsImmediatelyAfter:after.color===r.state.turn?dest(r.state,cap.to):null,wardEvent:r.events.find(x=>x.type==="labWard")??null};
   if(att==="plain"&&ward==="shield"){assert.equal(after.labQuiet,true);const expected={w:{r:["a2","b3"],n:["b3","c4","d3"]},b:{r:["a7","b6"],n:["b6","c5","d6"]}}[side][p];assert.deepEqual(row.destinationsImmediatelyAfter,expected);row.acceptedFromPostCapture=expected.filter(to=>{const z=playAction(r.state,{from:cap.to,to});return z&&z!=="forbidden"});assert.deepEqual(row.acceptedFromPostCapture,expected);}
   assert.equal(row.victimSurvived,att!=="break");
   if(ward==="rebound"){
      const [a1,s1]=other(r.state,[a,cap.from,cap.to]);const stressed=s1.board[parseSquare(a)];assert.equal(s1.turn,entry.color);assert.equal(stressed.id,entry.id);assert.equal(stressed.labStun,true);assert.deepEqual(dest(s1,a),[]);
      const [a2,s2]=other(s1,[a,cap.from,cap.to]),[a3,s3]=other(s2,[a,cap.from,cap.to]);assert.equal(s3.turn,entry.color);assert.ok(!s3.board[parseSquare(a)]?.labStun);const moves=dest(s3,a);assert.ok(moves.length>0);row.stun={square:a,nextOwnTurnMoves:[],afterStunMoves:moves,followup:[a1,a2,a3]};
   }
   lab.push(row);
 }
 rs.push({seed,side,defender:p,attacker:att,validatedLoadouts:loadouts,moves:tc,weather:s.weather.kind,boardAtContact:s.board.map(x=>x?x.color+x.type:null),stateDigest:digest(main.state),live:{after:compact(ts),attackerAtSource:compact(main.state.board[parseSquare(cap.from)]),ownDestinations:ts.color===main.state.turn?ordinary:null,otherMove,events:main.events.filter(x=>["shield","labWard","capture","ignore"].includes(x.type))},fixtureControls:lab});
}
console.log(JSON.stringify({candidate:sha,entry:"newWeirdGame → playAction; independent replayWeird from identical inputs",catalog:ABILITY_CODES,decks:"DECK_PRESETS[0] both; default card rules",cases:rs.length,rows:rs},null,2));
