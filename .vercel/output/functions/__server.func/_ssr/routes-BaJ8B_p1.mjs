import { r as __toESM } from "../_runtime.mjs";
import { Wt as require_react, y as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as Play, c as Minus, i as Plus, l as Hand, n as SkipForward, o as Pencil, r as Shuffle, s as Pause, u as Eraser } from "../_libs/lucide-react.mjs";
// node_modules/.nitro/vite/services/ssr/assets/routes-BaJ8B_p1.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
/** Run-length decoding for Life RLE bodies (header lines ignored). */
function parseRle(src) {
	const body = src.split("\n").map((line) => line.trim()).filter((line) => line && !line.startsWith("#") && !line.startsWith("x")).join("");
	const cells = [];
	let count = 0;
	let x = 0;
	let y = 0;
	for (const ch of body) {
		if (ch >= "0" && ch <= "9") {
			count = count * 10 + (ch.charCodeAt(0) - 48);
			continue;
		}
		const run = count || 1;
		count = 0;
		if (ch === "b") x += run;
		else if (ch === "o") for (let i = 0; i < run; i++) cells.push([x++, y]);
		else if (ch === "$") {
			y += run;
			x = 0;
		} else if (ch === "!") break;
	}
	return cells;
}
var PATTERNS = [
	{
		id: "glider",
		name: "滑翔机",
		place: "center",
		rle: "bo$2bo$3o!"
	},
	{
		id: "gosper",
		name: "高斯帕滑翔机枪",
		place: "origin",
		rle: "24bo$22bobo$12b2o6b2o12b2o$11bo3bo4b2o12b2o$2o8bo5bo3b2o$2o8bo3bob2o4bobo$10bo5bo7bo$11bo3bo$12b2o!"
	},
	{
		id: "lwss",
		name: "轻型飞船",
		place: "center",
		rle: "o2bob$4bo$o3bo$b4o!"
	},
	{
		id: "mwss",
		name: "中型飞船",
		place: "center",
		rle: "2bo3b$o3bob$5bo$o4bo$b5o!"
	},
	{
		id: "hwss",
		name: "重型飞船",
		place: "center",
		rle: "2b2o3b$o4bob$6bo$o5bo$b6o!"
	},
	{
		id: "blinker",
		name: "闪光灯",
		place: "center",
		rle: "3o!"
	},
	{
		id: "toad",
		name: "蟾蜍",
		place: "center",
		rle: "b3o$3o!"
	},
	{
		id: "beacon",
		name: "灯塔",
		place: "center",
		rle: "2o2b$o3b$3bo$2b2o!"
	},
	{
		id: "pulsar",
		name: "脉冲星",
		place: "center",
		rle: "2b3o3b3o2b2$o4bobo4bo$o4bobo4bo$o4bobo4bo$2b3o3b3o2b2$2b3o3b3o2b$o4bobo4bo$o4bobo4bo$o4bobo4bo2$2b3o3b3o!"
	},
	{
		id: "penta",
		name: "十五项全能",
		place: "center",
		rle: "2bo4bo2b$2ob4ob2o$2bo4bo!"
	},
	{
		id: "rpent",
		name: "R-五连体",
		place: "center",
		rle: "b2o$2ob$bo!"
	},
	{
		id: "acorn",
		name: "橡子",
		place: "center",
		rle: "bo5b$3bo3b$2o2b3o!"
	},
	{
		id: "diehard",
		name: "顽强",
		place: "center",
		rle: "6bob$2o6b$bo3b3o!"
	}
].map((spec) => ({
	id: spec.id,
	name: spec.name,
	place: spec.place,
	cells: parseRle(spec.rle)
}));
new Map(PATTERNS.map((pattern) => [pattern.id, pattern]));
var LifeWorld = class {
	cols = 240;
	rows = 150;
	cur;
	prev;
	generation = 0;
	population = 0;
	wrap = false;
	constructor() {
		const n = 36e3;
		this.cur = new Uint8Array(n);
		this.prev = new Uint8Array(n);
	}
	index(x, y) {
		return y * 240 + x;
	}
	inBounds(x, y) {
		return x >= 0 && y >= 0 && x < 240 && y < 150;
	}
	get(x, y) {
		if (!this.inBounds(x, y)) return 0;
		return this.cur[this.index(x, y)];
	}
	set(x, y, value) {
		if (!this.inBounds(x, y)) return;
		const i = this.index(x, y);
		const next = value ? 1 : 0;
		if (this.cur[i] === next) return;
		this.cur[i] = next;
		this.prev[i] = next;
		this.population += next ? 1 : -1;
	}
	clear() {
		this.cur.fill(0);
		this.prev.fill(0);
		this.generation = 0;
		this.population = 0;
	}
	randomize(density) {
		const cur = this.cur;
		let pop = 0;
		for (let i = 0; i < cur.length; i++) {
			const v = Math.random() < density ? 1 : 0;
			cur[i] = v;
			pop += v;
		}
		this.prev.set(cur);
		this.population = pop;
		this.generation = 0;
	}
	stamp(cells, place) {
		this.clear();
		let maxX = 0;
		let maxY = 0;
		for (const [x, y] of cells) {
			if (x > maxX) maxX = x;
			if (y > maxY) maxY = y;
		}
		const w = maxX + 1;
		const h = maxY + 1;
		const ox = place === "origin" ? 6 : Math.floor((240 - w) / 2);
		const oy = place === "origin" ? 6 : Math.floor((150 - h) / 2);
		for (const [x, y] of cells) this.set(ox + x, oy + y, 1);
		this.prev.set(this.cur);
		return {
			x: ox,
			y: oy,
			w,
			h
		};
	}
	step() {
		const next = this.prev;
		const cur = this.cur;
		if (this.wrap) stepWrap(cur, next);
		else stepBounded(cur, next);
		let pop = 0;
		for (let i = 0; i < next.length; i++) pop += next[i];
		this.prev = cur;
		this.cur = next;
		this.population = pop;
		this.generation += 1;
	}
};
function stepBounded(cur, next) {
	const W = 240;
	const H = 150;
	for (let y = 1; y < 149; y++) {
		const up = (y - 1) * W;
		const row = y * W;
		const down = (y + 1) * W;
		for (let x = 1; x < 239; x++) {
			const n = cur[up + x - 1] + cur[up + x] + cur[up + x + 1] + cur[row + x - 1] + cur[row + x + 1] + cur[down + x - 1] + cur[down + x] + cur[down + x + 1];
			const self = cur[row + x];
			next[row + x] = n === 3 || self === 1 && n === 2 ? 1 : 0;
		}
	}
	const consider = (x, y) => {
		let n = 0;
		for (let dy = -1; dy <= 1; dy++) {
			const yy = y + dy;
			if (yy < 0 || yy >= H) continue;
			const row = yy * W;
			for (let dx = -1; dx <= 1; dx++) {
				if (dx === 0 && dy === 0) continue;
				const xx = x + dx;
				if (xx < 0 || xx >= W) continue;
				n += cur[row + xx];
			}
		}
		const self = cur[y * W + x];
		next[y * W + x] = n === 3 || self === 1 && n === 2 ? 1 : 0;
	};
	for (let x = 0; x < W; x++) {
		consider(x, 0);
		consider(x, 149);
	}
	for (let y = 1; y < 149; y++) {
		consider(0, y);
		consider(239, y);
	}
}
function stepWrap(cur, next) {
	const W = 240;
	const H = 150;
	for (let y = 0; y < H; y++) {
		const yu = (y - 1 + H) % H;
		const yd = (y + 1) % H;
		const row = y * W;
		const up = yu * W;
		const down = yd * W;
		for (let x = 0; x < W; x++) {
			const xl = (x - 1 + W) % W;
			const xr = (x + 1) % W;
			const n = cur[up + xl] + cur[up + x] + cur[up + xr] + cur[row + xl] + cur[row + xr] + cur[down + xl] + cur[down + x] + cur[down + xr];
			const self = cur[row + x];
			next[row + x] = n === 3 || self === 1 && n === 2 ? 1 : 0;
		}
	}
}
function forEachCellOnLine(x0, y0, x1, y1, visit) {
	const dx = Math.abs(x1 - x0);
	const dy = Math.abs(y1 - y0);
	const sx = x0 < x1 ? 1 : -1;
	const sy = y0 < y1 ? 1 : -1;
	let err = dx - dy;
	let x = x0;
	let y = y0;
	for (;;) {
		visit(x, y);
		if (x === x1 && y === y1) break;
		const e2 = err * 2;
		if (e2 > -dy) {
			err -= dy;
			x += sx;
		}
		if (e2 < dx) {
			err += dx;
			y += sy;
		}
	}
}
var START = PATTERNS[0];
function readColors() {
	const style = getComputedStyle(document.documentElement);
	const pick = (name, fallback) => style.getPropertyValue(name).trim() || fallback;
	return {
		bg: pick("--color-bg", "#0b0c0e"),
		board: pick("--color-board", "#101114"),
		grid: pick("--color-grid", "#3a3d46"),
		cell: pick("--color-cell", "#d5ddd2"),
		born: pick("--color-born", "#f4f6f1"),
		hover: pick("--color-primary", "#e7e4dc"),
		edge: pick("--color-line", "#2a2c31")
	};
}
function formatCount(n) {
	return n.toLocaleString("zh-CN");
}
function LifeApp() {
	const boot = (0, import_react.useState)(() => {
		const world = new LifeWorld();
		return {
			world,
			bounds: world.stamp(START.cells, START.place)
		};
	})[0];
	const [playing, setPlaying] = (0, import_react.useState)(false);
	const [tool, setTool] = (0, import_react.useState)("draw");
	const [wrap, setWrap] = (0, import_react.useState)(false);
	const [speed, setSpeed] = (0, import_react.useState)(10);
	const [patternId, setPatternId] = (0, import_react.useState)(START.id);
	const playingRef = (0, import_react.useRef)(playing);
	const toolRef = (0, import_react.useRef)(tool);
	const speedRef = (0, import_react.useRef)(speed);
	const frameRef = (0, import_react.useRef)(null);
	const focusRef = (0, import_react.useRef)(null);
	const fitRef = (0, import_react.useRef)(null);
	const zoomRef = (0, import_react.useRef)(null);
	const pendingFrame = (0, import_react.useRef)(boot.bounds);
	playingRef.current = playing;
	toolRef.current = tool;
	speedRef.current = speed;
	const boardRef = (0, import_react.useRef)(null);
	const canvasRef = (0, import_react.useRef)(null);
	const genRef = (0, import_react.useRef)(null);
	const popRef = (0, import_react.useRef)(null);
	const coordRef = (0, import_react.useRef)(null);
	const emptyRef = (0, import_react.useRef)(null);
	const patternIdRef = (0, import_react.useRef)(() => {});
	const toggleRef = (0, import_react.useRef)(() => {});
	const stepRef = (0, import_react.useRef)(() => {});
	const clearRef = (0, import_react.useRef)(() => {});
	const randomRef = (0, import_react.useRef)(() => {});
	const speedNudge = (0, import_react.useRef)(() => {});
	const stepBridgeRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		const canvas = canvasRef.current;
		const board = boardRef.current;
		if (!canvas || !board) return;
		const ctx = canvas.getContext("2d", { alpha: false });
		if (!ctx) return;
		const world = boot.world;
		const view = {
			cell: 16,
			ox: 0,
			oy: 0,
			w: 0,
			h: 0,
			dpr: 1
		};
		const colors = readColors();
		pendingFrame.current = boot.bounds;
		const pointers = /* @__PURE__ */ new Map();
		let painting = false;
		let paintValue = 1;
		let lastCell = null;
		let panning = false;
		let lastPan = {
			x: 0,
			y: 0
		};
		let pinch = null;
		let blockDraw = false;
		let hover = null;
		let acc = 0;
		let lastTime = performance.now();
		let pendingSteps = 0;
		let shownGen = -1;
		let shownPop = -1;
		let raf = 0;
		let alive = true;
		const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
		const minCell = () => Math.min(view.w / 240, view.h / 150) * .92;
		const clampCell = (next) => {
			if (view.w < 2) return next;
			return clamp(next, Math.max(.75, minCell()), 56);
		};
		const frameBounds = (bounds) => {
			if (view.w < 2 || view.h < 2) {
				pendingFrame.current = bounds;
				return;
			}
			const fit = Math.min((view.w - 72) / bounds.w, (view.h - 72) / bounds.h);
			const cell = clamp(Number.isFinite(fit) ? fit : 16, 8, 22);
			const cx = bounds.x + bounds.w / 2;
			const cy = bounds.y + bounds.h / 2;
			view.cell = cell;
			view.ox = view.w / 2 - cx * cell;
			view.oy = view.h / 2 - cy * cell;
			pendingFrame.current = null;
		};
		const focusCenter = () => {
			if (view.w < 2) return;
			const cell = clamp(Math.min(view.w, view.h) / 28, 8, 18);
			view.cell = cell;
			view.ox = view.w / 2 - 120 * cell;
			view.oy = view.h / 2 - 75 * cell;
		};
		const fitAll = () => {
			if (view.w < 2) return;
			view.cell = Math.max(.75, Math.min((view.w - 32) / 240, (view.h - 32) / 150));
			view.ox = (view.w - 240 * view.cell) / 2;
			view.oy = (view.h - 150 * view.cell) / 2;
		};
		const zoomAt = (sx, sy, nextCell) => {
			const cell = clampCell(nextCell);
			const wx = (sx - view.ox) / view.cell;
			const wy = (sy - view.oy) / view.cell;
			view.cell = cell;
			view.ox = sx - wx * cell;
			view.oy = sy - wy * cell;
		};
		frameRef.current = frameBounds;
		focusRef.current = focusCenter;
		fitRef.current = fitAll;
		zoomRef.current = (factor) => zoomAt(view.w / 2, view.h / 2, view.cell * factor);
		const measure = () => {
			const rect = board.getBoundingClientRect();
			const prevW = view.w;
			const prevH = view.h;
			const prevOx = view.ox;
			const prevOy = view.oy;
			const prevCell = view.cell;
			view.dpr = Math.min(window.devicePixelRatio || 1, 3);
			view.w = rect.width;
			view.h = rect.height;
			canvas.width = Math.max(1, Math.round(rect.width * view.dpr));
			canvas.height = Math.max(1, Math.round(rect.height * view.dpr));
			if (prevW < 2 || prevH < 2) {
				if (pendingFrame.current) frameBounds(pendingFrame.current);
				else focusCenter();
				return;
			}
			const cx = (prevW / 2 - prevOx) / prevCell;
			const cy = (prevH / 2 - prevOy) / prevCell;
			view.ox = view.w / 2 - cx * view.cell;
			view.oy = view.h / 2 - cy * view.cell;
		};
		const paintHud = () => {
			if (world.generation !== shownGen && genRef.current) {
				shownGen = world.generation;
				genRef.current.textContent = formatCount(shownGen);
			}
			if (world.population !== shownPop && popRef.current) {
				shownPop = world.population;
				popRef.current.textContent = formatCount(shownPop);
			}
			if (emptyRef.current) emptyRef.current.hidden = world.population > 0;
		};
		const render = () => {
			const dpr = view.dpr;
			const { cell, ox, oy, w: viewW, h: viewH } = view;
			if (viewW < 2 || cell <= 0) return;
			ctx.setTransform(1, 0, 0, 1, 0, 0);
			ctx.fillStyle = colors.bg;
			ctx.fillRect(0, 0, canvas.width, canvas.height);
			const boardL = Math.round(ox * dpr);
			const boardT = Math.round(oy * dpr);
			const boardR = Math.round((ox + 240 * cell) * dpr);
			const boardB = Math.round((oy + 150 * cell) * dpr);
			ctx.fillStyle = colors.board;
			ctx.fillRect(boardL, boardT, boardR - boardL, boardB - boardT);
			const showGrid = cell >= 8;
			const x0 = clamp(Math.floor(-ox / cell) - 1, 0, 239);
			const x1 = clamp(Math.ceil((viewW - ox) / cell) + 1, 0, 239);
			const y0 = clamp(Math.floor(-oy / cell) - 1, 0, 149);
			const y1 = clamp(Math.ceil((viewH - oy) / cell) + 1, 0, 149);
			if (showGrid) {
				const top = Math.max(0, boardT);
				const bot = Math.min(canvas.height, boardB);
				const left = Math.max(0, boardL);
				const right = Math.min(canvas.width, boardR);
				ctx.fillStyle = colors.grid;
				const cStart = clamp(x0, 0, 240);
				const cEnd = clamp(x1 + 1, 0, 240);
				for (let c = cStart; c <= cEnd; c++) {
					const x = Math.round((ox + c * cell) * dpr);
					if (x < left - 1 || x > right) continue;
					ctx.fillRect(x, top, 1, Math.max(0, bot - top));
				}
				const rStart = clamp(y0, 0, 150);
				const rEnd = clamp(y1 + 1, 0, 150);
				for (let r = rStart; r <= rEnd; r++) {
					const y = Math.round((oy + r * cell) * dpr);
					if (y < top - 1 || y > bot) continue;
					ctx.fillRect(left, y, Math.max(0, right - left), 1);
				}
			}
			const gap = showGrid ? 1 : 0;
			const cur = world.cur;
			const prev = world.prev;
			for (let y = y0; y <= y1; y++) {
				const row = y * 240;
				const py = Math.round((oy + y * cell) * dpr);
				const rh = Math.round((oy + (y + 1) * cell) * dpr) - py - gap;
				if (rh <= 0) continue;
				for (let x = x0; x <= x1; x++) {
					const i = row + x;
					if (!cur[i]) continue;
					const px = Math.round((ox + x * cell) * dpr);
					const rw = Math.round((ox + (x + 1) * cell) * dpr) - px - gap;
					if (rw <= 0) continue;
					ctx.fillStyle = prev[i] ? colors.cell : colors.born;
					ctx.fillRect(px + gap, py + gap, rw, rh);
				}
			}
			if (hover && toolRef.current === "draw" && !panning && world.inBounds(hover.c, hover.r)) {
				const px = Math.round((ox + hover.c * cell) * dpr);
				const py = Math.round((oy + hover.r * cell) * dpr);
				const px2 = Math.round((ox + (hover.c + 1) * cell) * dpr);
				const py2 = Math.round((oy + (hover.r + 1) * cell) * dpr);
				ctx.strokeStyle = colors.hover;
				ctx.lineWidth = 1;
				ctx.strokeRect(px + .5, py + .5, px2 - px - 1, py2 - py - 1);
			}
			ctx.strokeStyle = colors.edge;
			ctx.lineWidth = 1;
			ctx.strokeRect(boardL + .5, boardT + .5, boardR - boardL - 1, boardB - boardT - 1);
		};
		const localOf = (clientX, clientY) => {
			const rect = canvas.getBoundingClientRect();
			return {
				x: clientX - rect.left,
				y: clientY - rect.top
			};
		};
		const pickCell = (x, y) => ({
			c: Math.floor((x - view.ox) / view.cell),
			r: Math.floor((y - view.oy) / view.cell)
		});
		const showCoord = (cell) => {
			const el = coordRef.current;
			if (!el) return;
			if (!cell || !world.inBounds(cell.c, cell.r)) {
				el.textContent = "";
				return;
			}
			el.textContent = `${cell.c}, ${cell.r}`;
		};
		const pinchOf = () => {
			const pts = [...pointers.values()];
			if (pts.length < 2) return null;
			const a = pts[0];
			const b = pts[1];
			return {
				dist: Math.hypot(a.x - b.x, a.y - b.y),
				midX: (a.x + b.x) / 2,
				midY: (a.y + b.y) / 2
			};
		};
		const paintStroke = (from, to) => {
			forEachCellOnLine(from.c, from.r, to.c, to.r, (x, y) => {
				if (world.inBounds(x, y)) world.set(x, y, paintValue);
			});
		};
		const onPointerDown = (event) => {
			canvas.setPointerCapture(event.pointerId);
			const point = localOf(event.clientX, event.clientY);
			pointers.set(event.pointerId, point);
			if (pointers.size >= 2) {
				painting = false;
				panning = false;
				lastCell = null;
				blockDraw = true;
				pinch = pinchOf();
				return;
			}
			if (blockDraw) return;
			if (event.button === 1 || event.button === 2 || toolRef.current === "pan") {
				panning = true;
				lastPan = point;
				return;
			}
			if (event.button !== 0) return;
			const cell = pickCell(point.x, point.y);
			if (!world.inBounds(cell.c, cell.r)) return;
			painting = true;
			paintValue = world.get(cell.c, cell.r) ? 0 : 1;
			world.set(cell.c, cell.r, paintValue);
			lastCell = cell;
			hover = cell;
			if (patternIdRef.current) patternIdRef.current("");
		};
		const onPointerMove = (event) => {
			const samples = event.getCoalescedEvents?.() ?? [event];
			let point = localOf(event.clientX, event.clientY);
			for (const sample of samples) point = localOf(sample.clientX, sample.clientY);
			pointers.set(event.pointerId, point);
			if (pointers.size >= 2 && pinch) {
				const now = pinchOf();
				if (now && pinch.dist > 0) {
					view.ox += now.midX - pinch.midX;
					view.oy += now.midY - pinch.midY;
					zoomAt(now.midX, now.midY, view.cell * (now.dist / pinch.dist));
					pinch = now;
				}
				return;
			}
			if (panning) {
				view.ox += point.x - lastPan.x;
				view.oy += point.y - lastPan.y;
				lastPan = point;
				return;
			}
			const cell = pickCell(point.x, point.y);
			hover = cell;
			showCoord(cell);
			if (!painting || !lastCell) return;
			let previous = lastCell;
			for (const sample of samples) {
				const at = localOf(sample.clientX, sample.clientY);
				const next = pickCell(at.x, at.y);
				paintStroke(previous, next);
				previous = next;
			}
			lastCell = previous;
		};
		const endPointer = (event) => {
			pointers.delete(event.pointerId);
			painting = false;
			panning = false;
			lastCell = null;
			if (pointers.size < 2) pinch = null;
			if (pointers.size === 0) {
				blockDraw = false;
				hover = pickCell(localOf(event.clientX, event.clientY).x, localOf(event.clientX, event.clientY).y);
			}
		};
		const onWheel = (event) => {
			event.preventDefault();
			let dy = event.deltaY;
			if (event.deltaMode === 1) dy *= 16;
			else if (event.deltaMode === 2) dy *= view.h;
			const point = localOf(event.clientX, event.clientY);
			const factor = Math.exp(-dy * (event.ctrlKey ? .01 : .0016));
			zoomAt(point.x, point.y, view.cell * factor);
		};
		const onKey = (event) => {
			const target = event.target;
			if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
			if (event.code === "Space") {
				event.preventDefault();
				if (event.repeat) return;
				toggleRef.current();
			} else if (event.code === "ArrowRight" || event.code === "Period") {
				event.preventDefault();
				stepRef.current();
			} else if (event.code === "ArrowUp" || event.code === "Equal" || event.code === "NumpadAdd") {
				event.preventDefault();
				speedNudge.current(1);
			} else if (event.code === "ArrowDown" || event.code === "Minus" || event.code === "NumpadSubtract") {
				event.preventDefault();
				speedNudge.current(-1);
			} else if (event.code === "KeyF") fitAll();
			else if (event.code === "KeyR") randomRef.current();
			else if (event.code === "KeyC" || event.code === "Backspace" || event.code === "Delete") {
				event.preventDefault();
				clearRef.current();
			} else if (event.key === "+" || event.key === "=") zoomAt(view.w / 2, view.h / 2, view.cell * 1.2);
			else if (event.key === "-" || event.key === "_") zoomAt(view.w / 2, view.h / 2, view.cell / 1.2);
		};
		const onLeave = () => {
			if (!painting && !panning) {
				hover = null;
				showCoord(null);
			}
		};
		const onContext = (event) => event.preventDefault();
		const loop = (now) => {
			if (!alive) return;
			const dt = Math.min(.1, (now - lastTime) / 1e3);
			lastTime = now;
			if (playingRef.current) {
				acc += dt;
				const stepEvery = 1 / Math.max(1, speedRef.current);
				let steps = 0;
				while (acc >= stepEvery && steps < 8) {
					world.step();
					acc -= stepEvery;
					steps += 1;
				}
				if (steps === 8) acc = 0;
			} else {
				acc = 0;
				const burst = Math.min(pendingSteps, 30);
				pendingSteps = 0;
				for (let i = 0; i < burst; i++) world.step();
			}
			render();
			paintHud();
			raf = requestAnimationFrame(loop);
		};
		window.__life = {
			get generation() {
				return world.generation;
			},
			get population() {
				return world.population;
			},
			cell(x, y) {
				return world.get(x, y);
			},
			stepNow() {
				world.step();
				render();
				paintHud();
			}
		};
		stepBridgeRef.current = { add() {
			pendingSteps += 1;
		} };
		canvas.addEventListener("pointerdown", onPointerDown);
		canvas.addEventListener("pointerleave", onLeave);
		canvas.addEventListener("pointermove", onPointerMove);
		canvas.addEventListener("pointerup", endPointer);
		canvas.addEventListener("pointercancel", endPointer);
		canvas.addEventListener("wheel", onWheel, { passive: false });
		canvas.addEventListener("contextmenu", onContext);
		window.addEventListener("keydown", onKey);
		const observer = new ResizeObserver(() => measure());
		observer.observe(board);
		measure();
		paintHud();
		raf = requestAnimationFrame(loop);
		return () => {
			alive = false;
			cancelAnimationFrame(raf);
			observer.disconnect();
			canvas.removeEventListener("pointerdown", onPointerDown);
			canvas.removeEventListener("pointermove", onPointerMove);
			canvas.removeEventListener("pointerup", endPointer);
			canvas.removeEventListener("pointercancel", endPointer);
			canvas.removeEventListener("pointerleave", onLeave);
			canvas.removeEventListener("wheel", onWheel);
			canvas.removeEventListener("contextmenu", onContext);
			window.removeEventListener("keydown", onKey);
			frameRef.current = null;
			focusRef.current = null;
			fitRef.current = null;
			zoomRef.current = null;
			stepBridgeRef.current = null;
			delete window.__life;
		};
	}, [boot.world, boot.bounds]);
	patternIdRef.current = (id) => setPatternId(id);
	toggleRef.current = () => {
		setPlaying((value) => {
			playingRef.current = !value;
			return !value;
		});
	};
	stepRef.current = () => {
		setPlaying(false);
		playingRef.current = false;
		stepBridgeRef.current?.add();
	};
	clearRef.current = () => {
		boot.world.clear();
		setPlaying(false);
		playingRef.current = false;
		setPatternId("");
	};
	randomRef.current = () => {
		boot.world.randomize(.18);
		setPlaying(false);
		playingRef.current = false;
		setPatternId("");
		focusRef.current?.();
	};
	speedNudge.current = (delta) => {
		setSpeed((value) => {
			const next = Math.max(1, Math.min(60, value + delta));
			speedRef.current = next;
			return next;
		});
	};
	function loadPattern(pattern) {
		const bounds = boot.world.stamp(pattern.cells, pattern.place);
		setPlaying(false);
		playingRef.current = false;
		setPatternId(pattern.id);
		if (frameRef.current) frameRef.current(bounds);
		else pendingFrame.current = bounds;
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "flex h-dvh flex-col overflow-hidden bg-bg text-fg select-none",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "topbar flex shrink-0 items-center justify-between gap-4 border-b border-line",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "truncate text-base font-semibold tracking-tight sm:text-lg",
						children: "康威生命游戏"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 font-mono text-xs text-muted",
						children: "B3/S23"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
					className: "flex shrink-0 gap-5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
						className: "text-xs text-muted",
						children: "代数"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
						ref: genRef,
						className: "mt-1 font-mono text-lg font-medium tabular-nums leading-none",
						children: boot.world.generation
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "text-right",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
							className: "text-xs text-muted",
							children: "存活"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
							ref: popRef,
							className: "mt-1 font-mono text-lg font-medium tabular-nums leading-none",
							children: boot.world.population
						})]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				ref: boardRef,
				className: "board relative min-h-0 flex-1",
				"data-tool": tool,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("canvas", {
						ref: canvasRef,
						className: "block h-full w-full touch-none",
						role: "application",
						"aria-label": "生命游戏网格。拖动绘制细胞，滚轮缩放，右键平移。"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						ref: emptyRef,
						hidden: boot.world.population > 0,
						className: "pointer-events-none absolute inset-x-0 top-6 text-center text-sm text-muted",
						children: "在网格上拖动以放置细胞"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						ref: coordRef,
						className: "coord pointer-events-none absolute bottom-3 left-3 rounded-sm bg-bg/85 px-2 py-1 font-mono text-xs tabular-nums text-muted"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("footer", {
				className: "dock shrink-0 border-t border-line bg-surface",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								className: "btn btn-primary",
								onClick: () => toggleRef.current(),
								children: [playing ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "size-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "size-4" }), playing ? "暂停" : "播放"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								className: "btn btn-ghost",
								onClick: () => stepRef.current(),
								"aria-keyshortcuts": "ArrowRight",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SkipForward, { className: "size-4" }), "单步"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								className: "btn btn-ghost",
								onClick: () => clearRef.current(),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eraser, { className: "size-4" }), "清除"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								className: "btn btn-ghost",
								onClick: () => randomRef.current(),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shuffle, { className: "size-4" }), "随机"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "inline-flex rounded-md border border-line p-1",
								role: "group",
								"aria-label": "指针工具",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: `btn btn-icon ${tool === "draw" ? "btn-on" : "btn-ghost border-transparent"}`,
									"aria-pressed": tool === "draw",
									"aria-label": "绘制",
									title: "绘制",
									onClick: () => setTool("draw"),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "size-4" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: `btn btn-icon ${tool === "pan" ? "btn-on" : "btn-ghost border-transparent"}`,
									"aria-pressed": tool === "pan",
									"aria-label": "平移",
									title: "平移",
									onClick: () => setTool("pan"),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Hand, { className: "size-4" })
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "speed flex min-w-0 flex-1 basis-full items-center gap-3 sm:basis-64",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "shrink-0 text-xs text-muted",
										children: "速度"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "range",
										min: 1,
										max: 60,
										step: 1,
										value: speed,
										"aria-valuemin": 1,
										"aria-valuemax": 60,
										"aria-valuenow": speed,
										"aria-valuetext": `${speed} 代每秒`,
										onChange: (event) => {
											const next = Number(event.target.value);
											speedRef.current = next;
											setSpeed(next);
										}
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "w-16 shrink-0 text-right font-mono text-xs tabular-nums text-fg",
										children: [speed, " 代/秒"]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: `btn ${wrap ? "btn-on" : "btn-ghost"}`,
								"aria-pressed": wrap,
								onClick: () => {
									setWrap((value) => {
										boot.world.wrap = !value;
										return !value;
									});
								},
								children: "循环边界"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "btn btn-icon btn-ghost",
								"aria-label": "缩小",
								title: "缩小",
								onClick: () => zoomRef.current?.(.8),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, { className: "size-4" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "btn btn-ghost",
								onClick: () => fitRef.current?.(),
								children: "适配"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "btn btn-icon btn-ghost",
								"aria-label": "放大",
								title: "放大",
								onClick: () => zoomRef.current?.(1.25),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" })
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "relative mt-3",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "chip-row",
							role: "listbox",
							"aria-label": "图案",
							children: PATTERNS.map((pattern) => {
								const selected = pattern.id === patternId;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									role: "option",
									"aria-selected": selected,
									className: `btn shrink-0 snap-start ${selected ? "btn-on" : "btn-ghost"}`,
									onClick: () => loadPattern(pattern),
									children: pattern.name
								}, pattern.id);
							})
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 hidden text-xs text-subtle sm:block",
						children: "拖动绘制 · 滚轮缩放 · 右键或平移工具移动 · 空格播放 · → 单步 · R 随机 · C 清除"
					})
				]
			})
		]
	});
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LifeApp, {});
}
export { Home as component };
