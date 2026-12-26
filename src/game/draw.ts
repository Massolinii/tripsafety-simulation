import { art } from './art'
import { JOURNEY_SECONDS, LEARN_SECONDS, SKILL_ICONS, type Day, type Hazard, type PersonId } from './day'
import { CITY_IDS, distance, hash, landOf, noise, pathOf, pointOn, smooth, type CityId, type Layout, type Point } from './world'

type Ctx = CanvasRenderingContext2D
/** The part of the endless sea that fits the window, and where the layout starts in it. */
export interface View { layout: Layout; width: number; height: number; left: number; top: number }

const rect = (ctx: Ctx, color: string, x: number, y: number, w = 1, h = 1) => {
  ctx.fillStyle = color
  ctx.fillRect(Math.round(x), Math.round(y), w, h)
}

function layer(width: number, height: number, paint: (ctx: Ctx) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  paint(canvas.getContext('2d')!)
  return canvas
}

// --- Buildings and plants ---------------------------------------------------

/** Puts an object on the ground: its middle at `x`, its feet at `base`. */
const stand = (ctx: Ctx, object: string, x: number, base: number, frame = 0) => {
  const image = art(object, frame)
  ctx.drawImage(image, Math.round(x - image.width / 2), Math.round(base - image.height + 1))
}
const place = (model: string, roof: string) => `<px-place model="${model}" color="${roof}"></px-place>`
const OFFICE = place('office', '#84e7bf')

type Plant = 'mountain' | 'pine' | 'tree' | 'palm' | 'cactus' | 'bush' | 'rock' | 'streetlamp'
const outdoor = (model: Plant) => `<px-outdoor model="${model}"></px-outdoor>`

/** What stands in every city, from the back to the front. */
const BUILDINGS: Record<CityId, [object: string, dx: number][]> = {
  brindle: [[place('house', '#ff8d7f'), -19]],
  velmora: [[place('house', '#ffcf57'), -19], [place('clock', '#ff8d7f'), -2], [place('house', '#b08cf0'), 16]],
  marrow: [[place('market', '#84e7bf'), 0]],
  cinder: [[place('volcano', '#ff8d7f'), 11], [place('house', '#ff8d7f'), -19], [place('house', '#84e7bf'), 1]],
  lumen: [[place('house', '#7f92e8'), -20], [place('hotel', '#ff8d7f'), 1], [place('lighthouse', '#ff8d7f'), 21]],
}
const DECOR: Record<CityId, [Plant, dx: number, dy: number][]> = {
  brindle: [['tree', -36, 0], ['tree', 37, -1], ['streetlamp', 30, 2], ['bush', -25, 14], ['bush', 25, 13]],
  velmora: [['pine', -35, -3], ['pine', 33, -5], ['streetlamp', -30, 2], ['pine', 40, 0], ['bush', -25, 13], ['rock', 26, 13]],
  marrow: [['palm', -26, -3], ['palm', 27, -4], ['palm', 36, 1], ['rock', -25, 13], ['cactus', 25, 15]],
  cinder: [['pine', -36, 0], ['rock', 39, 1], ['rock', -25, 13], ['rock', 26, 14]],
  lumen: [['palm', -36, 0], ['palm', 36, 1], ['bush', -25, 13], ['rock', 25, 13]],
}

// --- Ground -----------------------------------------------------------------

/** Every island has its own ground: two shades, a shore, and things that grow on it. */
const GROUND: Record<CityId, { soil: [string, string]; light: string; shore: string; specks: string[] }> = {
  brindle: { soil: ['#3f9385', '#3a8b7e'], light: '#63b89c', shore: '#e6c79c', specks: ['#ffcf57', '#63b89c', '#63b89c'] },
  velmora: { soil: ['#4b9b72', '#46936c'], light: '#74c08a', shore: '#e6c79c', specks: ['#ff8d7f', '#ffffff', '#74c08a'] },
  marrow: { soil: ['#d1a287', '#ca9a80'], light: '#e8c4a0', shore: '#f3dcb0', specks: ['#e8c4a0', '#b07f72'] },
  cinder: { soil: ['#73639f', '#6b5b97'], light: '#8f7fbc', shore: '#a897cc', specks: ['#54467e', '#ff8d7f', '#8f7fbc'] },
  lumen: { soil: ['#4a9f98', '#45968f'], light: '#70c0ae', shore: '#f3dcb0', specks: ['#b4cdfb', '#ffffff', '#70c0ae'] },
}

