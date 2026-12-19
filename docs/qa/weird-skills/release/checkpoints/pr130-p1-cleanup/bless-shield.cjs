const {weirdFromFen,withSeen,playAction,weirdStatus,labShieldSacrificeMoves}=require('./shared/src/weird/game'); const {parseSquare,spend}=require('./shared/src/weird/board'); const {applyBless}=require('./shared/src/weird/abilities/bless'); const {blessCanAct,legalMoves}=require('./shared/src/weird/moves');
for(const [side,fen,src,pawn,dst] of [
['w','r5nk/5K2/5NP1/8/8/8/8/4rr2 w - - 0 1','f6','g6','g7'],['b','4RR2/8/8/8/8/5np1/5k2/R5NK b - - 0 1','f3','g3','g2']]){
  let base=weirdFromFen(fen);let board=base.board.slice(); let b=parseSquare(src),q=parseSquare(pawn);
  board[b]={...board[b],abilities:['bless']};board[q]={...board[q],abilities:['shield'],fear:3};const prior=withSeen({...base,board,ruleset:4});
  const denied=playAction(prior,{bless:src});const n=board.slice();n[b]=spend(n[b],'bless');applyBless(n,b,[]);
  const projected=withSeen({...base,board:n,ruleset:4}); const win=playAction(projected,{from:pawn,to:dst,breakOwnShield:true});
  console.log(JSON.stringify({side,fen,src,pawn,dst,prior:weirdStatus(prior),blessCanAct:blessCanAct(prior),blessResult:denied===null?'null':'accepted',ordinaryAfter:legalMoves(projected).length,selfBreakAfter:labShieldSacrificeMoves(projected).length,statusAfterSacrifice:win && win!=='forbidden' ? weirdStatus(win.state):win}));
}
