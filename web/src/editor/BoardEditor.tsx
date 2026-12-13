import { coloredPiece, type PieceCode } from '../ui/game-data';
import { type LocalizedText, localize } from '../i18n/locale';
import { useLocale } from '../i18n/LocaleProvider';
import { useMemo, useState } from 'react';
import { Chessboard, type ChessboardOptions } from 'react-chessboard';
import { useNavigate } from 'react-router';
import { playSfx } from '../audio/soundManager';
import { Icon, Panel } from '../ui/components';
import { useSkin } from '../ui/SkinProvider';
import { fenToPlacement, getPositionEndReason, type PiecePlacement, placementToFen, sanitizeAndValidateFen } from './validateFen';
import './board-editor.css';

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const KINGS_ONLY_FEN = '4k3/8/8/8/8/8/8/4K3 w - - 0 1';

const PIECE_CODES = ['wK', 'wQ', 'wR', 'wB', 'wN', 'wP', 'bK', 'bQ', 'bR', 'bB', 'bN', 'bP'] as const;
type EditorPiece = (typeof PIECE_CODES)[number];
type Tool = EditorPiece | 'erase' | 'move';

const boardPieces = (pieceSrc: (code: PieceCode) => string): ChessboardOptions['pieces'] => Object.fromEntries(
  ['w', 'b'].flatMap((side) =>
    ['p', 'n', 'b', 'r', 'q', 'k'].map((type) => [
      side + type.toUpperCase(),
      () => <img className="wcc-piece" src={pieceSrc(`${side}${type}` as PieceCode)} alt="" draggable={false} />,
    ]),
  ),
);

