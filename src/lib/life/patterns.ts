export type Place = "center" | "origin";

export type Pattern = {
  id: string;
  name: string;
  place: Place;
  cells: readonly (readonly [number, number])[];
};

/** Run-length decoding for Life RLE bodies (header lines ignored). */
export function parseRle(src: string): [number, number][] {
  const body = src
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#") && !line.startsWith("x"))
    .join("");
  const cells: [number, number][] = [];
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
    else if (ch === "o") {
      for (let i = 0; i < run; i++) cells.push([x++, y]);
    } else if (ch === "$") {
      y += run;
      x = 0;
    } else if (ch === "!") break;
  }
  return cells;
}

const SPECS: readonly { id: string; name: string; place: Place; rle: string }[] = [
  {
    id: "glider",
    name: "滑翔机",
    place: "center",
    rle: "bo$2bo$3o!",
  },
  {
    id: "gosper",
    name: "高斯帕滑翔机枪",
    place: "origin",
    rle: "24bo$22bobo$12b2o6b2o12b2o$11bo3bo4b2o12b2o$2o8bo5bo3b2o$2o8bo3bob2o4bobo$10bo5bo7bo$11bo3bo$12b2o!",
  },
  {
    id: "lwss",
    name: "轻型飞船",
    place: "center",
    rle: "o2bob$4bo$o3bo$b4o!",
  },
  {
    id: "mwss",
    name: "中型飞船",
    place: "center",
    rle: "2bo3b$o3bob$5bo$o4bo$b5o!",
  },
  {
    id: "hwss",
    name: "重型飞船",
    place: "center",
    rle: "2b2o3b$o4bob$6bo$o5bo$b6o!",
  },
  {
    id: "blinker",
    name: "闪光灯",
    place: "center",
    rle: "3o!",
  },
  {
    id: "toad",
    name: "蟾蜍",
    place: "center",
    rle: "b3o$3o!",
  },
  {
    id: "beacon",
    name: "灯塔",
    place: "center",
    rle: "2o2b$o3b$3bo$2b2o!",
  },
  {
    id: "pulsar",
    name: "脉冲星",
    place: "center",
    rle: "2b3o3b3o2b2$o4bobo4bo$o4bobo4bo$o4bobo4bo$2b3o3b3o2b2$2b3o3b3o2b$o4bobo4bo$o4bobo4bo$o4bobo4bo2$2b3o3b3o!",
  },
  {
    id: "penta",
    name: "十五项全能",
    place: "center",
    rle: "2bo4bo2b$2ob4ob2o$2bo4bo!",
  },
  {
    id: "rpent",
    name: "R-五连体",
    place: "center",
    rle: "b2o$2ob$bo!",
  },
  {
    id: "acorn",
    name: "橡子",
    place: "center",
    rle: "bo5b$3bo3b$2o2b3o!",
  },
  {
    id: "diehard",
    name: "顽强",
    place: "center",
    rle: "6bob$2o6b$bo3b3o!",
  },
];

export const PATTERNS: readonly Pattern[] = SPECS.map((spec) => ({
  id: spec.id,
  name: spec.name,
  place: spec.place,
  cells: parseRle(spec.rle),
}));

export const PATTERN_BY_ID: ReadonlyMap<string, Pattern> = new Map(
  PATTERNS.map((pattern) => [pattern.id, pattern]),
);
