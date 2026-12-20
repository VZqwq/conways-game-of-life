import type { Place } from "./patterns";

export const COLS = 240;
export const ROWS = 150;

export type Bounds = { x: number; y: number; w: number; h: number };

export class LifeWorld {
  readonly cols = COLS;
  readonly rows = ROWS;
  cur: Uint8Array;
  prev: Uint8Array;
  generation = 0;
  population = 0;
  wrap = false;

  constructor() {
    const n = COLS * ROWS;
    this.cur = new Uint8Array(n);
    this.prev = new Uint8Array(n);
  }

  index(x: number, y: number) {
    return y * COLS + x;
  }

  inBounds(x: number, y: number) {
    return x >= 0 && y >= 0 && x < COLS && y < ROWS;
  }

  get(x: number, y: number) {
    if (!this.inBounds(x, y)) return 0;
    return this.cur[this.index(x, y)]!;
  }

  set(x: number, y: number, value: number) {
    if (!this.inBounds(x, y)) return;
    const i = this.index(x, y);
    const next = value ? 1 : 0;
    const before = this.cur[i]!;
    if (before === next) return;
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

  randomize(density: number) {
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

  stamp(cells: readonly (readonly [number, number])[], place: Place): Bounds {
    this.clear();
    let maxX = 0;
    let maxY = 0;
    for (const [x, y] of cells) {
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
    const w = maxX + 1;
    const h = maxY + 1;
    const ox = place === "origin" ? 6 : Math.floor((COLS - w) / 2);
    const oy = place === "origin" ? 6 : Math.floor((ROWS - h) / 2);
    for (const [x, y] of cells) this.set(ox + x, oy + y, 1);
    this.prev.set(this.cur);
    return { x: ox, y: oy, w, h };
  }

  step() {
    const next = this.prev;
    const cur = this.cur;
    if (this.wrap) stepWrap(cur, next);
    else stepBounded(cur, next);
    let pop = 0;
    for (let i = 0; i < next.length; i++) pop += next[i]!;
    this.prev = cur;
    this.cur = next;
    this.population = pop;
    this.generation += 1;
  }
}

function stepBounded(cur: Uint8Array, next: Uint8Array) {
  const W = COLS;
  const H = ROWS;
  for (let y = 1; y < H - 1; y++) {
    const up = (y - 1) * W;
    const row = y * W;
    const down = (y + 1) * W;
    for (let x = 1; x < W - 1; x++) {
      const n =
        cur[up + x - 1]! +
        cur[up + x]! +
        cur[up + x + 1]! +
        cur[row + x - 1]! +
        cur[row + x + 1]! +
        cur[down + x - 1]! +
        cur[down + x]! +
        cur[down + x + 1]!;
      const self = cur[row + x]!;
      next[row + x] = n === 3 || (self === 1 && n === 2) ? 1 : 0;
    }
  }

  const consider = (x: number, y: number) => {
    let n = 0;
    for (let dy = -1; dy <= 1; dy++) {
      const yy = y + dy;
      if (yy < 0 || yy >= H) continue;
      const row = yy * W;
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const xx = x + dx;
        if (xx < 0 || xx >= W) continue;
        n += cur[row + xx]!;
      }
    }
    const self = cur[y * W + x]!;
    next[y * W + x] = n === 3 || (self === 1 && n === 2) ? 1 : 0;
  };

  for (let x = 0; x < W; x++) {
    consider(x, 0);
    consider(x, H - 1);
  }
  for (let y = 1; y < H - 1; y++) {
    consider(0, y);
    consider(W - 1, y);
  }
}

function stepWrap(cur: Uint8Array, next: Uint8Array) {
  const W = COLS;
  const H = ROWS;
  for (let y = 0; y < H; y++) {
    const yu = (y - 1 + H) % H;
    const yd = (y + 1) % H;
    const row = y * W;
    const up = yu * W;
    const down = yd * W;
    for (let x = 0; x < W; x++) {
      const xl = (x - 1 + W) % W;
      const xr = (x + 1) % W;
      const n =
        cur[up + xl]! +
        cur[up + x]! +
        cur[up + xr]! +
        cur[row + xl]! +
        cur[row + xr]! +
        cur[down + xl]! +
        cur[down + x]! +
        cur[down + xr]!;
      const self = cur[row + x]!;
      next[row + x] = n === 3 || (self === 1 && n === 2) ? 1 : 0;
    }
  }
}

export function forEachCellOnLine(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  visit: (x: number, y: number) => void,
) {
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
