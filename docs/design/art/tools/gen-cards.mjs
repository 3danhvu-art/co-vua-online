// Generates WeirdChess 5:7 Style-A card fronts (6), 6-piece + neutral card backs (7),
// move-cost micro-icons (2), and 24x24 sticker card icons (12).
// Pure ESM using ./pixel.mjs; strict binary alpha (0 or 255).
// Run from repo root: node docs/design/art/tools/gen-cards.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Canvas } from './pixel.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..', '..', '..');
const artDir = path.join(root, 'web', 'public', 'art');

function savePng(rel, canvas) {
  const out = path.join(artDir, rel);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, canvas.png());
}

function assertBinaryAlpha(canvas, label) {
  for (let i = 3; i < canvas.d.length; i += 4) {
    const a = canvas.d[i];
    if (a !== 0 && a !== 255) throw new Error(`${label}: non-binary alpha ${a}`);
  }
}

// ---------------- Palettes ----------------
const INK = '#1c1208';
const STICKER_INK = '#251a28';
const STICKER_RING = '#f6e8c5';

// Fixed gleaming metallic gold palette for ALL 6 front frames and standard 5+1 backs.
const GOLD = {
  hi: '#fff2bd',
  bright: '#f2c652',
  mid: '#c99028',
  dark: '#8a5912',
  deep: '#523208',
};

// Gleaming silver-platinum palette for special card back & special inner silver accents.
const SILVER = {
  hi: '#ffffff',
  bright: '#e8edf5',
  mid: '#b4becb',
  dark: '#6c7585',
  deep: '#3d4350',
};

const CATEGORIES = {
  control: {
    piece: 'r',
    bodyHi: '#6b4717',
    bodyMid: '#4f3310',
    bodyLo: '#36220a',
    boxA: '#261807',
    boxB: '#301e0a',
    textBox: '#1f1406',
    gem: ['#fff2b2', '#f7c543', '#c88016'],
  },
  debuff: {
    piece: 'b',
    bodyHi: '#482b78',
    bodyMid: '#311d52',
    bodyLo: '#1f1236',
    boxA: '#190f2b',
    boxB: '#22143b',
    textBox: '#150c24',
    gem: ['#f0d9ff', '#b975ff', '#7636c2'],
  },
  buff: {
    piece: 'k',
    bodyHi: '#1f4f8c',
    bodyMid: '#153661',
    bodyLo: '#0d2240',
    boxA: '#0d1d36',
    boxB: '#12284a',
    textBox: '#0a172b',
    gem: ['#cff2ff', '#4ac0ff', '#1c75cf'],
  },
  support: {
    piece: 'p',
    bodyHi: '#1d6145',
    bodyMid: '#13422e',
    bodyLo: '#0c2b1e',
    boxA: '#0b261b',
    boxB: '#103627',
    textBox: '#091f16',
    gem: ['#ccffe2', '#45de90', '#1c995a'],
  },
  tile: {
    piece: 'n',
    bodyHi: '#8a3046',
    bodyMid: '#662233',
    bodyLo: '#451622',
    boxA: '#33101a',
    boxB: '#401521',
    textBox: '#290c14',
    gem: ['#ffd4dc', '#f05b76', '#b3243e'],
  },
  special: {
    piece: 'q',
    bodyHi: '#3d424d',
    bodyMid: '#21242b',
    bodyLo: '#121418',
    boxA: '#0e1014',
    boxB: '#171a21',
    textBox: '#0b0c10',
    gem: ['#ffffff', '#d4dbe6', '#7d8696'],
  },
};

// ---------------- Hand-crafted Pixel Chess Piece Bitmaps ----------------
// 11x12 mini chess icons for front top-left socket (15x16).
// Legend: . = transparent, o = dark ink, H = highlight, B = base, S = shadow
const MINI_PIECE = {
  r: [
    '.oo.ooo.oo.',
    '.oHoHBHoHo.',
    '.oBBBBBBSo.',
    '..oBBBBSo..',
    '...oHBSo...',
    '...oHBSo...',
    '...oBBSo...',
    '...oBBSo...',
    '..oHHHHSo..',
    '.oBBBBBBSo.',
    '.oSSSSSSSo.',
    '.ooooooooo.',
  ],
  b: [
    '....ooo....',
    '...oHHHo...',
    '..oHBooBo..',
    '..oHoBBSo..',
    '..oHBBBSo..',
    '...oHBSo...',
    '..ooHHSoo..',
    '...oBBSo...',
    '..oBBBBSo..',
    '.oHHHHBBSo.',
    '.oSSSSSSSo.',
    '.ooooooooo.',
  ],
  k: [
    '....ooo....',
    '...ooHoo...',
    '...oHHHo...',
    '....oBo....',
    '..ooHHHoo..',
    '.oHHBoBBSo.',
    '.oHBooBBSo.',
    '..oBBBBSo..',
    '..oHHHHSo..',
    '.oBBBBBBSo.',
    '.oSSSSSSSo.',
    '.ooooooooo.',
  ],
  p: [
    '...........',
    '....ooo....',
    '...oHHSo...',
    '...oBBSo...',
    '....oBo....',
    '..ooHHSoo..',
    '...oHBSo...',
    '...oBBSo...',
    '..oBBBBSo..',
    '.oHHHHBBSo.',
    '.oSSSSSSSo.',
    '.ooooooooo.',
  ],
  n: [
    '....ooo....',
    '...oHHSo...',
    '..oHHBBo...',
    '.oHHoBBSo..',
    '.oHBBBBSo..',
    '..ooBBSo...',
    '...oHBSo...',
    '..oHHBBSo..',
    '..oBBBBSo..',
    '.oHHHHBBSo.',
    '.oSSSSSSSo.',
    '.ooooooooo.',
  ],
  q: [
    '.oo.ooo.oo.',
    'oHooHoHooSo',
    '.oB.oHo.oS.',
    'oHoHHHHHoSo',
    '.oHHBBBSSo.',
    '..oHBBBSo..',
    '..ooHHSoo..',
    '...oBBSo...',
    '..oHHHHSo..',
    '.oBBBBBBSo.',
    '.oSSSSSSSo.',
    '.ooooooooo.',
  ],
};

// 50x50 high-detail 7-tone chess emblems for 150x210 card backs (strictly within r <= 27.5 around center).
// Legend: . = transparent, o = dark ink, 1..6 = deep shadow .. bright metallic specular highlight
const BACK_GOLD = {
  o: '#160d0a',
  1: '#583b20',
  2: '#865929',
  3: '#ad7b37',
  4: '#d19f49',
  5: '#ebc268',
  6: '#fff0a8',
};

const BACK_SILVER = {
  o: '#020203',
  1: '#474337',
  2: '#756f5e',
  3: '#9e9782',
  4: '#c6bfa8',
  5: '#e6e0cb',
  6: '#fbfdf2',
};

const BACK_GEM = {
  control: ['#fff8cc', '#f9c23c', '#d47c18', '#7d3e08'],
  debuff: ['#f5e0ff', '#c26cff', '#8733d6', '#4a157d'],
  buff: ['#dff7ff', '#4bc5ff', '#1c7de0', '#0d4185'],
  support: ['#d8ffe6', '#42e389', '#1ca357', '#0d572e'],
  tile: ['#ffd6df', '#e84868', '#ad1b3a', '#610c1e'],
  special: ['#ffffff', '#ebe7d8', '#b5afa0', '#635f54'],
  neutral: ['#fff5bf', '#ecc060', '#b8822e', '#694312'],
};

