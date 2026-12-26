import { expect, it } from 'vitest'
import { act, actionsFor, advance, createDay, DAY_SECONDS, greet, resultOf } from '../src/game/day'

function start() {
  const day = createDay()
  day.phase = 'running'
  greet(day)
  return day
}

it('waits for the roll call before starting the clock', () => {
  const day = createDay()
  day.phase = 'running'
  advance(day, 5)
  expect(day.time).toBe(0)
  greet(day)
  advance(day, 1)
  expect(day.time).toBe(1)
})

it('expires a call exactly once at its deadline', () => {
  const day = start()
  const random = () => 0.3
  advance(day, day.nextAt, random)
  const call = day.open[0]!
  const hearts = day.hearts
  const events = advance(day, call.patience, random)
  expect(events.some(event => event.kind === 'missed')).toBe(true)
  expect(day.hearts).toBe(hearts - 1)
  expect(act(day, call.id, 0, random)).toBeUndefined()
  expect(day.hearts).toBe(hearts - 1)
})

it('ends an unattended day with no hearts and grade F', () => {
  const day = start()
  for (let i = 0; i < DAY_SECONDS; i++) advance(day, 1, () => 0.4)
  expect(day.phase).toBe('over')
  expect(day.hearts).toBe(0)
  expect(resultOf(day).grade).toBe('F')
})

it.each([3, 17, 81])('finishes a day with prompt answers, seed %i', seed => {
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const day = start()
  const hearts = day.hearts
  for (let i = 0; i < DAY_SECONDS * 4; i++) {
    advance(day, 0.25, random)
    for (const call of [...day.open]) {
      if (day.phase !== 'running') break
      const choice = actionsFor(day, call).findIndex(action => !action.oops && !action.done)
      expect(act(day, call.id, choice, random)).toBeGreaterThan(0)
      expect(act(day, call.id, choice, random)).toBeUndefined()
    }
  }
  expect(day.phase).toBe('done')
  expect(day.hearts).toBe(hearts)
  expect(day.helped).toBeGreaterThan(0)
  expect(resultOf(day).total).toBe(day.points + 100 * day.taught + 200 * hearts)
})
