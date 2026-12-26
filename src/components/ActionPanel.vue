<script setup lang="ts">
import ThumbBubble from './ThumbBubble.vue'
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { COURSES, SKILL_ICONS, SKILLS } from '../game/day'
import { PROBLEMS } from '../kinds'
import { useDay } from '../stores/day'

const store = useDay()
const item = computed(() => store.selected)

/** With nobody chosen, the panel tells who is waiting, in the colour of the last request. */
const last = computed(() => store.open.at(-1))
const title = computed(() => item.value ? item.value.title
  : !store.day.greeted ? 'Good morning!'
    : !last.value ? 'All calm'
        : store.open.length > 1 ? `${store.open.length} people need you!` : `${store.day.people[last.value.person].name} needs you!`)
const shown = computed(() => item.value ?? last.value)
/** The text around the name of the place. */
const words = computed(() => {
  const { text, where } = item.value!
  const at = text.indexOf(where)
  return at < 0 ? [text, '', ''] : [text.slice(0, at), where, text.slice(at + where.length)]
})
/** The first thing to do is always to ask the team. */
const choose = (index: number) => store.day.greeted ? store.act(index) : index === 0 && store.checkIn()

/** The keys 1 to 4 choose an action. */
function onKey(event: KeyboardEvent) {
  if (!event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey && ['1', '2', '3', '4'].includes(event.key)) choose(Number(event.key) - 1)
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <section class="frame p-3" aria-labelledby="call">
    <header class="-mx-3 -mt-3 flex h-10 max-[380px]:h-8 items-center gap-2 px-3 lg:h-11" :class="shown ? [PROBLEMS[shown.problem].tile, 'text-deep', !item && (shown.fresh || store.open.some(call => call.hurry)) && 'alarm'] : 'bg-line'">
      <px-icon v-if="shown" :name="PROBLEMS[shown.problem].icon" style="--px: 1.75px" />
      <h2 id="call" class="mr-auto text-2xl leading-none">{{ title }}</h2>
      <p v-if="item" class="-mr-1 min-w-12 bg-deep px-2 py-1 text-center text-2xl leading-none tabular-nums" :class="item.hurry ? 'alarm text-coral' : 'text-white'">{{ item.seconds }}s<span class="sr-only"> left</span></p>
    </header>
    <div class="-mx-3 h-2.5 bg-deep" aria-hidden="true"><div v-if="item" class="h-full" :class="item.hurry ? 'alarm bg-coral' : item.left < 60 ? 'bg-sun' : 'bg-white'" :style="{ width: `${item.left}%` }" /></div>

    <div class="flex min-h-[4.5rem] items-center gap-3 py-1 text-xl max-[380px]:text-lg leading-none lg:min-h-26 lg:text-[22px] lg:leading-none" aria-live="polite">
      <template v-if="item">
        <span class="tile max-[380px]:hidden h-14 w-13 shrink-0 content-start overflow-hidden pt-1 lg:h-[72px] lg:w-16 lg:pt-1.5"><px-person :look="item.person" mood="worried" class="[--px:3.5px] lg:[--px:4px]" /></span>
        <p v-if="item.mistake" :key="item.mistake.label" class="shake"><span class="mb-1 flex items-center gap-2 text-coral"><ThumbBubble down class="w-8" />Oh no!</span>{{ item.mistake.oops }}</p>
        <div v-else>
          <p>{{ words[0] }}<span class="text-sun">{{ words[1] }}</span>{{ words[2] }}</p>
          <p v-if="item.skill && item.skilled" class="mt-1.5 flex items-center gap-1.5 text-lg leading-none text-mint"><px-icon :name="SKILL_ICONS[item.skill]" style="--px: 1.5px" />{{ SKILLS[item.skill] }}<px-icon name="check" style="--px: 1.25px" /><span class="sr-only">learned</span></p>
          <p v-else-if="item.skill" class="alarm mt-1.5 flex w-fit items-center gap-2 bg-coral px-2 py-1 text-xl max-[380px]:text-lg leading-none text-deep"><px-icon name="alert" style="--px: 1.5px" />No {{ COURSES[item.skill] }} course!</p>
        </div>
      </template>
      <template v-else>
        <span class="tile max-[380px]:hidden h-14 w-13 shrink-0 content-start overflow-hidden pt-1 lg:h-[72px] lg:w-16 lg:pt-1.5"><px-person look="boss" :mood="store.mood" class="[--px:3.5px] lg:[--px:4px]" /></span>
        <p :key="store.news" class="arrive">{{ store.news }}</p>
      </template>
    </div>

    <button v-if="!store.day.greeted" type="button" aria-keyshortcuts="1" class="frame btn glow flex min-h-12 w-[calc(100%-8px)] items-center gap-3 px-2.5 py-1 text-left text-xl leading-none" @click="store.checkIn()">
      <span class="grid w-8 shrink-0 place-items-center"><ThumbBubble class="w-8" /></span>Ask the whole team
    </button>
    <!-- Four actions take two columns on a phone, so the panel never grows over the map. -->
    <ol v-if="item" class="grid gap-1" :class="item.actions.length > 3 && 'max-lg:grid-cols-2 max-lg:gap-x-2'">
      <li v-for="(action, index) in item.actions" :key="action.label" class="grid">
        <button
          type="button" :disabled="action.done" :aria-keyshortcuts="action.done ? undefined : String(index + 1)" class="frame btn flex min-h-10 items-center gap-3 px-2.5 py-1 text-left text-xl leading-none lg:min-h-12"
          :class="[item.mistake && !action.done && (action.oops ? 'opacity-45' : 'glow'), item.actions.length > 3 && 'max-lg:min-h-12 max-lg:gap-2 max-lg:px-1.5']" @click="store.act(index)"
        >
          <span class="grid w-8 shrink-0 place-items-center"><px-icon :name="action.icon" style="--px: 2.25px" /></span>{{ action.label }}
          <template v-if="action.done"><px-icon name="check" style="--px: 1.5px" class="ml-auto mr-1" /><span class="sr-only">, learned already</span></template>
        </button>
      </li>
    </ol>
  </section>
</template>