const BACK_PIECE = {
  r: [
    '..................................................',
    '..................................................',
    '..................................................',
    '............ooooooo..oooooooo..ooooooo............',
    '...........o2222221oo12222221oo1111121o...........',
    '...........o3666663oo11666664oo1555542o...........',
    '...........o3556663oo11665554oo1554342o...........',
    '...........o3556663oo11664454oo1554332o...........',
    '...........o35565642222664454111254332o...........',
    '...........o35565666666664444445554332o...........',
    '...........o35565666555664444444453332o...........',
    '...........o35565566555554444543443332o...........',
    '...........o34444433333333333332222222o...........',
    '............ooooo433333oooo111111ooooo............',
    '.............o3555556654444444333332o.............',
    '.............o3334566665554555433332o.............',
    '..............o11212222222222111111o..............',
    '...............o111222222221221111o...............',
    '...............o114566654444454332o...............',
    '...............o225566655444444333o...............',
    '...............o225654455444333333o...............',
    '..............o22266224454452233431o..............',
    '..............o22266224454442233431o..............',
    '..............o22265224454442233431o..............',
    '..............o22266224454452233431o..............',
    '..............o22256322542243223431o..............',
    '..............o22256656633445443331o..............',
    '..............o22256556633445433331o..............',
    '...............o225656663344553333o...............',
    '..............o14455566633145433331o..............',
    '.............o2114545565444443333331o.............',
    '.............o2335555555455443333331o.............',
    '.............o2335566655544444433331o.............',
    '.............o2335566654554553333331o.............',
    '.............o1335566655555553333331o.............',
    '.............oo11111111111111111111oo.............',
    '............o113333333332232222222221o............',
    '...........o12255666666555555454333331o...........',
    '..........o1144456666665555555534433332o..........',
    '..........o1144456666555555555544433332o..........',
    '..........o1144456666555555555544333332o..........',
    '...........o11222222222222222222211111o...........',
    '..........o1111222221111111111111111111o..........',
    '..........o1355666666665555555544333332o..........',
    '..........o2555566665554444444444333333o..........',
    '...........o44445555444444444444433333o...........',
    '............oo1111111111111111111133oo............',
    '..............oooooooooooooooooooooo..............',
    '..................................................',
    '..................................................',
  ],
  b: [
    '..................................................',
    '..................................................',
    '..................................................',
    '........................ooo.......................',
    '.......................o242o......................',
    '......................oo464oo.....................',
    '.....................o2665552o....................',
    '.....................o2655451o....................',
    '......................o24542o.....................',
    '.......................o342o......................',
    '.......................o3431o.....................',
    '......................o35443oo....................',
    '.....................o34544421o...................',
    '....................o356554443o...................',
    '...................o3666555443o...................',
    '..................o16665555531ooo.................',
    '.................o15665555542oo11o................',
    '................o15666555551o.o33o................',
    '................o36655555541oo3442o...............',
    '...............o16655555552oo245431o..............',
    '..............o166655555531o14544331o.............',
    '..............o16655555541oo44554341o.............',
    '..............o2665555552oo145554341o.............',
    '..............o2665555552o1455554342o.............',
    '..............o266555555312555554332o.............',
    '..............o266555555554555543331o.............',
    '..............o16655555555555443333o..............',
    '..............o14655555555555333332o..............',
    '...............o2655555555554333331o..............',
    '................o35554555554433332o...............',
    '.................o445444555333332o................',
    '..................o4544444333332o.................',
    '..................o11o11oo11111o..................',
    '..................o4443333322222o.................',
    '.................o16666554433333o.................',
    '.................o12222221111111oo................',
    '................o12111111111111111o...............',
    '................o26666655544333332o...............',
    '................o14444443332222221o...............',
    '............oo...oooo111111111oooo...oo...........',
    '...........o11o....oo565554443o.....o11o..........',
    '..........o2541oooo145655554343oooooo332oo........',
    '........oo56566433346544444434332112233331o.......',
    '.......o1455556665665444222344344333333342o.......',
    '.......o2555555555554442ooo234434443333333o.......',
    '........o64333555555432o...o1244444442222o........',
    '.........ooooo33333331o.....o12222222oooo.........',
    '..............oooooooo.......oooooooo.............',
    '..................................................',
    '..................................................',
  ],
  k: [
    '..................................................',
    '..................................................',
    '..................................................',
    '.......................oooo.......................',
    '......................o2655o......................',
    '......................o3655o......................',
    '....................ooo2644ooo....................',
    '...................o2445644444o...................',
    '...................o4666655555o...................',
    '...................o2324653333o...................',
    '....................ooo2644ooo....................',
    '......................o2533o......................',
    '......................o2541o......................',
    '.....................o565442o.....................',
    '.........ooooooooo..o36655531o..ooooooooo.........',
    '........o122222221o.o46665443o.o122222222o........',
    '.......o1466666652ooo56665443ooo4655555411o.......',
    '......o266665555455213566543233444544444441o......',
    '.....o566662oooo24454o344432o56411oooo344431o.....',
    '....oo66642o23231o55641334214541o23321o13442oo....',
    '...o156641o2456642o46621oo14641o2566421o134333o...',
    '...o16644o455466651o2663225655o366653332o33333o...',
    '...o1563o34445666542o45655542o35655532321o3333o...',
    '...o15631444566665541o465541o34665554323332433o...',
    '...o14521444566666544o366541o45665554332332333o...',
    '...o145314445666666441o5652o245555554333332322o...',
    '...o145313344566666442o5552o355555443223122333o...',
    '....o1353o343455666442155522355555433332o2321o....',
    '.....o35442344444444421444223444444333211232o.....',
    '.....o3453323333444442o3332o3333333233313331o.....',
    '......o244212333333442o3342o333333232221321o......',
    '.......o3451o333222232o2221o222222332o2331o.......',
    '.......o224322322ooooo521111ooooo132113331o.......',
    '........o13222o13455555444444433311o12322o........',
    '.........o112333456666652255444332222121o.........',
    '..........o3466642246652oo2443222334331o..........',
    '..........o244455oo1563o..o3331oo332231o..........',
    '..........o33o2541225554oo3433112333o31o..........',
    '..........o32o2555665666225543333333o31o..........',
    '..........o2444433333333333332222223331o..........',
    '..........o34441oo333oooooooo111oo13331o..........',
    '...........o1oo24555555554444333331oo3o...........',
    '..........o1233556666666555444333333111o..........',
    '..........o3455554454444444444334333332o..........',
    '..........o3444444333333333333333333332o..........',
    '..........o1111111111111111111111111111o..........',
    '...........oooooooooooooooooooooooooooo...........',
    '..................................................',
    '..................................................',
    '..................................................',
  ],
  p: [
    '..................................................',
    '..................................................',
    '..................................................',
    '.....................oooooooo.....................',
    '....................o11111111o....................',
    '...................oo55655553oo...................',
    '..................o224665555441o..................',
    '.................o22566655555431o.................',
    '................o1146666555555431o................',
    '................o3366666555555332o................',
    '................o3366665555555432o................',
    '................o3365565555555332o................',
    '................o2255555555554332o................',
    '................o2245555555543332o................',
    '................o1124455555443332o................',
    '.................o11444444433332o.................',
    '..................o223333333332o..................',
    '...................o2233333231o...................',
    '.................oooo11111113oooo.................',
    '................o1145565544444311o................',
    '................o3366665555543332o................',
    '................o2244444444433332o................',
    '.................o11111111111111o.................',
    '..................oo1122222222oo..................',
    '...................o2243333333o...................',
    '...................o2244433333o...................',
    '...................o2255433333o...................',
    '...................o3356544433o...................',
    '...................o2446644433o...................',
    '..................o335565444331o..................',
    '..................o445565444333o..................',
    '.................o11566654443331o.................',
    '.................o14566554444333o.................',
    '................o2245654454444331o................',
    '...............o334445444444333332o...............',
    '..............oooo41111111111111oooo..............',
    '.............o1133333333333333322211o.............',
    '............o113566666665555554444331o............',
    '...........o11445566665555444443333331o...........',
    '...........o11345555555555555433333331o...........',
    '............oo1111111111111111111111oo............',
    '...........o11122222222222222222211111o...........',
    '..........o2245566666655555555444333332o..........',
    '..........o2244454555554444544443333332o..........',
    '..........o1133333333333333333222222221o..........',
    '...........oooooooooooooooooooooooooooo...........',
    '..................................................',
    '..................................................',
    '..................................................',
    '..................................................',
  ],
  n: [
    '..................................................',
    '......................ooo.........................',
    '................oo...o262oooooo...................',
    '...............o12oo.o263o13331o..................',
    '...............o3641oo264115663oooo...............',
    '...............o26664o3655126521651o..............',
    '...............o25442o36442265126631o.............',
    '...............o12124336442o222655551o............',
    '................o113655545321o1345421oo...........',
    '................o46665545555521o352o341o..........',
    '...............o566666555555543211o36551o.........',
    '..............o266665655555554331o355541o.........',
    '.............o2665434555555555444o12444ooo........',
    '............o166543125555555555543oo42o221o.......',
    '...........oo46654o4645555555555442o311453o.......',
    '..........o1366554455455454445554331o34553o.......',
    '..........o3665555654544553345554343o24443o.......',
    '........oo36654555554455453334555432o14311o.......',
    '.......o35565555555545555433345454431143ooo.......',
    '......o156545555555554554313345455433o1o243o......',
    '......o1562155555444445443o3445555333o23443o......',
    '.......o53135555433334431123555555333o24443o......',
    '.......o55455554331111221234555555443o24332o......',
    '.......o5654444431oooooo2344555555443o241oo.......',
    '.......o145312331o....o23455555555433o11111o......',
    '........ooo23331o....o234545555555333o23443o......',
    '..........o132oo.....o345545555554333o24443o......',
    '...........ooo......o2445545454544333o23431o......',
    '...................o35566544444533333oo111o.......',
    '..................o255665454545433332o1332o.......',
    '.................o145666555454543333113432o.......',
    '................o1456665455544443331o3342o........',
    '...............o24566654555553333231o3331o........',
    '..............o135666545555553333231o33oo.........',
    '..............o345665455555543443231o32o..........',
    '..............o345665444455543333231o21o..........',
    '..............o355665555555554343332ooo...........',
    '..............o233333333333332222222o.............',
    '...............oooooooooo1111o11oooooo............',
    '..............o14555665555555443433331o...........',
    '.............o2455666655555555444333332o..........',
    '.............o3555665555555555444333332o..........',
    '.............o2333333333333333223222221o..........',
    '............oooo1111oooooooooooooooooooo..........',
    '...........o1444555555555554444332333322o.........',
    '...........o1555656666655555554443333333o.........',
    '............o44444444444454444433333333o..........',
    '.............oooooooooooooooooooooooooo...........',
    '..................................................',
    '..................................................',
  ],
  q: [
    '..................................................',
    '..................................................',
    '..................................................',
    '.......................oooo.......................',
    '......................o3332o......................',
    '.....................o226651o.....................',
    '....................o33666542o....................',
    '....................o44666543o....................',
    '....................o33655442o....................',
    '............ooooo....o335552o....ooooo............',
    '...........o33652o....o3332o....o22553o...........',
    '..........o2266641o....o11o....o2266641o..........',
    '..........o4466641o...o3332o...o2256543o..........',
    '..........o224442o....o5564o....o114442o..........',
    '....ooo....o2243o.....o5564o.....o4443o....ooo....',
    '...o111o....oo331o....o5564o....o332oo....o111o...',
    '..o33663o....o442o...o225641o...o152o....o13651o..',
    '..o16665o....o3343o..o446654o..o1143o....o26653o..',
    '..o15664o....o4453o..o446653o..o3353o....o14543o..',
    '..o33553o....o15641o.o556653o.o22443o....o33432o..',
    '...o33431o...o15664oo22666541oo33643o...o11221o...',
    '....oo555oo..o146651o44666553o115644o..oo353oo....',
    '.....o44541ooo1456644556665541146543ooo22553o.....',
    '......o256521o3356666266665541365543o222553o......',
    '......o336651o4466662466666552465453o225542o......',
    '......o335664224666666666666556544533256442o......',
    '......o225566424666666666666555544431564431o......',
    '.......o1456666456666666666545554444664443o.......',
    '.......o2265666556666666666545544444554442o.......',
    '........o15666666666666666654554444444443o........',
    '........o13555666666666566654544444444433o........',
    '.........o335566555555521111333333334443o.........',
    '.........o225554111111123322211111134444o.........',
    '.........o221o1156666666666555444433o223o.........',
    '..........o3344566566666233455444333443o..........',
    '..........o4456664225663oo4455421234443o..........',
    '..........o3334563o156641114554o3343123o..........',
    '..........o4422565346666534554323443314o..........',
    '..........o4454556666666666554444444344o..........',
    '..........o4453111111111111111441112443o..........',
    '...........o33223333444333333322222221o...........',
    '..........o2233566666666666666555543221o..........',
    '.........o115555566666666666554445445551o.........',
    '.........o225545555555555555545445544441o.........',
    '..........o1222222222222222222222222222o..........',
    '...........oooooooooooooooooooooooooooo...........',
    '..................................................',
    '..................................................',
    '..................................................',
    '..................................................',
  ],
};

