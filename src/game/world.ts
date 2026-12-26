/** An invented world: two continents, a peninsula and some islands. One unit is one pixel of the drawing. */
export interface Point { x: number; y: number }
type Blob = [x: number, y: number, rx: number, ry: number]

export const CITY_NAMES = {
  brindle: 'Head office',
  velmora: 'Velmora',
  marrow: 'Marrow',
  cinder: 'Cinder Bay',
  lumen: 'Port Lumen',
} as const
export type CityId = keyof typeof CITY_NAMES
export const CITY_IDS = Object.keys(CITY_NAMES) as CityId[]

export type Way = 'car' | 'plane' | 'ship'

export interface Layout {
  width: number
  height: number
  cities: Record<CityId, Point>
  /** Rounded pieces of land that melt into each other. Some go past the edge: the world does not end there. */
  land: Blob[]
  lakes: Blob[]
  /** Bends of the roads and sea lanes, from the first city to the second. */
  roads: [CityId, CityId, Point[]][]
  lanes: [CityId, CityId, Point[]][]
  docks: Partial<Record<CityId, Point>>
  /** A fishing boat that never leaves this spot. */
  boat: Point
  /** The small island with my initials, written in stones. */
  signed: Point
}

const points = (...pairs: [number, number][]): Point[] => pairs.map(([x, y]) => ({ x, y }))

export const WIDE: Layout = {
  width: 236, height: 186,
  cities: { velmora: { x: 48, y: 50 }, brindle: { x: 94, y: 104 }, marrow: { x: 52, y: 158 }, cinder: { x: 192, y: 54 }, lumen: { x: 184, y: 156 } },
  land: [
    [-6, 36, 66, 44], [44, 44, 52, 28], [14, 84, 58, 34], [76, 96, 60, 30], [4, 128, 40, 30], [40, 156, 50, 22], [122, 122, 24, 9], [104, 72, 14, 12],
    [206, 46, 58, 30], [262, 60, 56, 56], [240, 100, 22, 34], [230, 126, 10, 14], [150, 18, 22, 11],
    [184, 154, 45, 22], [206, 168, 22, 12], [126, 170, 9, 5], [140, 150, 6, 4], [232, 174, 9, 5], [116, 34, 7, 4],
  ],
  lakes: [[34, 86, 12, 6]],
  roads: [
    ['velmora', 'brindle', points([20, 51], [9, 60], [8, 78], [22, 100], [44, 107], [66, 105])],
    ['brindle', 'marrow', points([66, 105], [44, 107], [24, 114], [10, 128], [8, 146], [24, 159])],
  ],
  lanes: [
    ['marrow', 'lumen', points([98, 164], [112, 158], [124, 158], [134, 162])],
    ['cinder', 'lumen', points([140, 64], [145, 84], [152, 104], [152, 124], [140, 142], [130, 152], [134, 162])],
  ],
  docks: { marrow: { x: 98, y: 164 }, cinder: { x: 140, y: 64 }, lumen: { x: 134, y: 162 } },
  boat: { x: 196, y: 112 },
  signed: { x: 126, y: 170 },
}

export const TALL: Layout = {
  width: 172, height: 214,
  cities: { velmora: { x: 44, y: 50 }, brindle: { x: 58, y: 118 }, marrow: { x: 42, y: 184 }, cinder: { x: 132, y: 58 }, lumen: { x: 130, y: 176 } },
  land: [
    [0, 30, 50, 44], [40, 46, 48, 28], [4, 90, 44, 34], [50, 112, 50, 30], [0, 146, 30, 30], [34, 182, 48, 22],
    [148, 50, 50, 30], [178, 80, 30, 50], [158, 112, 14, 18],
    [130, 174, 42, 22], [130, 106, 7, 4], [94, 208, 7, 4],
  ],
  lakes: [],
  roads: [
    ['velmora', 'brindle', points([16, 51], [6, 60], [6, 84], [10, 106], [30, 119])],
    ['brindle', 'marrow', points([30, 119], [12, 126], [6, 144], [5, 168], [14, 185])],
  ],
  lanes: [
    ['marrow', 'lumen', points([84, 192], [87, 199], [90, 192], [87, 184])],
    ['cinder', 'lumen', points([87, 66], [94, 82], [110, 100], [114, 122], [106, 142], [90, 158], [87, 184])],
  ],
  docks: { marrow: { x: 84, y: 192 }, cinder: { x: 87, y: 66 }, lumen: { x: 87, y: 184 } },
  boat: { x: 132, y: 134 },
  signed: { x: 130, y: 106 },
}

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

// --- Getting around ---------------------------------------------------------

const MAINLAND: CityId[] = ['brindle', 'velmora', 'marrow']
const PORTS: CityId[] = ['marrow', 'cinder', 'lumen']

