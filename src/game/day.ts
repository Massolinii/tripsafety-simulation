import type { IconName } from 'pixel-objects/vue'
import { CITY_IDS, CITY_NAMES, wayBetween, type CityId, type Way } from './world'

/** The rules of one working day. No drawing and no Vue in here. */
export type PersonId = 'elena' | 'lucas' | 'hana' | 'tom' | 'omar' | 'sofia' | 'mira'
export type Hazard = 'storm' | 'strike' | 'blackout' | 'protest'
export type Problem = Hazard | 'trip' | 'ill' | 'passport' | 'taxi' | 'abroad'

/** The tools of the desk, each one with its own kind of work. */
export type Tool = 'map' | 'trips' | 'alerts' | 'courses' | 'help'

export type Skill = 'climb' | 'swim' | 'desert' | 'lava'

/** `reward` is what the traveller earns on arrival. */
export interface Journey { from: CityId; to: CityId; way: Way; time: number; reward: number }
export interface Person {
  id: PersonId
  name: string
  city: CityId
  journey: Journey | null
  indoors: boolean
  skills: Skill[]
  /** Training now, to be able to go to `place`. */
  learning: { skill: Skill; place: CityId; time: number } | null
  /** Where this person still wants to go, after being told to wait. */
  waitingFor: CityId | null
}

/** Something that needs help on the map. */
export interface Case {
  id: number
  problem: Problem
  person: PersonId
  place: CityId
  since: number
  patience: number
  /** The wrong action that was tried. */
  mistake: Action | null
}

export interface Day {
  phase: 'intro' | 'running' | 'done' | 'over'
  /** The day starts when the whole team has been asked if they are OK. */
  greeted: boolean
  time: number
  hearts: number
  points: number
  /** How many times each tool did its job today. */
  used: Record<Tool, number>
  /** Cases solved. */
  helped: number
  /** Skills taught. */
  taught: number
  /** Trips that ended well. */
  trips: number
  people: Record<PersonId, Person>
  hazards: Partial<Record<CityId, { kind: Hazard; endsAt: number }>>
  open: Case[]
  /** How many calls came by chance: it picks the next topic. */
  asked: number
  lastId: number
  nextAt: number
}

export const HEARTS = 3
export const DAY_SECONDS = 90
export const JOURNEY_SECONDS: Record<Way, number> = { plane: 6, car: 6, ship: 8 }
export const LEARN_SECONDS = 3
const ARRIVAL_POINTS = 50
export const HOME: CityId = 'brindle'

/** Every place has its danger, and the skill to face it. */
export const SKILL_FOR: Partial<Record<CityId, Skill>> = { velmora: 'climb', lumen: 'swim', marrow: 'desert', cinder: 'lava' }
export const SKILLS: Record<Skill, string> = { climb: 'Mountain Climbing', swim: 'Open Sea Swimming', desert: 'Desert Crossing', lava: 'Lava Floor Survival' }
export const SKILL_ICONS: Record<Skill, IconName> = { climb: 'mountain', swim: 'lifebuoy', desert: 'cactus', lava: 'fire' }
/** Short names, for the warning when somebody has not done a course. */
export const COURSES: Record<Skill, string> = { climb: 'climbing', swim: 'swimming', desert: 'desert', lava: 'lava' }
const ABILITIES: Record<Skill, string> = { climb: 'climb', swim: 'swim', desert: 'cross the desert', lava: 'dodge lava' }
export const canVisit = ({ skills }: Person, city: CityId) => !SKILL_FOR[city] || skills.includes(SKILL_FOR[city])

const between = (from: number, to: number, t: number) => from + (to - from) * Math.min(1, Math.max(0, t))
/** One call at a time in the morning, a little busier later. */
const maxOpenAt = (time: number) => time < 25 ? 1 : time < 55 ? 2 : 3
const gapAt = (time: number) => between(7, 5, time / 70)
const patienceAt = (time: number) => between(26, 22, time / 70)

const peopleIn = (day: Day, city: CityId) => Object.values(day.people).filter(person => !person.journey && person.city === city)
function send(day: Day, id: PersonId, to: CityId, reward = 0) {
  const person = day.people[id]
  person.indoors = false
  person.waitingFor = null
  person.journey = { from: person.city, to, way: wayBetween(person.city, to), time: 0, reward }
}

// --- What can happen --------------------------------------------------------