// High-detail 46x46 6-tone burnished gold WeirdChess heraldic crest for neutral back.png:
// Royal 3-point jeweled chess crown perched atop a large beveled 4x4 checkered diamond.
function drawNeutralCrest(c, ox, oy, pal) {
  const N = 46;
  const g = new Array(N * N).fill(0);
  const put = (x, y, t) => {
    if (x >= 0 && y >= 0 && x < N && y < N) g[y * N + x] = t;
  };
  const disc = (cx0, cy0, r, fillFn) => {
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        if (Math.hypot(x - cx0, y - cy0) <= r) put(x, y, fillFn(x - cx0, y - cy0));
      }
    }
  };

  // 1) Lower beveled checkered diamond centered at (22.5, 28.0) with Manhattan radius D = 14.5
  const dcx = 22.5;
  const dcy = 28.0;
  for (let y = 13; y <= 43; y++) {
    for (let x = 7; x <= 38; x++) {
      const dx = x - dcx;
      const dy = y - dcy;
      const d = Math.abs(dx) + Math.abs(dy);
      if (d > 14.5) continue;
      if (d >= 12.5) {
        // 2px beveled outer diamond rim
        let tone = 4;
        if (dx + dy < -6) tone = 6;
        else if (dx <= 0 && dy <= 0) tone = 5;
        else if (dx + dy > 6) tone = 2;
        else if (dx > 0 && dy > 0) tone = 3;
        put(x, y, tone);
      } else if (d >= 11.3) {
        // Dark contrast inner bezel separating rim from checkered field
        put(x, y, -1);
      } else {
        // 4x4 diagonal checkerboard pattern along rotated diamond coordinates (u, v)
        const u = dx + dy;
        const v = dx - dy;
        const cu = Math.floor((u + 11.3) / 5.65);
        const cv = Math.floor((v + 11.3) / 5.65);
        const light = ((cu + cv) & 1) === 0;
        const bevelTL = dx + dy < -2;
        put(x, y, light ? (bevelTL ? 6 : 5) : (bevelTL ? 2 : 1));
      }
    }
  }

  // 2) Royal 3-point jeweled chess crown perched smoothly atop the diamond (y=3..16)
  // Left, center, and right flared spires
  for (let y = 7; y <= 15; y++) {
    const t = (y - 7) / 8;
    // Left flare curve
    const lx0 = Math.round(13.5 + t * 2.0);
    const lx1 = Math.round(16.0 + t * 3.5);
    for (let x = lx0; x <= lx1; x++) put(x, y, x === lx0 ? 6 : 5);
    // Right flare mirror
    const rx0 = 45 - lx1;
    const rx1 = 45 - lx0;
    for (let x = rx0; x <= rx1; x++) put(x, y, x === rx1 ? 2 : 3);
  }
  // Center spire + inner curved webs
  for (let y = 5; y <= 15; y++) {
    const hw = y < 9 ? 1.5 : 1.5 + ((y - 9) / 6) * 3.5;
    for (let x = Math.round(22.5 - hw); x <= Math.round(22.5 + hw); x++) {
      const side = x - 22.5;
      put(x, y, side < -1 ? 6 : side < 0.8 ? 5 : 4);
    }
  }
  // Solid flared crown body fill bridging the 3 spires above the headband (y=11..14)
  for (let y = 11; y <= 14; y++) {
    const xMin = y === 11 ? 15 : 14;
    const xMax = 45 - xMin;
    for (let x = xMin; x <= xMax; x++) {
      // Preserve concave valley dips between spires at y=11..12
      const distCenter = Math.abs(x - 22.5);
      if (y === 11 && distCenter > 2.8 && distCenter < 5.2) continue;
      if (g[y * N + x] <= 0) {
        const u = (x - 22.5) / 9;
        put(x, y, u < -0.35 ? 5 : u < 0.2 ? 4 : 3);
      }
    }
  }
  // 3 Crown pearl tips (left at (14,7), center at (22.5,4), right at (31,7))
  disc(14.0, 6.8, 1.9, (dx, dy) => (dx + dy < 0 ? 6 : 4));
  disc(31.0, 6.8, 1.9, (dx, dy) => (dx + dy < 0 ? 5 : 3));
  disc(22.5, 4.5, 2.1, (dx, dy) => (dx + dy < 0 ? 6 : 4));

  // Jeweled crown headband (y=13..16, x=14..31), recessed slightly onto top point of diamond
  for (let x = 14; x <= 31; x++) {
    put(x, 13, x < 23 ? 6 : 4);
    put(x, 14, x < 22 ? 5 : x < 27 ? 4 : 3);
    put(x, 15, x < 20 ? 4 : x < 26 ? 3 : 2);
    put(x, 16, -1); // dark contact line between crown band and diamond top rim
  }
  // Crown band jewel settings (3 dark recesses at x=16.5, 22.5, 28.5 with crisp highlight centers)
  for (const jx of [16, 22, 28]) {
    put(jx, 14, -1);
    put(jx + 1, 14, jx === 22 ? 6 : -1);
    put(jx, 15, -1);
    put(jx + 1, 15, -1);
  }
  put(22, 14, 6);
  put(23, 14, 5);

  // 3) Render solid metal + dark ink outline around every exterior and interior contour
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const v = g[y * N + x];
      if (v > 0) {
        c.set(ox + x, oy + y, pal[String(v)]);
      } else if (v === -1) {
        c.set(ox + x, oy + y, pal.o);
      } else {
        const nbr = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
          const nx = x + dx;
          const ny = y + dy;
          return nx >= 0 && ny >= 0 && nx < N && ny < N && g[ny * N + nx] > 0;
        });
        if (nbr) c.set(ox + x, oy + y, pal.o);
      }
    }
  }
}

function drawBitmap(canvas, rows, dx, dy, map) {
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      const col = map[ch];
      if (col) canvas.set(dx + x, dy + y, col);
    }
  });
}

function drawBevelBox(c, x0, y0, x1, y1, fill, pal = GOLD, { chamfer = true, doubleInner = false } = {}) {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const corner = chamfer && ((x === x0 || x === x1) && (y === y0 || y === y1));
      if (corner) continue;
      const onTop = y === y0 || (chamfer && y === y0 + 1 && (x === x0 + 1 || x === x1 - 1));
      const onLeft = x === x0 || (chamfer && x === x0 + 1 && (y === y0 + 1 || y === y1 - 1));
      const onBot = y === y1 || (chamfer && y === y1 - 1 && (x === x0 + 1 || x === x1 - 1));
      const onRight = x === x1 || (chamfer && x === x1 - 1 && (y === y0 + 1 || y === y1 - 1));
      if (onTop || onLeft || onBot || onRight) {
        if (onTop && onLeft) c.set(x, y, pal.hi);
        else if (onTop || onLeft) c.set(x, y, pal.bright);
        else if (onBot && onRight) c.set(x, y, pal.dark);
        else c.set(x, y, pal.mid);
      } else {
        const col = typeof fill === 'function' ? fill(x, y) : fill;
        if (col) c.set(x, y, col);
      }
    }
  }
  if (doubleInner) {
    for (let x = x0 + 2; x <= x1 - 2; x++) {
      c.set(x, y0 + 1, INK);
      c.set(x, y1 - 1, INK);
    }
    for (let y = y0 + 2; y <= y1 - 2; y++) {
      c.set(x0 + 1, y, INK);
      c.set(x1 - 1, y, INK);
    }
  }
}

function drawDiamond(c, cx, cy, r, pal = GOLD) {
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const d = Math.abs(dx) + Math.abs(dy);
      if (d === r + 1) c.set(cx + dx, cy + dy, INK);
      else if (d <= r) {
        let col = pal.mid;
        if (dx + dy < 0) col = pal.hi;
        else if (dx <= 0 && dy <= 0) col = pal.bright;
        else if (dx + dy > 1) col = pal.dark;
        c.set(cx + dx, cy + dy, col);
      }
    }
  }
}

function drawCornerChecker(c, x0, y0, pal = GOLD) {
  for (let dy = 0; dy < 5; dy++) {
    for (let dx = 0; dx < 5; dx++) {
      const edge = dx === 0 || dy === 0 || dx === 4 || dy === 4;
      if (edge) {
        c.set(x0 + dx, y0 + dy, dx === 0 || dy === 0 ? pal.bright : pal.dark);
      } else {
        const light = (dx + dy) % 2 === 0;
        c.set(x0 + dx, y0 + dy, light ? pal.hi : pal.deep);
      }
    }
  }
}

function drawBracket(c, cx, cy, sx, sy, pal = GOLD) {
  for (let i = 0; i < 6; i++) {
    c.set(cx + sx * i, cy, i < 2 ? pal.hi : pal.bright);
    c.set(cx, cy + sy * i, i < 2 ? pal.hi : pal.bright);
  }
  c.set(cx + sx * 2, cy + sy * 2, pal.mid);
  c.set(cx + sx * 3, cy + sy * 2, pal.bright);
  c.set(cx + sx * 2, cy + sy * 3, pal.bright);
}

