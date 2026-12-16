// Generate the immutable SQL registry for launch v1 from the reviewed practice
// fixtures. Changing an answer requires a NEW rule version and migration.
import {readFileSync} from 'node:fs';
const src = readFileSync(new URL('../web/src/events/sunMoonPuzzles.ts',import.meta.url),'utf8');
const entries = Array.from(src.matchAll(/puzzle\('(sun|moon)', (\d+), (\d+), '([\dA-Za-z]+)', '([^']+)', '([^']+)'\)/g));
if (entries.length !== 40 || new Set(entries.map(([,side,n])=>side+n)).size !== 40) throw new Error('Expected the reviewed 40 unique puzzles.');
const q = s => "'" + s.replaceAll("'","''") + "'";
console.log('insert into sun_moon_private.puzzles (version, id, banner, number, fen, source_id, line) values');
console.log(entries.map(([,side,n,_rating,source,fen,line])=>{
  const moves=line.split(' ');
  if (moves.length>7||moves.length%2===0||moves.some(m=>!m.match(/^[a-h][1-8][a-h][1-8]$/))) throw Error(source);
  return "  ('sm-v1',"+[q('sm-v1-'+side+'-'+n.padStart(2,'0')),q(side),n,q(fen),q(source),'array['+moves.map(q).join(',')+']'].join(',')+')';
}).join(',\n')+';');
