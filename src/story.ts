/** The face of the boss. Without one he is calm. */
export type Mood = 'happy' | 'worried' | undefined

/** The boss tells the story of the day. The first line of each beat shows a tool,
 * the next ones are for whoever has seen it already. `{words}` are filled in. */
export type Beat = 'hello' | 'checked' | 'trip' | 'alert' | 'help' | 'go' | 'wait' | 'course' | 'learned' | 'safe' | 'helped' | 'late' | 'lunch' | 'evening'

const LINES: Record<Beat, string[]> = {
  hello: ["I'm the boss. First things first: is everybody OK out there?", 'You again? Good. New day, same chaos. Is everybody OK?'],
  checked: ['All seven on the map! Tom is at sea, Sofia is in the air: follow the dots.', 'All seven on the map. Time for a coffee.'],
  trip: ['A trip request! Tap the bubble: nobody leaves before you say yes.', 'Another trip. Is it calm over there?'],
  alert: ['An alert! Everybody inside the circle needs you.', 'New alert. See who is inside the circle.'],
  help: ['Somebody pressed the help button. Quick!', 'The help button again. Popular today.'],
  go: ['{name} leaves by {way}. The map follows every trip!', 'Have fun, {name}! Bring me a magnet.'],
  wait: ['{name} will leave when it is calm. Smart move.', '{name} can wait. The sea is not going anywhere.'],
  course: ['{name} is on a course. Real ones take more than 3 seconds.', 'Back to school, {name}!'],
  learned: ['{name} passed: {skill}! Ready for that trip now.', '{skill}? {name} is a pro now.'],
  safe: ['Everybody got the message. One alert, zero drama.', 'All safe. Can you work here forever?'],
  helped: ['{name} is fine again. Help is one button away.', '{name} says thanks. I say well done.'],
  late: ['Too late for {name}! Faster next time, please.'],
  lunch: ['Lunch break! Just kidding. Trouble never eats.'],
  evening: ['Almost 18:00. You can do it!'],
}

export const MOODS: Partial<Record<Beat, Mood>> = { checked: 'happy', go: 'happy', learned: 'happy', safe: 'happy', helped: 'happy', late: 'worried' }

/** The next line of a beat, or nothing when all have been said. The first greeting always changes, then stays. */
export function lineFor(beat: Beat, told: number, words: Record<string, string> = {}) {
  const lines = LINES[beat]
  const line = lines[beat === 'hello' || beat === 'checked' ? Math.min(told, lines.length - 1) : told]
  return line?.replace(/\{(\w+)\}/g, (_, word: string) => words[word] ?? '')
}