// ---------------- 1. Card Fronts (100x140, 5:7, fixed gleaming gold frame + category body) ----------------
function buildFrontFrame(catKey) {
  const cat = CATEGORIES[catKey];
  const W = 100;
  const H = 140;
  const c = new Canvas(W, H);

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const cornerCut = (x === 0 || x === W - 1) && (y === 0 || y === H - 1);
      if (cornerCut) continue;

      const onOuterCornerInk = (x === 1 || x === W - 2) && (y === 1 || y === H - 2);
      if (x === 0 || x === W - 1 || y === 0 || y === H - 1 || onOuterCornerInk) {
        c.set(x, y, INK);
        continue;
      }

      // Fixed gleaming metallic gold border across ALL 6 categories
      if (x === 1 || y === 1 || x === W - 2 || y === H - 2) {
        c.set(x, y, x <= 2 || y <= 2 ? GOLD.hi : GOLD.dark);
        continue;
      }
      if (x === 2 || y === 2 || x === W - 3 || y === H - 3) {
        c.set(x, y, x <= 4 || y <= 4 ? GOLD.bright : GOLD.mid);
        continue;
      }
      if (x === 3 || y === 3 || x === W - 4 || y === H - 4) {
        c.set(x, y, INK);
        continue;
      }
      if (x === 4 || y === 4 || x === W - 5 || y === H - 5) {
        c.set(x, y, x <= 5 || y <= 5 ? GOLD.hi : GOLD.mid);
        continue;
      }

      // Category-colored body fill with subtle Bayer pixel dithering
      const u = (x - 5) / (W - 10);
      const v = (y - 5) / (H - 10);
      const grad = u * 0.35 + v * 0.65;
      const bayer = ((x & 1) * 2 + (y & 1)) / 4;
      let bodyCol = cat.bodyMid;
      if (grad + (bayer - 0.375) * 0.24 < 0.36) bodyCol = cat.bodyHi;
      else if (grad + (bayer - 0.375) * 0.24 > 0.72) bodyCol = cat.bodyLo;
      if (catKey === 'special' && (x + y) % 8 === 0 && (x - y + 200) % 8 === 0) {
        bodyCol = '#535b6e';
      }
      c.set(x, y, bodyCol);
    }
  }

  drawCornerChecker(c, 2, 2, GOLD);
  drawCornerChecker(c, W - 7, 2, GOLD);
  drawCornerChecker(c, 2, H - 7, GOLD);
  drawCornerChecker(c, W - 7, H - 7, GOLD);

  for (let y = 26; y <= 130; y += 2) {
    if (y === 91) continue;
    c.set(5, y, GOLD.dark);
    c.set(W - 6, y, GOLD.dark);
  }
  if (catKey === 'special') {
    for (const [cx, cy, sx, sy] of [
      [7, 6, 1, 1],
      [W - 8, 6, -1, 1],
      [7, H - 7, 1, -1],
      [W - 8, H - 7, -1, -1],
    ]) {
      for (let i = 0; i < 4; i++) {
        c.set(cx + sx * i, cy, SILVER.bright);
        c.set(cx, cy + sy * i, SILVER.bright);
      }
    }
  }

  // Top Header Bar (y=8..23):
  // Left Piece Socket (x=7..21, y=8..23 -> 15x16)
  drawBevelBox(c, 7, 8, 21, 23, cat.textBox, GOLD, { chamfer: true, doubleInner: true });
  const piecePal = catKey === 'special'
    ? { o: INK, H: '#ffffff', B: '#d6dde8', S: '#7c8596' }
    : { o: INK, H: '#fff8dc', B: cat.gem[1], S: cat.gem[2] };
  drawBitmap(c, MINI_PIECE[cat.piece], 9, 10, piecePal);

  // Center Title Bar (x=23..76, y=8..23 -> 54x16)
  drawBevelBox(c, 23, 8, 76, 23, cat.textBox, GOLD, { chamfer: true, doubleInner: true });

  // Right Move-Cost Socket (x=78..92, y=8..23 -> 15x16)
  drawBevelBox(c, 78, 8, 92, 23, cat.textBox, GOLD, { chamfer: true, doubleInner: true });

  // Center Empty Artwork Window (x=8..91, y=27..85 -> 84x59)
  drawBevelBox(
    c,
    8,
    27,
    91,
    85,
    (x, y) => (((Math.floor((x - 10) / 4) + Math.floor((y - 29) / 4)) % 2 === 0) ? cat.boxA : cat.boxB),
    GOLD,
    { chamfer: true, doubleInner: true },
  );
  for (let x = 10; x <= 89; x++) c.set(x, 29, INK);
  drawBracket(c, 11, 30, 1, 1, GOLD);
  drawBracket(c, 88, 30, -1, 1, GOLD);
  drawBracket(c, 11, 82, 1, -1, GOLD);
  drawBracket(c, 88, 82, -1, -1, GOLD);

  // Horizontal Triple-Diamond Gold Divider centered at y=91
  for (let x = 10; x <= 89; x++) {
    const dist = Math.abs(x - 49.5);
    const col = dist < 14 ? GOLD.hi : dist < 26 ? GOLD.bright : dist < 35 ? GOLD.mid : GOLD.dark;
    c.set(x, 90, INK);
    c.set(x, 91, col);
    c.set(x, 92, INK);
  }
  drawDiamond(c, 42, 91, 2, GOLD);
  drawDiamond(c, 57, 91, 2, GOLD);
  drawDiamond(c, 49, 91, 3, GOLD);
  drawDiamond(c, 50, 91, 3, GOLD);

  // Bottom Effect Description Box (x=8..91, y=97..131 -> 84x35)
  drawBevelBox(c, 8, 97, 91, 131, cat.textBox, GOLD, { chamfer: true, doubleInner: true });
  if (catKey === 'special') {
    for (const [cx, cy, sx, sy] of [
      [10, 99, 1, 1],
      [89, 99, -1, 1],
      [10, 129, 1, -1],
      [89, 129, -1, -1],
    ]) {
      c.set(cx, cy, SILVER.bright);
      c.set(cx + sx, cy, SILVER.mid);
      c.set(cx, cy + sy, SILVER.mid);
    }
  }

  assertBinaryAlpha(c, `frame-${catKey}`);
  return c;
}