function drawStreet(ctx: Ctx, { x, y }: Point) {
  // Rounded street, kerb, and a lane down to the runway.
  const road = (color: string, grow: number) => {
    rect(ctx, color, x - 27 - grow, y - 2 - grow, 54 + grow * 2, 6 + grow * 2)
    rect(ctx, color, x - 28 - grow, y - 1 - grow, 56 + grow * 2, 4 + grow * 2)
    rect(ctx, color, x - 2 - grow, y + 3, 4 + grow * 2, 8)
  }
  road('#6f78bd', 1)
  road('#c9d0f5', 0)
  for (let i = -24; i <= 24; i += 6) rect(ctx, '#a5afe6', x + i, y + 1, 3, 1)
  rect(ctx, '#6f78bd', x - 17, y + 8, 34, 7)
  rect(ctx, '#3b4585', x - 16, y + 9, 32, 5)
  for (let i = -12; i <= 10; i += 6) rect(ctx, '#ffffff', x + i, y + 11, 3, 1)
  for (const side of [-15, 14]) for (const j of [9, 13]) rect(ctx, '#ffcf57', x + side, y + j)
}

/** Regions meet along a wavy line, never a straight one. */
function regionAt({ cities }: Layout, x: number, y: number): CityId {
  const bend = (noise(x / 14 + 40, y / 14) - 0.5) * 34 + (hash(x, y) - 0.5) * 5
  return CITY_IDS.reduce((best, id, i) => {
    const far = (city: CityId, k: number) => distance({ x, y }, cities[city]) + (k % 2 ? bend : -bend) / 2
    return far(id, i) < far(best, CITY_IDS.indexOf(best)) ? id : best
  })
}

/** Country roads: kerb first, then the surface, then the middle line. */
function drawRoads(ctx: Ctx, layout: Layout) {
  const lines = layout.roads.map(([, , bends]) => smooth(bends))
  for (const line of lines) for (const { x, y } of line) rect(ctx, '#6f78bd', x - 3, y - 2, 6, 6)
  for (const line of lines) for (const { x, y } of line) rect(ctx, '#c9d0f5', x - 2, y - 1, 4, 4)
  for (const line of lines) line.forEach(({ x, y }, i) => { if (i % 6 < 2) rect(ctx, '#a5afe6', x, y + 1) })
}

function drawPorts(ctx: Ctx, layout: Layout) {
  for (const [, , bends] of layout.lanes) {
    let last = bends[0]!
    for (const point of smooth(bends)) {
      if (distance(point, last) < 7) continue
      last = point
      rect(ctx, '#4f78b8', point.x, point.y + 2, 2, 1)
    }
  }
  for (const [id, { x, y }] of Object.entries(layout.docks)) {
    const side = Math.sign(layout.cities[id as CityId].x - x)
    const left = side > 0 ? x + 4 : x - 22
    rect(ctx, '#5a4160', left, y + 2, 18, 3)
    rect(ctx, '#c08a70', left, y, 18, 3)
    for (let i = 2; i < 18; i += 4) rect(ctx, '#8a5a5a', left + i, y, 1, 3)
    for (const i of [0, 17]) rect(ctx, '#5a4160', left + i, y - 2, 1, 6)
  }
}

const INITIALS = ['M...M.EEE', 'MM.MM.E..', 'M.M.M.EE.', 'M...M.EEE']
function drawInitials(ctx: Ctx, { x, y }: Point) {
  INITIALS.forEach((row, j) => [...row].forEach((stone, i) => { if (stone !== '.') rect(ctx, '#ffffff', x - 4 + i, y - 2 + j) }))
}

