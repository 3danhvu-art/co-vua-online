import { Chess } from 'chess.js';
import { type GameSnapshot, type RoomOptions, replay } from 'shared';
import { expect, it } from 'vitest';
import { Lobby, type Connection } from './lobby';

const opening = 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Nb8 d4 Nbd7'.split(' ');

async function play(moves: string[], room: boolean, casual = false) {
  const finished: GameSnapshot[] = [];
  let current: GameSnapshot | undefined;
  const lobby = new Lobby({now: () => 0, random: () => 0, onFinished: g => { finished.push(g); }});
  const connection: Connection = {
    send(event, ...args) { if (event === 'game:state') current = args[0] as GameSnapshot; },
    close() {},
  };
  for (const id of ['white','black']) lobby.connect({userId:id, name:id, rating:1200}, connection);
  const mode = casual ? 'casual' : 'ranked';
  if (room) {
    const options: RoomOptions = {mode, timeControl:{baseMinutes:5,incrementSeconds:3}, color:'w', style:'classic'};
    lobby.createRoom('white',options);
    lobby.joinRoom('black',lobby.roomOf('white')!.code);
  } else {
    lobby.joinQueue('white',mode);
    lobby.joinQueue('black',mode);
  }
  const id = current!.id;
  const chess = new Chess();
  for (const san of moves) {
    const move = chess.move(san);
    lobby.act(move.color === 'w' ? 'white' : 'black', id, (g,c,now) => g.move(c,{from:move.from, to:move.to},now));
  }
  for (const user of ['white','black','white']) lobby.act(user,id,(g,c,now) => g.offerDraw(c,now));
  await Promise.resolve();
  expect(finished).toHaveLength(1);
  expect(finished[0].moves).toEqual(moves);
  expect(replay(finished[0].moves).fen()).toBe(chess.fen());
  return finished[0];
}

for (const room of [false,true]) {
  it.each([0, 18, 19, 20])('ranked '+(room?'room':'queue')+' agreement at %i plies', async n => {
    expect(await play(opening.slice(0,n),room)).toMatchObject({
      rated:n>=20, result:{winner:null,reason:'agreement'},
    });
  });
}
it('does not affect a rule-based draw or rate casual games', async () => {
  const cycle = ['Nf3','Nf6','Ng1','Ng8'];
  expect(await play([...cycle,...cycle],false)).toMatchObject({rated:true,result:{reason:'threefold'}});
  expect(await play(opening,true,true)).toMatchObject({rated:false,result:{reason:'agreement'}});
});
