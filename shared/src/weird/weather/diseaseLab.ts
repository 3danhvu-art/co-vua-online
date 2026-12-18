import { nameOf, rankOf, type Castling, type Piece, type WeirdState } from '../board';
import type { WeirdEvent } from '../moves';
import { blessGuard, blessOnDeath } from '../abilities/bless';
import { nextInt } from './rng';

export type LabTileKind = 'acid' | 'corrosion' | 'vaccine';
export type LabDisease = {
  ply: number;
  tiles: readonly { square: number; kind: LabTileKind; left: number }[];
  seed?: number;
  rng?: number;
};
export const diseaseDuration = { acid: 12, corrosion: 10, vaccine: 6 } as const;
export const diseaseQuotas = (ply: number) => ({
  acid: ply >= 120 ? 3 : ply >= 60 ? 2 : 1,
  corrosion: ply >= 100 ? 5 : ply >= 70 ? 4 : ply >= 30 ? 3 : 2,
  vaccine: 4,
});

// Tạo một ảnh chụp của phòng thử, không lập lịch xuất hiện cho game chính.
export function labDiseaseSnapshot(seed: number, ply = 0): LabDisease {
  let rng = seed >>> 0;
  const tiles: LabDisease['tiles'][number][] = [];
  const used = new Set<number>();
  const counts = diseaseQuotas(ply);
  const add = (kind: LabTileKind, squares: readonly number[]) => {
    for (const square of squares) {
      used.add(square);
      tiles.push({square,kind,left:diseaseDuration[kind]});
    }
  };
  const draw = <T,>(pool:readonly T[]):T => {
    if (!pool.length) throw new Error('Không đủ ô cho fixture thời tiết');
    const [index, next] = nextInt(rng,0,pool.length-1);
    rng=next;
    return pool[index];
  };
  const board = Array.from({length:64},(_,i)=>i);
  const origins = board.filter(sq=>rankOf(sq)<7 && sq%8<7).map(sq=>[sq,sq+1,sq+8,sq+9]);
  for (let i=0;i<counts.acid;i++) add('acid',draw(origins.filter(box=>box.every(sq=>!used.has(sq)))));
  for (let i=0;i<counts.corrosion;i++) add('corrosion',[draw(board.filter(sq=>!used.has(sq)))]);
  for (let half=0;half<2;half++) {
    for (let i=0;i<counts.vaccine/2;i++) add('vaccine',[draw(board.filter(sq=>Number(rankOf(sq)>=4)===half&&!used.has(sq)))]);
  }
  return {ply,tiles,seed,rng};
}

type Hit = { square: number; moverId: string; poison: number };
const cornerRights: Record<string, keyof Castling> = { a1:'wq', h1:'wk', a8:'bq', h8:'bk' };

/** Clock của fixture: tick sau đúng một nước chung hợp lệ. Không tự mở đợt mới. */
export function tickLabDisease(board: (Piece|null)[], state: WeirdState, castling: Castling, events: WeirdEvent[], hit?: Hit): LabDisease | undefined {
  const wx=state.labDisease;
  if (!wx) return;
  const overlay = new Map(wx.tiles.filter(t=>t.left>0).map(t=>[t.square,t.kind]));
  board.forEach((piece,square)=>{
    if (!piece) return;
    const tile = overlay.get(square);
    const previousAcid=piece.labAcid??0, previousPoison=piece.labPoison??0;
    let acid=previousAcid, recovery=piece.labAcidRecovery??0;
    const transfer=hit?.moverId===piece.id&&hit.square===square?hit.poison:0;
    let poison=previousPoison+transfer+(tile==='corrosion'?4:0);
    if (tile==='acid') {
      acid=Math.min(6,acid+1);
      recovery=0;
    } else if (state.turn===piece.color && acid>0) {
      if (recovery===1) { acid--; recovery=0; }
      else recovery=1;
    }
    // Ban Phước (ruleset 4) chặn lần nhiễm axit/độc mới (kể cả độc nhận qua cú ăn).
    const exposed={...piece,labAcid:acid,labPoison:poison}, saved=blessGuard(piece,exposed);
    if (saved!==exposed) { board[square]=saved; return; }
    if (tile==='vaccine') {
      if (acid || poison) events.push({type:'labDisease',effect:'vaccine',piece:piece.id,square:nameOf(square),acid,poison});
      acid=0; poison=0; recovery=0;
    }
    if (poison>=100 && piece.type!=='k') {
      board[square]=null;
      const corner = cornerRights[nameOf(square)];
      if (corner && piece.type==='r') castling[corner]=false;
      events.push({type:'labDisease',effect:'lost',piece:piece.id,square:nameOf(square),acid,poison});
      if (state.ruleset===4) blessOnDeath(board,square,piece,events);
      return;
    }
    if (poison>=100 && previousPoison<100 && piece.type==='k') {
      events.push({type:'labDisease',effect:'kingLocked',piece:piece.id,square:nameOf(square),acid,poison});
    }
    if (acid!==previousAcid || poison!==previousPoison || recovery!==(piece.labAcidRecovery??0)) {
      board[square]={...piece,labAcid:acid,labPoison:poison,labAcidRecovery:recovery};
    }
  });
  return {...wx,ply:wx.ply+1,tiles:wx.tiles.flatMap(t=>t.left>1?[{...t,left:t.left-1}]:[])};
}