type LandAt = (i: number, j: number) => boolean

function drawGround(view: View, at: LandAt, foam: number) {
  return layer(view.width, view.height, ctx => {
    const around = (i: number, j: number, r: number) => at(i + r, j) || at(i - r, j) || at(i, j + r) || at(i, j - r - 4)
      || at(i + r * 0.7 | 0, j + r * 0.7 | 0) || at(i - r * 0.7 | 0, j + r * 0.7 | 0) || at(i + r * 0.7 | 0, j - r * 0.7 - 4 | 0) || at(i - r * 0.7 | 0, j - r * 0.7 - 4 | 0)
    rect(ctx, '#151d47', 0, 0, view.width, view.height)
    for (let j = 0; j < view.height; j++) for (let i = 0; i < view.width; i++) {
      const x = i - view.left
      const y = j - view.top
      if (!at(i, j)) {
        const color = at(i, j - 1) || at(i, j - 2) ? '#a77f86' : at(i, j - 3) || at(i, j - 4) ? '#6a5480'
          : around(i, j, 1) || (around(i, j, 2) && hash(i + foam * 31, j) > 0.55) ? '#9fc4f5'
            : around(i, j, 4) ? '#2f5a99' : around(i, j, 7) ? '#25447f' : around(i, j, 10) ? '#1c2f64' : null
        if (color) rect(ctx, color, i, j)
        continue
      }
      const { soil, light, shore, specks } = GROUND[regionAt(view.layout, x, y)]
      const beach = !at(i, j + 1) || !at(i, j + 2) || !at(i - 2, j) || !at(i + 2, j)
      const top = !at(i, j - 1)
      // Soft patches instead of a chequerboard.
      const patch = hash(Math.floor(x / 5 + hash(y, 2) * 0.6), Math.floor(y / 3)) > 0.5
      const speck = hash(x, y)
      rect(ctx, beach ? shore : top ? light : speck > 0.978 ? specks[Math.floor(hash(y, x) * specks.length)]! : soil[patch ? 0 : 1], i, j)
    }
    ctx.translate(view.left, view.top)
    drawPorts(ctx, view.layout)
    drawRoads(ctx, view.layout)
    drawInitials(ctx, view.layout.signed)
    for (const id of CITY_IDS) drawStreet(ctx, view.layout.cities[id])
  })
}

export interface Scenery { ground: HTMLCanvasElement[]; back: HTMLCanvasElement; front: HTMLCanvasElement; sparkles: Point[] }

const WILD: Record<CityId, Plant[]> = {
  brindle: ['tree', 'tree', 'pine', 'bush'],
  velmora: ['pine', 'pine', 'mountain', 'pine', 'bush'],
  marrow: ['palm', 'cactus', 'cactus', 'rock'],
  cinder: ['mountain', 'mountain', 'pine', 'rock'],
  lumen: ['palm', 'bush', 'palm', 'tree'],
}

/** Woods and mountains, wherever there is room between coasts, roads and cities. */
function findWild(view: View, at: LandAt) {
  const { cities, roads, docks } = view.layout
  const road = roads.flatMap(([, , bends]) => smooth(bends))
  const wild: { plant: Plant; x: number; y: number }[] = []
  for (let j = 6; j < view.height + 10; j += 10) for (let i = 4; i < view.width; i += 13) {
    const x = i - view.left + Math.floor(hash(i, j + 1) * 7)
    const y = j - view.top + Math.floor(hash(j, i + 1) * 6)
    // Plants grow in groups, with open country between them.
    if (noise(x / 20 + 9, y / 20) < 0.42) continue
    const isInside = (half: number) => [[0, 5], [half, 0], [-half, 0], [0, -9]].every(([dx, dy]) => at(x + dx! + view.left, y + dy! + view.top))
    const nearCity = CITY_IDS.some(id => Math.abs(cities[id].x - x) < 40 && y > cities[id].y - 42 && y < cities[id].y + 40)
    const nearRoad = road.some(point => Math.abs(point.x - x) < 11 && y > point.y - 5 && y < point.y + 16)
    const nearDock = Object.values(docks).some(dock => Math.abs(dock.x - x) < 28 && Math.abs(dock.y - y) < 14)
    if (!isInside(8) || nearCity || nearRoad || nearDock) continue
    const kinds = WILD[regionAt(view.layout, x, y)]
    const plant = kinds[Math.floor(hash(x, y) * kinds.length)]!
    // A mountain needs more room, also from the one next to it.
    const fits = plant !== 'mountain' || (isInside(21) && !wild.some(other => other.plant === plant && Math.abs(other.x - x) < 30 && Math.abs(other.y - y) < 14))
    if (fits) wild.push({ plant, x, y })
  }
  return wild.sort((a, b) => a.y - b.y)
}