export default function BoardEditor() {
  const { t } = useLocale();
  const { pieceSrc } = useSkin();
  const pieceArt = useMemo(() => boardPieces(pieceSrc), [pieceSrc]);
  const navigate = useNavigate();
  const initial = fenToPlacement(START_FEN);
  const [pieces, setPieces] = useState<PiecePlacement>(initial.pieces);
  const [turn, setTurn] = useState<'w' | 'b'>(initial.turn);
  const [castling, setCastling] = useState(initial.castling);
  const [moveState, setMoveState] = useState<ReturnType<typeof fenToPlacement>['moveState'] | undefined>(initial.moveState);
  const [tool, setTool] = useState<Tool>('move');
  const [orientation, setOrientation] = useState<'white' | 'black'>('white');
  const [fenInput, setFenInput] = useState(START_FEN);
  const [copyStatus, setCopyStatus] = useState<'boardEditor.fenCopied' | 'boardEditor.copyFailed' | null>(null);
  const [loadError, setLoadError] = useState<LocalizedText | null>(null);

  const currentFen = placementToFen(pieces, turn, castling, moveState);
  const validation = sanitizeAndValidateFen(currentFen);
  const endReason = validation.valid ? getPositionEndReason(validation.normalizedFen) : null;

  function syncFromState(
    nextPieces: PiecePlacement,
    nextTurn = turn,
    nextCastle = castling,
    nextMoveState?: ReturnType<typeof fenToPlacement>['moveState'],
  ) {
    setPieces(nextPieces);
    setTurn(nextTurn);
    setCastling(nextCastle);
    setMoveState(nextMoveState);
    setFenInput(placementToFen(nextPieces, nextTurn, nextCastle, nextMoveState));
    setLoadError(null);
    setCopyStatus(null);
  }

  function applyPreset(fen: string) {
    const parsed = fenToPlacement(fen);
    syncFromState(parsed.pieces, parsed.turn, parsed.castling, parsed.moveState);
  }

  function onSquareClick({ square }: { square: string }) {
    if (tool === 'move') return;
    const next = { ...pieces };
    if (tool === 'erase') {
      delete next[square];
    } else {
      // Nếu bấm lại đúng quân đang chọn trên ô đó thì xóa quân
      if (next[square] === tool) delete next[square];
      else next[square] = tool;
    }
    if (next[square] !== pieces[square]) playSfx('move');
    syncFromState(next);
  }

  function onPieceDrop({ sourceSquare, targetSquare }: { sourceSquare: string; targetSquare: string | null }) {
    if (!targetSquare || sourceSquare === targetSquare) return false;
    const moving = pieces[sourceSquare];
    if (!moving) return false;
    const next = { ...pieces };
    delete next[sourceSquare];
    next[targetSquare] = moving;
    syncFromState(next);
    playSfx('move');
    return true;
  }

  function handleLoadFenText() {
    const check = sanitizeAndValidateFen(fenInput);
    if (!check.valid) {
      setLoadError(check.reason);
      return;
    }
    applyPreset(check.normalizedFen);
  }

  async function copyFen() {
    try {
      await navigator.clipboard.writeText(fenInput);
      setCopyStatus('boardEditor.fenCopied');
    } catch {
      setCopyStatus('boardEditor.copyFailed');
    }
  }

  function openInAnalysis() {
    if (!validation.valid) return;
    navigate(`/analysis?fen=${encodeURIComponent(validation.normalizedFen)}`);
  }

  function playAgainstBot() {
    if (!validation.valid || endReason) return;
    navigate(`/bot?fen=${encodeURIComponent(validation.normalizedFen)}`);
  }

  return (
    <section className="wce-page" aria-labelledby="editor-title">
      <header className="wcc-heading wce-heading">
        <h1 id="editor-title">{t('boardEditor.boardEditor')}</h1>
        <p className="wc-hint">{t('boardEditor.pickAPieceFromThe')}</p>
      </header>

      <div className="wce-layout">
        <div className="wcc-board wce-board">
          <div className="board">
            <Chessboard
            options={{
              position: currentFen,
              pieces: pieceArt,
              boardOrientation: orientation,
              onSquareClick,
              onPieceDrop,
            }}
            />
          </div>
        </div>

        <Panel title={t('boardEditor.piecePlacementToolbar')} className="wce-panel">
          <p className="wce-active-tool" role="status">
            {t('boardEditor.selected')} <strong>{tool === 'move' ? t('boardEditor.movePieces') : tool === 'erase' ? t('boardEditor.removePiece') : coloredPiece(tool.toLowerCase() as PieceCode, t)}</strong>
          </p>
          <div className="wce-palette" role="toolbar" aria-label={t('boardEditor.chooseAPiece')}>
            <button
              type="button"
              className="wce-tool wce-tool-action"
              aria-label={t('boardEditor.dragToMovePieces')}
              aria-pressed={tool === 'move'}
              onClick={() => setTool('move')}
              title={t('boardEditor.movePieces')}
            >
              <Icon name="hand" />{t('boardEditor.move')}
            </button>
            <button
              type="button"
              className="wce-tool wce-tool-action"
              aria-label={t('boardEditor.removeAPieceFromA')}
              aria-pressed={tool === 'erase'}
              onClick={() => setTool('erase')}
              title={t('boardEditor.removePiece')}
            >
              <span className="wce-erase" aria-hidden>{t('symbol')}</span>{t('boardEditor.removePiece')}
            </button>
            {PIECE_CODES.map((code) => (
              <button
                key={code}
                type="button"
                className="wce-tool"
                aria-label={coloredPiece(code.toLowerCase() as PieceCode, t)}
                aria-pressed={tool === code}
                onClick={() => setTool(code)}
                title={coloredPiece(code.toLowerCase() as PieceCode, t)}
              >
                <img src={pieceSrc(code.toLowerCase() as PieceCode)} alt="" />
              </button>
            ))}
          </div>

          <div className="wce-actions-grid wce-presets">
            <button type="button" className="wc-btn" onClick={() => applyPreset(START_FEN)}>
              {t('boardEditor.startingPosition')}
            </button>
            <button type="button" className="wc-btn" onClick={() => applyPreset(KINGS_ONLY_FEN)}>
              {t('boardEditor.clearBoardKeepBothKings')}
            </button>
            <button
              type="button"
              className="wc-btn"
              onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}
            >
              <Icon name="flip" />{t('flipBoard')}
            </button>
          </div>

          <div className="wce-rule-grid">
            <fieldset className="wce-rules wc-seg">
              <legend>{t('boardEditor.sideToMove')}</legend>
              <label>
                <input
                  type="radio"
                  name="editor-turn"
                  checked={turn === 'w'}
                  onChange={() => syncFromState(pieces, 'w', castling)}
                />
                <span>{t('white')}</span>
              </label>
              <label>
                <input
                  type="radio"
                  name="editor-turn"
                  checked={turn === 'b'}
                  onChange={() => syncFromState(pieces, 'b', castling)}
                />
                <span>{t('black')}</span>
              </label>
            </fieldset>

            <fieldset className="wce-rules">
              <legend>{t('boardEditor.castlingRights')}</legend>
              <div className="wce-castling">
                {(
                  [
                    ['K', t('boardEditor.whiteOO')],
                    ['Q', t('boardEditor.whiteOOO')],
                    ['k', t('boardEditor.blackOO')],
                    ['q', t('boardEditor.blackOOO')],
                  ] as const
                ).map(([flag, label]) => (
                  <label key={flag}>
                    <input
                      type="checkbox"
                      checked={castling[flag]}
                      onChange={(e) => syncFromState(pieces, turn, { ...castling, [flag]: e.target.checked })}
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          <div className="wce-fen-field">
            <label htmlFor="editor-fen-input">
              {t('boardEditor.fen')}
            </label>
            <div className="wce-fen-row">
              <input
                id="editor-fen-input"
                className="wce-fen-box"
                value={fenInput}
                onChange={(e) => { setFenInput(e.target.value); setCopyStatus(null); }}
              />
              <button type="button" className="wc-btn" onClick={handleLoadFenText}>
                {t('boardEditor.load')}
              </button>
              <button type="button" className="wc-btn" onClick={() => void copyFen()}>
                {t('boardEditor.copyFen')}
              </button>
            </div>
          </div>

          {copyStatus && <p className="wc-hint" role="status">{t(copyStatus)}</p>}

          {(loadError || !validation.valid) && (
            <p className="wce-validation-err" role="alert">
              {loadError ? localize(t, loadError) : !validation.valid && localize(t, validation.reason)}
            </p>
          )}
          {endReason && (
            <p className="wc-hint" role="status">{t('boardEditor.positionAlreadyOver', localize(t, endReason))}</p>
          )}

          <div className="wce-actions-grid">
            <button
              type="button"
              className="wc-btn primary"
              disabled={!validation.valid}
              onClick={openInAnalysis}
            >
              {t('boardEditor.openInAnalysisBoard')}
            </button>
            <button
              type="button"
              className="wc-btn"
              disabled={!validation.valid || !!endReason}
              onClick={playAgainstBot}
            >
              {t('boardEditor.playAgainstTheComputer')}
            </button>
          </div>
        </Panel>
      </div>
    </section>
  );
}
