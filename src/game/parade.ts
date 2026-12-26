import { art } from './art'
import type { PersonId } from './day'

/** The scene of the title screen: the team walks in with the luggage, and the boss waits with a coffee. */
export const PARADE = { width: 158, height: 38 }
const TEAM: PersonId[] = ['elena', 'lucas', 'hana', 'tom', 'omar', 'sofia', 'mira']
const BAGS = ['#ffcf57', '#ff8d7f', '#84e7bf', '#ffcf57', '#84e7bf', '#ff8d7f', '#ffcf57']
const FLOOR = PARADE.height - 4
const SPEED = 46
const BOSS_X = 146

type Ctx = CanvasRenderingContext2D
const rect = (ctx: Ctx, color: string, x: number, y: number, w = 1, h = 1) => {
  ctx.fillStyle = color
  ctx.fillRect(Math.round(x), Math.round(y), w, h)
}
/** Whoever stands at the front walks in first, a little ahead of the others. */
const placeOf = (i: number) => 14 + i * 19
const startOf = (i: number) => -14 - (TEAM.length - 1 - i) * 25
const arrivalOf = (i: number) => (placeOf(i) - startOf(i)) / SPEED
const ALL_HERE = arrivalOf(0) + 0.5

/** Once everybody is here, one at a time does something. */
const TURN = 1.5
const ORDER = [5, 1, 3, 6, 0, 4, 2]
function gestureOf(i: number, time: number) {
  const turn = Math.floor((time - ALL_HERE) / TURN)
  if (turn < 0 || ORDER[turn % ORDER.length] !== i) return
  return { kind: turn % 2 ? 'hop' as const : 'wave' as const, at: (time - ALL_HERE) % TURN }
}

const isWalking = (i: number, time: number) => time < arrivalOf(i)
const xOf = (i: number, time: number) => Math.round(isWalking(i, time) ? startOf(i) + time * SPEED : placeOf(i))

function drawMember(ctx: Ctx, i: number, time: number) {
  const id = TEAM[i]!
  const walking = isWalking(i, time)
  const x = xOf(i, time)
  const step = walking ? 1 + (Math.floor(time * 7 + i) % 2) : 0
  const gesture = walking ? undefined : gestureOf(i, time)
  const blink = !walking && !gesture && (time + i * 0.83) % 3.4 < 0.13
  // Knees bend a little before and after a hop.
  const jump = gesture?.kind === 'hop' && gesture.at > 0.15 && gesture.at < 0.65 ? Math.round(Math.sin(((gesture.at - 0.15) / 0.5) * Math.PI) * 6) : 0
  const bent = gesture?.kind === 'hop' && !jump && gesture.at < 0.8
  const breath = bent ? 2 : !walking && !jump && Math.sin(time * 2.2 + i * 1.7) > 0.5 ? 1 : 0
  const bob = walking && step === 1 ? 1 : 0

  ctx.globalAlpha = 0.35
  rect(ctx, '#10142f', x - 5 + (jump > 2 ? 1 : 0), FLOOR, jump > 2 ? 8 : 10, 1)
  ctx.globalAlpha = 1
  const top = FLOOR - 17 - jump - bob + breath
  const waving = gesture?.kind === 'wave' && gesture.at < 1.15
  const mood = gesture ? 'happy' : blink ? 'asleep' : ''
  const image = art(`<px-person look="${id}" mood="${mood}" pose="${waving ? 'wave' : jump ? 'jump' : ''}" bag="${BAGS[i]}"></px-person>`, waving ? Math.floor(gesture.at * 6) % 2 : step)
  // The luggage is on the left: six pixels before the body.
  ctx.drawImage(image, x - 13, top, image.width, 18 - breath)
}

function drawBoss(ctx: Ctx, time: number) {
  // Every few seconds he closes his eyes over the smell of coffee.
  const cycle = time % 5.2
  const mood = (cycle > 3.4 && cycle < 4.7) || (time + 1.1) % 3.1 < 0.13 ? 'asleep' : ''
  const breath = Math.sin(time * 1.8) > 0.5 ? 1 : 0
  const image = art(`<px-person look="boss" mood="${mood}" hold="coffee"></px-person>`)
  const top = FLOOR - 17
  ctx.globalAlpha = 0.35
  rect(ctx, '#10142f', BOSS_X - 5, FLOOR, 10, 1)
  ctx.globalAlpha = 1
  ctx.drawImage(image, BOSS_X - 7, top + breath, image.width, 18 - breath)
  for (let i = 0; i < 2; i++) {
    const rise = (time * 3 + i * 3) % 6
    ctx.globalAlpha = 0.8 * (1 - rise / 6)
    rect(ctx, '#ffffff', BOSS_X + 8 + i + (Math.floor(rise) % 2), top + 6 - rise, 1, 2)
  }
  ctx.globalAlpha = 1
}

/** Far away, so without the dark line around it. */
const CLOUD = '<px-weather model="cloud" color="#7382cf" style="--px-line: #6977c6"></px-weather>'

/** A quiet airport: buildings far away, clouds, and a plane now and then. */
function drawAirport(ctx: Ctx, time: number) {
  const { width, height } = PARADE
  rect(ctx, '#5a68b8', 0, 0, width, height)
  for (const [x, y, speed] of [[50, 1, 1.6], [142, -4, 2.3]] as const) ctx.drawImage(art(CLOUD), Math.round(((x + time * speed) % (width + 40)) - 36), y)
  for (const [x, w, h] of [[0, 22, 9], [22, 8, 14], [30, 26, 7], [66, 34, 8], [104, 5, 18], [101, 11, 4], [118, 40, 9]] as const) rect(ctx, '#4e5ba8', x, FLOOR - h, w, h)
  rect(ctx, '#4e5ba8', 101, FLOOR - 21, 11, 5)
  for (let x = 3; x < 156; x += 6) if (x < 20 || (x > 68 && x < 98) || x > 120) rect(ctx, '#8f9ddb', x, FLOOR - 5, 2, 2)
  const flight = (time % 11) * 26 - 30
  if (flight < width + 20) {
    for (let i = 1; i < 7; i++) {
      ctx.globalAlpha = 0.5 - i * 0.07
      rect(ctx, '#ffffff', flight - 5 - i * 5, 7 - Math.round((flight - i * 5) / 60), 3, 1)
    }
    ctx.globalAlpha = 1
    ctx.drawImage(art('<px-ride model="plane"></px-ride>'), Math.round(flight), 1 - Math.round(flight / 60))
  }
  rect(ctx, '#34407c', 0, FLOOR, width, height - FLOOR)
  rect(ctx, '#6f80cf', 0, FLOOR, width, 1)
  for (let x = 4; x < width; x += 14) rect(ctx, '#5a68b8', x, FLOOR + 2, 7, 1)
}

export function drawParade(ctx: Ctx, time: number) {
  drawAirport(ctx, time)
  drawBoss(ctx, time)
  // Whoever does something stands in front of the others.
  const order = TEAM.map((_, i) => i).sort((a, b) => Number(Boolean(gestureOf(a, time))) - Number(Boolean(gestureOf(b, time))))
  for (const i of order) drawMember(ctx, i, time)
}
/** Everybody in place and nobody moving, for whoever prefers less motion. */
export const STILL = ALL_HERE - 0.2