/** Everything that stands still, painted once for each window size. */
export function drawScenery(view: View): Scenery {
  const { cities } = view.layout
  const isLand = landOf(view.layout)
  const land = Array.from({ length: view.height + 40 }, (_, j) => Array.from({ length: view.width + 40 }, (_, i) => isLand(i - 20 - view.left, j - 20 - view.top)))
  const at: LandAt = (i, j) => land[Math.round(j) + 20]?.[Math.round(i) + 20] ?? false
  const wild = findWild(view, at)
  const plants = (front: boolean) => (ctx: Ctx) => {
    ctx.translate(view.left, view.top)
    if (!front) for (const { plant, x, y } of wild) stand(ctx, outdoor(plant), x, y)
    for (const id of CITY_IDS) {
      const { x, y } = cities[id]
      if (!front) for (const [object, dx] of BUILDINGS[id]) stand(ctx, object, x + dx, y - 3)
      for (const [plant, dx, dy] of DECOR[id]) if (dy > 2 === front) stand(ctx, outdoor(plant), x + dx, y + dy)
    }
  }
  const sparkles: Point[] = []
  for (let j = 0; j < view.height; j += 10) for (let i = 0; i < view.width; i += 17) {
    const x = i + Math.floor(hash(i, j) * 15)
    const y = j + Math.floor(hash(j + 5, i) * 9)
    const nearLand = [-12, 0, 12].some(dx => [-12, 0, 12].some(dy => at(x + dx, y + dy)))
    if (!nearLand) sparkles.push({ x: x - view.left, y: y - view.top })
  }
  return {
    ground: [drawGround(view, at, 0), drawGround(view, at, 1)],
    back: layer(view.width, view.height, plants(false)),
    front: layer(view.width, view.height, plants(true)),
    sparkles,
  }
}

// --- People on the move ------------------------------------------------------

/** People in the same city stand side by side. */
export function placeOf(day: Day, id: PersonId, layout: Layout): Point {
  const person = day.people[id]
  if (person.journey) return pointOn(pathOf(layout, person.journey.from, person.journey.to), 1)
  const here = Object.values(day.people).filter(other => !other.journey && other.city === person.city)
  const slot = here.indexOf(person) - (here.length - 1) / 2
  const { x, y } = layout.cities[person.city]
  return { x: x + slot * 14, y: y + 3 }
}

/** Where people are drawn now: they walk to their place instead of jumping there. */
const walkers = new Map<PersonId, Point>()
export const forgetWalkers = () => walkers.clear()