// ---------------- 2. Original Chess-Heraldry Card Backs (150x210, 5:7) ----------------
function buildCardBack(kind) {
  const W = 150;
  const H = 210;
  const cx = 74.5;
  const cy = 104.5;
  const c = new Canvas(W, H);
  const isSpecial = kind === 'special';
  const pal = isSpecial ? BACK_SILVER : BACK_GOLD;
  const outerEdge = isSpecial ? '#010102' : '#180f0c';
  const marginCol = isSpecial ? '#040405' : '#33201c';
  const bgA = isSpecial ? '#121316' : '#36231d';
  const bgB = isSpecial ? '#040405' : '#261815';
  const bgRim = isSpecial ? '#050506' : '#1e120f';
  const cornerGem = BACK_GEM[kind];

  // 1) Matte dark cardstock outer margin (rounded r=6 corners) + 45-degree diagonal checkerboard field
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const rx = x < 6 ? 6 - x : x > W - 7 ? x - (W - 7) : 0;
      const ry = y < 6 ? 6 - y : y > H - 7 ? y - (H - 7) : 0;
      if (rx * rx + ry * ry > 38) continue;

      const onBorder =
        x === 0 || x === W - 1 || y === 0 || y === H - 1 ||
        (rx > 0 && ry > 0 && rx * rx + ry * ry > 27);
      if (onBorder) {
        c.set(x, y, outerEdge);
        continue;
      }

      if (x < 7 || x >= W - 7 || y < 7 || y >= H - 7) {
        c.set(x, y, marginCol);
        continue;
      }

      const u = x - cx;
      const v = y - cy;
      const cell = ((Math.floor((u + v + 600) / 11) + Math.floor((u - v + 600) / 11)) & 1) === 0;
      c.set(x, y, cell ? bgA : bgB);
    }
  }

  // Layer buffers for beveled metal filigree (1..6, 9=auto-bevel) and dark recess wells (1=bgRim)
  const metal = new Uint8Array(W * H);
  const recess = new Uint8Array(W * H);
  const markMetal = (x, y, tone = 9) => {
    if (x >= 1 && y >= 1 && x < W - 1 && y < H - 1) {
      metal[y * W + x] = tone;
      recess[y * W + x] = 0;
    }
  };
  const markRecess = (x, y) => {
    if (x >= 1 && y >= 1 && x < W - 1 && y < H - 1 && metal[y * W + x] === 0) {
      recess[y * W + x] = 1;
    }
  };
  const metalRect = (x0, y0, x1, y1, tone = 9) => {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) markMetal(x, y, tone);
    }
  };
  const recessRect = (x0, y0, x1, y1) => {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) markRecess(x, y);
    }
  };

  // Helper to mirror horizontal / vertical strokes cleanly across W=150 (149-x) and H=210 (209-y)
  const mirrorMetal4 = (x, y, tone = 9) => {
    markMetal(x, y, tone);
    markMetal(W - 1 - x, y, tone);
    markMetal(x, H - 1 - y, tone);
    markMetal(W - 1 - x, H - 1 - y, tone);
  };

  // 2) 4 Inset Corner Hollow X-Boxes (14x14 at (7,7), (129,7), (7,189), (129,189))
  for (const [bx, by] of [[7, 7], [W - 21, 7], [7, H - 21], [W - 21, H - 21]]) {
    recessRect(bx + 2, by + 2, bx + 11, by + 11);
    for (let d = 0; d < 14; d++) {
      for (let k = 0; k < 2; k++) {
        markMetal(bx + d, by + k);
        markMetal(bx + d, by + 12 + k);
        markMetal(bx + k, by + d);
        markMetal(bx + 12 + k, by + d);
      }
    }
    // Centered symmetric 6x6 X (2px diagonal arms inside bx+4..bx+9, by+4..by+9)
    const xCoords = [
      [4, 4], [5, 4], [8, 4], [9, 4],
      [4, 5], [5, 5], [6, 5], [7, 5], [8, 5], [9, 5],
      [6, 6], [7, 6],
      [6, 7], [7, 7],
      [4, 8], [5, 8], [6, 8], [7, 8], [8, 8], [9, 8],
      [4, 9], [5, 9], [8, 9], [9, 9],
    ];
    for (const [dx, dy] of xCoords) markMetal(bx + dx, by + dy);
  }

  // 3) Top & Bottom Twin Parallel Rails (x=22..54 and x=95..127)
  for (let x = 22; x <= 54; x++) {
    for (const y of [9, 10, 13, 14]) mirrorMetal4(x, y);
    markRecess(x, 11);
    markRecess(x, 12);
    markRecess(x, H - 12);
    markRecess(x, H - 13);
  }

  // 4) Top & Bottom Interlocked Double-Arch Castle Key-Meander (x=57..92, symmetric 4-way)
  // Left & right side-posts x=57..58 (mirrors to x=91..92), y=9..23
  for (let y = 9; y <= 23; y++) {
    mirrorMetal4(57, y);
    mirrorMetal4(58, y);
  }
  // Two upper square arches: left arch x=64..71 (mirrors to right arch x=78..85)
  for (let x = 64; x <= 71; x++) {
    mirrorMetal4(x, 8);
    mirrorMetal4(x, 9);
  }
  for (let y = 8; y <= 13; y++) {
    mirrorMetal4(64, y);
    mirrorMetal4(65, y);
    mirrorMetal4(70, y);
    mirrorMetal4(71, y);
  }
  // Dark groove separating upper and lower interlocking cradle
  recessRect(59, 10, 90, 21);
  recessRect(59, H - 22, 90, H - 11);
  // Restore upper arch legs over recess
  for (let y = 8; y <= 13; y++) {
    mirrorMetal4(64, y);
    mirrorMetal4(65, y);
    mirrorMetal4(70, y);
    mirrorMetal4(71, y);
  }
  // Interlocking lower cradle: outer floors (57..65), inner arches (64..71 @ y=17..18 + legs y=17..23), center floor (70..74)
  for (let x = 57; x <= 65; x++) {
    mirrorMetal4(x, 22);
    mirrorMetal4(x, 23);
  }
  for (let x = 70; x <= 74; x++) {
    mirrorMetal4(x, 22);
    mirrorMetal4(x, 23);
  }
  for (let x = 64; x <= 71; x++) {
    mirrorMetal4(x, 17);
    mirrorMetal4(x, 18);
  }
  for (let y = 17; y <= 23; y++) {
    mirrorMetal4(64, y);
    mirrorMetal4(65, y);
    mirrorMetal4(70, y);
    mirrorMetal4(71, y);
  }

  // 5) Left & Right Double Chamfered Side Rails
  // Outer vertical rail (x=9..10 & 139..140, interrupted around midpoint clasp at y=97..112)
  for (let y = 22; y <= 96; y++) {
    mirrorMetal4(9, y);
    mirrorMetal4(10, y);
  }
  // Inner vertical + 45-degree chamfer rail: x=13..14 (y=22..40) -> 45 deg -> x=20..21 (y=47..104)
  for (let y = 22; y <= 40; y++) {
    mirrorMetal4(13, y);
    mirrorMetal4(14, y);
  }
  for (let s = 0; s <= 7; s++) {
    mirrorMetal4(13 + s, 40 + s);
    mirrorMetal4(14 + s, 40 + s);
  }
  for (let y = 47; y <= 104; y++) {
    mirrorMetal4(20, y);
    mirrorMetal4(21, y);
  }

  // Channel diamond-cross studs along x=15 / x=134 (4 above + 4 below midpoint clasp, plus 3x3 end pips)
  for (const sy of [54, 65, 76, 87]) {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (Math.abs(dx) + Math.abs(dy) <= 2) {
          mirrorMetal4(15 + dx, sy + dy);
        }
      }
    }
  }
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (Math.abs(dx) + Math.abs(dy) <= 1) {
        mirrorMetal4(15 + dx, 95 + dy);
      }
    }
  }

  // Midpoint Faceted Diamond Clasps centered at (9.5, 104.5) and (139.5, 104.5)
  for (const cxRail of [9.5, W - 10.5]) {
    for (let y = 98; y <= 111; y++) {
      for (let x = 3; x < W - 3; x++) {
        const dx = x - cxRail;
        const dy = y - cy;
        const d = Math.abs(dx) + Math.abs(dy);
        if (d > 6) continue;
        if (d <= 2) {
          const coreTone = dx + dy < -1 ? 6 : dx + dy <= 0 ? 5 : dx + dy > 1 ? 3 : 4;
          markMetal(x, y, coreTone);
        } else if (d <= 4) {
          markRecess(x, y);
        } else {
          markMetal(x, y);
        }
      }
    }
  }

  // 6) Grand Layered 8-Pointed Octagram Compass Star Medallion + Inner Circular Ring + 4 Cardinal Finials
  // Equal-radius {8/2} octagram: square half-side 30.0 (diag r=42.4) + diamond R=42.5 (cardinal r=42.5)
  const inStar = (dx, dy) => (dx <= 30.0 && dy <= 30.0) || dx + dy <= 42.5;
  for (let y = 52; y <= 157; y++) {
    for (let x = 22; x <= 127; x++) {
      const dx = Math.abs(x - cx);
      const dy = Math.abs(y - cy);
      if (!inStar(dx, dy)) continue;

      const r = Math.hypot(x - cx, y - cy);
      const gSlope = x - cx + (y - cy);
      const isEdge1 = !inStar(dx + 1, dy) || !inStar(dx, dy + 1);
      const isEdge2 = !isEdge1 && (!inStar(dx + 2, dy) || !inStar(dx, dy + 2));
      const isGroove = !isEdge1 && !isEdge2 && (!inStar(dx + 3, dy) || !inStar(dx, dy + 3));

      if (r < 28.8) {
        markRecess(x, y);
      } else if (r < 29.6) {
        // Dark inner rim immediately bordering the medallion well
        markRecess(x, y);
      } else if (r <= 31.6) {
        // 2px crisp beveled inner circular ring nested cleanly at star notches
        const outerRing = r >= 30.6;
        let tone = 4;
        if (gSlope < -18) tone = outerRing ? 6 : 5;
        else if (gSlope < 0) tone = outerRing ? 5 : 4;
        else if (gSlope > 22) tone = outerRing ? 2 : 3;
        else tone = outerRing ? 3 : 4;
        markMetal(x, y, tone);
      } else if (r < 32.8 && !isEdge1 && !isEdge2) {
        // Dark recessed moat between inner circular ring and star spandrels
        markRecess(x, y);
      } else if (isEdge1 || isEdge2) {
        // 2px beveled outer star rim
        let tone = 4;
        if (gSlope < -20) tone = isEdge1 ? 6 : 5;
        else if (gSlope <= 0) tone = isEdge1 ? 5 : 4;
        else if (gSlope > 22) tone = isEdge1 ? 2 : 3;
        else tone = isEdge1 ? 3 : 4;
        markMetal(x, y, tone);
      } else if (isGroove) {
        markRecess(x, y);
      } else {
        // Sculpted burnished-gold triangular star spandrels with radial spine highlight
        const onDiagCrest = Math.abs(dx - dy) < 1.2;
        const onAxisCrest = dx < 1.2 || dy < 1.2;
        let tone = gSlope < -10 ? 4 : gSlope > 12 ? 2 : 3;
        if (onDiagCrest || onAxisCrest) tone = Math.min(5, tone + 1);
        markMetal(x, y, tone);
      }
    }
  }

  // 4 Ornate Cardinal Cross-Fleur Finials attached seamlessly at N/S/W/E octagram tips (R=42.5)
  for (const [dirX, dirY] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    const baseX = cx + dirX * 42.5;
    const baseY = cy + dirY * 42.5;
    const perpX = dirY;
    const perpY = dirX;
    for (let s = -2; s <= 8; s++) {
      for (let u = -3; u <= 3; u++) {
        const absU = Math.abs(u);
        const onStem = u === 0;
        const onCross = s >= 3 && s <= 4 && absU <= 3;
        const onSerifs = (s === 2 || s === 5) && absU === 3;
        const onBud = s >= 6 && s <= 8 && (s === 7 ? absU <= 1 : u === 0);
        if (!onStem && !onCross && !onSerifs && !onBud) continue;
        const px = Math.round(baseX + dirX * s + perpX * u - 0.01);
        const py = Math.round(baseY + dirY * s + perpY * u - 0.01);
        markMetal(px, py);
        const px2 = Math.round(baseX + dirX * s + perpX * u + 0.01);
        const py2 = Math.round(baseY + dirY * s + perpY * u + 0.01);
        markMetal(px2, py2);
      }
    }
  }

  // 7) Composite Filigree Layer: paint recesses, directional auto-beveled metal, and 1px dark contrast ink outline
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const idx = y * W + x;
      if (recess[idx] === 1) {
        c.set(x, y, bgRim);
        continue;
      }
      const m = metal[idx];
      if (m > 0) {
        let tone = m;
        if (tone === 9) {
          const topOpen = metal[(y - 1) * W + x] === 0;
          const leftOpen = metal[y * W + (x - 1)] === 0;
          const botOpen = metal[(y + 1) * W + x] === 0;
          const rightOpen = metal[y * W + (x + 1)] === 0;
          const sheen = (x - cx) / 75 + (y - cy) / 105;
          if (topOpen && leftOpen) tone = 6;
          else if (topOpen || leftOpen) tone = sheen < 0.25 ? 5 : 4;
          else if (botOpen && rightOpen) tone = 2;
          else if (botOpen || rightOpen) tone = sheen > -0.25 ? 3 : 4;
          else tone = sheen < -0.2 ? 5 : sheen > 0.35 ? 3 : 4;
        }
        c.set(x, y, pal[String(tone)]);
        continue;
      }
      // Crisp 1px dark contrast outline around metal pixels on the checkerboard field
      const touchesMetal =
        metal[(y - 1) * W + x] > 0 ||
        metal[(y + 1) * W + x] > 0 ||
        metal[y * W + (x - 1)] > 0 ||
        metal[y * W + (x + 1)] > 0;
      if (touchesMetal && x >= 7 && x < W - 7 && y >= 7 && y < H - 7) {
        c.set(x, y, pal.o);
      }
    }
  }

  // 8) 4 Faceted Corner Category Gems (centered at (28.5, 28.5), (120.5, 28.5), (28.5, 180.5), (120.5, 180.5))
  for (const [gx, gy] of [[28.5, 28.5], [W - 29.5, 28.5], [28.5, H - 29.5], [W - 29.5, H - 29.5]]) {
    for (let y = Math.floor(gy - 6); y <= Math.ceil(gy + 6); y++) {
      for (let x = Math.floor(gx - 6); x <= Math.ceil(gx + 6); x++) {
        const dx = x - gx;
        const dy = y - gy;
        const d = Math.abs(dx) + Math.abs(dy);
        if (d > 6) continue;
        if (d === 6) {
          c.set(x, y, pal.o);
        } else if (d === 5) {
          c.set(x, y, dx + dy < 0 ? cornerGem[1] : cornerGem[3]);
        } else {
          let col = cornerGem[1];
          if (dx < 0 && dy < 0 && d <= 3) col = cornerGem[0];
          else if (dx + dy > 1.5) col = cornerGem[3];
          else if (dx > 0 || dy > 0) col = cornerGem[2];
          c.set(x, y, col);
        }
      }
    }
  }

  // 9) Centerpiece Emblem (50x50 7-tone chess piece centered at (74.5, 104.5), or 46x46 neutral crest)
  if (kind === 'neutral') {
    drawNeutralCrest(c, 52, 82, BACK_GOLD);
  } else {
    const piece = CATEGORIES[kind].piece;
    drawBitmap(c, BACK_PIECE[piece], 50, 80, pal);
  }

  assertBinaryAlpha(c, `back-${kind}`);
  return c;
}

