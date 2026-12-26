<script setup lang="ts">
import ThumbBubble from './ThumbBubble.vue'
import { computed, onBeforeUnmount, onMounted, shallowRef, useTemplateRef } from 'vue'
import { type PersonId } from '../game/day'
import { drawFrame, drawScenery, forgetWalkers, placeOf, type Scenery, type View } from '../game/draw'
import { CITY_IDS, CITY_NAMES, TALL, WIDE, type Point, type CityId } from '../game/world'
import { PLACES, PROBLEMS } from '../kinds'
import { useDay } from '../stores/day'

const store = useDay()
const box = useTemplateRef('box')
const safe = useTemplateRef('safe')
const canvas = useTemplateRef('canvas')
const view = shallowRef<View & { scale: number }>()

const toScreen = ({ x, y }: Point) => ({ x: (x + view.value!.left) * view.value!.scale, y: (y + view.value!.top) * view.value!.scale })
const at = (point: Point) => {
  const { x, y } = toScreen(point)
  return { left: `${x}px`, top: `${y}px` }
}
/** On a small map the bubbles shrink too, or they would hide the city above. */
const small = computed(() => Boolean(view.value && view.value.scale < 3))
const compact = computed(() => Boolean(view.value && view.value.scale < 2))
// On short phones the next row of requests sits beside these two signs.
const signOffset = (id: CityId) => {
  if (!view.value) return 0
  if (!compact.value) return view.value.layout === WIDE && small.value && id === 'brindle' ? 12 : 0
  if (view.value.layout === WIDE) {
    if (id === 'velmora') return -18
    if (id === 'cinder') return 16
    if (id === 'brindle') return 24
  } else if (id === 'velmora' || id === 'brindle') return -12
  return 0
}
const cities = computed(() => view.value
  ? CITY_IDS.map(id => ({ id, danger: store.day.hazards[id], style: at({ x: view.value!.layout.cities[id].x + signOffset(id), y: view.value!.layout.cities[id].y + 22 }) }))
  : [])

const over = (id: PersonId, shift = 0) => {
  const { x, y } = placeOf(store.day, id, view.value!.layout)
  return at({ x: x + shift, y: y - 17 })
}
const bubbles = computed(() => {
  if (!view.value) return []
  // Neighbours stand closer than two bubbles: spread those over the same city.
  const { layout, scale } = view.value
  const extra = Math.max(0, (compact.value ? 44 : small.value ? 56 : 64) / scale - 14)
  return store.open.map(item => {
    const { x } = placeOf(store.day, item.person, layout)
    const near = store.open.filter(other => store.day.people[other.person].city === store.day.people[item.person].city)
      .map(other => placeOf(store.day, other.person, layout).x).sort((a, b) => a - b)
    return { ...item, style: over(item.person, (near.indexOf(x) - (near.length - 1) / 2) * extra) }
  })
})
const pops = computed(() => view.value ? store.pops.map(item => ({ ...item, style: over(item.person) })) : [])

let frame = 0
let observer: ResizeObserver
onMounted(() => {
  const ctx = canvas.value!.getContext('2d')!
  let scenery: Scenery

  observer = new ResizeObserver(() => {
    const { clientWidth, clientHeight } = box.value!
    const outer = box.value!.getBoundingClientRect()
    const inner = safe.value!.getBoundingClientRect()
    if (!inner.width || !inner.height) return
    const area = new DOMRect(inner.left - outer.left, inner.top - outer.top, inner.width, inner.height)
    const layout = area.width > area.height ? WIDE : TALL
    const scale = Math.min(area.width / layout.width, area.height / layout.height)
    const width = Math.ceil(clientWidth / scale)
    const height = Math.ceil(clientHeight / scale)
    view.value = {
      layout, scale, width, height,
      left: Math.floor((area.left + area.width / 2) / scale - layout.width / 2),
      top: Math.floor((area.top + area.height / 2) / scale - layout.height / 2),
    }
    // Whole pixels first, then the browser shrinks the picture a little: squares stay square at any size.
    const zoom = Math.ceil(scale * devicePixelRatio)
    canvas.value!.width = width * zoom
    canvas.value!.height = height * zoom
    ctx.setTransform(zoom, 0, 0, zoom, 0, 0)
    ctx.imageSmoothingEnabled = false
    forgetWalkers()
    scenery = drawScenery(view.value)
  })
  observer.observe(box.value!)

  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let last = performance.now()
  let scene = 0
  const loop = (now: number) => {
    // A hidden tab stops the loop: never make up for the lost time.
    const seconds = Math.min(0.1, (now - last) / 1000)
    last = now
    store.advance(seconds)
    const moving = !still.matches && !store.paused
    if (moving) scene += seconds
    if (scenery) drawFrame(ctx, scenery, view.value!, store.day, scene, moving ? seconds : 0)
    frame = requestAnimationFrame(loop)
  }
  frame = requestAnimationFrame(loop)
})
onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  observer.disconnect()
})
</script>

