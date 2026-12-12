/** Mã 12 lá bài, theo thứ tự bảng mục 3 của spec. */
export type CardCode =
  | 'cool'
  | 'shorten'
  | 'weaken'
  | 'cleanse'
  | 'breakTile'
  | 'shiftTile'
  | 'stun'
  | 'expose'
  | 'supply'
  | 'reinforce'
  | 'ghost'
  | 'fog';

/** Bộ bài của một bên (thứ tự không quan trọng, sẽ được xáo theo hạt giống ván). */
export type Deck = readonly CardCode[];

export type CardGroup = 'reduce' | 'remove' | 'convert' | 'boost' | 'control' | 'draw';
