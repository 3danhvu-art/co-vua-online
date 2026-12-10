import { Chess } from 'chess.js';
import { useEffect, useMemo, useState } from 'react';
import { getStatus, replay, statusText } from 'shared';
import { useLocale } from '../i18n/LocaleProvider';
import { type Engine, loadStockfish } from '../bot/engine';
import { useMoveSfx } from '../audio/chessSfx';
import GameBoard from '../GameBoard';
import ClassicMatch from '../ui/ClassicMatch';
import { Icon } from '../ui/components';
import { KINDS, scoreLabel } from './judge';
import { MOVE_VOICE, suggestedMoves } from './guide';
import MoveCard from './MoveCard';
import MoveIcon from './MoveIcon';
import { EngineError, EvalBar } from './parts';
import { useAnalysis } from './useAnalysis';
import { type Book, bookKey, loadBook as defaultLoadBook, type Opening } from './openings';
import './analysis-board.css';

const DEPTH = 14;
const MULTIPV = 3;
function loadDisplay(key: string): boolean {
  try { return localStorage.getItem(key) !== '0'; }
  catch { return true; }
}

function saveDisplay(key: string, value: boolean) {
  try { localStorage.setItem(key, value ? '1' : '0'); }
  catch { /* Preferences still apply to this session. */ }
}

const AUTO_KEY = 'co-vua:auto-analyze';
const BAR_KEY = 'co-vua:analysis-bar';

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
  const { locale, t } = useLocale();
  const [baseFen, setBaseFen] = useState<string | undefined>(() => parseValidFen(initialFen));
  const [moves, setMoves] = useState<string[]>([]);
  const [step, setStep] = useState(0);
  const [orientation, setOrientation] = useState<'white' | 'black'>('white');
  const [autoAnalyze, setAutoAnalyze] = useState(() => loadDisplay(AUTO_KEY));
  const [showBar, setShowBar] = useState(() => loadDisplay(BAR_KEY));
  const [importOpen, setImportOpen] = useState(false);
  const [playedMove, setPlayedMove] = useState<string | null>(null);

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
      setPlayedMove(null);
    } else {
      setImportOpen(true);
      setImportError('Chuỗi FEN từ liên kết không hợp lệ.');
    }
  }, [initialFen]);

  const shownMoves = useMemo(() => moves.slice(0, step), [moves, step]);
  const chess = useMemo(() => replay(shownMoves, baseFen), [shownMoves, baseFen]);
  const currentFen = chess.fen();
  const status = getStatus(shownMoves, baseFen);

  useMoveSfx(shownMoves, { fen: baseFen, pieceOnly: true });

  const analysis = useAnalysis(shownMoves, autoAnalyze || showBar, {
    fen: baseFen, createEngine, loadBook, depth: DEPTH, lines: MULTIPV, latestOnly: true, delayMs: 180,
  });
  const currentEval = analysis.evals[step];
  const reviewed = autoAnalyze ? analysis.reviewed.at(-1) : undefined;
  const opening: Opening | null = analysis.book?.get(bookKey(currentFen)) ?? null;
  const suggestions = useMemo(() => autoAnalyze && currentEval && analysis.book && !status.over
    ? suggestedMoves(currentFen, currentEval, analysis.book)
    : [], [autoAnalyze, currentFen, currentEval, analysis.book, status.over]);

  function handleMove(nextMoves: string[]) {
    setMoves(nextMoves);
    setStep(nextMoves.length);
    setPlayedMove(nextMoves.join(' '));
  }

  function handleImport() {
    const raw = importText.trim();
    if (!raw) return;
    setImportError(null);
    setPlayedMove(null);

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
    setPlayedMove(null);
  }

  const turn = chess.turn();

  return (
    <ClassicMatch
      alignBoard
      controlsTitle="Phân tích thế cờ"
      title="Bàn cờ Phân tích Tự do"
      status={status.over ? statusText(status) : `Lượt ${turn === 'w' ? 'Trắng' : 'Đen'}`}
      tone={status.over ? 'over' : status.check ? 'check' : undefined}
      moves={shownMoves}
      moveKinds={autoAnalyze ? analysis.reviewed.map((move) => move?.kind) : undefined}
      evaluation={showBar ? <EvalBar evals={analysis.evals} step={step} orientation={orientation} failed={analysis.failed} /> : undefined}
      headerAction={
        <>
          <label className="wc-switch wca-import-toggle">
            <span>Nhập FEN/PGN</span>
            <input type="checkbox" role="switch" checked={importOpen} aria-controls="wca-import" onChange={(e) => setImportOpen(e.target.checked)} />
            <span className="track" aria-hidden />
          </label>
          <div className="wca-import" id="wca-import" hidden={!importOpen}>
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
        </>
      }
      board={
        <GameBoard
          showCheckmate
          fen={baseFen}
          moves={shownMoves}
          orientation={orientation}
          enabled={!status.over}
          onMove={handleMove}
          arrows={suggestions.flatMap(({ arrow }) => arrow ? [arrow] : [])}
          animateOrientation
          lastMoveKind={reviewed?.kind}
          celebrateLastMove={reviewed?.kind === 'brilliant' && playedMove === shownMoves.join(' ')}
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
              onChange={(e) => {
                setAutoAnalyze(e.target.checked);
                saveDisplay(AUTO_KEY, e.target.checked);
              }}
            />
            <span className="track" aria-hidden />
          </label>

          <label className="wc-switch">
            <span>Hiện thanh đánh giá</span>
            <input type="checkbox" role="switch" checked={showBar} onChange={(e) => {
              setShowBar(e.target.checked);
              saveDisplay(BAR_KEY, e.target.checked);
            }} />
            <span className="track" aria-hidden />
          </label>

          {opening && (
            <p className="wc-hint" role="status">
              <MoveIcon kind="book" /> <strong>{opening.name}</strong> ({opening.eco})
            </p>
          )}

          {analysis.failed && (autoAnalyze || showBar) && <EngineError onRetry={analysis.retry} />}
          {autoAnalyze && (
            <>
              <div className="wca-lines" aria-live="polite">
                <h3>Gợi ý cho lượt tới</h3>
                {!currentEval && !analysis.failed && <p className="wc-hint">Đang tính toán 3 nhánh tốt nhất…</p>}
                {status.over && <p className="wc-hint">Thế cờ đã kết thúc.</p>}
                {suggestions.length > 0 && (
                  <ol className="wca-pv-list">
                    {suggestions.map(({ lan, kind, score, san }) => (
                      <li key={lan} className="wca-pv-item">
                        <span role="img" aria-label={t(KINDS[kind].label)} title={t(KINDS[kind].label)}><MoveIcon kind={kind} /></span>
                        <span className="wca-pv-score">{scoreLabel(score)}</span>
                        <span className="wca-pv-moves">{san}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
              <section className="wca-card" aria-label="Đánh giá nước đi">
                <h3>Đánh giá nước đi</h3>
                <MoveCard san={shownMoves.at(-1)} reviewed={reviewed} failed={analysis.failed} showDialogue={false} />
              </section>
              <section className="wca-card wca-voice" aria-label={t('analysisVoice')} aria-live="polite">
                <h3>{t('analysisVoice')}</h3>
                <p>{reviewed
                  ? (locale === 'vi' ? MOVE_VOICE[reviewed.kind] : reviewed.dialogue)
                  : t('analysisVoiceEmpty')}</p>
              </section>
            </>
          )}

          <div className="wca-fen-out">
            <span className="wc-hint">FEN hiện tại:</span>
            <code>{currentFen}</code>
          </div>
        </div>
      }
    />
  );
}
