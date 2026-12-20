import { useEffect, useRef, useState } from "react";
import {
  Eraser,
  Hand,
  Minus,
  Pause,
  Pencil,
  Play,
  Plus,
  Shuffle,
  SkipForward,
} from "lucide-react";
import { PATTERNS, type Pattern } from "@/lib/life/patterns";
import {
  COLS,
  ROWS,
  forEachCellOnLine,
  LifeWorld,
  type Bounds,
} from "@/lib/life/world";

type Tool = "draw" | "pan";

type View = {
  cell: number;
  ox: number;
  oy: number;
  w: number;
  h: number;
  dpr: number;
};

type Colors = {
  bg: string;
  board: string;
  grid: string;
  cell: string;
  born: string;
  hover: string;
  edge: string;
};

const START = PATTERNS[0]!;

function readColors(): Colors {
  const style = getComputedStyle(document.documentElement);
  const pick = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
  return {
    bg: pick("--color-bg", "#0b0c0e"),
    board: pick("--color-board", "#101114"),
    grid: pick("--color-grid", "#3a3d46"),
    cell: pick("--color-cell", "#d5ddd2"),
    born: pick("--color-born", "#f4f6f1"),
    hover: pick("--color-primary", "#e7e4dc"),
    edge: pick("--color-line", "#2a2c31"),
  };
}

function formatCount(n: number) {
  return n.toLocaleString("zh-CN");
}

