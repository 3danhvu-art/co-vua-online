import { useState } from 'react';
import { Chessboard, type ChessboardOptions } from 'react-chessboard';
import { useNavigate } from 'react-router';
import { Icon, Panel } from '../ui/components';
import { fenToPlacement, type PiecePlacement, placementToFen, sanitizeAndValidateFen } from './validateFen';
import './board-editor.css';

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const KINGS_ONLY_FEN = '4k3/8/8/8/8/8/8/4K3 w - - 0 1';

const PIECE_CODES = ['wK', 'wQ', 'wR', 'wB', 'wN', 'wP', 'bK', 'bQ', 'bR', 'bB', 'bN', 'bP'] as const;
type EditorPiece = (typeof PIECE_CODES)[number];
type Tool = EditorPiece | 'erase' | 'move';

const PIECE_LABELS: Record<EditorPiece, string> = {
  wK: 'Vua Trắng', wQ: 'Hậu Trắng', wR: 'Xe Trắng', wB: 'Tượng Trắng', wN: 'Mã Trắng', wP: 'Tốt Trắng',
  bK: 'Vua Đen', bQ: 'Hậu Đen', bR: 'Xe Đen', bB: 'Tượng Đen', bN: 'Mã Đen', bP: 'Tốt Đen',
};

const PIECES: ChessboardOptions['pieces'] = Object.fromEntries(
  ['w', 'b'].flatMap((side) =>
    ['p', 'n', 'b', 'r', 'q', 'k'].map((type) => [
      side + type.toUpperCase(),
      () => (
        <img
          className="wcc-piece"
          src={`${import.meta.env.BASE_URL}art/pieces/${side}${type}.png`}
          alt=""
          draggable={false}
        />
      ),
    ]),
  ),
);