// ---------------- 3. Move-Cost Micro-Icons (11x11) ----------------
function buildCostIcons() {
  const free = new Canvas(11, 11);
  const move = new Canvas(11, 11);

  const freeMap = [
    '.....o.....',
    '....oHo....',
    '....oHo....',
    '...oHCHo...',
    '.ooHCWCHoo.',
    'oHHWWCWWSSo',
    '.ooSCWCSoo.',
    '...oSCSo...',
    '....oSo....',
    '....oSo....',
    '.....o.....',
  ];
  drawBitmap(free, freeMap, 0, 0, {
    o: INK, W: '#ffffff', H: '#d4fbff', C: '#6ce3ff', S: '#1f9cd6',
  });

  const moveMap = [
    '...ooooo...',
    '..oHHHHHo..',
    '.oHHBBBSSo.',
    'oHHBBoBBSSo',
    'oHHBoHoBSSo',
    'oHBoHCHoBSo',
    'oSSBoSoSSSo',
    'oSSBBoBBSSo',
    '.oSSSSSSSo.',
    '..oSSSSSo..',
    '...ooooo...',
  ];
  drawBitmap(move, moveMap, 0, 0, {
    o: INK, C: '#ffffff', H: '#fff5bf', B: '#f5be3d', S: '#b56e12',
  });

  assertBinaryAlpha(free, 'cost-free');
  assertBinaryAlpha(move, 'cost-move');
  return { free, move };
}

// ---------------- 4. Minimalist Pixel LOGO Icons (32x32, frameless, crisp 1px ink outline) ----------------
const ICON_CAT = {
  stun: 'control',
  expose: 'control',
  weaken: 'debuff',
  cool: 'buff',
  cleanse: 'buff',
  shorten: 'support',
  supply: 'support',
  breakTile: 'tile',
  shiftTile: 'tile',
  reinforce: 'special',
  ghost: 'special',
  fog: 'special',
};

const ICON_PALETTES = {
  control: {
    o: '#1a1008',
    1: '#7d4414',
    2: '#bf7426',
    3: '#e5a83e',
    4: '#f7cf6a',
    5: '#fff3ba',
  },
  debuff: {
    o: '#160d24',
    1: '#3d2666',
    2: '#5c3c94',
    3: '#7c56bd',
    4: '#a782e3',
    5: '#dec7ff',
  },
  buff: {
    o: '#0c1626',
    1: '#1d4780',
    2: '#2d72ba',
    3: '#4da3db',
    4: '#80d0f2',
    5: '#d6f7ff',
  },
  support: {
    o: '#0d1c19',
    1: '#1c4d3f',
    2: '#2b735d',
    3: '#43a16e',
    4: '#76cc8d',
    5: '#c4f5ce',
    a: '#8a5019',
    b: '#c4832b',
    c: '#edb953',
    d: '#fff0a6',
  },
  tile: {
    o: '#1f080e',
    1: '#691529',
    2: '#99213c',
    3: '#c7344f',
    4: '#e85b68',
    5: '#ffb5be',
  },
  special: {
    o: '#121216',
    1: '#4d4f57',
    2: '#7a7e87',
    3: '#a8acb5',
    4: '#d4d7dc',
    5: '#f5f7fa',
  },
};

