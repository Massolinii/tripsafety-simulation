<script setup lang="ts">
import { onBeforeUnmount, onMounted, type VNode } from 'vue'
import { AUTHOR, NAME } from './about'
import ActionPanel from './components/ActionPanel.vue'
import EndWindow from './components/EndWindow.vue'
import RealWindow from './components/RealWindow.vue'
import StartWindow from './components/StartWindow.vue'
import StatusBar from './components/StatusBar.vue'
import TeamPanel from './components/TeamPanel.vue'
import ToolBelt from './components/ToolBelt.vue'
import WorldMap from './components/WorldMap.vue'
import { useDay } from './stores/day'

const store = useDay()
/** On pause the keyboard goes to the only button left. */
const focusOn = ({ el }: VNode) => (el as HTMLElement).focus()

/** Type my nickname during the day: the whole team says hello. */
let typed = ''
function onKey({ key }: KeyboardEvent) {
  typed = (typed + key.toLowerCase()).slice(-AUTHOR.nick.length)
  if (typed === AUTHOR.nick) store.greetAuthor(`Ciao, ${AUTHOR.nick}!`)
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <main class="console grid h-dvh min-h-[34rem] grid-rows-[auto_minmax(0,1fr)_auto]">
    <header class="flex h-11 items-center justify-between gap-2 px-1 lg:h-13 lg:px-2">
      <p class="flex items-center gap-2 whitespace-nowrap text-2xl leading-none lg:gap-4 lg:text-3xl lg:leading-none">{{ NAME.first }}<span class="bg-sun px-2 max-[350px]:hidden py-1 text-xl leading-none text-deep">{{ NAME.second }}</span></p>
      <ToolBelt v-if="store.day.phase !== 'intro'" />
    </header>

    <div class="screen relative overflow-hidden">
      <WorldMap :inert="store.paused" />
      <template v-if="store.running">
        <StatusBar :inert="store.paused" class="absolute! z-10 max-lg:inset-x-1.5 max-lg:top-1.5 lg:left-[17rem] lg:right-[21.5rem] lg:top-3" />
        <TeamPanel :inert="store.paused" class="absolute left-3 top-3 z-10 w-60 max-lg:hidden" />
        <!-- Everything to read or press stays at the sides, so the map is never covered. -->
        <ActionPanel :inert="store.paused" class="absolute z-10 max-lg:inset-x-1.5 max-lg:bottom-1.5 lg:right-3 lg:top-3 lg:w-[19.5rem]" />
        <button v-if="store.paused" type="button" aria-label="Paused. Continue" class="absolute inset-0 z-30 grid place-content-center justify-items-center gap-6 bg-deep/80 text-7xl leading-none focus-visible:-outline-offset-8 lg:text-8xl lg:leading-none" @click="store.paused = false" @vue:mounted="focusOn">
          Paused<px-icon name="pause" style="--px: 10px" />
        </button>
        <p class="sr-only" role="status">{{ store.news }}</p>
      </template>
      <div v-else class="absolute inset-0 z-30 flex overflow-y-auto bg-deep/60 py-2"><StartWindow v-if="store.day.phase === 'intro'" /><RealWindow v-else-if="store.real" /><EndWindow v-else /></div>
    </div>

    <footer class="flex h-8 items-center justify-center text-center text-lg leading-none lg:h-10 lg:text-xl">
      <p><span class="max-lg:hidden">{{ NAME.about }} · </span>© 2026 <a :href="AUTHOR.site" target="_blank" rel="author noopener" class="text-sun underline decoration-2 underline-offset-3 hover:text-white">{{ AUTHOR.name }}</a> · <a :href="`${AUTHOR.code}/blob/main/LICENSE`" target="_blank" rel="license noopener" class="underline decoration-2 underline-offset-3 hover:text-sun">MIT<span class="max-sm:hidden"> License</span></a></p>
    </footer>
  </main>
</template>
