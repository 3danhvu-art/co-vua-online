// web/src/vfx/palette.ts
var INK = "#3a2a1c";
var WHITE = "#ffffff";
var ICE = {
	h: "#f2fbff",
	b: "#a9daf2",
	s: "#6fb4d8"
};
var LAVA = {
	h: "#ffd27a",
	b: "#ff8a2a",
	s: "#e0521a"
};
var STONE = {
	h: "#eee6d6",
	b: "#cfc3ae",
	s: "#a89a82"
};
var ASH = {
	h: "#8a847a",
	b: "#6b6760",
	s: "#3d3a36"
};
[...[
	ICE,
	LAVA,
	STONE,
	ASH
].flatMap((r) => [
	r.h,
	r.b,
	r.s
])];
/** Deterministic random number in [0, 1) from three integers. */
function rnd(a, b = 0, c = 0) {
	let x = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 0x4bf19f61);
	x = Math.imul(x ^ x >>> 13, 0x4bf19f61);
	return ((x ^ x >>> 16) >>> 0) / 4294967296;
}
var sign = (n) => n > 0 ? 1 : n < 0 ? -1 : 0;
/** 1px rectangle outline inset by e px; top/left edges use `lit`, bottom/right use `dark`. */
function inset(p, ox, oy, e, lit, dark) {
	const n = 40 - 2 * e;
	p(ox + e, oy + e, n, 1, lit);
	p(ox + e, oy + e + 1, 1, n - 1, lit);
	p(ox + e + 1, oy + 40 - 1 - e, n - 1, 1, dark);
	p(ox + 40 - 1 - e, oy + e + 1, 1, n - 2, dark);
}
/** Diamond ring (shock wave), t px thick, radius r; dashed = gaps so it fades out. */
function waveRing(p, cx, cy, r, t, color, dashed = false) {
	for (let dy = -r; dy <= r; dy++) {
		if (dashed && Math.floor((dy + r) / 3) % 2) continue;
		const w = r - Math.abs(dy);
		p(cx - w - t + 1, cy + dy, t, 1, color);
		if (w > 0) p(cx + w, cy + dy, t, 1, color);
	}
}
/** Filled diamond of radius r. */
function diamond(p, cx, cy, r, color) {
	for (let dy = -r; dy <= r; dy++) {
		const w = r - Math.abs(dy);
		p(cx - w, cy + dy, 2 * w + 1, 1, color);
	}
}
// web/src/vfx/effects.ts
var each = (ctx, fn) => ctx.cells.forEach(fn);
var carpet = {
	frames: 8,
	fps: 8,
	still: 0,
	draw(ctx) {
		const { paint: p, frame: f } = ctx;
		each(ctx, (c, i) => {
			for (let by = 0; by < 20; by++) for (let bx = 0; bx < 20; bx++) {
				const e = Math.min(bx, by, 19 - bx, 19 - by);
				if (e > 2) continue;
				const t = f >> 1;
				let col = null;
				if (e === 0) col = rnd(bx, by, t + i) < .3 ? LAVA.b : LAVA.s;
				else if (e === 1 && (bx + by) % 2 === 0) col = rnd(bx, by, t + 7 * i) < .25 ? LAVA.b : LAVA.s;
				else if (e === 2 && (bx + by) % 2 === 0 && rnd(bx, by, i) < .4) col = LAVA.s;
				if (col) p(c.x + bx * 2, c.y + by * 2, 2, 2, col);
			}
			for (let k = 0; k < 4; k++) {
				if (rnd(i, k, 3) > .6) continue;
				const sx = k % 2 ? -1 : 1;
				const sy = k < 2 ? 1 : -1;
				const ox = k % 2 ? c.x + 40 - 2 : c.x;
				const oy = k < 2 ? c.y : c.y + 40 - 2;
				for (let s = 0; s < 3; s++) {
					const zig = s % 2 ? 2 : 0;
					p(ox + sx * (s * 2 + zig), oy + sy * s * 2, 2, 2, s === f % 3 ? LAVA.h : LAVA.b);
				}
			}
			for (const left of [true, false]) for (let col = 0; col < 4; col++) {
				const wob = 2 * Math.floor(rnd(f, col, i + (left ? 0 : 5)) * 3);
				const h = [
					6,
					12,
					10,
					4
				][left ? col : 3 - col] + wob;
				const x = c.x + (left ? col * 2 : 38 - col * 2);
				const top = c.y + 40 - 2 - h;
				p(x, top, 2, h, LAVA.s);
				p(x, top, 2, Math.max(2, h - 4), LAVA.b);
				if (h > 10) p(x, top, 2, 2, LAVA.h);
			}
			for (let k = 0; k < 3; k++) {
				const left = k % 2 === 0;
				const x = c.x + (left ? 2 + 2 * Math.floor(rnd(i, k, 5) * 3) : 32 + 2 * Math.floor(rnd(i, k, 6) * 3));
				const y = c.y + 40 - 2 - (f * 5 + k * 13 + Math.floor(rnd(i, k, 8) * 40)) % 38;
				p(x, y - y % 2, 2, 2, (f + k) % 2 ? LAVA.h : LAVA.b);
			}
		});
	}
};
var wall = {
	frames: 8,
	fps: 8,
	still: 0,
	draw(ctx) {
		const { paint: p, frame: f } = ctx;
		each(ctx, (c, i) => {
			inset(p, c.x, c.y, 0, INK, INK);
			inset(p, c.x, c.y, 1, ICE.h, ICE.b);
			inset(p, c.x, c.y, 2, ICE.b, ICE.s);
			inset(p, c.x, c.y, 3, ICE.b, ICE.s);
			for (let k = 0; k < 4; k++) {
				const sx = k % 2 ? -1 : 1;
				const sy = k < 2 ? 1 : -1;
				const ox = k % 2 ? c.x + 40 - 1 : c.x;
				const oy = k < 2 ? c.y : c.y + 40 - 1;
				for (let s = 0; s < 8; s++) p(sx > 0 ? ox : ox - (7 - s), sy > 0 ? oy + s : oy - s, 8 - s, 1, s < 2 ? ICE.h : ICE.b);
			}
			[
				[4, 5],
				[10, 9],
				[17, 6],
				[24, 10],
				[31, 5]
			].forEach(([x, h], k) => {
				const hh = h + ((f + k) % 4 === 0 ? 1 : 0);
				for (let r = 0; r < hh; r += 1) {
					const w = 5 - Math.floor(r * 5 / hh);
					if (w > 0) {
						p(c.x + x - 1, c.y - r, w + 2, 1, INK);
						p(c.x + x, c.y - r, w, 1, r < hh / 2 ? ICE.b : ICE.h);
					}
				}
				p(c.x + x, c.y - 1, 1, Math.max(1, hh - 2), ICE.h);
			});
			for (let k = 0; k < 7; k++) {
				const x = 6 + 2 * Math.floor(rnd(i, k, 1) * 14);
				const y = 6 + 2 * Math.floor(rnd(i, k, 2) * 14);
				p(c.x + x, c.y + y, 2, 2, ICE.h);
			}
			const d = f * 10 % 80;
			for (let y = 4; y < 36; y += 2) {
				const x = d - y;
				if (x >= 4 && x < 36) p(c.x + x, c.y + y, 2, 2, ICE.h);
			}
			const sp = [
				[9, 9],
				[30, 9],
				[30, 30],
				[9, 30]
			][(f + i) % 4];
			p(c.x + sp[0] - 2, c.y + sp[1], 5, 1, ICE.h);
			p(c.x + sp[0], c.y + sp[1] - 2, 1, 5, ICE.h);
		});
	}
};
function rockSprite(p, cx, cy) {
	[
		6,
		10,
		12,
		12,
		12,
		12,
		12,
		12,
		12,
		12,
		10,
		6
	].forEach((w, r) => {
		p(cx - w / 2, cy - 6 + r, w, 1, INK);
		if (w > 2) p(cx - w / 2 + 1, cy - 6 + r, w - 2, 1, LAVA.b);
	});
	p(cx - 4, cy - 4, 3, 2, LAVA.h);
	p(cx + 2, cy + 2, 3, 3, LAVA.s);
	p(cx - 1, cy, 2, 3, LAVA.s);
}
var DIR8 = [
	[1, 0],
	[1, 1],
	[0, 1],
	[-1, 1],
	[-1, 0],
	[-1, -1],
	[0, -1],
	[1, -1]
];
var FALL = [
	0,
	6,
	14,
	24,
	34
];
var rock = {
	frames: 12,
	fps: 12,
	still: 5,
	draw(ctx) {
		const { paint: p, frame: f } = ctx;
		each(ctx, (c) => {
			const cx = c.x + 20;
			const cy = c.y + 20;
			if (f <= 4) {
				const y = cy - 34 + FALL[f];
				p(cx - 5, y - 16, 2, 10, LAVA.b);
				p(cx + 3, y - 12, 2, 6, LAVA.s);
				p(cx - 1, y - 14, 2, 8, LAVA.h);
				rockSprite(p, cx, y);
				return;
			}
			if (f === 5) {
				diamond(p, cx, cy, 12, LAVA.b);
				diamond(p, cx, cy, 8, LAVA.h);
				p(cx - 1, cy - 18, 2, 36, WHITE);
				p(cx - 18, cy - 1, 36, 2, WHITE);
				return;
			}
			waveRing(p, cx, cy, 12 + (f - 5) * 4, 2, f < 9 ? LAVA.b : LAVA.s, f >= 8);
			DIR8.forEach(([dx, dy], k) => {
				const dist = 11 + (f - 5) * 3 - (f > 8 ? f - 8 : 0);
				const n = f < 9 ? 3 : 2;
				p(cx + dx * dist - 1, cy + dy * dist - 1, n, n, k % 2 ? LAVA.b : LAVA.h);
			});
			if (f >= 7 && f <= 10) for (let k = 0; k < 4; k++) {
				const x = c.x + 3 + 2 * Math.floor(rnd(k, 1, 4) * 17);
				p(x, c.y + 4 + ((f - 7) * 6 + k * 9) % 30, 2, 2, LAVA.s);
			}
		});
	}
};
var FLAME = [
	10,
	16,
	22,
	26,
	28,
	28,
	26,
	22,
	16,
	10
];
var FLAME_K = [
	4,
	8,
	10,
	8,
	6,
	4,
	2,
	0,
	0,
	0,
	0,
	0
];
/** One-shot effects by name. */
var ONE_SHOT = {
	"weather.rock": rock,
	"death.burned": {
		frames: 12,
		fps: 12,
		still: 1,
		draw(ctx) {
			const { paint: p, frame: f } = ctx;
			each(ctx, (c, i) => {
				const k = FLAME_K[f];
				if (k > 0) FLAME.forEach((h0, col) => {
					const wob = 2 * Math.floor(rnd(f, col, i) * 3);
					const h = Math.max(2, Math.floor(h0 * k / 10) + wob - wob % 2);
					const x = c.x + 10 + col * 2;
					const base = c.y + 38;
					p(x, base - h, 2, h, LAVA.s);
					if (h > 8) p(x, base - h, 2, Math.floor(h * .6), LAVA.b);
					if (h > 16) p(x, base - h, 2, Math.floor(h * .25), LAVA.h);
				});
				if (f >= 2) {
					for (let a = 0; a < 7; a++) {
						const t = f - 2 - Math.floor(rnd(a, 2, i) * 3);
						if (t < 0) continue;
						const x = c.x + 8 + 2 * Math.floor(rnd(a, 1, i) * 12) + (t % 2 ? 2 : 0);
						const y = c.y + 10 + Math.floor(rnd(a, 3, i) * 8) + t * 3;
						if (y < c.y + 36) p(x, y - y % 2, 2, 2, a % 2 ? ASH.b : ASH.h);
					}
					for (let a = 0; a < 5; a++) {
						if (f < 4 + a) continue;
						p(c.x + 10 + a * 5, c.y + 36 + a % 2 * 2, 4, 2, a % 2 ? ASH.s : ASH.b);
					}
				}
				if (f >= 1 && f <= 8) for (let a = 0; a < 3; a++) {
					const x = c.x + 12 + 2 * Math.floor(rnd(a, 9, i) * 8);
					const y = c.y + 34 - f * 3 - a * 4;
					if (y > c.y) p(x, y - y % 2, 2, 2, (f + a) % 2 ? LAVA.h : LAVA.b);
				}
			});
		}
	},
	"ability.bash": {
		frames: 10,
		fps: 12,
		still: 1,
		draw(ctx) {
			const { paint: p, frame: f } = ctx;
			const from = ctx.cells[0];
			const to = ctx.cells[1] ?? from;
			if (!from) return;
			const dx = sign(to.x - from.x);
			const dy = sign(to.y - from.y);
			const dir = dx === 0 && dy === 0 ? {
				x: 0,
				y: -1
			} : {
				x: dx,
				y: dy
			};
			const perp = {
				x: -dir.y,
				y: dir.x
			};
			const cx = from.x + 20;
			const cy = from.y + 20;
			const ix = cx + dir.x * 18;
			const iy = cy + dir.y * 18;
			const spot = (x, y, n, light) => {
				p(x - (n >> 1) - 1, y - (n >> 1) - 1, n + 2, n + 2, INK);
				p(x - (n >> 1), y - (n >> 1), n, n, light);
			};
			if (f === 0) {
				diamond(p, ix, iy, 13, INK);
				diamond(p, ix, iy, 11, STONE.h);
				diamond(p, ix, iy, 6, WHITE);
				p(ix - 1, iy - 20, 2, 40, WHITE);
				p(ix - 20, iy - 1, 40, 2, WHITE);
				return;
			}
			if (f <= 6) {
				const r = 9 + (f - 1) * 6;
				if (f <= 3) {
					waveRing(p, ix, iy, r, 5, INK);
					waveRing(p, ix, iy, r, 3, f === 1 ? WHITE : STONE.h);
				} else waveRing(p, ix, iy, r, 3, STONE.b, true);
			}
			if (f <= 8) {
				const fan = [
					[perp.x * 3, perp.y * 3],
					[-perp.x * 3, -perp.y * 3],
					[-dir.x * 2 + perp.x * 2, -dir.y * 2 + perp.y * 2],
					[-dir.x * 2 - perp.x * 2, -dir.y * 2 - perp.y * 2],
					[dir.x + perp.x * 2, dir.y + perp.y * 2],
					[dir.x - perp.x * 2, dir.y - perp.y * 2]
				];
				const n = f < 4 ? 4 : f < 7 ? 2 : 1;
				fan.forEach(([vx, vy], k) => {
					const t = f * 2 + 1;
					const x = ix + vx * t;
					const y = iy + vy * t;
					if (f < 7) spot(x, y, n, k % 2 ? STONE.h : STONE.b);
					else p(x, y, 1, 1, STONE.b);
				});
			}
			if (f >= 1 && f <= 4) for (const lane of [-1, 1]) {
				const t = -4 + f * 8;
				const x = ix + perp.x * lane * 12 + dir.x * t;
				const y = iy + perp.y * lane * 12 + dir.y * t;
				const w = dir.x ? 10 : 2;
				const h = dir.y ? 10 : 2;
				p(x - (dir.x < 0 ? w : 0), y - (dir.y < 0 ? h : 0), w, h, f <= 2 ? WHITE : STONE.h);
			}
			if (f >= 3 && f <= 8) for (const side of [-1, 1]) p(cx + side * (8 + (f - 3) * 3) - 2, from.y + 34 - (f - 3), 4, 3, f < 6 ? STONE.b : STONE.s);
		}
	}
};
/** Looping effects by name. */
var AMBIENT = {
	"weather.carpet": carpet,
	"weather.wall": wall
};
// web/src/vfx/index.ts
var ONE_SHOT_NAMES = Object.keys(ONE_SHOT);
var AMBIENT_NAMES = Object.keys(AMBIENT);
var STILL_MS = 300;
/** Square like "e4" to native board pixels; null if invalid. */
function cellOf(square, orientation) {
	if (!/^[a-h][1-8]$/.test(square)) return null;
	const file = square.charCodeAt(0) - 97;
	const rank = Number(square[1]) - 1;
	const col = orientation === "white" ? file : 7 - file;
	const row = orientation === "white" ? 7 - rank : rank;
	return {
		x: col * 40,
		y: row * 40
	};
}
function reducedMotion() {
	if (typeof document === "undefined") return false;
	const root = document.documentElement.dataset;
	if (root.motion === "full") return false;
	if (root.motion === "reduce") return true;
	return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}