/** Roads join cities on the same continent, ships join the ports, and planes do the rest. */
export function wayBetween(from: CityId, to: CityId): Way {
  if (MAINLAND.includes(from) && MAINLAND.includes(to)) return 'car'
  return PORTS.includes(from) && PORTS.includes(to) ? 'ship' : 'plane'
}

/** Every city has a small runway in front of its street. */
const runway = ({ x, y }: Point): Point => ({ x, y: y + 11 })

/** A soft curve through all the bends. */
export function smooth(bends: Point[]): Point[] {
  const curve: Point[] = []
  for (let i = 0; i < bends.length - 1; i++) {
    const [a, b, c, d] = [bends[i - 1] ?? bends[i]!, bends[i]!, bends[i + 1]!, bends[i + 2] ?? bends[i + 1]!]
    const at = (t: number, p: number, q: number, r: number, s: number) =>
      0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t ** 3)
    for (let t = 0; t < 1; t += 0.05) curve.push({ x: at(t, a.x, b.x, c.x, d.x), y: at(t, a.y, b.y, c.y, d.y) })
  }
  return [...curve, bends.at(-1)!]
}

function flightPath(from: Point, to: Point): Point[] {
  return Array.from({ length: 61 }, (_, i) => {
    const t = i / 60
    const lift = Math.sin(Math.PI * t) * (8 + distance(from, to) * 0.14)
    return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t - lift }
  })
}

function connection(list: Layout['roads'], from: CityId, to: CityId): Point[] | undefined {
  for (const [a, b, bends] of list) {
    if (a === from && b === to) return smooth(bends)
    if (a === to && b === from) return smooth(bends).reverse()
  }
}

/** Two roads or lanes that meet: cut the part driven twice. */
function join(first: Point[], second: Point[]): Point[] {
  let best = { i: first.length - 1, j: 0 }
  search: for (let i = 0; i < first.length; i++) for (let j = second.length - 1; j >= 0; j--) {
    if (distance(first[i]!, second[j]!) < 1.6) {
      best = { i, j }
      break search
    }
  }
  return [...first.slice(0, best.i + 1), ...second.slice(best.j)]
}

export interface Path { points: Point[]; reached: number[]; length: number }
const paths = new Map<Layout, Map<string, Path>>([[WIDE, new Map()], [TALL, new Map()]])

/** The line somebody follows between two cities. */
export function pathOf(layout: Layout, from: CityId, to: CityId): Path {
  const known = paths.get(layout)!
  const key = `${from}-${to}`
  if (known.has(key)) return known.get(key)!
  const way = wayBetween(from, to)
  let line: Point[]
  if (way === 'plane') line = flightPath(runway(layout.cities[from]), runway(layout.cities[to]))
  else {
    const list = way === 'car' ? layout.roads : layout.lanes
    const middle: CityId = way === 'car' ? 'brindle' : 'lumen'
    line = connection(list, from, to) ?? join(connection(list, from, middle)!, connection(list, middle, to)!)
  }
  const reached = [0]
  for (let i = 1; i < line.length; i++) reached.push(reached[i - 1]! + distance(line[i - 1]!, line[i]!))
  const path = { points: line, reached, length: reached.at(-1)! }
  known.set(key, path)
  return path
}

/** Where you are after a part of the way, from 0 to 1. */
export function pointOn({ points: line, reached, length }: Path, part: number): Point {
  const target = Math.min(1, Math.max(0, part)) * length
  let i = 1
  while (i < line.length - 1 && reached[i]! < target) i++
  const [a, b] = [line[i - 1]!, line[i]!]
  const t = (target - reached[i - 1]!) / (reached[i]! - reached[i - 1]! || 1)
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
}

// --- Land -------------------------------------------------------------------

export function hash(x: number, y: number) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return n - Math.floor(n)
}

export function noise(x: number, y: number) {
  const i = Math.floor(x)
  const j = Math.floor(y)
  const u = (x - i) ** 2 * (3 - 2 * (x - i))
  const v = (y - j) ** 2 * (3 - 2 * (y - j))
  const top = hash(i, j) * (1 - u) + hash(i + 1, j) * u
  const bottom = hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u
  return top * (1 - v) + bottom * v
}

export function landOf({ cities, land, lakes }: Layout) {
  const blobs: Blob[] = [...land, ...CITY_IDS.map((id): Blob => [cities[id].x, cities[id].y, 38, 20])]
  const height = ([cx, cy, rx, ry]: Blob, x: number, y: number) => 1 - Math.hypot((x - cx) / rx, (y - cy) / ry)
  return (x: number, y: number) => {
    const rough = (noise(x / 9, y / 9) - 0.5) * 0.24
    if (lakes.some(lake => height(lake, x, y) + rough > 0.05)) return false
    // A soft maximum rounds off the corners where two pieces meet.
    let sum = 0
    for (const blob of blobs) sum += Math.exp(9 * height(blob, x, y))
    return Math.log(sum) / 9 + rough > 0.06
  }
}
