import { AMBIENT_NAMES, type Board, ONE_SHOT_NAMES, playEffect, startAmbient, startWarning, warningIcon } from '../../../web/src/vfx/index';

const FILES = 'abcdefgh';
/** Piece images are inlined at build time so the page works when opened as a single file. */
declare const PIECE_SRC: Record<string, string>;
/** Sample position: [square, piece]. e5/e6 is the Bash Push scene: the white pawn just hit, the black pawn was pushed to e6. */
const PIECES: [string, string][] = [
  ['e5', 'wp'], ['e6', 'bp'], ['c3', 'wr'], ['f6', 'bb'], ['a1', 'wr'], ['e1', 'wk'], ['e8', 'bk'], ['d4', 'wn'], ['g7', 'bq'],
];
type Scene = { label: string; name: string; squares: string[]; kind: 'once' | 'loop' };
const SCENES: Scene[] = [
  { label: 'Fire Rock, 2 squares (c3, f6)', name: 'weather.rock', squares: ['c3', 'f6'], kind: 'once' },
  { label: 'Piece burned to ash, d4', name: 'death.burned', squares: ['d4'], kind: 'once' },
  { label: 'Bash Push: e5 slams the target up to e6', name: 'ability.bash', squares: ['e5', 'e6'], kind: 'once' },
  { label: 'Shield: d5 defended, e4 attacks', name: 'ability.shield', squares: ['d5', 'e4'], kind: 'once' },
  { label: 'Break: c5 ward broken by b4', name: 'ability.break', squares: ['c5', 'b4'], kind: 'once' },
  { label: 'Jump: a3 over c3 to e3', name: 'ability.jump', squares: ['a3', 'e3', 'c3'], kind: 'once' },
  { label: 'Quick Feet: c3 to d4', name: 'ability.quick', squares: ['c3', 'd4'], kind: 'once' },
  { label: 'Pawn Boom: d5 blasts c6 e6', name: 'ability.boom', squares: ['d5', 'c6', 'e6'], kind: 'once' },
  { label: 'Pushing Confident: d4 rallies c4 e5', name: 'ability.confident', squares: ['d4', 'c4', 'e5'], kind: 'once' },
  { label: 'Zombie rises on f5', name: 'ability.zombie', squares: ['f5'], kind: 'once' },
  { label: 'Force Castle: h1 rook to f1, king to g1', name: 'ability.castle', squares: ['h1', 'f1', 'g1'], kind: 'once' },
  { label: 'Struggle Round: crown on d4', name: 'ability.struggle', squares: ['d4'], kind: 'once' },
  { label: 'Fear Sacrifice: e5 dreads d4 f6', name: 'ability.fear', squares: ['e5', 'd4', 'f6'], kind: 'once' },
  { label: 'Fire Carpet (loop), a1 d4 g7', name: 'weather.carpet', squares: ['a1', 'd4', 'g7'], kind: 'loop' },
  { label: 'Ice Wall (loop), c3 e5 f6', name: 'weather.wall', squares: ['c3', 'e5', 'f6'], kind: 'loop' },
  { label: 'Chill (loop), a1 e1 b5', name: 'weather.chill', squares: ['a1', 'e1', 'b5'], kind: 'loop' },
  { label: 'Quake (loop), d4 g7 h3', name: 'weather.quake', squares: ['d4', 'g7', 'h3'], kind: 'loop' },
  { label: 'Collapse hole (loop), c5 f3 e8', name: 'weather.collapse', squares: ['c5', 'f3', 'e8'], kind: 'loop' },
  { label: 'Status: stunned (loop), d4', name: 'status.stun', squares: ['d4'], kind: 'loop' },
  { label: 'Status: weak (loop), e5', name: 'status.weak', squares: ['e5'], kind: 'loop' },
  { label: 'Status: fear (loop), c3 f6', name: 'status.fear', squares: ['c3', 'f6'], kind: 'loop' },
  { label: 'Status: boosted (loop), d5', name: 'status.boost', squares: ['d5'], kind: 'loop' },
  { label: 'Status: zombie waiting (loop), f5', name: 'status.wait', squares: ['f5'], kind: 'loop' },
  { label: 'Status: burn 2 stacks (loop), e4', name: 'status.burn.2', squares: ['e4'], kind: 'loop' },
  { label: 'Status: burn 4 stacks (loop), e4', name: 'status.burn.4', squares: ['e4'], kind: 'loop' },
  { label: 'Piece falls into a hole, e8', name: 'death.fell', squares: ['e8'], kind: 'once' },
];

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const stage = $('stage');
const canvas = document.createElement('canvas');
const underCanvas = document.createElement('canvas');
const target = { under: underCanvas, over: canvas };
const pieceImgs = new Map<string, HTMLImageElement>();
const stops = new Map<string, () => void>();