export default function BoardEditor() {
  const navigate = useNavigate();
  const initial = fenToPlacement(START_FEN);
  const [pieces, setPieces] = useState<PiecePlacement>(initial.pieces);
  const [turn, setTurn] = useState<'w' | 'b'>(initial.turn);
  const [castling, setCastling] = useState(initial.castling);
  const [tool, setTool] = useState<Tool>('move');
  const [orientation, setOrientation] = useState<'white' | 'black'>('white');
  const [fenInput, setFenInput] = useState(START_FEN);
  const [loadError, setLoadError] = useState<string | null>(null);

  const currentFen = placementToFen(pieces, turn, castling);
  const validation = sanitizeAndValidateFen(currentFen);

  function syncFromState(nextPieces: PiecePlacement, nextTurn = turn, nextCastle = castling) {
    setPieces(nextPieces);
    setTurn(nextTurn);
    setCastling(nextCastle);
    setFenInput(placementToFen(nextPieces, nextTurn, nextCastle));
    setLoadError(null);
  }

  function applyPreset(fen: string) {
    const parsed = fenToPlacement(fen);
    syncFromState(parsed.pieces, parsed.turn, parsed.castling);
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

  function openInAnalysis() {
    if (!validation.valid) return;
    navigate(`/analysis?fen=${encodeURIComponent(validation.normalizedFen)}`);
  }

  function playAgainstBot() {
    if (!validation.valid) return;
    navigate(`/bot?fen=${encodeURIComponent(validation.normalizedFen)}`);
  }

  return (
    <section className="wce-page" aria-labelledby="editor-title">
      <header className="wcc-heading">
        <h1 id="editor-title">Xếp bàn cờ tự do</h1>
        <p className="wc-hint">Chọn quân bên phải rồi bấm lên bàn cờ để đặt, hoặc kéo thả quân trực tiếp.</p>
      </header>

      <div className="wce-layout">
        <div className="board">
          <Chessboard
            options={{
              position: currentFen,
              pieces: PIECES,
              boardOrientation: orientation,
              onSquareClick,
              onPieceDrop,
            }}
          />
        </div>

        <Panel title="Bảng công cụ xếp quân">
          <div className="wce-palette" role="toolbar" aria-label="Chọn quân cờ">
            <button
              type="button"
              className="wce-tool"
              aria-label="Kéo thả di chuyển quân"
              aria-pressed={tool === 'move'}
              onClick={() => setTool('move')}
              title="Di chuyển quân"
            >
              ✋
            </button>
            {PIECE_CODES.slice(0, 6).map((code) => (
              <button
                key={code}
                type="button"
                className="wce-tool"
                aria-label={PIECE_LABELS[code]}
                aria-pressed={tool === code}
                onClick={() => setTool(code)}
                title={PIECE_LABELS[code]}
              >
                <img src={`${import.meta.env.BASE_URL}art/pieces/${code.toLowerCase()}.png`} alt="" />
              </button>
            ))}

            <button
              type="button"
              className="wce-tool"
              aria-label="Xóa quân trên ô"
              aria-pressed={tool === 'erase'}
              onClick={() => setTool('erase')}
              title="Xóa quân"
            >
              🗑️
            </button>
            {PIECE_CODES.slice(6).map((code) => (
              <button
                key={code}
                type="button"
                className="wce-tool"
                aria-label={PIECE_LABELS[code]}
                aria-pressed={tool === code}
                onClick={() => setTool(code)}
                title={PIECE_LABELS[code]}
              >
                <img src={`${import.meta.env.BASE_URL}art/pieces/${code.toLowerCase()}.png`} alt="" />
              </button>
            ))}
          </div>

          <div className="wce-actions-grid">
            <button type="button" className="wc-btn" onClick={() => applyPreset(START_FEN)}>
              Bàn cờ chuẩn
            </button>
            <button type="button" className="wc-btn" onClick={() => applyPreset(KINGS_ONLY_FEN)}>
              Xóa trống (giữ 2 Vua)
            </button>
            <button
              type="button"
              className="wc-btn"
              onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}
            >
              <Icon name="flip" />Xoay bàn
            </button>
          </div>

          <div className="wce-meta-row">
            <strong>Lượt đi:</strong>
            <label>
              <input
                type="radio"
                name="editor-turn"
                checked={turn === 'w'}
                onChange={() => syncFromState(pieces, 'w', castling)}
              />{' '}
              Trắng
            </label>
            <label>
              <input
                type="radio"
                name="editor-turn"
                checked={turn === 'b'}
                onChange={() => syncFromState(pieces, 'b', castling)}
              />{' '}
              Đen
            </label>
          </div>

          <div>
            <strong>Quyền nhập thành:</strong>
            <div className="wce-castling">
              {(
                [
                  ['K', 'Trắng O-O'],
                  ['Q', 'Trắng O-O-O'],
                  ['k', 'Đen O-O'],
                  ['q', 'Đen O-O-O'],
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
          </div>

          <div style={{ marginTop: '0.6rem' }}>
            <label htmlFor="editor-fen-input" style={{ display: 'block', marginBottom: '0.3rem', fontWeight: 600 }}>
              Chuỗi FEN:
            </label>
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              <input
                id="editor-fen-input"
                className="wce-fen-box"
                value={fenInput}
                onChange={(e) => setFenInput(e.target.value)}
              />
              <button type="button" className="wc-btn" onClick={handleLoadFenText}>
                Nạp
              </button>
            </div>
          </div>

          {(loadError || !validation.valid) && (
            <p className="wce-validation-err" role="alert">
              {loadError ?? (!validation.valid ? validation.reason : '')}
            </p>
          )}

          <div className="wce-actions-grid" style={{ marginTop: '1rem' }}>
            <button
              type="button"
              className="wc-btn primary"
              disabled={!validation.valid}
              onClick={openInAnalysis}
            >
              Mở trong Bàn phân tích
            </button>
            <button
              type="button"
              className="wc-btn"
              disabled={!validation.valid}
              onClick={playAgainstBot}
            >
              Đấu tiếp với Bot
            </button>
          </div>
        </Panel>
      </div>
    </section>
  );
}
