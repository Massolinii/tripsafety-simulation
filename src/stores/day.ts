import { defineStore } from 'pinia'
import type { IconName } from 'pixel-objects/vue'
import { computed, reactive, ref } from 'vue'
import { advance as advanceDay, createDay, act as actOn, DAY_SECONDS, describe, greet, SKILL_ICONS, SKILLS, toolFor, tripAnswer, type PersonId } from '../game/day'
import { lineFor, MOODS, type Beat, type Mood } from '../story'

/** What just happened to somebody, floating over the map for a moment. */
export interface Pop { id: number; person: PersonId; icon: IconName | 'thumbDown'; text: string; age: number }
const POP_SECONDS = 1.5
/** With so few seconds left, everything about a request turns red and shakes. */
const HURRY_SECONDS = 8
/** How long a request looks new. */
const NEW_SECONDS = 2.5
/** The last part of the day is urgent too. */
const EVENING_SECONDS = 15
/** How long a line of the story stays before the next one can take its place. */
const LINE_SECONDS = 2.6
/** At these seconds the boss has something to say: 13:00 and 17:00. */
const HOURS: [Beat, number][] = [['lunch', DAY_SECONDS / 2], ['evening', DAY_SECONDS * 0.9]]

export const useDay = defineStore('day', () => {
  const day = reactive(createDay())
  const paused = ref(false)
  const selectedId = ref<number | null>(null)
  const pops = ref<Pop[]>([])
  /** What the boss says: the story, or the last result. Screen readers get it too. */
  const news = ref('')
  const mood = ref<Mood>()
  /** The last window: what is real behind the game. */
  const real = ref(false)
  let lastPop = 0
  let hold = 0
  let waiting: { text: string; mood: Mood } | null = null
  /** Lines said already, also on the days before. */
  const told: Partial<Record<Beat, number>> = {}

  const running = computed(() => day.phase === 'running')
  /** `left` is how much longer somebody can wait, out of 100. */
  const open = computed(() => !running.value ? [] : day.open.map(item => ({
    ...describe(day, item),
    left: Math.max(0, 2 * Math.ceil(50 * (1 - (day.time - item.since) / item.patience))),
    seconds: Math.max(0, Math.ceil(item.since + item.patience - day.time)),
    hurry: item.since + item.patience - day.time <= HURRY_SECONDS,
    fresh: day.time - item.since < NEW_SECONDS,
  })))
  const selected = computed(() => open.value.find(item => item.id === selectedId.value))
  /** The tool in use now. */
  const tool = computed(() => selected.value && toolFor(selected.value.problem))
  const ticks = computed(() => Math.floor((day.time / DAY_SECONDS) * 120))
  const progress = computed(() => ticks.value / 120)
  /** From 08:00 to 18:00, five minutes at a time. */
  const minutes = computed(() => ticks.value * 5)
  const two = (value: number) => String(value).padStart(2, '0')
  const clock = computed(() => `${two(8 + Math.floor(minutes.value / 60))}:${two(minutes.value % 60)}`)
  const remaining = computed(() => {
    const left = 600 - minutes.value
    return left < 60 ? `${left}m` : `${Math.floor(left / 60)}h ${two(left % 60)}m`
  })
  const evening = computed(() => DAY_SECONDS - day.time <= EVENING_SECONDS)
  /** The day in short, for the bar at the top. */
  const stats = computed(() => ({
    solved: day.helped,
    travelling: Object.values(day.people).filter(({ journey }) => journey).length,
    courses: day.taught,
  }))

  function pop(person: PersonId, icon: Pop['icon'], text: string) {
    pops.value = pops.value.filter(item => item.person !== person)
    pops.value.push({ id: ++lastPop, person, icon, text, age: 0 })
  }
  function show(line: { text: string; mood: Mood }, seconds: number) {
    news.value = line.text
    mood.value = line.mood
    hold = seconds
    waiting = null
  }
  /** The next line of the story. When a beat has nothing new to tell, `plain` does, but never over the story. */
  function tell(beat: Beat, words?: Record<string, string>, plain?: string) {
    const text = lineFor(beat, told[beat] ?? 0, words)
    if (text) {
      told[beat] = (told[beat] ?? 0) + 1
      const line = { text, mood: MOODS[beat] }
      if (hold > 0) waiting = line
      else show(line, LINE_SECONDS)
    } else if (plain && hold <= 0) show({ text: plain, mood: MOODS[beat] }, 0)
  }
  function start() {
    Object.assign(day, createDay(), { phase: 'running' })
    paused.value = false
    selectedId.value = null
    pops.value = []
    real.value = false
    hold = 0
    tell('hello')
  }
  /** Asks everybody if they are OK. Whoever is not on the way says yes. */
  function checkIn() {
    if (!running.value || day.greeted || paused.value) return
    greet(day)
    wave()
    hold = 0
    tell('checked')
  }
  function wave() {
    for (const { id, journey } of Object.values(day.people)) if (!journey) pop(id, 'thumb', '')
  }
  function advance(seconds: number) {
    if (paused.value) return
    if (pops.value.length) {
      for (const item of pops.value) item.age += seconds
      pops.value = pops.value.filter(item => item.age < POP_SECONDS)
    }
    const before = day.time
    const events = advanceDay(day, seconds)
    if (!running.value) return
    if (day.greeted) hold -= seconds
    if (hold <= 0 && waiting) show(waiting, LINE_SECONDS)
    for (const { kind, person, tool: called, skill, points } of events) {
      const { name } = day.people[person]
      if (kind === 'called') tell(called === 'trips' ? 'trip' : called === 'alerts' ? 'alert' : 'help')
      else if (kind === 'missed') {
        pop(person, 'thumbDown', '-1')
        tell('late', { name }, `Too late for ${name}!`)
      } else if (skill) {
        pop(person, SKILL_ICONS[skill], 'New skill!')
        tell('learned', { name, skill: SKILLS[skill] }, `${name} learned ${SKILLS[skill]}!`)
      } else {
        pop(person, 'coin', `+${points}`)
        if (hold <= 0) show({ text: `${name} made it: +${points}`, mood: 'happy' }, 0)
      }
    }
    for (const [beat, at] of HOURS) if (before < at && day.time >= at) tell(beat)
  }
  /** Somebody typed my nickname. */
  function greetAuthor(text: string) {
    if (!running.value || paused.value) return
    wave()
    show({ text, mood: 'happy' }, LINE_SECONDS)
  }
  function select(id: number | null) {
    selectedId.value = id
  }
  function act(index: number) {
    const current = selected.value
    const action = current?.actions[index]
    if (!current || !action || action.done || paused.value || action.label === current.mistake?.label) return
    const answer = current.problem === 'trip' ? tripAnswer(day, current) : undefined
    const points = actOn(day, current.id, index)
    pop(current.person, points ? 'thumb' : 'thumbDown', points ? `+${points}` : '-1')
    if (!points) return
    const { name, journey } = day.people[current.person]
    const beat: Beat = answer === 'learn' ? 'course' : answer ?? (toolFor(current.problem) === 'alerts' ? 'safe' : 'helped')
    // An answer always comes before the lines that were waiting.
    hold = 0
    waiting = null
    tell(beat, { name, way: journey?.way ?? '' }, `${name}: +${points}`)
  }

  return { day, paused, selectedId, pops, news, mood, real, running, open, selected, tool, progress, clock, remaining, evening, stats, start, checkIn, advance, greetAuthor, select, act }
})
