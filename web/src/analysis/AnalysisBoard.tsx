import { Chess } from 'chess.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import { getStatus, replay, statusText } from 'shared';
import { type Analysis, type Engine, loadStockfish } from '../bot/engine';
import { useMoveSfx } from '../audio/chessSfx';
import GameBoard from '../GameBoard';
import ClassicMatch from '../ui/ClassicMatch';
import { Icon } from '../ui/components';
import { scoreLabel, toWhite } from './judge';
import { playLine } from './material';
import { type Book, bookKey, loadBook as defaultLoadBook, type Opening } from './openings';
import { loadShowEval, saveShowEval } from './settings';
import './analysis-board.css';

const DEPTH = 14;
const MULTIPV = 3;
const ARROW_COLORS = ['var(--ok)', 'var(--energy-text)', 'var(--warn)'];

type Props = {
  createEngine?: () => Engine;
  loadBook?: () => Promise<Book>;
  initialFen?: string;
};

function parseValidFen(raw?: string): string | undefined {
  if (!raw) return undefined;
  try {
    return new Chess(raw).fen();
  } catch {
    return undefined;
  }
}

export default function AnalysisBoard({
  createEngine = loadStockfish,
  loadBook = defaultLoadBook,
  initialFen,
}: Props) {
  const engine = useRef<Engine | null>(null);
  const reqIdRef = useRef(0);
  const [baseFen, setBaseFen] = useState<string | undefined>(() => parseValidFen(initialFen));
  const [moves, setMoves] = useState<string[]>([]);
  const [step, setStep] = useState(0);
  const [orientation, setOrientation] = useState<'white' | 'black'>('white');
  const [autoAnalyze, setAutoAnalyze] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem('co-vua:auto-analyze');
      if (raw === '0') return false;
      if (raw === '1') return true;
      return loadShowEval(localStorage) || true;
    } catch {
      return true;
    }
  });
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [engineError, setEngineError] = useState(false);
  const [book, setBook] = useState<Book | null>(null);

  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(() =>
    initialFen && !parseValidFen(initialFen) ? 'Chuỗi FEN từ liên kết không hợp lệ.' : null,
  );

  useEffect(() => {
    if (!initialFen) return;
    const valid = parseValidFen(initialFen);
    if (valid) {
      setBaseFen(valid);
      setMoves([]);
      setStep(0);
      setImportError(null);
    } else {
      setImportError('Chuỗi FEN từ liên kết không hợp lệ.');
    }
  }, [initialFen]);

  const shownMoves = useMemo(() => moves.slice(0, step), [moves, step]);
  const chess = useMemo(() => replay(shownMoves, baseFen), [shownMoves, baseFen]);
  const currentFen = chess.fen();
  const status = getStatus(shownMoves, baseFen);

  useMoveSfx(shownMoves, { fen: baseFen, pieceOnly: true });

  useEffect(() => {
    let alive = true;
    loadBook().then(
      (b) => alive && setBook(b),
      () => alive && setBook(new Map()),
    );
    return () => {
      alive = false;
    };
  }, [loadBook]);

  useEffect(
    () => () => {
      engine.current?.close();
      engine.current = null;
    },
    [],
  );

  // Tự động chạy Stockfish MultiPV = 3 mỗi khi thế cờ thay đổi hoặc bật công tắc Tự động phân tích
  useEffect(() => {
    const reqId = ++reqIdRef.current;
    if (!autoAnalyze || status.over) {
      engine.current?.stop();
      setAnalyzing(false);
      if (!autoAnalyze) setAnalysis(null);
      return;
    }

    setAnalyzing(true);
    setEngineError(false);

    const timer = window.setTimeout(() => {
      const uciMoves = chess.history({ verbose: true }).map((m) => m.lan);
      try {
        engine.current ??= createEngine();
      } catch {
        if (reqId === reqIdRef.current) {
          setEngineError(true);
          setAnalyzing(false);
        }
        return;
      }
      engine.current
        .analyse(uciMoves, DEPTH, MULTIPV, baseFen)
        .then((res) => {
          if (reqId !== reqIdRef.current) return;
          setAnalysis(res);
          setAnalyzing(false);
        })
        .catch(() => {
          if (reqId !== reqIdRef.current) return;
          setEngineError(true);
          setAnalyzing(false);
        });
    }, 240);

    return () => {
      window.clearTimeout(timer);
      engine.current?.stop();
    };
  }, [currentFen, autoAnalyze, status.over, baseFen]);

  function toggleAutoAnalyze(next: boolean) {
    setAutoAnalyze(next);
    saveShowEval(localStorage, next);
    try {
      localStorage.setItem('co-vua:auto-analyze', next ? '1' : '0');
    } catch {
      // ignore
    }
  }

  const opening: Opening | null = book ? book.get(bookKey(currentFen)) ?? null : null;

  function handleMove(nextMoves: string[]) {
    setMoves(nextMoves);
    setStep(nextMoves.length);
  }

  function handleImport() {
    const raw = importText.trim();
    if (!raw) return;
    setImportError(null);

    // 1. Thử nạp như FEN
    try {
      const testFen = new Chess(raw);
      setBaseFen(testFen.fen());
      setMoves([]);
      setStep(0);
      setImportText('');
      return;
    } catch {
      // Không phải FEN -> thử PGN
    }

    // 2. Thử nạp như PGN
    try {
      const testPgn = new Chess();
      testPgn.loadPgn(raw);
      const history = testPgn.history();
      const startFen = testPgn.getHeaders().FEN;
      setBaseFen(startFen || undefined);
      setMoves(history);
      setStep(history.length);
      setImportText('');
    } catch {
      setImportError('Chuỗi FEN hoặc PGN không hợp lệ. Vui lòng kiểm tra lại.');
    }
  }

  function resetAll() {
    setBaseFen(undefined);
    setMoves([]);
    setStep(0);
    setImportError(null);
  }

  const arrows =
    autoAnalyze && analysis
      ? analysis.lines
          .slice(0, MULTIPV)
          .filter((l) => l.moves[0]?.length >= 4)
          .map((l, idx) => ({
            startSquare: l.moves[0].slice(0, 2),
            endSquare: l.moves[0].slice(2, 4),
            color: ARROW_COLORS[idx] ?? 'var(--ok)',
          }))
      : [];

  const turn = chess.turn();

  return (
    <ClassicMatch
      title="Bàn cờ Phân tích Tự do"
      status={status.over ? statusText(status) : `Lượt ${turn === 'w' ? 'Trắng' : 'Đen'}`}
      tone={status.over ? 'over' : status.check ? 'check' : undefined}
      moves={shownMoves}
      headerAction={<a className="wc-btn" href="#wca-fen-pgn">Nhập FEN/PGN</a>}
      board={
        <GameBoard
          fen={baseFen}
          moves={shownMoves}
          orientation={orientation}
          enabled={!status.over}
          onMove={handleMove}
          arrows={arrows}
        />
      }
      controls={
        <div className="wca-panel">
          <div className="wcc-actions">
            <button
              type="button"
              className="wc-btn"
              onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}
            >
              <Icon name="flip" />Xoay bàn
            </button>
            <button type="button" className="wc-btn" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
              ← Lùi
            </button>
            <button type="button" className="wc-btn" disabled={step >= moves.length} onClick={() => setStep((s) => Math.min(moves.length, s + 1))}>
              Tiến →
            </button>
            <button type="button" className="wc-btn" onClick={resetAll}>
              <Icon name="plus" />Mới
            </button>
          </div>

          <label className="wc-switch">
            <span>Tự động phân tích (3 nhánh · Depth {DEPTH})</span>
            <input
              type="checkbox"
              role="switch"
              checked={autoAnalyze}
              onChange={(e) => toggleAutoAnalyze(e.target.checked)}
            />
            <span className="track" aria-hidden />
          </label>

          {opening && (
            <p className="wc-hint" role="status">
              📖 <strong>{opening.name}</strong> ({opening.eco})
            </p>
          )}

          {!autoAnalyze && (
            <p className="wc-hint">Đang tắt tự động phân tích. Bật công tắc phía trên để Stockfish tính toán mỗi khi đi quân.</p>
          )}

          {autoAnalyze && (
            <div className="wca-lines" aria-live="polite">
              {engineError && <p className="wc-error">Không tải được máy phân tích Stockfish.</p>}
              {analyzing && <p className="wc-hint">Đang tính toán 3 nhánh tốt nhất…</p>}
              {!analyzing && analysis && analysis.lines.length > 0 && (
                <ol className="wca-pv-list">
                  {analysis.lines.slice(0, MULTIPV).map((line, i) => {
                    const whiteScore = toWhite(line.score, turn);
                    const sanLine = playLine(currentFen, line.moves, 6).san.join(' ');
                    return (
                      <li key={i} className="wca-pv-item">
                        <span className="wca-pv-score" style={{ borderColor: ARROW_COLORS[i] }}>
                          {scoreLabel(whiteScore)}
                        </span>
                        <span className="wca-pv-moves">{sanLine || line.moves.slice(0, 6).join(' ')}</span>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          )}

          <div className="wca-import">
            <label className="wc-hint" htmlFor="wca-fen-pgn">Nạp FEN hoặc PGN:</label>
            <textarea
              id="wca-fen-pgn"
              rows={2}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="Dán chuỗi FEN hoặc PGN vào đây…"
            />
            {importError && <p className="wc-error" role="alert">{importError}</p>}
            <button type="button" className="wc-btn primary" onClick={handleImport}>
              Nạp thế cờ
            </button>
          </div>

          <div className="wca-fen-out">
            <span className="wc-hint">FEN hiện tại:</span>
            <code>{currentFen}</code>
          </div>
        </div>
      }
    />
  );
}
