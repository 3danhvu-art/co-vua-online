import type { MessageKey } from '../i18n/messages/vi';
import { chessStatus } from '../i18n/chessStatus';
import { Chess } from 'chess.js';
import { useEffect, useMemo, useState } from 'react';
import { replay, statusOf } from 'shared';
import { useLocale } from '../i18n/LocaleProvider';
import { type Engine, loadStockfish } from '../bot/engine';
import { useMoveSfx } from '../audio/chessSfx';
import GameBoard from '../game/GameBoard';
import ClassicMatch from '../ui/ClassicMatch';
import { Icon } from '../ui/components';
import { KINDS, scoreLabel } from './judge';
import { MOVE_VOICE, suggestedMoves } from './guide';
import MoveCard from './MoveCard';
import MoveIcon from './MoveIcon';
import { EngineError, EvalBar } from './parts';
import { ANALYSIS_DEPTHS, analysisDepthLabel, BASIC_ANALYSIS, loadShowArrows, saveShowArrows } from './settings';
import { useAnalysis } from './useAnalysis';
import { type Book, bookKey, loadBook as defaultLoadBook, type Opening } from './openings';
import './analysis-board.css';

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
  const [showArrows, setShowArrows] = useState(() => loadShowArrows(localStorage));
  const [importOpen, setImportOpen] = useState(false);
  const [playedMove, setPlayedMove] = useState<string | null>(null);
  const [hoveredArrow, setHoveredArrow] = useState<string>();
  const [focusedArrow, setFocusedArrow] = useState<string>();
  const [pinnedArrow, setPinnedArrow] = useState<string>();

  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<MessageKey | null>(() =>
    initialFen && !parseValidFen(initialFen) ? 'analysisBoard.theFenInTheLink' : null,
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
      setImportError('analysisBoard.theFenInTheLink');
    }
  }, [initialFen]);

  const shownMoves = useMemo(() => moves.slice(0, step), [moves, step]);
  const { currentFen, previousFen, status } = useMemo(() => {
    const chess = replay(shownMoves, baseFen);
    return {
      currentFen: chess.fen(),
      previousFen: chess.history({ verbose: true }).at(-1)?.before,
      status: statusOf(chess),
    };
  }, [shownMoves, baseFen]);

  useEffect(() => {
    setHoveredArrow(undefined);
    setFocusedArrow(undefined);
    setPinnedArrow(undefined);
  }, [currentFen, autoAnalyze]);

  useMoveSfx(shownMoves, { fen: baseFen, pieceOnly: true });

  const analysis = useAnalysis(shownMoves, autoAnalyze || showBar, {
    fen: baseFen, createEngine, loadBook, analyzeCurrent: true, selectableDepth: true,
    previewLines: autoAnalyze, range: autoAnalyze ? 'lastMove' : 'position', delayMs: 180,
  });
  const currentEval = analysis.previewEval;
  const reviewed = autoAnalyze ? analysis.reviewed.at(-1) : undefined;
  const opening: Opening | null = analysis.book?.get(bookKey(currentFen)) ?? null;
  // Show provisional lines, but only completed searches assign score-based grades.
  const { currentFinal, book, inBook } = analysis;
  const suggestions = useMemo(() => autoAnalyze && currentEval && book && !status.over
    ? suggestedMoves(currentFen, currentEval, inBook ? book : null, previousFen, !currentFinal)
    : [], [autoAnalyze, currentFen, currentEval, currentFinal, book, inBook, previousFen, status.over]);
  const arrows = suggestions.flatMap(({ arrow }) => arrow ? [arrow] : []);
  const activeArrow = [hoveredArrow, focusedArrow, pinnedArrow].find((id) => id !== undefined && arrows.some((arrow) => arrow.id === id));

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
      setImportError('analysisBoard.invalidFenOrPgnCheck');
    }
  }

  function resetAll() {
    setBaseFen(undefined);
    setMoves([]);
    setStep(0);
    setImportError(null);
    setPlayedMove(null);
  }


  return (
    <ClassicMatch
      controlsTitle={t('analysisBoard.positionAnalysis')}
      title={t('analysisBoard.freeAnalysisBoard')}
      status={chessStatus(status, t)}
      tone={status.over ? 'over' : status.check ? 'check' : undefined}
      moves={shownMoves}
      moveKinds={autoAnalyze ? analysis.reviewed.map((move) => move?.kind) : undefined}
      evaluation={showBar ? <EvalBar evals={analysis.meterEvals} step={step} orientation={orientation} failed={analysis.failed} /> : undefined}
      headerAction={
        <>
          <label className="wc-switch wca-import-toggle">
            <span>{t('analysisBoard.importFenPgn')}</span>
            <input type="checkbox" role="switch" checked={importOpen} aria-controls="wca-import" onChange={(e) => setImportOpen(e.target.checked)} />
            <span className="track" aria-hidden />
          </label>
          <div className="wca-import" id="wca-import" hidden={!importOpen}>
            <label className="wc-hint" htmlFor="wca-fen-pgn">{t('analysisBoard.loadFenOrPgn')}</label>
            <textarea
              id="wca-fen-pgn"
              rows={2}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder={t('analysisBoard.pasteFenOrPgnHere')}
            />
            {importError && <p className="wc-error" role="alert">{t(importError)}</p>}
            <button type="button" className="wc-btn primary" onClick={handleImport}>
              {t('analysisBoard.loadPosition')}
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
          arrows={showArrows ? arrows : undefined}
          activeArrow={showArrows ? activeArrow : undefined}
          animateOrientation
          lastMoveKind={reviewed?.kind}
          celebrateLastMove={reviewed?.kind === 'brilliant' && playedMove === shownMoves.join(' ')}
        />
      }
      extraTabs={autoAnalyze ? [{
        id: 'feedback',
        label: t('moveEvaluation'),
        shortLabel: t('evaluationTab'),
        content: (
          <div className="wca-panel">
            <section className="wca-card" aria-label={t('moveEvaluation')}>
              <h3>{t('moveEvaluation')}</h3>
              <MoveCard san={shownMoves.at(-1)} reviewed={reviewed} failed={analysis.failed} showDialogue={false} />
            </section>
            <section className="wca-card wca-voice" aria-label={t('analysisVoice')} aria-live="polite">
              <h3>{t('analysisVoice')}</h3>
              <p>{reviewed
                ? (locale === 'vi' ? t(MOVE_VOICE[reviewed.kind]) : reviewed.dialogue)
                : t('analysisVoiceEmpty')}</p>
            </section>
          </div>
        ),
      }] : []}
      controls={
        <div className="wca-panel">
          <div className="wcc-actions">
            <button
              type="button"
              className="wc-btn"
              onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}
            >
              <Icon name="flip" />{t('flipBoard')}
            </button>
            <button type="button" className="wc-btn" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
              {t('analysisBoard.previous')}
            </button>
            <button type="button" className="wc-btn" disabled={step >= moves.length} onClick={() => setStep((s) => Math.min(moves.length, s + 1))}>
              {t('analysisBoard.next')}
            </button>
            <button type="button" className="wc-btn" onClick={resetAll}>
              <Icon name="plus" />{t('analysisBoard.new')}
            </button>
          </div>

          <label className="wc-switch">
            <span>{t('analysisBoard.autoAnalyzeSettings', BASIC_ANALYSIS.lines)}</span>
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

          <label className="wca-depth-setting">
            <span>{t('analysisBoard.depthSetting')}</span>
            <select className="wc-select" value={analysis.depthLimit} onChange={(event) => {
              const selected = ANALYSIS_DEPTHS.find((value) => value === Number(event.target.value));
              if (selected) analysis.changeDepth(selected);
            }}>
              {ANALYSIS_DEPTHS.map((value) => (
                <option key={value} value={value}>
                  {analysisDepthLabel(value)}
                </option>
              ))}
            </select>
          </label>

          <label className="wc-switch">
            <span>{t('analysisBoard.showArrows')}</span>
            <input type="checkbox" role="switch" checked={showArrows} onChange={(e) => {
              setShowArrows(e.target.checked);
              saveShowArrows(localStorage, e.target.checked);
            }} />
            <span className="track" aria-hidden />
          </label>

          <label className="wc-switch">
            <span>{t('analysisBoard.showEvaluationBar')}</span>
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
            <div className="wca-lines" aria-live="polite">
              <h3>{t('analysisBoard.optionsForTheNextTurn')}</h3>
              {!status.over && analysis.depth !== undefined && currentEval?.depth !== undefined && (
                <p className="wc-hint wca-depth" aria-live="off">{t('analysisBoard.searchDepth', currentEval.depth, analysis.depth)}</p>
              )}
              {!currentEval && !analysis.failed && <p className="wc-hint">{t('analysisBoard.calculatingTheThreeBestLines')}</p>}
              {status.over && <p className="wc-hint">{t('analysisBoard.thePositionIsFinished')}</p>}
              {suggestions.length > 0 && (
                <ol className="wca-pv-list">
                  {suggestions.map(({ lan, kind, score, san, arrow }) => {
                    const content = (
                      <>
                        <span className="wca-pv-dot" style={arrow ? { backgroundColor: arrow.color } : undefined} aria-hidden="true" />
                        {kind
                          ? <span role="img" aria-label={t(KINDS[kind].label)} title={t(KINDS[kind].label)}><MoveIcon kind={kind} /></span>
                          : <span aria-hidden="true">…</span>}
                        <span className="wca-pv-score">{currentFinal ? scoreLabel(score) : '…'}</span>
                        <span className="wca-pv-moves">{san}</span>
                      </>
                    );
                    return (
                      <li key={lan}>
                        {arrow ? (
                          <button
                            type="button"
                            className="wca-pv-item"
                            data-active={activeArrow === lan || undefined}
                            aria-pressed={pinnedArrow === lan}
                            onPointerEnter={(event) => { if (event.pointerType !== 'touch') setHoveredArrow(lan); }}
                            onPointerLeave={() => setHoveredArrow(undefined)}
                            onFocus={(event) => { if (event.currentTarget.matches(':focus-visible')) setFocusedArrow(lan); }}
                            onBlur={() => setFocusedArrow(undefined)}
                            onClick={() => setPinnedArrow((current) => current === lan ? undefined : lan)}
                          >
                            {content}
                          </button>
                        ) : <div className="wca-pv-item">{content}</div>}
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          )}

          <div className="wca-fen-out">
            <span className="wc-hint">{t('analysisBoard.currentFen')}</span>
            <code>{currentFen}</code>
          </div>
        </div>
      }
    />
  );
}
