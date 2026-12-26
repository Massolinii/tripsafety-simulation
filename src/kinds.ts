import type { IconName } from 'pixel-objects/vue'
import type { Problem, Tool } from './game/day'
import type { CityId } from './game/world'

/** How each problem looks on the map: red for places, yellow for trips, green and blue for people. */
const tone = {
  alert: { tile: 'bg-coral!', text: 'text-coral' },
  trip: { tile: 'bg-sun!', text: 'text-sun' },
  help: { tile: 'bg-mint!', text: 'text-mint' },
}
export const PROBLEMS: Record<Problem, { icon: IconName; tile: string; text: string }> = {
  storm: { icon: 'storm', ...tone.alert },
  strike: { icon: 'strike', ...tone.alert },
  blackout: { icon: 'blackout', ...tone.alert },
  protest: { icon: 'protest', ...tone.alert },
  trip: { icon: 'ticket', ...tone.trip },
  ill: { icon: 'ill', ...tone.help },
  passport: { icon: 'passport', ...tone.help },
  taxi: { icon: 'taxi', ...tone.help },
  abroad: { icon: 'signpost', ...tone.help },
}

/** The tools of the desk. They light up during the day, and at the end `real` tells what they do in the real platform. */
export const TOOLS: { id: Tool; icon: IconName; name: string; real: string }[] = [
  { id: 'map', icon: 'map', name: 'Map', real: 'shows who is where, live' },
  { id: 'trips', icon: 'suitcase', name: 'Trips', real: 'need a yes before they start' },
  { id: 'alerts', icon: 'alert', name: 'Alerts', real: 'reach whoever is close to trouble' },
  { id: 'courses', icon: 'course', name: 'Courses', real: 'teach people before they go' },
  { id: 'help', icon: 'phone', name: 'Help', real: 'is always one button away' },
]

/** The icon of each place: the course it asks for, or the building of the head office. */
export const PLACES: Record<CityId, IconName> = { brindle: 'office', velmora: 'mountain', lumen: 'lifebuoy', marrow: 'cactus', cinder: 'fire' }