/** Something the player can do. `oops` tells why it was a bad idea; the right action has none.
 * `done` is a skill learned already: it is shown, but nobody can choose it. */
export interface Action { icon: IconName; label: string; oops?: string; done?: boolean }
interface Rule { title: () => string; text: (names: string, city: string, are: string) => string; /** From two to four. */ actions: Action[] }
const RULES: Record<Exclude<Problem, 'trip'>, Rule> = {
  storm: {
    title: () => 'Alert: storm', text: (names, city, are) => `${names} ${are} out in the storm in ${city}!`,
    actions: [
      { icon: 'hotel', label: 'Hide in the hotel' },
      { icon: 'car', label: 'Sleep in the car', oops: 'Cars leak. And float away!' },
      { icon: 'tree', label: 'Hide under a tree', oops: 'Lightning loves trees!' },
      { icon: 'camera', label: 'Film the lightning', oops: 'Great video. Burnt phone.' },
    ],
  },
  strike: {
    title: () => 'Alert: no trains', text: (names, city, are) => `${names} ${are} stuck in ${city}.`,
    actions: [
      { icon: 'car', label: 'Send a car' },
      { icon: 'train', label: 'Hop on a cargo train', oops: 'Next stop: the middle of nowhere.' },
      { icon: 'calendar', label: 'Wait for the next one', oops: 'The next one is on Friday.' },
    ],
  },
  blackout: {
    title: () => 'Alert: lights out', text: (names, city) => `No news from ${names} in ${city}.`,
    actions: [
      { icon: 'phone', label: 'Call the hotel' },
      { icon: 'megaphone', label: 'Leave a voice message', oops: 'Flat phone. Nobody listens.' },
      { icon: 'candle', label: 'Wait for the light', oops: 'Two hours later: still dark.' },
    ],
  },
  protest: {
    title: () => 'Alert: trouble', text: (names, city, are) => `${names} ${are} not safe in ${city}.`,
    actions: [
      { icon: 'plane', label: 'Bring them home' },
      { icon: 'camera', label: 'Stay for a selfie', oops: 'Worst selfie idea ever.' },
      { icon: 'megaphone', label: 'Blend in with the crowd', oops: 'The crowd is running now!' },
    ],
  },
  ill: {
    title: () => 'Help: a fever', text: (names, city) => `${names} has a fever in ${city}.`,
    actions: [
      { icon: 'medicine', label: 'Send a doctor' },
      { icon: 'soup', label: 'Grandma\'s hot soup', oops: 'Delicious! Fever: still 39.' },
      { icon: 'fire', label: 'Sweat it out in a sauna', oops: 'Fever: now 41. Well done.' },
    ],
  },
  passport: {
    title: () => 'Help: no passport', text: (names, city) => `${names} lost it in ${city}. Again.`,
    actions: [
      { icon: 'phone', label: 'Call the embassy' },
      { icon: 'pencil', label: 'Draw a new one', oops: 'The border guard is not amused.' },
      { icon: 'suitcase', label: 'Hide in a suitcase', oops: 'Too small. And illegal!' },
      { icon: 'thumb', label: 'Charm the border guard', oops: 'Lovely smile. Still no passport.' },
    ],
  },
  taxi: {
    title: () => 'Help: no taxi', text: (names, city) => `Nobody came for ${names} in ${city}.`,
    actions: [
      { icon: 'car', label: 'Send our own car' },
      { icon: 'thumb', label: 'Accept a lift', oops: 'From a stranger? Never!' },
      { icon: 'boat', label: 'Borrow a boat', oops: 'Nice boat. Wrong direction.' },
    ],
  },
  abroad: {
    title: () => 'Help: homesick', text: (names, city) => `${names} lives in ${city} and feels alone.`,
    actions: [
      { icon: 'phone', label: 'Call for a chat' },
      { icon: 'cactus', label: 'Send a cactus', oops: 'Not great for hugs.' },
      { icon: 'heart', label: 'Like their photos', oops: 'A like is not a hug.' },
      { icon: 'soup', label: 'Mail some soup', oops: 'It arrived. Everywhere.' },
    ],
  },
}
export const isHazard = (problem: Problem): problem is Hazard => ['storm', 'strike', 'blackout', 'protest'].includes(problem)

/** The tool that takes care of a problem. */
export const toolFor = (problem: Problem): Tool => problem === 'trip' ? 'trips' : isHazard(problem) ? 'alerts' : 'help'