function drawPerson(ctx: Ctx, day: Day, id: PersonId, layout: Layout, time: number, seconds: number) {
  const target = placeOf(day, id, layout)
  const now = walkers.get(id) ?? { ...target }
  const gap = distance(now, target)
  const reach = seconds ? Math.min(1, (14 * seconds) / Math.max(gap, 0.01)) : 1
  now.x += (target.x - now.x) * reach
  now.y += (target.y - now.y) * reach
  walkers.set(id, now)

  const walking = gap > 0.5
  const worried = Boolean(day.hazards[day.people[id].city])
  const step = walking ? 1 + (Math.floor(time * 7) % 2) : 0
  const breath = !walking && Math.sin(time * 2.4 + id.length * 2 + id.charCodeAt(0)) > 0.4 ? 1 : 0
  const image = art(`<px-person look="${id}" ${worried ? 'mood="worried"' : ''}></px-person>`, step)
  ctx.globalAlpha = 0.3
  rect(ctx, '#10142f', now.x - 5, now.y, 10, 2)
  ctx.globalAlpha = 1
  const { learning } = day.people[id]
  const jump = learning ? Math.round(Math.abs(Math.sin(time * 7)) * 4) : 0
  ctx.drawImage(image, Math.round(now.x - 7), Math.round(now.y - 16) + breath - jump, 14, 18 - breath)
  if (!learning) return
  // The skill above the head, and how much is left to learn.
  const badge = art(`<px-icon name="${SKILL_ICONS[learning.skill]}"></px-icon>`)
  const left = Math.round(now.x - 7)
  ctx.drawImage(badge, Math.round(now.x - badge.width / 2), Math.round(now.y - 36))
  rect(ctx, '#10142f', left - 1, now.y - 24, 16, 4)
  rect(ctx, '#84e7bf', left, now.y - 23, Math.round(14 * Math.min(1, learning.time / LEARN_SECONDS)), 2)
}

const progressOf = (day: Day, id: PersonId, layout: Layout) => {
  const { from, to, way, time } = day.people[id].journey!
  return { path: pathOf(layout, from, to), way, done: Math.min(1, time / JOURNEY_SECONDS[way]) }
}

/** Evenly spaced dots show the way still to go. */
function drawRoute(ctx: Ctx, day: Day, id: PersonId, layout: Layout) {
  const { path, done, way } = progressOf(day, id, layout)
  for (let gone = 6; gone < path.length; gone += 6) {
    const { x, y } = pointOn(path, gone / path.length)
    if (way !== 'plane' && gone / path.length < done) continue
    ctx.globalAlpha = gone / path.length > done ? 1 : 0.3
    rect(ctx, '#10142f', x - 1, y, 3, 2)
    rect(ctx, '#d6fff0', x - 1, y - 1, 2, 2)
  }
  ctx.globalAlpha = 1
}

function drawVehicle(ctx: Ctx, day: Day, id: PersonId, layout: Layout, time: number) {
  const { path, way, done } = progressOf(day, id, layout)
  const { x, y } = pointOn(path, done)
  const ahead = pointOn(path, done + 0.03)
  const back = pointOn(path, done - 0.03)
  const image = art(`<px-ride model="${way}"></px-ride>`)
  const height = way === 'plane' ? Math.min(1, done * 6, (1 - done) * 6) : 0
  if (way === 'plane') {
    ctx.globalAlpha = 0.35
    rect(ctx, '#0a0d22', x - 6, y + 2 + height * 7, 12, 2)
  }
  // Clouds behind a plane, waves behind a ship, dust behind a car.
  const trail = way === 'car' ? '#e8dcc8' : '#ffffff'
  for (let i = 1; i < 6 && done > 0.05; i++) {
    const puff = pointOn(path, done - i * (way === 'plane' ? 0.022 : 0.03))
    ctx.globalAlpha = (way === 'plane' ? 0.6 : 0.5) - i * 0.09
    rect(ctx, trail, puff.x - 1, puff.y + (way === 'plane' ? -2 : 1 + (i % 2)), way === 'ship' ? 4 : 2, way === 'plane' ? 2 : 1)
  }
  ctx.globalAlpha = 1
  const bob = way === 'ship' ? Math.round(Math.sin(time * 3)) : 0
  ctx.save()
  ctx.translate(Math.round(x), Math.round(y) + bob + (way === 'plane' ? -9 : way === 'ship' ? -10 : -8))
  // They are all drawn going to the right.
  if (ahead.x < back.x) ctx.scale(-1, 1)
  ctx.drawImage(image, -Math.round(image.width / 2), 0)
  ctx.restore()
}