function board(): Board {
  const scale = Number($<HTMLSelectElement>('scale').value);
  return { squareSize: 40 * scale, orientation: $<HTMLSelectElement>('orient').value as Board['orientation'] };
}

function draw() {
  const b = board();
  const k = b.squareSize;
  stage.style.cssText = `position:relative;width:${k * 8}px;height:${k * 8}px;`;
  stage.innerHTML = '';
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const sq = document.createElement('div');
      const light = (row + col) % 2 === 0;
      sq.style.cssText = `position:absolute;left:${col * k}px;top:${row * k}px;width:${k}px;height:${k}px;background:${light ? '#8a8692' : '#5b5865'}`;
      stage.append(sq);
    }
  }
  underCanvas.style.cssText = `position:absolute;left:0;top:0;width:${k * 8}px;height:${k * 8}px;pointer-events:none`;
  stage.append(underCanvas);
  pieceImgs.clear();
  for (const [sq, code] of PIECES) {
    const file = FILES.indexOf(sq[0]);
    const rank = Number(sq[1]) - 1;
    const col = b.orientation === 'white' ? file : 7 - file;
    const row = b.orientation === 'white' ? 7 - rank : rank;
    const img = document.createElement('img');
    img.src = PIECE_SRC[code];
    img.style.cssText = `position:absolute;left:${col * k}px;top:${row * k}px;width:${k}px;height:${k}px;image-rendering:pixelated`;
    stage.append(img);
    pieceImgs.set(sq, img);
  }
  canvas.style.cssText = `position:absolute;left:0;top:0;width:${k * 8}px;height:${k * 8}px;pointer-events:none`;
  stage.append(canvas);
}

function restartLoops() {
  for (const stop of stops.values()) stop();
  stops.clear();
  document.querySelectorAll<HTMLInputElement>('input[data-loop]:checked').forEach((box) => {
    const scene = SCENES[Number(box.dataset.loop)];
    // Ice Wall frosts the piece inside: one call per square, each with its own piece (or none).
    scene.squares.forEach((sq) => {
      const sprite = scene.name === 'weather.wall' || scene.name === 'weather.chill' ? pieceImgs.get(sq) : undefined;
      stops.set(`${scene.name}:${sq}`, startAmbient(target, scene.name, [sq], board(), { sprite }));
    });
  });
}

const buttons = $('buttons');
SCENES.forEach((scene, i) => {
  const row = document.createElement('div');
  if (scene.kind === 'once') {
    const b = document.createElement('button');
    b.textContent = `▶ ${scene.label}`;
    b.onclick = () => {
      // Burned: the game removes the piece and the effect redraws it, so hide it while it plays.
      const img = scene.name === 'death.burned' || scene.name === 'death.fell' ? pieceImgs.get(scene.squares[0]) : undefined;
      if (img) img.style.visibility = 'hidden';
      void playEffect(target, scene.name, scene.squares, board(), { delayMs: 0, sprite: img }).then(() => {
        setTimeout(() => img && (img.style.visibility = ''), 600);
      });
    };
    row.append(b);
  } else {
    const label = document.createElement('label');
    label.innerHTML = `<input type="checkbox" data-loop="${i}"> ${scene.label}`;
    label.querySelector('input')!.onchange = restartLoops;
    row.append(label);
  }
  buttons.append(row);
});

$('motion').onchange = (e) => {
  const reduce = (e.target as HTMLInputElement).checked;
  document.documentElement.dataset.motion = reduce ? 'reduce' : 'full';
  restartLoops();
};
$('scale').onchange = $('orient').onchange = () => {
  draw();
  restartLoops();
};
// Weather warning on the squares about to be hit: pick a skill and the moves left.
const warnRow = document.createElement('div');
warnRow.innerHTML = `Warning on c3 d4 e5 f6: <select id="wskill"><option value="">off</option>${['wall', 'chill', 'carpet', 'rock', 'quake', 'collapse'].map((k) => `<option>${k}</option>`).join('')}</select>
  moves left <input id="wleft" type="range" min="1" max="8" value="8"> <b id="wn">8</b> <span id="wicon"></span>`;
buttons.append(warnRow);
let stopWarn = () => {};
const restartWarn = () => {
  stopWarn();
  const skill = $<HTMLSelectElement>('wskill').value;
  const left = Number($<HTMLInputElement>('wleft').value);
  $('wn').textContent = String(left);
  $('wicon').innerHTML = '';
  if (!skill) return (stopWarn = () => {});
  const icon = warningIcon(skill, 2);
  if (icon) $('wicon').append(icon);
  stopWarn = startWarning(target, skill, ['c3', 'd4', 'e5', 'f6'], left, board());
};
$('wskill').onchange = $('wleft').oninput = restartWarn;
$('names').textContent = `One-shot: ${ONE_SHOT_NAMES.join(', ')} · Loop: ${AMBIENT_NAMES.join(', ')}`;
draw();
