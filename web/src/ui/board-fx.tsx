/**
 * Hooks for skin VFX on both boards. Squares carry `data-fx` (space-separated effect names) and one
 * `.wc-fx` layer per effect with `data-fx` and `data-skin` of the skin that should play it.
 * Skins style them in board-effects.css; with no rule for a skin the layers draw nothing.
 */
import { type CSSProperties, useEffect, useState } from 'react';
import type { MoveKind } from '../analysis/judge';
import { HORRORFIC } from './skin';

export type FxSide = 'w' | 'b';
export type Outcome = 'win' | 'lose' | 'draw';
/** Skin per side, set when the player shows the opponent's skin; a missing side uses your own. */
export type SideSkins = Partial<Record<FxSide, string>>;
export type Fx = { name: string; skin: string; side?: FxSide };

/** Longest one-shot effect (move, capture, promote) before its hook is removed. */
export const ONE_SHOT_MS = 1200;

export function outcomeFor(result: { winner: FxSide | null } | null | undefined, you: FxSide): Outcome | undefined {
  if (!result) return undefined;
  return result.winner === null ? 'draw' : result.winner === you ? 'win' : 'lose';
}

/** True for ONE_SHOT_MS after `token` changes to a new non-null value. */
export function useOneShot(token: number | null | undefined) {
  const [live, setLive] = useState<number | null>(null);
  useEffect(() => {
    if (token == null) return;
    setLive(token);
    const timer = window.setTimeout(() => setLive((now) => (now === token ? null : now)), ONE_SHOT_MS);
    return () => window.clearTimeout(timer);
  }, [token]);
  return live !== null && live === token;
}

type Board = {
  own: string;
  sideSkins?: SideSkins;
  /** The move that just landed, while its one-shot effect plays. */
  landed?: { to: string; side: FxSide; capture: boolean; promote: boolean } | null;
  /** King square in check and the side that gave check. */
  check?: { square: string; by: FxSide } | null;
  /** King square of the checkmated side (either side), in that side's skin. */
  mate?: { square: string; side: FxSide } | null;
  judgement?: { square: string; kind: MoveKind } | null;
  result?: { square: string; outcome: Outcome } | null;
};

/** Effects per square, in a fixed order. */
export function boardFx({ own, sideSkins, landed, check, mate, judgement, result }: Board): Record<string, Fx[]> {
  const skinOf = (side: FxSide) => sideSkins?.[side] ?? own;
  const out: Record<string, Fx[]> = {};
  const add = (square: string, name: string, skin: string) => (out[square] ??= []).push({ name, skin });
  if (landed) {
    const skin = skinOf(landed.side);
    const name = landed.capture ? 'capture' : 'move';
    if (skin === HORRORFIC) {
      // A promotion uses its own ritual, including when the pawn captures to promote.
      out[landed.to] = [{ name: landed.promote ? 'promote' : name, skin, side: landed.side }];
    } else {
      add(landed.to, name, skin);
      if (landed.promote) add(landed.to, 'promote', skin);
    }
  }
  if (check) add(check.square, 'check', skinOf(check.by));
  if (mate) add(mate.square, 'mate', skinOf(mate.side));
  if (judgement) add(judgement.square, `eval-${judgement.kind}`, own);
  if (result) add(result.square, `result-${result.outcome}`, own);
  return out;
}

export function fxAttr(effects: readonly Fx[] | undefined): string | undefined {
  return effects?.length ? effects.map((fx) => fx.name).join(' ') : undefined;
}

type PromotionSlide = { from: string; to: string; facing: FxSide };

export function FxLayers({ effects, moveToken, slide }: {
  effects?: readonly Fx[];
  moveToken?: number | null;
  slide?: PromotionSlide;
}) {
  return <>{effects?.map((fx) => fx.name === 'promote' && fx.side ? (
    <HorrorficPromotion key={`${fx.name}-${moveToken}`} side={fx.side} slide={slide} />
  ) : <span key={fx.side ? `${fx.name}-${moveToken}` : fx.name} className="wc-fx" data-fx={fx.name} data-skin={fx.skin} data-side={fx.side} aria-hidden />)}</>;
}

function HorrorficPromotion({ side, slide }: { side: FxSide; slide?: PromotionSlide }) {
  const direction = slide?.facing === 'b' ? -1 : 1;
  const style = slide ? {
    '--pawn-dx': `${100 * direction * (slide.from.charCodeAt(0) - slide.to.charCodeAt(0))}%`,
    '--pawn-dy': `${100 * direction * (Number(slide.to[1]) - Number(slide.from[1]))}%`,
  } as CSSProperties : undefined;
  return <>
    {(['under', 'over'] as const).map((layer) => (
      <span key={layer} className="wc-fx" data-fx="promote" data-skin={HORRORFIC} data-side={side} data-layer={layer} aria-hidden />
    ))}
    <img className="wc-horror-promotion-pawn" src={`${import.meta.env.BASE_URL}art/skins/${HORRORFIC}/pieces/${side === 'w' ? 'wp' : 'bz'}.png`}
      style={style} alt="" draggable={false} aria-hidden />
  </>;
}

export function IdleLayer({ skin }: { skin: string }) {
  return <span className="wc-fx" data-fx="idle" data-skin={skin} aria-hidden />;
}

export function AmbientLayer({ skin }: { skin: string }) {
  return <span className="wc-fx wc-fx-ambient" data-fx="ambient" data-skin={skin} aria-hidden />;
}