// --- Trouble and weather ----------------------------------------------------

const ZONE = { rx: 43, ry: 31 }
const ZONE_COLORS: Record<Hazard, string> = { storm: '#ff8d7f', strike: '#ffcf57', blackout: '#b4cdfb', protest: '#ff8d7f' }

function drawZone(ctx: Ctx, kind: Hazard, { x, y }: Point, time: number) {
  const dots = 124
  for (let i = 0; i < dots; i++) {
    if (Math.floor((i + time * 4) / 4) % 2) continue
    const angle = (i / dots) * Math.PI * 2
    rect(ctx, '#10142f', x + Math.cos(angle) * ZONE.rx - 1, y - 6 + Math.sin(angle) * ZONE.ry, 3, 3)
    rect(ctx, ZONE_COLORS[kind], x + Math.cos(angle) * ZONE.rx - 1, y - 7 + Math.sin(angle) * ZONE.ry, 2, 2)
  }
}

function drawDark(ctx: Ctx, { x, y }: Point) {
  ctx.globalAlpha = 0.62
  for (let j = -ZONE.ry; j <= ZONE.ry; j++) {
    const half = Math.round(ZONE.rx * Math.sqrt(1 - (j / ZONE.ry) ** 2))
    rect(ctx, '#080b20', x - half, y - 6 + j, half * 2, 1)
  }
  ctx.globalAlpha = 1
}

const weather = (model: 'cloud' | 'storm', color: string) => `<px-weather model="${model}" color="${color}"></px-weather>`
const FAIR = weather('cloud', '#dfe8ff'), DARK = weather('cloud', '#7d89d6'), DARKER = weather('cloud', '#6a76c4'), BOLT = weather('storm', '#7d89d6')

function drawStorm(ctx: Ctx, { x, y }: Point, time: number) {
  const top = y - 62 + Math.round(Math.sin(time))
  for (let i = 0; i < 44; i++) {
    const fall = (hash(i, 3) * 44 + time * 60) % 44
    ctx.globalAlpha = 0.75
    rect(ctx, '#c7d9ff', x - 22 + hash(i, 7) * 48 - fall / 6, top + 22 + fall, 1, 3)
  }
  ctx.globalAlpha = 1
  // Three clouds make a storm. One has a small bolt every four seconds: never a flash of the whole screen.
  for (const [object, dx, dy] of [[DARKER, 0, 1], [time % 4 < 0.35 ? BOLT : DARK, -13, 8], [DARK, 13, 6]] as const) {
    const image = art(object)
    ctx.drawImage(image, Math.round(x + dx - image.width / 2), Math.round(top + dy))
  }
}

function drawStrike(ctx: Ctx, { x, y }: Point) {
  const left = x - 44
  for (let i = 0; i < 28; i++) rect(ctx, i % 3 ? '#8d98d8' : '#5a4160', left + i, y + 6)
  ctx.drawImage(art('<px-ride model="train"></px-ride>'), left, y - 5)
  for (let i = 0; i < 9; i++) rect(ctx, i % 4 < 2 ? '#ffcf57' : '#10142f', left + 26 + i, y + 1, 1, 2)
  rect(ctx, '#10142f', left + 27, y + 3, 1, 3)
  rect(ctx, '#10142f', left + 33, y + 3, 1, 3)
}

/** Bonfires on the street, with smoke. */
function drawFires(ctx: Ctx, { x, y }: Point, time: number) {
  for (const [i, dx] of [-24, 24].entries()) {
    for (let j = 0; j < 4; j++) {
      const rise = (time * 7 + j * 6 + i * 3) % 24
      ctx.globalAlpha = 0.55 * (1 - rise / 24)
      rect(ctx, '#3a3350', x + dx - 1 + Math.sin(rise / 4 + i) * 2, y - 8 - rise, 3 + Math.floor(rise / 8), 2)
    }
    ctx.globalAlpha = 1
    stand(ctx, '<px-outdoor model="campfire"></px-outdoor>', x + dx, y + 5, Math.floor(time * 5 + i) % 2)
  }
}

