import { useEffect, useRef, useState } from 'react';
import { replay } from 'shared';
import { type Engine, loadStockfish } from '../bot/engine';
import { type Eval, finalEval, judgeMove, toWhite } from './judge';

const DEPTH = 12;

export type Judged = ReturnType<typeof judgeMove> & {
  /** Nước tốt hơn, dạng SAN; null nếu đã đi đúng. */
  better: string | null;
};

/**
 * Đánh giá mọi thế trong ván, lần lượt từng thế.
 * evals[i] là thế sau i nước; judged[i] là nhận xét cho nước thứ i (đếm từ 0).
 */
export function useAnalysis(moves: readonly string[], enabled: boolean, createEngine: () => Engine = loadStockfish) {
  const engine = useRef<Engine | null>(null);
  // Khoá theo cả chuỗi nước đi nên kết quả không bao giờ bị dùng nhầm sau khi đi lại.
  const cache = useRef(new Map<string, Eval>());
  const [, setVersion] = useState(0);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const key = moves.join(' ');

  useEffect(
    () => () => {
      engine.current?.close();
      engine.current = null;
    },
    [],
  );

  useEffect(() => {
    if (!enabled) return;
    let current = true;
    void (async () => {
      const verbose = replay(moves).history({ verbose: true });
      // Thế mới nhất trước, để thanh đánh giá cập nhật nhanh khi đang chơi.
      for (let length = moves.length; length >= 0 && current; length--) {
        const prefix = moves.slice(0, length);
        const id = prefix.join(' ');
        if (cache.current.has(id)) continue;
        let result = finalEval(prefix);
        if (!result) {
          engine.current ??= createEngine();
          const found = await engine.current.analyse(verbose.slice(0, length).map((m) => m.lan), DEPTH);
          result = { best: found.best, lines: found.lines, score: toWhite(found.score, length % 2 === 0 ? 'w' : 'b') };
        }
        cache.current.set(id, result);
        if (current) setVersion((value) => value + 1);
      }
    })().catch(() => current && setFailed(true));
    return () => void (current = false);
  }, [key, enabled, attempt]);

  const verbose = replay(moves).history({ verbose: true });
  const evals = Array.from({ length: moves.length + 1 }, (_, i) => cache.current.get(moves.slice(0, i).join(' ')));
  const judged = verbose.map((move, i): Judged | undefined => {
    const before = evals[i];
    const after = evals[i + 1];
    if (!before || !after) return undefined;
    const result = judgeMove(before, after, move.color, move.lan);
    let better: string | null = null;
    if (result.kind !== 'best' && before.best) {
      const chess = replay(moves.slice(0, i));
      const best = chess.moves({ verbose: true }).find((m) => m.lan === before.best);
      better = best?.san ?? null;
    }
    return { ...result, better };
  });

  return {
    evals,
    judged,
    failed,
    retry() {
      engine.current?.close();
      engine.current = null;
      setFailed(false);
      setAttempt((value) => value + 1);
    },
  };
}