var effectsOff = () => typeof document !== "undefined" && document.documentElement.dataset.moveEffects === "off";
/** One stage per canvas: all effect layers share it, so loops and one-shots never erase each other. */
var Stage = class {
	canvas;
	size;
	layers = /* @__PURE__ */ new Set();
	raf = 0;
	scale = 1;
	constructor(canvas, size) {
		this.canvas = canvas;
		this.size = size;
	}
	add(layer) {
		this.layers.add(layer);
		this.kick();
		return () => {
			this.layers.delete(layer);
			this.render(performance.now());
			this.kick();
		};
	}
	kick() {
		if (this.raf) return;
		if (![...this.layers].some((l) => !l.still || l.once)) return this.render(performance.now());
		const tick = (now) => {
			this.raf = 0;
			this.render(now);
			if ([...this.layers].some((l) => !l.still || l.once)) this.raf = requestAnimationFrame(tick);
		};
		this.raf = requestAnimationFrame(tick);
	}
	render(now) {
		const cv = this.canvas;
		this.scale = Math.max(1, Math.floor(this.size / 40));
		const px = 320 * this.scale;
		if (cv.width !== px || cv.height !== px) {
			cv.width = px;
			cv.height = px;
		}
		cv.style.imageRendering = "pixelated";
		const ctx = cv.getContext("2d");
		if (!ctx) return;
		ctx.imageSmoothingEnabled = false;
		ctx.clearRect(0, 0, px, px);
		const k = this.scale;
		for (const layer of [...this.layers]) {
			const { effect } = layer;
			const t = now - layer.start - layer.delay;
			let frame;
			if (layer.once) {
				if (t >= (layer.still ? STILL_MS : effect.frames * 1e3 / effect.fps)) {
					this.layers.delete(layer);
					layer.done?.();
					continue;
				}
				if (t < 0) continue;
				frame = layer.still ? effect.still : Math.floor(t * effect.fps / 1e3);
			} else frame = layer.still ? effect.still : Math.floor(Math.max(0, t) * effect.fps / 1e3) % effect.frames;
			effect.draw({
				cells: layer.cells,
				frame,
				paint: (x, y, w, h, color) => {
					ctx.fillStyle = color;
					ctx.fillRect(x * k, y * k, w * k, h * k);
				}
			});
		}
	}
};
var stages = /* @__PURE__ */ new WeakMap();
function stageOf(canvas, board) {
	let s = stages.get(canvas);
	if (!s) stages.set(canvas, s = new Stage(canvas, board.squareSize));
	return s;
}
function cellsOf(squares, board) {
	return squares.map((s) => cellOf(s, board.orientation)).filter((c) => c !== null);
}
/** One-shot effect, e.g. 'ability.bash', 'weather.rock'. Unknown names are ignored. Resolves when it ends. */
function playEffect(canvas, name, squares, board, options = {}) {
	const effect = ONE_SHOT[name];
	if (!effect || effectsOff() || !canvas.getContext("2d")) return Promise.resolve();
	const cells = cellsOf(squares, board);
	if (cells.length === 0) return Promise.resolve();
	return new Promise((resolve) => {
		stageOf(canvas, board).add({
			effect,
			cells,
			once: true,
			still: reducedMotion(),
			start: performance.now(),
			delay: options.delayMs ?? 0,
			done: resolve
		});
	});
}
/** Looping effect, e.g. 'weather.carpet'. Returns a stop function. Reduced motion shows one still frame. */
function startAmbient(canvas, name, squares, board) {
	const effect = AMBIENT[name];
	if (!effect || effectsOff() || !canvas.getContext("2d")) return () => {};
	const cells = cellsOf(squares, board);
	if (cells.length === 0) return () => {};
	return stageOf(canvas, board).add({
		effect,
		cells,
		once: false,
		still: reducedMotion(),
		start: performance.now(),
		delay: 0
	});
}
// docs/design/vfx/preview.ts
var FILES = "abcdefgh";
/** Sample position: [square, piece]. e5/e6 is the Bash Push scene: the white pawn just hit, the black pawn was pushed to e6. */
var PIECES = [
	["e5", "wp"],
	["e6", "bp"],
	["c3", "wr"],
	["f6", "bb"],
	["a1", "wr"],
	["e1", "wk"],
	["e8", "bk"],
	["d4", "wn"],
	["g7", "bq"]
];
var SCENES = [
	{
		label: "Fire Rock, 2 squares (c3, f6)",
		name: "weather.rock",
		squares: ["c3", "f6"],
		kind: "once"
	},
	{
		label: "Piece burned to ash, d4",
		name: "death.burned",
		squares: ["d4"],
		kind: "once"
	},
	{
		label: "Bash Push: e5 slams the target up to e6",
		name: "ability.bash",
		squares: ["e5", "e6"],
		kind: "once"
	},
	{
		label: "Fire Carpet (loop), a1 d4 g7",
		name: "weather.carpet",
		squares: [
			"a1",
			"d4",
			"g7"
		],
		kind: "loop"
	},
	{
		label: "Ice Wall (loop), c3 e5 f6",
		name: "weather.wall",
		squares: [
			"c3",
			"e5",
			"f6"
		],
		kind: "loop"
	}
];
var $ = (id) => document.getElementById(id);
var stage = $("stage");
var canvas = document.createElement("canvas");
var stops = /* @__PURE__ */ new Map();
function board() {
	return {
		squareSize: 40 * Number($("scale").value),
		orientation: $("orient").value
	};
}
function draw() {
	const b = board();
	const k = b.squareSize;
	stage.style.cssText = `position:relative;width:${k * 8}px;height:${k * 8}px;`;
	stage.innerHTML = "";
	for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
		const sq = document.createElement("div");
		const light = (row + col) % 2 === 0;
		sq.style.cssText = `position:absolute;left:${col * k}px;top:${row * k}px;width:${k}px;height:${k}px;background:${light ? "#8a8692" : "#5b5865"}`;
		stage.append(sq);
	}
	for (const [sq, code] of PIECES) {
		const file = FILES.indexOf(sq[0]);
		const rank = Number(sq[1]) - 1;
		const col = b.orientation === "white" ? file : 7 - file;
		const row = b.orientation === "white" ? 7 - rank : rank;
		const img = document.createElement("img");
		img.src = `../../../web/public/art/pieces/${code}.png`;
		img.style.cssText = `position:absolute;left:${col * k}px;top:${row * k}px;width:${k}px;height:${k}px;image-rendering:pixelated`;
		stage.append(img);
	}
	canvas.style.cssText = `position:absolute;left:0;top:0;width:${k * 8}px;height:${k * 8}px;pointer-events:none`;
	stage.append(canvas);
}
function restartLoops() {
	for (const stop of stops.values()) stop();
	stops.clear();
	document.querySelectorAll("input[data-loop]:checked").forEach((box) => {
		const scene = SCENES[Number(box.dataset.loop)];
		stops.set(scene.name, startAmbient(canvas, scene.name, scene.squares, board()));
	});
}
var buttons = $("buttons");
SCENES.forEach((scene, i) => {
	const row = document.createElement("div");
	if (scene.kind === "once") {
		const b = document.createElement("button");
		b.textContent = `▶ ${scene.label}`;
		b.onclick = () => void playEffect(canvas, scene.name, scene.squares, board(), { delayMs: 0 });
		row.append(b);
	} else {
		const label = document.createElement("label");
		label.innerHTML = `<input type="checkbox" data-loop="${i}"> ${scene.label}`;
		label.querySelector("input").onchange = restartLoops;
		row.append(label);
	}
	buttons.append(row);
});
$("motion").onchange = (e) => {
	const reduce = e.target.checked;
	document.documentElement.dataset.motion = reduce ? "reduce" : "full";
	restartLoops();
};
$("scale").onchange = $("orient").onchange = () => {
	draw();
	restartLoops();
};
$("names").textContent = `One-shot: ${ONE_SHOT_NAMES.join(", ")} · Loop: ${AMBIENT_NAMES.join(", ")}`;
draw();