/** Small things that make the world feel alive. */
function drawLife(ctx: Ctx, view: View, day: Day, time: number) {
  const { brindle, cinder, lumen } = view.layout.cities
  const wave = Math.floor(time * 3) % 2
  stand(ctx, OFFICE, brindle.x + 9, brindle.y - 3, wave)
  for (let i = 0; i < 4; i++) {
    const rise = (time * 3 + i * 5) % 20
    ctx.globalAlpha = 0.6 * (1 - rise / 20)
    rect(ctx, '#cdbfe8', cinder.x + 10 + Math.sin(rise / 3) * 2, cinder.y - 38 - rise, 3 + Math.floor(rise / 9), 2)
  }
  if (!day.hazards.lumen) {
    const turn = Math.sin(time * 0.7)
    for (let i = 0; i < 30; i++) {
      ctx.globalAlpha = 0.24 * (1 - i / 30)
      rect(ctx, '#ffcf57', turn > 0 ? lumen.x + 25 + i : lumen.x + 16 - i, lumen.y - 31 - i / 6, 1, 3 + i / 3 | 0)
    }
  }
  ctx.globalAlpha = 1
}

export function drawFrame(ctx: Ctx, scenery: Scenery, view: View, day: Day, time: number, seconds: number) {
  const { layout } = view
  const inWorld = (paint: () => void) => {
    ctx.save()
    ctx.translate(view.left, view.top)
    paint()
    ctx.restore()
  }
  const hazards = Object.entries(day.hazards) as [CityId, { kind: Hazard }][]
  const people = Object.values(day.people)
  const travelling = people.filter(person => person.journey)

  ctx.drawImage(scenery.ground[Math.floor(time * 1.2) % 2]!, 0, 0)
  inWorld(() => {
    for (const { x, y } of scenery.sparkles) if (Math.sin(time * 1.3 + hash(x, y) * 40) > 0.3) rect(ctx, '#33508f', x, y, 3, 1)
    const { boat } = layout
    ctx.drawImage(art('<px-icon name="boat"></px-icon>'), Math.round(boat.x + Math.sin(time * 0.4) * 5), Math.round(boat.y + Math.sin(time * 2) * 0.7))
    for (const [city, { kind }] of hazards) drawZone(ctx, kind, layout.cities[city], time)
    for (const person of travelling) drawRoute(ctx, day, person.id, layout)
  })
  ctx.drawImage(scenery.back, 0, 0)
  inWorld(() => {
    drawLife(ctx, view, day, time)
    for (const [city, { kind }] of hazards) {
      if (kind === 'strike') drawStrike(ctx, layout.cities[city])
      if (kind === 'protest') drawFires(ctx, layout.cities[city], time)
      if (kind === 'blackout') drawDark(ctx, layout.cities[city])
    }
    for (const person of travelling) if (person.journey!.way !== 'plane') drawVehicle(ctx, day, person.id, layout, time)
    for (const person of people) {
      if (person.journey) walkers.set(person.id, placeOf(day, person.id, layout))
      else if (!person.indoors) drawPerson(ctx, day, person.id, layout, time, seconds)
    }
  })
  ctx.drawImage(scenery.front, 0, 0)
  inWorld(() => {
    for (const [city, { kind }] of hazards) if (kind === 'storm') drawStorm(ctx, layout.cities[city], time)
    for (const person of travelling) if (person.journey!.way === 'plane') drawVehicle(ctx, day, person.id, layout, time)
    ctx.globalAlpha = 0.85
    for (const i of [0, 1]) {
      const span = view.width + 60
      ctx.drawImage(art(FAIR), Math.round(((time * (2.2 + i) + i * 120 + 40) % span) - view.left - 40), i ? 9 : 1)
    }
    ctx.globalAlpha = 1
  })
}