<template>
  <div ref="box" class="absolute inset-0 overflow-hidden">
    <!-- The part of the window without panels: the cities are always inside it. -->
    <div ref="safe" class="absolute inset-x-0 bottom-[19.5rem] top-14 max-[380px]:top-20 lg:left-[17rem] lg:right-[21rem] lg:bottom-3 lg:top-[4.75rem]" />
    <canvas ref="canvas" class="absolute left-0 top-0 max-w-none" :style="view && { width: `${view.width * view.scale}px`, height: `${view.height * view.scale}px` }" aria-hidden="true" />
    <span
      v-for="city in cities" :key="city.id" :style="city.style" aria-hidden="true"
      class="place-label pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 whitespace-nowrap pr-2 text-deep"
      :class="[compact ? 'text-lg' : small ? 'text-[22px]' : 'text-2xl', city.danger ? 'bg-coral' : 'bg-[#f4f6ff]', store.selected?.place === city.id && 'outline-3 outline-sun']"
    >
      <px-icon :name="PLACES[city.id]" :style="{ '--px': compact ? '1.25px' : '1.75px' }" class="bg-deep p-0.5" />
      {{ CITY_NAMES[city.id] }}
    </span>

    <div v-for="bubble in bubbles" :key="bubble.id" :style="bubble.style" class="absolute -translate-x-1/2 -translate-y-full" :class="bubble.fresh || bubble.hurry ? 'z-20' : 'z-10'">
      <div class="drop relative" :class="{ 'selected-request': store.selectedId === bubble.id }">
        <template v-if="bubble.fresh">
          <span v-for="delay in [0, 0.4]" :key="delay" class="ring pointer-events-none absolute inset-x-0 top-0 aspect-square border-4 opacity-0" :class="PROBLEMS[bubble.problem].text" :style="{ animationDelay: `${delay}s` }" />
        </template>
        <!-- What is new, or how many seconds are left when it is late. On a small map it would cover the names of the places. -->
        <span
          v-if="!small && (bubble.fresh || bubble.hurry)" aria-hidden="true" class="alarm absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap px-1.5 pb-0.5 text-2xl leading-none text-deep tabular-nums"
          :class="bubble.hurry ? 'bg-coral' : 'bg-white'"
        >{{ bubble.hurry ? `${bubble.seconds}s` : 'New!' }}</span>
        <button
          type="button" class="frame relative grid place-items-center before:absolute before:-inset-2.5"
          :class="[compact ? 'mb-2 size-8' : small ? 'mb-2 size-10' : 'mb-3 size-12', PROBLEMS[bubble.problem].tile, store.selectedId === bubble.id ? '[--edge:#fff]!' : bubble.hurry ? 'tremble [--edge:#ff8d7f]!' : 'hop [--edge:#10142f]!']"
          :aria-label="`${bubble.title}: ${store.day.people[bubble.person].name}, ${bubble.seconds} seconds left${bubble.skill && !bubble.skilled ? ', course missing' : ''}`" @click="store.select(bubble.id)"
        >
          <span v-if="small && bubble.hurry" class="-mt-1.5 text-2xl leading-none text-deep tabular-nums" aria-hidden="true">{{ bubble.seconds }}</span>
          <px-icon v-else :name="PROBLEMS[bubble.problem].icon" :style="{ '--px': compact ? '1.5px' : small ? '2px' : '2.25px' }" :class="small ? '-mt-1.5' : '-mt-2'" />
          <!-- The time left, along the bottom. -->
          <span class="absolute inset-x-0 bottom-0 bg-deep" :class="small ? 'h-1.5' : 'h-2'"><span class="block h-full" :class="bubble.hurry ? 'bg-coral' : 'bg-white'" :style="{ width: `${bubble.left}%` }" /></span>
          <span class="absolute -bottom-3 left-1/2 size-2 -translate-x-1/2" :class="[store.selectedId === bubble.id ? 'bg-white' : bubble.hurry ? 'bg-coral' : 'bg-deep']" />
          <!-- This traveller has not done the course. -->
          <svg v-if="bubble.skill && !bubble.skilled" aria-hidden="true" viewBox="0 0 16 15" shape-rendering="crispEdges"
            class="absolute" :class="compact ? '-right-4 -top-3 w-6' : '-right-5 -top-4 w-8'">
            <path fill="#10142f" d="M7 0h2v1h1v2h1v2h1v2h1v2h1v2h1v2h1v2H0v-2h1v-2h1V9h1V7h1V5h1V3h1V1h1z" />
            <path fill="#ff8d7f" d="M7 3h2v2h1v2h1v2h1v2h1v2H3v-2h1V9h1V7h1V5h1z" />
            <path fill="#10142f" d="M7 5h2v5H7zm0 6h2v1H7z" />
          </svg>
        </button>
      </div>
    </div>
    <p v-for="pop in pops" :key="pop.id" :style="pop.style" aria-hidden="true" class="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full">
      <span class="float flex items-center whitespace-nowrap text-2xl leading-none text-sun">
        <ThumbBubble v-if="pop.icon === 'thumb' || pop.icon === 'thumbDown'" :down="pop.icon === 'thumbDown'" :class="small ? 'w-8' : 'w-12'" />
        <span v-if="pop.text" class="flex items-center gap-1 bg-deep px-2 py-1" :class="{ 'text-coral': pop.icon === 'thumbDown' }">
          <px-icon v-if="pop.icon !== 'thumb'" :name="pop.icon === 'thumbDown' ? 'heart' : pop.icon" style="--px: 2px" />
          {{ pop.text }}
        </span>
      </span>
    </p>
  </div>
</template>

<style scoped>
.selected-request button {
  outline: 2px solid #10142f;
  outline-offset: 4px;
}
.place-label {
  line-height: 1;
  box-shadow: 0 -2px #10142f, 0 2px #10142f, -2px 0 #10142f, 2px 0 #10142f, 0 5px #10142f80;
}
</style>
