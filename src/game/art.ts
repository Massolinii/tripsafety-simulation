import { stamp } from 'pixel-objects/vue'

const done = new Map<string, HTMLCanvasElement>()

/** An object of the set as a picture for the map. Every step is painted once. */
export function art(object: string, frame = 0) {
  const key = `${object}${frame}`
  if (!done.has(key)) done.set(key, stamp(object, frame))
  return done.get(key)!
}