export function LifeApp() {
  const boot = useState(() => {
    const world = new LifeWorld();
    const bounds = world.stamp(START.cells, START.place);
    return { world, bounds };
  })[0];

  const [playing, setPlaying] = useState(false);
  const [tool, setTool] = useState<Tool>("draw");
  const [wrap, setWrap] = useState(false);
  const [speed, setSpeed] = useState(10);
  const [patternId, setPatternId] = useState(START.id);

  const playingRef = useRef(playing);
  const toolRef = useRef(tool);
  const speedRef = useRef(speed);
  const frameRef = useRef<((bounds: Bounds) => void) | null>(null);
  const focusRef = useRef<(() => void) | null>(null);
  const fitRef = useRef<(() => void) | null>(null);
  const zoomRef = useRef<((factor: number) => void) | null>(null);
  const pendingFrame = useRef<Bounds | null>(boot.bounds);

  playingRef.current = playing;
  toolRef.current = tool;
  speedRef.current = speed;

  const boardRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const genRef = useRef<HTMLElement>(null);
  const popRef = useRef<HTMLElement>(null);
  const coordRef = useRef<HTMLSpanElement>(null);
  const emptyRef = useRef<HTMLParagraphElement>(null);
  const patternIdRef = useRef<(id: string) => void>(() => {});
  const toggleRef = useRef<() => void>(() => {});
  const stepRef = useRef<() => void>(() => {});
  const clearRef = useRef<() => void>(() => {});
  const randomRef = useRef<() => void>(() => {});
  const speedNudge = useRef<(delta: number) => void>(() => {});
  const stepBridgeRef = useRef<{ add: () => void } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const board = boardRef.current;
    if (!canvas || !board) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const world = boot.world;
    const view: View = { cell: 16, ox: 0, oy: 0, w: 0, h: 0, dpr: 1 };
    const colors = readColors();
    pendingFrame.current = boot.bounds;
    const pointers = new Map<number, { x: number; y: number }>();
    let painting = false;
    let paintValue = 1;
    let lastCell: { c: number; r: number } | null = null;
    let panning = false;
    let lastPan = { x: 0, y: 0 };
    let pinch: { dist: number; midX: number; midY: number } | null = null;
    let blockDraw = false;
    let hover: { c: number; r: number } | null = null;
    let acc = 0;
    let lastTime = performance.now();
    let pendingSteps = 0;
    let shownGen = -1;
    let shownPop = -1;
    let raf = 0;
    let alive = true;

    const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

    const minCell = () => Math.min(view.w / COLS, view.h / ROWS) * 0.92;

    const clampCell = (next: number) => {
      if (view.w < 2) return next;
      return clamp(next, Math.max(0.75, minCell()), 56);
    };

    const frameBounds = (bounds: Bounds) => {
      if (view.w < 2 || view.h < 2) {
        pendingFrame.current = bounds;
        return;
      }
      const pad = 36;
      const fit = Math.min((view.w - pad * 2) / bounds.w, (view.h - pad * 2) / bounds.h);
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
      view.ox = view.w / 2 - (COLS / 2) * cell;
      view.oy = view.h / 2 - (ROWS / 2) * cell;
    };

    const fitAll = () => {
      if (view.w < 2) return;
      const pad = 16;
      view.cell = Math.max(0.75, Math.min((view.w - pad * 2) / COLS, (view.h - pad * 2) / ROWS));
      view.ox = (view.w - COLS * view.cell) / 2;
      view.oy = (view.h - ROWS * view.cell) / 2;
    };

    const zoomAt = (sx: number, sy: number, nextCell: number) => {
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
      const boardR = Math.round((ox + COLS * cell) * dpr);
      const boardB = Math.round((oy + ROWS * cell) * dpr);
      ctx.fillStyle = colors.board;
      ctx.fillRect(boardL, boardT, boardR - boardL, boardB - boardT);

      const showGrid = cell >= 8;
      const x0 = clamp(Math.floor(-ox / cell) - 1, 0, COLS - 1);
      const x1 = clamp(Math.ceil((viewW - ox) / cell) + 1, 0, COLS - 1);
      const y0 = clamp(Math.floor(-oy / cell) - 1, 0, ROWS - 1);
      const y1 = clamp(Math.ceil((viewH - oy) / cell) + 1, 0, ROWS - 1);

      if (showGrid) {
        const top = Math.max(0, boardT);
        const bot = Math.min(canvas.height, boardB);
        const left = Math.max(0, boardL);
        const right = Math.min(canvas.width, boardR);
        ctx.fillStyle = colors.grid;
        const cStart = clamp(x0, 0, COLS);
        const cEnd = clamp(x1 + 1, 0, COLS);
        for (let c = cStart; c <= cEnd; c++) {
          const x = Math.round((ox + c * cell) * dpr);
          if (x < left - 1 || x > right) continue;
          ctx.fillRect(x, top, 1, Math.max(0, bot - top));
        }
        const rStart = clamp(y0, 0, ROWS);
        const rEnd = clamp(y1 + 1, 0, ROWS);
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
        const row = y * COLS;
        const py = Math.round((oy + y * cell) * dpr);
        const py2 = Math.round((oy + (y + 1) * cell) * dpr);
        const rh = py2 - py - gap;
        if (rh <= 0) continue;
        for (let x = x0; x <= x1; x++) {
          const i = row + x;
          if (!cur[i]) continue;
          const px = Math.round((ox + x * cell) * dpr);
          const px2 = Math.round((ox + (x + 1) * cell) * dpr);
          const rw = px2 - px - gap;
          if (rw <= 0) continue;
          ctx.fillStyle = prev[i] ? colors.cell : colors.born;
          ctx.fillRect(px + gap, py + gap, rw, rh);
        }
      }

      if (
        hover &&
        toolRef.current === "draw" &&
        !panning &&
        world.inBounds(hover.c, hover.r)
      ) {
        const px = Math.round((ox + hover.c * cell) * dpr);
        const py = Math.round((oy + hover.r * cell) * dpr);
        const px2 = Math.round((ox + (hover.c + 1) * cell) * dpr);
        const py2 = Math.round((oy + (hover.r + 1) * cell) * dpr);
        ctx.strokeStyle = colors.hover;
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, px2 - px - 1, py2 - py - 1);
      }

      ctx.strokeStyle = colors.edge;
      ctx.lineWidth = 1;
      ctx.strokeRect(boardL + 0.5, boardT + 0.5, boardR - boardL - 1, boardB - boardT - 1);
    };

    const localOf = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      return { x: clientX - rect.left, y: clientY - rect.top };
    };

    const pickCell = (x: number, y: number) => ({
      c: Math.floor((x - view.ox) / view.cell),
      r: Math.floor((y - view.oy) / view.cell),
    });

    const showCoord = (cell: { c: number; r: number } | null) => {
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
      const a = pts[0]!;
      const b = pts[1]!;
      return {
        dist: Math.hypot(a.x - b.x, a.y - b.y),
        midX: (a.x + b.x) / 2,
        midY: (a.y + b.y) / 2,
      };
    };

    const paintStroke = (from: { c: number; r: number }, to: { c: number; r: number }) => {
      forEachCellOnLine(from.c, from.r, to.c, to.r, (x, y) => {
        if (world.inBounds(x, y)) world.set(x, y, paintValue);
      });
    };

    const onPointerDown = (event: PointerEvent) => {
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

    const onPointerMove = (event: PointerEvent) => {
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

    const endPointer = (event: PointerEvent) => {
      pointers.delete(event.pointerId);
      painting = false;
      panning = false;
      lastCell = null;
      if (pointers.size < 2) pinch = null;
      if (pointers.size === 0) {
        blockDraw = false;
        const cell = pickCell(
          localOf(event.clientX, event.clientY).x,
          localOf(event.clientX, event.clientY).y,
        );
        hover = cell;
      }
    };

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      let dy = event.deltaY;
      if (event.deltaMode === 1) dy *= 16;
      else if (event.deltaMode === 2) dy *= view.h;
      const point = localOf(event.clientX, event.clientY);
      const factor = Math.exp(-dy * (event.ctrlKey ? 0.01 : 0.0016));
      zoomAt(point.x, point.y, view.cell * factor);
    };

    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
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
      } else if (
        event.code === "ArrowDown" ||
        event.code === "Minus" ||
        event.code === "NumpadSubtract"
      ) {
        event.preventDefault();
        speedNudge.current(-1);
      } else if (event.code === "KeyF") {
        fitAll();
      } else if (event.code === "KeyR") {
        randomRef.current();
      } else if (event.code === "KeyC" || event.code === "Backspace" || event.code === "Delete") {
        event.preventDefault();
        clearRef.current();
      } else if (event.key === "+" || event.key === "=") {
        zoomAt(view.w / 2, view.h / 2, view.cell * 1.2);
      } else if (event.key === "-" || event.key === "_") {
        zoomAt(view.w / 2, view.h / 2, view.cell / 1.2);
      }
    };

    const onLeave = () => {
      if (!painting && !panning) {
        hover = null;
        showCoord(null);
      }
    };

    const onContext = (event: Event) => event.preventDefault();

    const loop = (now: number) => {
      if (!alive) return;
      const dt = Math.min(0.1, (now - lastTime) / 1000);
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

    const api = {
      get generation() {
        return world.generation;
      },
      get population() {
        return world.population;
      },
      cell(x: number, y: number) {
        return world.get(x, y);
      },
      stepNow() {
        world.step();
        render();
        paintHud();
      },
    };
    (window as Window & { __life?: typeof api }).__life = api;

    const stepBridge = {
      add() {
        pendingSteps += 1;
      },
    };
    stepBridgeRef.current = stepBridge;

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
      delete (window as Window & { __life?: unknown }).__life;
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
    boot.world.randomize(0.18);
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

  function loadPattern(pattern: Pattern) {
    const bounds = boot.world.stamp(pattern.cells, pattern.place);
    setPlaying(false);
    playingRef.current = false;
    setPatternId(pattern.id);
    if (frameRef.current) frameRef.current(bounds);
    else pendingFrame.current = bounds;
  }

  return (
    <main className="flex h-dvh flex-col overflow-hidden bg-bg text-fg select-none">
      <header className="topbar flex shrink-0 items-center justify-between gap-4 border-b border-line">
        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold tracking-tight sm:text-lg">康威生命游戏</h1>
          <p className="mt-1 font-mono text-xs text-muted">B3/S23</p>
        </div>
        <dl className="flex shrink-0 gap-5">
          <div>
            <dt className="text-xs text-muted">代数</dt>
            <dd
              ref={genRef}
              className="mt-1 font-mono text-lg font-medium tabular-nums leading-none"
            >
              {boot.world.generation}
            </dd>
          </div>
          <div className="text-right">
            <dt className="text-xs text-muted">存活</dt>
            <dd
              ref={popRef}
              className="mt-1 font-mono text-lg font-medium tabular-nums leading-none"
            >
              {boot.world.population}
            </dd>
          </div>
        </dl>
      </header>

      <div
        ref={boardRef}
        className="board relative min-h-0 flex-1"
        data-tool={tool}
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full touch-none"
          role="application"
          aria-label="生命游戏网格。拖动绘制细胞，滚轮缩放，右键平移。"
        />
        <p
          ref={emptyRef}
          hidden={boot.world.population > 0}
          className="pointer-events-none absolute inset-x-0 top-6 text-center text-sm text-muted"
        >
          在网格上拖动以放置细胞
        </p>
        <span
          ref={coordRef}
          className="coord pointer-events-none absolute bottom-3 left-3 rounded-sm bg-bg/85 px-2 py-1 font-mono text-xs tabular-nums text-muted"
        />
      </div>

      <footer className="dock shrink-0 border-t border-line bg-surface">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn-primary" onClick={() => toggleRef.current()}>
            {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
            {playing ? "暂停" : "播放"}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => stepRef.current()}
            aria-keyshortcuts="ArrowRight"
          >
            <SkipForward className="size-4" />
            单步
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => clearRef.current()}>
            <Eraser className="size-4" />
            清除
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => randomRef.current()}>
            <Shuffle className="size-4" />
            随机
          </button>

          <div className="inline-flex rounded-md border border-line p-1" role="group" aria-label="指针工具">
            <button
              type="button"
              className={`btn btn-icon ${tool === "draw" ? "btn-on" : "btn-ghost border-transparent"}`}
              aria-pressed={tool === "draw"}
              aria-label="绘制"
              title="绘制"
              onClick={() => setTool("draw")}
            >
              <Pencil className="size-4" />
            </button>
            <button
              type="button"
              className={`btn btn-icon ${tool === "pan" ? "btn-on" : "btn-ghost border-transparent"}`}
              aria-pressed={tool === "pan"}
              aria-label="平移"
              title="平移"
              onClick={() => setTool("pan")}
            >
              <Hand className="size-4" />
            </button>
          </div>

          <label className="speed flex min-w-0 flex-1 basis-full items-center gap-3 sm:basis-64">
            <span className="shrink-0 text-xs text-muted">速度</span>
            <input
              type="range"
              min={1}
              max={60}
              step={1}
              value={speed}
              aria-valuemin={1}
              aria-valuemax={60}
              aria-valuenow={speed}
              aria-valuetext={`${speed} 代每秒`}
              onChange={(event) => {
                const next = Number(event.target.value);
                speedRef.current = next;
                setSpeed(next);
              }}
            />
            <span className="w-16 shrink-0 text-right font-mono text-xs tabular-nums text-fg">
              {speed} 代/秒
            </span>
          </label>

          <button
            type="button"
            className={`btn ${wrap ? "btn-on" : "btn-ghost"}`}
            aria-pressed={wrap}
            onClick={() => {
              setWrap((value) => {
                boot.world.wrap = !value;
                return !value;
              });
            }}
          >
            循环边界
          </button>
          <button
            type="button"
            className="btn btn-icon btn-ghost"
            aria-label="缩小"
            title="缩小"
            onClick={() => zoomRef.current?.(1 / 1.25)}
          >
            <Minus className="size-4" />
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => fitRef.current?.()}>
            适配
          </button>
          <button
            type="button"
            className="btn btn-icon btn-ghost"
            aria-label="放大"
            title="放大"
            onClick={() => zoomRef.current?.(1.25)}
          >
            <Plus className="size-4" />
          </button>
        </div>

        <div className="relative mt-3">
          <div className="chip-row" role="listbox" aria-label="图案">
            {PATTERNS.map((pattern) => {
              const selected = pattern.id === patternId;
              return (
                <button
                  key={pattern.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className={`btn shrink-0 snap-start ${selected ? "btn-on" : "btn-ghost"}`}
                  onClick={() => loadPattern(pattern)}
                >
                  {pattern.name}
                </button>
              );
            })}
          </div>
        </div>

        <p className="mt-3 hidden text-xs text-subtle sm:block">
          拖动绘制 · 滚轮缩放 · 右键或平移工具移动 · 空格播放 · → 单步 · R 随机 · C 清除
        </p>
      </footer>
    </main>
  );
}