/** The actions for a trip are always the same. The right one depends on the traveller and on the map. */
function tripActions(day: Day, { person, place }: Case): Action[] {
  const traveller = day.people[person]
  const skill = SKILL_FOR[place]
  const ready = canVisit(traveller, place)
  const danger = day.hazards[place]
  const notYet = skill && !ready ? `${traveller.name} can't ${ABILITIES[skill]} yet!` : undefined
  return [
    { icon: 'check', label: 'Have a good trip!', oops: notYet ?? (danger && `Look at ${CITY_NAMES[place]}: not now!`) },
    { icon: 'calendar', label: 'Wait for a better day', oops: notYet ?? (danger ? undefined : 'It is a perfect day to go!') },
    ...(skill ? [{ icon: SKILL_ICONS[skill], label: ready ? 'Course done' : 'Send to the course', done: ready }] : []),
  ]
}

/** What the player can do about a case, in the order shown. */
export function actionsFor(day: Day, item: Case): Action[] {
  if (item.problem === 'trip') return tripActions(day, item)
  const { actions } = RULES[item.problem]
  // The right one is not always at the top.
  return actions.map((_, i) => actions[(i + item.id) % actions.length]!)
}
/** What the traveller has to do now, when it is a trip. */
export const tripAnswer = (day: Day, { person, place }: Case) => !canVisit(day.people[person], place) ? 'learn' : day.hazards[place] ? 'wait' : 'go'

