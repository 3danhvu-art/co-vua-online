// Run from a clean checkout of 4497584ce94ebe0954eb307bae6d5a4451f1ab7d:
//   node --import tsx /path/to/loadout-probe.mjs > results.json
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {execSync} from "node:child_process";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
const sha=execSync("git rev-parse HEAD",{encoding:"utf8"}).trim();
assert.equal(sha,"4497584ce94ebe0954eb307bae6d5a4451f1ab7d");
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
for(const side of ["w","b"])for(const p of ["r","n"])for(const att of ["plain","break"])for(const ward of ["shield","rebound"])for(const seed of [7,29,145]) {
 const startW=p==="r"?"a1":"b1",defBase={c2:["boom"],d2:["zombie"],e2:["bash"],f2:["fear"],[startW]:[ward],f1:["break"],e1:["quick"],h1:["castle"]};
 const atkBase=att==="break"?{c2:["boom"],d2:["zombie"],e2:["bash"],f2:["fear"],a1:["castle"],b1:["jump"],e1:["quick"],f1:["break"]}:{c2:["boom"],d2:["zombie"],e2:["bash"],f2:["fear"],b1:["break"],a1:["castle"],e1:["quick"],h1:["jump"]};
 const loadouts=side==="w"?{w:defBase,b:mirrorLoadout(atkBase)}:{w:atkBase,b:mirrorLoadout(defBase)};
 assert.deepEqual(loadoutErrors("w",loadouts.w,4),[]);assert.deepEqual(loadoutErrors("b",loadouts.b,4),[]);
 const tc={w:{r:["a2a4","e7e5","a1a3","f8a3"],n:["b1c3","e7e6","a2a3","f8b4","h2h3","b4c3"]},b:{r:["h2h3","a7a5","e2e4","a8a6","f1a6"],n:["h2h3","b8c6","e2e3","a7a6","f1b5","h7h6","b5c6"]}}[side][p];
 const cap=obj(tc.at(-1)),idx=parseSquare(cap.to),decks={w:d,b:d};
 let s=newWeirdGame(loadouts,{seed,decks,ruleset:4});assert.equal(s.board.filter(q=>q?.labWard).length,0);
 for(const a of tc.slice(0,-1)){s=apply(s,obj(a)).state;assert.equal(s.board.filter(q=>q?.labWard).length,0);}
 const target=s.board[idx],entry=s.board[parseSquare(cap.from)],r=apply(s,cap),after=r.state.board[idx],sq=att==="break"?cap.to:cap.from;const errs=[],stun=[];
 if((att==="plain")!==(after.id===target.id))errs.push('block/capture');
 if(att==="break"&&(!after.spent.includes('break')||after.id!==entry.id))errs.push('break');
 const expected={w:{r:["a2","b3"],n:["b3","c4","d3"]},b:{r:["a7","b6"],n:["b6","c5","d6"]}}[side][p];
 const recMoves=att==="plain"&&ward==="shield"?dest(r.state,cap.to):null;
 if(recMoves&&(JSON.stringify(expected)!==JSON.stringify(recMoves)||!expected.every(to=>{const z=playAction(r.state,{from:cap.to,to});return z&&z!=='forbidden'})))errs.push('plus');
 const [a1,s1]=other(r.state,[cap.to,cap.from]);if(ward==="rebound"){const next=dest(s1,sq);const [a2,s2]=other(s1,[cap.to,cap.from]),[a3,s3]=other(s2,[cap.to,cap.from]);const free=dest(s3,sq);if(next.length||!free.length)errs.push('rebound-stun');stun.push({sq,next,free,moves:[a1,a2,a3]});}
 rs.push({seed,side,p,ward,att,tc,recMoves,expected:recMoves?expected:null,otherMove:a1,stun,errs});
}
console.log(JSON.stringify({sha,cases:rs.length,pass:rs.filter(r=>!r.errs.length).length,failures:rs.filter(r=>r.errs.length),rows:rs},null,2));