const ICON_BITMAP = {
  stun: [
    '................................',
    '......................oo........',
    '.....................o22o.......',
    '....................o23o...oo...',
    '...........ooooooo.o242o.oo21o..',
    '..........o1244443o153o.o133o...',
    '........oo3555553o1541o.o352o...',
    '.......o14554333oo452o2o242o....',
    '......o155432oooo454o23131o.....',
    '.....o15543oo..o4542o32ooo......',
    '.....o3542o...o35441oo2232o.....',
    '....o2553o...o35442o.o14431o....',
    '....o3541o..o35443o...o2441o....',
    '....o353o..o355441oooooo342o....',
    '...o2552o.o355443111111o2531o...',
    '..o25442oo3554444444332o24431o..',
    '..o33452o3554444444332oo24432o..',
    '...o2342o222222444332o.o2432o...',
    '....o342oooooo244432o..o342o....',
    '....o243o...o134332o..o1432o....',
    '....o2342o..o24332o...o3431o....',
    '.....o2331oo14432o...o2532o.....',
    '.....o1oo32o2532o..oo2533o......',
    '.....oo21321442oooo135331o......',
    '....o13212o343oo22344331o.......',
    '...o243ooo143o134433321o........',
    '...o332o.o33o13333322oo.........',
    '..o12oo.o231o111111oo...........',
    '...oo...o31o.oooooo.............',
    '.......o22o.....................',
    '.......o1o......................',
    '........o.......................',
  ],
  expose: [
    '................................',
    '...............oo...............',
    '..............o23o..............',
    '..............o22o..............',
    '...............oo...............',
    '......oo......o33o.......o......',
    '.....o11o....o3553o.....o1o.....',
    '.....o23oo..o353353o...o22o.....',
    '......o231oo35433353o.o22o......',
    '.......o22o3544444353o12o.......',
    '........oo355555554453oo........',
    '........o35421122212353o........',
    '.......o352oo134442oo243o.......',
    '......o352oo24532542oo143o......',
    '.ooo.o352ooo3541o4541oo143o.ooo.',
    'o122o341ooo1454oo3552ooo143o121o',
    'o132o34oooo1444oo3552oooo33o232o',
    '.ooo.o341oo1444oo3541ooo33o.ooo.',
    '......o341oo24522542ooo33o......',
    '.......o332oo244442oo133o.......',
    '........o3322o1221o2233o........',
    '........oo244444444343oo........',
    '.......o11o2344444443oo2o.......',
    '......o121oo243233431o122o......',
    '.....o12oo..o243343oo.oo22o.....',
    '.....o11o....o2443o.....o1o.....',
    '......oo......o33o.......o......',
    '...............oo...............',
    '..............o12o..............',
    '..............o23o..............',
    '..............o12o..............',
    '...............oo...............',
  ],
  weaken: [
    '................................',
    '....ooo..................ooo....',
    '...o242oo..............oo143o...',
    '...o15553ooo.........oo14553o...',
    '...o24555531oo......o1455432o...',
    '...o2544445531o....o45533332o...',
    '...o15533444554o..o154332332o...',
    '...o15521234445o..o442211342o...',
    '...o15523322343o.o2521121342o...',
    '...o15523443241o.o4312331342o...',
    '...o1553344443o.o15333331342o...',
    '...o1553343342o.o43233331342o...',
    '...o2552344351o.o24233331342o...',
    '...o15523443451o.o2422231342o...',
    '...o155234443451o.o342221342o...',
    '...o155234444344o.o432221342o...',
    '...o135334443341oo4322221332o...',
    '...o13453343343oo34222223311o...',
    '...o13445433342o242222243222o...',
    '....o244453333o142222244122o....',
    '.....o23345333o43222244122o.....',
    '......o1334543342222441221o.....',
    '.......o13345444322331221o......',
    '........o133454432431121o.......',
    '.........o133454233111oo........',
    '..........o2334543122o..........',
    '...........o133431221o..........',
    '............o134212oo...........',
    '.............o1421o.............',
    '..............o12o..............',
    '...............oo...............',
    '................................',
  ],
  cool: [
    '................................',
    '..............oo................',
    '.............o41o...............',
    '............o253o...............',
    '............o5532o..............',
    '...........o355331o.............',
    '..........o1555232o.............',
    '.....oo...o45553231o............',
    '....o22o.o254554233o............',
    '...o1441oo5545443232o...........',
    '....o11oo354553442231o..........',
    '.....ooo1555543343233o..........',
    '.......o45455333442242o.........',
    '......o254554343343233o.........',
    '.....o12455544444342221o........',
    '.....o35135434444353113o........',
    '....o1452125434344311231o.......',
    '....o2544212443443112233o.......',
    '....o25454211344211343231o......',
    '...o155454421121113443232o......',
    '...o153344441111134432233o......',
    '...o133334344211343422221o......',
    '....o2422443442353342223o.......',
    '....o1332454344434442221o.......',
    '.....o23343443334332223o........',
    '.....o13422234433222231o.ooo....',
    '......o133322332222232o.o231o...',
    '.......oo233322222221o..o341o...',
    '.........o123322331oo....o1o....',
    '..........oo13332oo.......o.....',
    '............oo11o...............',
    '..............oo................',
  ],
  cleanse: [
    '................o...............',
    '...............o1o..............',
    '..............o23o..............',
    '..............o33o..............',
    '.............o1541o.............',
    '.............o2532o.oooooo......',
    '.............o4533oo234432o.....',
    '.............o4533123222443o....',
    '............o255332ooooo2431o...',
    '...........oo355332o...o1431o...',
    '..........o214453231o..o1432o...',
    '.........o2215453231o..o343o....',
    '........o111354532221oo1442o....',
    '.....ooo13355545323443o3431o....',
    '..ooo124444445553244432542oooo..',
    '.o2234544555555534443o45313322o.',
    '.o2333333444444443331453223322o.',
    '..ooo12332222234332o4542221ooo..',
    '.....o11122333343214542oooo.....',
    '....o131ooo123443o4542o.........',
    '....o22o...o144214542o..........',
    '...o132o....o2125542o...........',
    '...o133ooooo1245432o............',
    '...o13432223454321o.............',
    '....o3444445433112o.............',
    '....o1344333321232o.............',
    '.....o12222ooo1431o.............',
    '......ooooo...o431o.............',
    '..............o33o..............',
    '..............o22o..............',
    '..............o11o..............',
    '...............oo...............',
  ],
  shorten: [
    '................................',
    '......oooooooooooooooooooo......',
    '.....o34455545444444323332o.....',
    '.....o34455544444444333332o.....',
    '.....o1455555cccccccbbbbb2o.....',
    '......o111111111222211111o......',
    '......o232232333333222o22o......',
    '......o253355444444333o32o......',
    '.......o43355444444332132o......',
    '.......o3533444433333o23o.......',
    '.......o254o2343o2232o32o.......',
    '........o352c2332c22232o........',
    '.........o21cc222dco13o.........',
    '..........oocdc11cdc2o..........',
    '...........obddc1addc1o.........',
    '............oacdc1acdcao........',
    '............oacbc21cbcao........',
    '...........oacbbaocbbao.........',
    '..........oobbbaobbbao..........',
    '.........o1obbaoabbao2o.........',
    '........o242ba13abao132o........',
    '........o44oa143oao31232o.......',
    '.......o3532244312333o33o.......',
    '.......o4434544444333213o.......',
    '......o242355444444332o32o......',
    '......o253344344433333o32o......',
    '.......o2oooo1111oo122o21o......',
    '......oabbbbbbbaaaaaaaaaa1o.....',
    '.....o25555555555555433332o.....',
    '.....o34455444444444333333o.....',
    '.....o12222222222222211111o.....',
    '......oooooooooooooooooooo......',
  ],
  supply: [
    '................................',
    '.............ooooo..............',
    '.........oooo12552o.............',
    '......ooo1235555551o............',
    '...ooo1355555433351ooo..........',
    '..o2555555444444453o11ooo.......',
    '.o15554334444444454o13321oooo...',
    '.o15444444444444445o133333211o..',
    '.o1544444444444443411222333431o.',
    '..o45344444333344333o132222241o.',
    '..o253444453oo253233o132222241o.',
    '..o154444354oo253233112322234o..',
    '...o55444554oo253324212322233o..',
    '...o55441231oo1321242o2323231o..',
    '...o3544oooooooooo232o1232341o..',
    '...o1554oooooooooo2331122233o...',
    '....o5532331oo13322241122233o...',
    '....o4534454oo35332231122241o...',
    '....o2544353oo24222233o12231o...',
    '....o1544443oo1323323411233o....',
    '.....o554444432223333411232o....',
    '.....o354444322233333321231o....',
    '.....o25444432223333233o23o.....',
    '.....o15444432322223342o23o.....',
    '......o453432233333321o132o.....',
    '......o353433443311oo11231o.....',
    '......o25553321ooo1112223o......',
    '.......o3421oo12232222132o......',
    '........oooo.o11223332231o......',
    '..............oooo1123331o......',
    '..................ooo111o.......',
    '.....................ooo........',
  ],
  breakTile: [
    '................o...............',
    '..............oo1o..............',
    '.............o1551o.............',
    '............o155551o....o.......',
    '............o5543551o..o1o......',
    '..........oo553333551oo14o......',
    '.........o155333333551o21o.o....',
    '.........o553443334352o2ooo1o...',
    '........oo14434333342o.oo111o...',
    '.......o2ooo443433331o..oooo....',
    '......o5541oo4442342o..o1oo.....',
    '.....o553452o4433221ooo3551o....',
    '....o5534345o243321oo155343o....',
    '...o55334444oo242oo155433343o...',
    '..o55333332242o21o24434433342o..',
    '.o2533443223452oo3533323433342o.',
    '.o1234443443342oo1232223333321o.',
    '..o22433334442o23o12334333422o..',
    '...o223333222oo542o122343422o...',
    '....o12442oooo2534oooo234221o...',
    '.....o122o.o144343232o12221o....',
    '......ooo.o15433422451o121o.....',
    '.....oo...o15344423342oooo......',
    '....o11oo.o25344423442o.........',
    '...o11oo1oo343444433221o........',
    '....oo.o1oo22444444221o.........',
    '......o11o.o224434221o..........',
    '......o1o..o12244221o...........',
    '.......o....oo22221o............',
    '..............o221o.............',
    '...............o1o..............',
    '................o...............',
  ],
  shiftTile: [
    '................................',
    '........ooo.....................',
    '.......o152o....................',
    '......o15552o...................',
    '.....o153o252o..................',
    '....o153o.o252o.................',
    '...o153o...o241ooo..............',
    '..o153o.....oo1111oo............',
    '.o153o....oo24555553oo..........',
    '.o43o....o133211123551o.........',
    'o151o....o32oooooo13551o........',
    '.o241o....oo..o22oo2355o........',
    '..o241o......o32o..o2352o.......',
    '...o241o....o32o....o343o.......',
    '....o241o..o32o....oo443ooo.....',
    '.....o241oo32o....o23543331o....',
    '......o23233o.....o2544443o.....',
    '.......o242o.....o2o24443o1o....',
    '........ooo.....o253o243o242o...',
    '...............o25432o3o14342o..',
    '..............o2553342oo343442o.',
    '..............o4534333234444431o',
    '..............o2343433443444321o',
    '...............o23433434434321o.',
    '................o234444444321o..',
    '.................o2343334321o...',
    '..................o23434321o....',
    '...................o234321o.....',
    '....................o2221o......',
    '.....................o21o.......',
    '......................oo........',
    '................................',
  ],
  reinforce: [
    '..............oooo..............',
    '.............o1221o.............',
    '.............o45442o............',
    '............o3554431o...........',
    '...........o25554432o...........',
    '...........o24444432o...........',
    '...........o14444332o...........',
    '............o133332o............',
    '............o133332o............',
    '...........o24444332o...........',
    '............oo22221o............',
    '.............o34331o............',
    '.............o35431o............',
    '............o145432o............',
    '............o255432o............',
    '........oo..o3554421o.oo........',
    '.......o12oo25544432oo12o.......',
    '......o143oo243333221o132oo.....',
    '....oo253oo34544444331o1321o....',
    '...o1453oo255554444332oo1332oo..',
    '..o2452o..o23333332221o.o12321o.',
    '.o24542ooo244444443332o.o12332o.',
    '..o235542oo1111111111ooo23332o..',
    '...oo245541ooooooooooo233321o...',
    '.....o1345531o....oo244332oo....',
    '......oo245552oooo2333321o......',
    '........o13445422343332oo.......',
    '.........oo24455533321o.........',
    '...........o13443332oo..........',
    '............oo24321o............',
    '..............o12oo.............',
    '...............oo...............',
  ],
  ghost: [
    '................................',
    '..........oo.....oo..o..........',
    '.........o12o.ooo12oo1oo........',
    '.........o252o22oo221222o.......',
    '.........o25523532o222232o......',
    '.........o155424553o232232o.....',
    '........o23544432353o121232o....',
    '.......o3554445532353o221231o...',
    '......o255344444531352o31232o...',
    '......o352244444452244o22122o...',
    '.....o35434544444531351131131o..',
    '....o354454445334442242o21131o..',
    '...o3544444445334442o43o22131o..',
    '..o15345434553134443133o22131o..',
    '..o15344322321344443233o22131o..',
    '...o35432oooo3344433243o2222o...',
    '....o322o..o2344443323113122o...',
    '.....ooo..o24444443123o13121o...',
    '.........o255444433132o231ooo...',
    '........o2554445433121o11oo11o..',
    '.......o155544443332ooo11o12o...',
    '.......o455444443331o133122o....',
    '.......o555444443332332o131o....',
    '.......o55444433334531o122o.....',
    '.......o233333333331oo1232o.....',
    '........o44444432oo1o132231o....',
    '.......o35455531oo232o232221o...',
    '......o3544431o1233332o23332o...',
    '.....o355431oo234333332o2222o...',
    '.....o5531oo34543333333ooooo....',
    '.....o22ooo122221111121o........',
    '......oo...oooooooooooo.........',
  ],
  fog: [
    '................................',
    '...........ooooooo..............',
    '........ooo3333331oo............',
    '......oo344545554331oo..........',
    '.....o3455443322223331o.........',
    '....o35544312oooooo1231o........',
    '...o354431ooo......oo12o........',
    '..o145431ooo...oo....oo.........',
    '..o35431o121o.o33o..............',
    '.o15432o121o.o3543o.ooooooo.....',
    '.o3543o12oo.o354442o3554432o....',
    'o15432o22o.o3544432455555552o...',
    'o2543112o.o354443145333334452o..',
    'o1543112oo353344335411oo234441o.',
    'o1443112o35322343341232oo23453o.',
    'o15431oo35443434333o2232oo23541o',
    '.o3543oo3444324222312223ooo3442o',
    '.o25432oo34313412122122oo213342o',
    '.o145432oo222441221123oo2213452o',
    '..o245443323553122222o.o22o3452o',
    '...o2454445553o22222o..o2113453o',
    '....o13444542o22222o..o22o2343o.',
    '.....ooo1111oo2222o.oo12oo3353o.',
    '........oooo..o22o.o122oo23441o.',
    '.........oo....oo..o11oo23443o..',
    '........o21o........ooo33454o...',
    '........o132ooooooooo2334542o...',
    '.........o13331111233344442o....',
    '..........oo2333444444431oo.....',
    '............oo13333443ooo.......',
    '..............oooooooo..........',
    '................................',
  ],
};

function buildCardIcon(code) {
  const pal = ICON_PALETTES[ICON_CAT[code]];
  const c = new Canvas(32, 32);
  const rows = ICON_BITMAP[code];
  if (rows.length !== 32) throw new Error(`ICON_BITMAP.${code} height ${rows.length} != 32`);
  rows.forEach((row, y) => {
    if (row.length !== 32) throw new Error(`ICON_BITMAP.${code}[${y}] width ${row.length} != 32`);
    for (let x = 0; x < 32; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      if (!pal[ch]) throw new Error(`ICON_BITMAP.${code}: unknown key ${ch}`);
      c.set(x, y, pal[ch]);
    }
  });

  assertBinaryAlpha(c, `icon-${code}`);
  return c;
}