const list = (names: string[]) => names.length < 2 ? names.join() : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`

/** A case in words, ready to be shown. */
export function describe(day: Day, item: Case) {
  const city = CITY_NAMES[item.place]
  const person = day.people[item.person]
  const names = isHazard(item.problem) ? peopleIn(day, item.place).map(({ name }) => name) : [person.name]
  /** The place as it is written in the text, to make it stand out. */
  const where = item.problem === 'trip' ? city.replace('Head', 'the head') : city
  const words = item.problem === 'trip'
    ? { title: 'Trip request', text: `${person.name} wants to go to ${where}.` }
    : { title: RULES[item.problem].title(), text: RULES[item.problem].text(list(names), city, names.length > 1 ? 'are' : 'is') }
  /** The skill this trip needs. Whether the place is safe is on the map. */
  const skill = item.problem === 'trip' ? SKILL_FOR[item.place] : undefined
  return { ...item, ...words, where, skill, skilled: canVisit(person, item.place), actions: actionsFor(day, item) }
}

// --- The day ----------------------------------------------------------------

export function createDay(): Day {
  const person = (id: PersonId, name: string, city: CityId, more: Partial<Person> = {}): Person => ({ id, name, city, journey: null, indoors: false, skills: [], learning: null, waitingFor: null, ...more })
  return {
    phase: 'intro', greeted: false, time: 0, hearts: HEARTS, points: 0, used: { map: 0, trips: 0, alerts: 0, courses: 0, help: 0 }, helped: 0, taught: 0, trips: 0, hazards: {}, open: [], asked: 0, lastId: 0, nextAt: 4,
    people: {
      elena: person('elena', 'Elena', 'lumen', { skills: ['swim'] }),
      lucas: person('lucas', 'Lucas', 'brindle', { skills: ['climb', 'lava'] }),
      hana: person('hana', 'Hana', 'brindle', { skills: [] }),
      // A ship and a plane are already on their way when the day begins.
      tom: person('tom', 'Tom', 'lumen', { skills: ['desert'], journey: { from: 'lumen', to: 'marrow', way: 'ship', time: 0, reward: 0 } }),
      omar: person('omar', 'Omar', 'cinder', { skills: ['lava'] }),
      sofia: person('sofia', 'Sofia', 'cinder', { skills: ['climb'], journey: { from: 'cinder', to: 'velmora', way: 'plane', time: 0, reward: 0 } }),
      mira: person('mira', 'Mira', 'cinder', { skills: ['lava'] }),
    },
  }
}

type Topic = 'trip' | 'alert' | 'help'
/** The order keeps a good mix. Who and where is left to chance. */
const TOPICS: Topic[] = ['trip', 'alert', 'trip', 'help', 'alert', 'trip', 'help', 'trip', 'alert', 'trip', 'help', 'trip', 'alert', 'help', 'trip']
const ALERTS: Hazard[] = ['storm', 'strike', 'protest', 'blackout']
const TROUBLES: Problem[] = ['ill', 'abroad', 'taxi', 'passport']

type Found = Pick<Case, 'problem' | 'person' | 'place'>

function find(day: Day, topic: Topic, random: () => number): Found | undefined {
  const pick = <T>(items: T[]): T | undefined => items[Math.floor(random() * items.length)]
  const count = TOPICS.slice(0, day.asked % TOPICS.length).filter(other => other === topic).length
  const idle = Object.values(day.people).filter(person => !person.journey && !person.learning && !person.indoors && !day.hazards[person.city]
    && !day.open.some(item => item.person === person.id))
  // Mira lives abroad and does not travel.
  const travellers = idle.filter(({ id }) => id !== 'mira')

  if (topic === 'trip') {
    // Whoever had to wait goes first, as soon as the place is calm again.
    const held = travellers.find(({ waitingFor, city }) => waitingFor && waitingFor !== city && !day.hazards[waitingFor])
    if (held) return { problem: 'trip', person: held.id, place: held.waitingFor! }
    // The first trip is an easy one; later every other trip needs a new skill.
    const trips = travellers.flatMap(person => CITY_IDS.filter(city => city !== person.city).map(place => ({ problem: 'trip' as const, person: person.id, place, ready: canVisit(person, place) })))
    const wanted = trips.filter(({ ready }) => ready === (count % 2 === 0))
    const risky = wanted.filter(({ place }) => day.hazards[place])
    return pick(risky.length && random() < 0.5 ? risky : wanted.length ? wanted : trips)
  }
  if (topic === 'help') {
    const problem = TROUBLES[count % TROUBLES.length]!
    const person = problem === 'abroad' ? idle.find(({ id }) => id === 'mira') : pick(travellers.filter(({ city }) => city !== HOME))
    return person && { problem, person: person.id, place: person.city }
  }
  if (Object.keys(day.hazards).length > 1) return
  const problem = ALERTS[count % ALERTS.length]!
  if (Object.values(day.hazards).some(({ kind }) => kind === problem)) return
  const person = pick(travellers.filter(({ city }) => city !== HOME
    && !(problem === 'protest' && city === day.people.mira.city)
    && !day.open.some(item => item.place === city || day.people[item.person].city === city)
    && !Object.values(day.people).some(other => other.journey?.to === city || (other.learning && other.city === city))))
  return person && { problem, person: person.id, place: person.city }
}

function close(day: Day, item: Case, random: () => number) {
  const { hazards, people } = day
  if (item.problem === 'storm') for (const person of peopleIn(day, item.place)) person.indoors = true
  if (item.problem === 'protest') for (const { id } of peopleIn(day, item.place)) send(day, id, HOME)
  if (isHazard(item.problem)) hazards[item.place]!.endsAt = day.time + 12 + random() * 6
  if (item.problem === 'trip') {
    if (tripAnswer(day, item) === 'go') send(day, item.person, item.place, ARRIVAL_POINTS)
    else people[item.person].waitingFor = item.place
  }
  day.open = day.open.filter(other => other.id !== item.id)
  // Nothing left to do: do not keep the player waiting, but leave time to read in the morning.
  if (!day.open.length) day.nextAt = Math.min(day.nextAt, day.time + (day.time < 30 ? 2.8 : 1.5))
}

function loseHeart(day: Day) {
  day.hearts = Math.max(0, day.hearts - 1)
  if (!day.hearts) day.phase = 'over'
}

/** Something to celebrate, or not, on the map. */
export interface DayEvent { kind: 'called' | 'missed' | 'learned' | 'arrived'; person: PersonId; tool?: Tool; skill?: Skill; points?: number }

/** Everybody on the way arrives, even when the day is over. */
function moveTravellers(day: Day, seconds: number): DayEvent[] {
  const events: DayEvent[] = []
  for (const person of Object.values(day.people)) {
    const { journey } = person
    if (!journey) continue
    journey.time += seconds
    if (journey.time < JOURNEY_SECONDS[journey.way]) continue
    person.city = journey.to
    person.journey = null
    if (!journey.reward || day.phase !== 'running') continue
    day.points += journey.reward
    day.trips++
    events.push({ kind: 'arrived', person: person.id, points: journey.reward })
  }
  return events
}

const openCase = (day: Day, found: Found) => {
  day.open.push({ problem: found.problem, person: found.person, place: found.place, id: ++day.lastId, since: day.time, patience: patienceAt(day.time), mistake: null })
}

/** Training ends with a new skill, and the traveller asks to leave again. */
function train(day: Day, seconds: number): DayEvent[] {
  const events: DayEvent[] = []
  for (const person of Object.values(day.people)) {
    const { learning } = person
    if (!learning || (learning.time += seconds) < LEARN_SECONDS) continue
    person.skills.push(learning.skill)
    person.learning = null
    day.taught++
    openCase(day, { problem: 'trip', person: person.id, place: learning.place })
    events.push({ kind: 'learned', person: person.id, skill: learning.skill })
  }
  return events
}

/** The first thing to do: everybody answers, and the day begins. */
export function greet(day: Day) {
  day.greeted = true
  day.used.map = Object.keys(day.people).length
}

/** Moves the whole world on, and tells what happened. */
export function advance(day: Day, seconds: number, random = Math.random): DayEvent[] {
  if (day.phase === 'running' && !day.greeted) return []
  const events = moveTravellers(day, seconds)
  if (day.phase !== 'running') return events
  day.time = Math.min(DAY_SECONDS, day.time + seconds)
  events.push(...train(day, seconds))

  for (const [city, hazard] of Object.entries(day.hazards) as [CityId, { endsAt: number }][]) {
    if (day.time < hazard.endsAt) continue
    delete day.hazards[city]
    for (const person of peopleIn(day, city)) person.indoors = false
  }

  const missed = day.open.filter(item => day.time - item.since >= item.patience)
  for (const item of missed) {
    if (day.phase !== 'running') break
    close(day, item, random)
    loseHeart(day)
    events.push({ kind: 'missed', person: item.person })
  }
  if (day.phase !== 'running') return events
  if (day.time >= DAY_SECONDS) {
    day.phase = 'done'
    return events
  }

  if (day.time < day.nextAt || day.open.length >= maxOpenAt(day.time) || day.time > DAY_SECONDS - 8) return events
  const wanted = TOPICS[day.asked % TOPICS.length]!
  const found = find(day, wanted, random) ?? find(day, 'trip', random)
  if (!found) return events
  if (isHazard(found.problem)) day.hazards[found.place] = { kind: found.problem, endsAt: Infinity }
  day.asked++
  openCase(day, found)
  events.push({ kind: 'called', person: found.person, tool: toolFor(found.problem) })
  day.nextAt = day.time + gapAt(day.time)
  return events
}

/** Tries an action, by its position. Returns the points, or nothing when it was a bad idea, which costs a heart. */
export function act(day: Day, id: number, index: number, random = Math.random): number | undefined {
  const item = day.open.find(other => other.id === id)
  if (!item || day.phase !== 'running') return
  const action = actionsFor(day, item)[index]
  if (!action || action.done || action.label === item.mistake?.label) return
  if (action.oops) {
    item.mistake = action
    loseHeart(day)
    return
  }
  const left = 1 - (day.time - item.since) / item.patience
  const points = 50 + 10 * Math.ceil(left * 5)
  day.points += points
  day.helped++
  const learning = item.problem === 'trip' && tripAnswer(day, item) === 'learn'
  day.used[learning ? 'courses' : toolFor(item.problem)]++
  if (learning) {
    day.people[item.person].learning = { skill: SKILL_FOR[item.place]!, place: item.place, time: 0 }
    day.open = day.open.filter(other => other.id !== id)
    return points
  }
  close(day, item, random)
  return points
}

// --- The evening ------------------------------------------------------------

export type Grade = 'S' | 'A' | 'B' | 'C' | 'D' | 'F'
const GRADES: [Grade, number][] = [['S', 3000], ['A', 2500], ['B', 2000], ['C', 1400], ['D', 0]]

/** The day in numbers: every row is worth some points, and the total gives the grade. */
export function resultOf(day: Day) {
  const rows = [
    { icon: 'check', label: 'Calls solved', count: day.helped, points: day.points - day.trips * ARRIVAL_POINTS },
    { icon: 'suitcase', label: 'Happy trips', count: day.trips, points: day.trips * ARRIVAL_POINTS },
    { icon: 'mountain', label: 'Skills learned', count: day.taught, points: day.taught * 100 },
    { icon: 'heart', label: 'Hearts left', count: day.hearts, points: day.hearts * 200 },
  ] satisfies { icon: IconName; label: string; count: number; points: number }[]
  const total = rows.reduce((sum, row) => sum + row.points, 0)
  const grade = day.phase === 'over' ? 'F' : GRADES.find(([, least]) => total >= least)![0]
  return { rows, total, grade }
}
