import fs from 'node:fs';
import { createRequire } from 'node:module';
const req = process.argv[2] ? createRequire(process.argv[2]) : createRequire(import.meta.url);
const { Chess } = req('chess.js');
const spec = JSON.parse(fs.readFileSync(new URL('./fixture.json',import.meta.url)));
function legalRiftMoves(){
  const g=new Chess(spec.riftScene.fen);
  const midRanks='45';
  const spawn=spec.riftScene.spawn;
  const reports=spec.riftScene.moves.map(([ply,from,to])=>{
     const m=g.move({from,to});
     if(!m || m.flags.includes('c'))throw Error('Fixture must use quiet legal player moves');
     if(ply===14){
       if(g.get(to).type!=='p' || to!==spec.riftScene.activeTile || g.get(spawn) || !midRanks.includes(spawn[1]))throw Error('bad demonstrated event');
       g.remove(to); // fixture input: accepted Rift death, not chess.js gameplay.
     }
     return {ply,move:m.san};
  });
  const d=(sq)=>Math.max(Math.abs(sq.charCodeAt(0)-spawn.charCodeAt(0)),Math.abs(+sq[1]-+spawn[1]));
  const piece=g.board().flat().filter(p=>p&&p.type!=='k').sort((a,b)=>d(a.square)-d(b.square));
  if(piece[0].square!==spec.riftScene.neutralAtPly18.to||d(piece[0].square)!==1||d(piece[1].square)===1)throw Error('Nearest must be unique, one legal neutral step');
  return {reports,neutralAfterPly18:{square:piece[0].square,nearestDistance:d(piece[0].square),rivalDistance:d(piece[1].square)}};
}
const x=new Chess(spec.periodicScene.fen);
const [ply,from,to]=spec.periodicScene.move;const m=x.move({from,to});
if(!m||x.get(spec.periodicScene.spawn))throw Error('bad periodic fixture');
console.log(JSON.stringify({core:'chess.js baseline legality; Rift / Shadow remain explicit preview events',periodic:{ply,move:m.san},rift:legalRiftMoves()},null,2));