// ---------------- 5. Export All Assets & Contact Sheet ----------------
const CARD_ORDER = [
  'stun', 'expose',
  'weaken',
  'cool', 'cleanse',
  'shorten', 'supply',
  'breakTile', 'shiftTile',
  'reinforce', 'ghost', 'fog',
];

const CARD_META = {
  stun: { name: 'Choáng', cat: 'control', cost: true },
  expose: { name: 'Lộ Diện', cat: 'control', cost: false },
  weaken: { name: 'Suy Giảm', cat: 'debuff', cost: true },
  cool: { name: 'Hạ Nhiệt', cat: 'buff', cost: false },
  cleanse: { name: 'Thanh Tẩy', cat: 'buff', cost: false },
  shorten: { name: 'Rút Ngắn', cat: 'support', cost: false },
  supply: { name: 'Tiếp Tế', cat: 'support', cost: false },
  breakTile: { name: 'Phá Ô', cat: 'tile', cost: true },
  shiftTile: { name: 'Dời Ô', cat: 'tile', cost: true },
  reinforce: { name: 'Trợ Quân', cat: 'special', cost: true },
  ghost: { name: 'Lượt Ma', cat: 'special', cost: true },
  fog: { name: 'Sương Mù', cat: 'special', cost: true },
};

const fronts = {};
for (const cat of Object.keys(CATEGORIES)) {
  const c = buildFrontFrame(cat);
  fronts[cat] = c;
  savePng(`cards/frame-${cat}.png`, c);
}

const backs = {};
for (const kind of [...Object.keys(CATEGORIES), 'neutral']) {
  const c = buildCardBack(kind);
  backs[kind] = c;
  savePng(kind === 'neutral' ? 'cards/back.png' : `cards/back-${kind}.png`, c);
}

const { free, move } = buildCostIcons();
savePng('cards/cost-free.png', free);
savePng('cards/cost-move.png', move);

const icons = {};
for (const code of CARD_ORDER) {
  const c = buildCardIcon(code);
  icons[code] = c;
  savePng(`icons/cards/${code}.png`, c);
}

function scaleCanvas(src, k) {
  const out = new Canvas(src.w * k, src.h * k);
  for (let y = 0; y < src.h; y++) {
    for (let x = 0; x < src.w; x++) {
      const p = src.get(x, y);
      if (p[3] === 0) continue;
      for (let dy = 0; dy < k; dy++) {
        for (let dx = 0; dx < k; dx++) out.set(x * k + dx, y * k + dy, p);
      }
    }
  }
  return out;
}

const catKeys = Object.keys(CATEGORIES);

const sheetW = 1940;
const sheetH = 1240;
const sheet = new Canvas(sheetW, sheetH);
sheet.rect(0, 0, sheetW - 1, sheetH - 1, '#120e0d');

catKeys.forEach((cat, i) => {
  const x = 30 + i * 315;
  sheet.blit(scaleCanvas(fronts[cat], 2), x, 30);
  sheet.blit(scaleCanvas(backs[cat], 2), x, 340);
});

sheet.blit(scaleCanvas(backs.neutral, 2), 30, 790);
sheet.blit(scaleCanvas(free, 4), 380, 810);
sheet.blit(scaleCanvas(move, 4), 445, 810);

CARD_ORDER.forEach((code, i) => {
  const col = i % 6;
  const row = Math.floor(i / 6);
  sheet.blit(scaleCanvas(icons[code], 3), 550 + col * 120, 790 + row * 120);
});

const contactPath = path.join(root, 'docs', 'design', 'art', 'cards', 'contact-sheet.png');
fs.mkdirSync(path.dirname(contactPath), { recursive: true });
fs.writeFileSync(contactPath, sheet.png());

// 3x2 showcase grid (matching reference layout at 2x = 300x420) + neutral back alongside
const backsSheetW = 1350;
const backsSheetH = 930;
const backsSheet = new Canvas(backsSheetW, backsSheetH);
backsSheet.rect(0, 0, backsSheetW - 1, backsSheetH - 1, '#130f0e');
catKeys.forEach((cat, i) => {
  const col = i % 3;
  const row = Math.floor(i / 3);
  backsSheet.blit(scaleCanvas(backs[cat], 2), 30 + col * 330, 30 + row * 450);
});
backsSheet.blit(scaleCanvas(backs.neutral, 2), 1020, 255);
fs.writeFileSync(path.join(root, 'docs', 'design', 'art', 'cards', 'backs-sheet.png'), backsSheet.png());

// Dual-background showcase for 12 32x32 pixel logos (4x = 128x128) + 2 cost micro-logos (4x = 44x44)
const iconsSheetW = 984;
const iconsSheetH = 648;
const iconsSheet = new Canvas(iconsSheetW, iconsSheetH);
iconsSheet.rect(0, 0, iconsSheetW - 1, iconsSheetH - 1, '#0e0b0a');
for (const [panelY, bgHex] of [[0, '#161110'], [328, '#f3e9d6']]) {
  iconsSheet.rect(0, panelY, iconsSheetW - 1, panelY + 319, bgHex);
  iconsSheet.blit(scaleCanvas(free, 4), 24, panelY + 56);
  iconsSheet.blit(scaleCanvas(move, 4), 24, panelY + 144);
  CARD_ORDER.forEach((code, i) => {
    const col = i % 6;
    const row = Math.floor(i / 6);
    iconsSheet.blit(scaleCanvas(icons[code], 4), 104 + col * 144, panelY + 20 + row * 144);
  });
}
fs.writeFileSync(path.join(root, 'docs', 'design', 'art', 'cards', 'icons-sheet.png'), iconsSheet.png());

const b64 = (c) => `data:image/png;base64,${c.png().toString('base64')}`;
const html = `<!doctype html>
<html lang="vi">
<meta charset="utf-8">
<title>WeirdChess 5:7 Cards & Icons</title>
<style>
  body { margin: 0; padding: 24px; background: #17120f; color: #f0e4cc; font: 14px/1.4 system-ui, sans-serif; }
  h1, h2 { margin: 0 0 12px; }
  section { margin-bottom: 32px; }
  .row { display: flex; flex-wrap: wrap; gap: 16px; align-items: flex-start; }
  .night { background: #161110; color: #f0e4cc; padding: 16px; border-radius: 6px; border: 1px solid #3a2a1c; }
  .day { background: #f3e9d6; color: #3a2a1c; padding: 16px; border-radius: 6px; margin-top: 12px; }
  figure { margin: 0; text-align: center; }
  figcaption { font-size: 12px; opacity: 0.85; margin-top: 4px; }
  .px { image-rendering: pixelated; display: block; }
  .mock { position: relative; width: 200px; height: 280px; }
  .mock > img.frame { width: 200px; height: 280px; image-rendering: pixelated; }
  .mock .title { position: absolute; left: 24%; right: 24%; top: 6.2%; height: 10.5%; display: grid; place-items: center; color: #f7eedb; font-weight: 700; font-size: 13px; }
  .mock .cost { position: absolute; left: 78.5%; top: 6.4%; width: 13.5%; height: 10.2%; display: grid; place-items: center; }
  .mock .cost img { width: 22px; height: 22px; image-rendering: pixelated; }
  .mock .art { position: absolute; left: 9%; right: 9%; top: 20%; height: 41%; display: grid; place-items: center; }
  .mock .art img { width: 64px; height: 64px; image-rendering: pixelated; }
  .mock .desc { position: absolute; left: 10%; right: 10%; top: 70.5%; height: 22.5%; display: grid; place-items: center; color: #f7eedb; font-size: 11px; padding: 4px; text-align: center; }
</style>
<h1>WeirdChess 5:7 Card Frames (Fixed Gold), 6-Piece Backs & 12 Pixel Logos</h1>
<section>
  <h2>6 Front Frames (2x, 100x140 native)</h2>
  <div class="row">${catKeys.map((k) => `<figure><img class="px" width="200" height="280" src="${b64(fronts[k])}"><figcaption>${k}</figcaption></figure>`).join('')}</div>
</section>
<section>
  <h2>7 Card Backs (2x, 150x210 native)</h2>
  <div class="row">${[...catKeys, 'neutral'].map((k) => `<figure><img class="px" width="300" height="420" src="${b64(backs[k])}"><figcaption>${k}</figcaption></figure>`).join('')}</div>
</section>
<section>
  <h2>12 Pixel Card Logos (2x, 32x32 native) + Cost Micro-Logos (4x, 11x11)</h2>
  <div class="row night">
    <figure><img class="px" width="44" height="44" src="${b64(free)}"><figcaption>cost-free</figcaption></figure>
    <figure><img class="px" width="44" height="44" src="${b64(move)}"><figcaption>cost-move</figcaption></figure>
    ${CARD_ORDER.map((code) => `<figure><img class="px" width="64" height="64" src="${b64(icons[code])}"><figcaption>${code}</figcaption></figure>`).join('')}
  </div>
  <div class="row day">
    <figure><img class="px" width="44" height="44" src="${b64(free)}"><figcaption>cost-free</figcaption></figure>
    <figure><img class="px" width="44" height="44" src="${b64(move)}"><figcaption>cost-move</figcaption></figure>
    ${CARD_ORDER.map((code) => `<figure><img class="px" width="64" height="64" src="${b64(icons[code])}"><figcaption>${code}</figcaption></figure>`).join('')}
  </div>
</section>
<section>
  <h2>12 Composed Fronts (2x)</h2>
  <div class="row">${CARD_ORDER.map((code) => {
    const m = CARD_META[code];
    return `<div class="mock"><img class="frame" src="${b64(fronts[m.cat])}"><span class="title">${m.name}</span><span class="cost"><img src="${b64(m.cost ? move : free)}"></span><span class="art"><img src="${b64(icons[code])}"></span><span class="desc">${m.cost ? 'Tính nước' : 'Không tính nước'}</span></div>`;
  }).join('')}</div>
</section>
</html>
`;
fs.writeFileSync(path.join(root, 'docs', 'design', 'art', 'cards', 'index.html'), html);
console.log(`Generated ${catKeys.length} frames, ${catKeys.length + 1} backs, 2 cost icons, ${CARD_ORDER.length} card logos.`);
