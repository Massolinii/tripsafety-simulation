<script setup lang="ts">
import type { IconName } from 'pixel-objects/vue'
import { computed } from 'vue'
import { canVisit, SKILL_FOR, SKILL_ICONS, SKILLS, type Person } from '../game/day'
import { CITY_NAMES, type CityId } from '../game/world'
import { PLACES, PROBLEMS } from '../kinds'
import { useDay } from '../stores/day'

const store = useDay()
/** The places in a row: the bright ones need no course, or it is done. */
const places = (Object.keys(PLACES) as CityId[]).map(id => ({ id, title: `${CITY_NAMES[id]}: ${SKILL_FOR[id] ? SKILLS[SKILL_FOR[id]] : 'no course needed'}` }))
function state({ journey, learning, indoors, city }: Person): { text: string; icon?: IconName } {
  if (journey) return { text: `To ${CITY_NAMES[journey.to].replace('Head', 'head')}`, icon: journey.way }
  if (learning) return { text: 'On a course', icon: SKILL_ICONS[learning.skill] }
  return indoors ? { text: 'At the hotel', icon: 'hotel' } : { text: CITY_NAMES[city] }
}
/** Nobody knows where people are until they have been asked. */
const team = computed(() => Object.values(store.day.people).map(item => ({ ...item, state: store.day.greeted ? state(item) : { text: 'No news yet', icon: undefined }, call: store.open.find(call => call.person === item.id) })))
</script>

<template>
  <section class="frame p-3" aria-labelledby="team">
    <h2 id="team" class="mb-2 text-2xl leading-none">Your team</h2>
    <ul class="grid gap-1.5">
      <li v-for="item in team" :key="item.id">
        <component :is="item.call ? 'button' : 'div'" :type="item.call && 'button'" class="flex w-full items-center gap-3 text-left" :class="item.call && 'hover:bg-line'" @click="item.call && store.select(item.call.id)">
          <span class="tile size-11 shrink-0 content-start overflow-hidden pt-1" :class="item.call && [PROBLEMS[item.call.problem].tile, (item.call.fresh || item.call.hurry) && 'flash']"><px-person :look="item.id" :mood="item.call && 'worried'" style="--px: 3px" /></span>
          <span class="min-w-0 flex-1 leading-none"><span class="flex items-center gap-1"><span class="mr-auto">{{ item.name }}</span><span class="sr-only">, ready for: {{ places.filter(({ id }) => canVisit(item, id)).map(({ id }) => CITY_NAMES[id]).join(', ') }}. </span><px-icon v-for="{ id, title } in places" :key="id" :title="title" :name="PLACES[id]" style="--px: 1.25px" :class="!canVisit(item, id) && 'opacity-25 grayscale'" /></span><span class="mt-0.5 flex items-center text-lg leading-none" :class="!item.call ? 'text-ice' : item.call.hurry ? 'alarm text-coral' : PROBLEMS[item.call.problem].text">{{ !item.call ? item.state.text : item.call.hurry ? 'Hurry up!' : 'Needs you!' }}<span v-if="item.call" class="ml-auto tabular-nums">{{ item.call.seconds }}s</span><px-icon v-else-if="item.state.icon" :name="item.state.icon" style="--px: 1.5px" class="-my-1 ml-auto" /></span></span>
        </component>
      </li>
    </ul>
  </section>
</template>
