<script setup lang="ts">
import type { IconName } from 'pixel-objects/vue'
import { computed } from 'vue'
import { HEARTS } from '../game/day'
import { useDay } from '../stores/day'

const store = useDay()
/** `room` is how wide the bar must be to show it. */
const stats = computed<{ icon: IconName; name: string; value: number; room: string }[]>(() => [
  { icon: 'check', name: 'Solved', value: store.stats.solved, room: 'hidden @xs:flex' },
  { icon: 'plane', name: 'Travelling', value: store.stats.travelling, room: 'hidden @lg:flex' },
  { icon: 'course', name: 'Courses', value: store.stats.courses, room: 'hidden @lg:flex' },
])
</script>

<template>
  <section class="frame @container relative h-10 text-xl leading-none tabular-nums lg:h-13 lg:text-2xl lg:leading-none" aria-label="Status">
    <div class="flex h-full items-center gap-3 px-2.5 pb-1.5 lg:px-3 @md:gap-4 @5xl:gap-6">
      <p class="flex gap-1" role="img" :aria-label="`${store.day.hearts} of ${HEARTS} hearts`">
        <px-icon v-for="n in HEARTS" :key="`${n}-${n <= store.day.hearts}`" name="heart" :color="n > store.day.hearts ? '#34407c' : undefined" style="--px: 2px" :class="n > store.day.hearts && 'shake'" />
      </p>
      <dl class="mr-auto flex items-center gap-3 @md:gap-4 @[49rem]:border-l-4 @[49rem]:border-line @[49rem]:pl-4 @5xl:gap-7 @5xl:pl-5">
        <div v-for="stat in stats" :key="stat.name" :class="stat.room" class="items-center gap-1.5">
          <dt class="flex items-center gap-2"><px-icon :name="stat.icon" style="--px: 1.75px" /><span class="text-lg leading-none text-ice @max-[49rem]:sr-only @5xl:text-2xl @5xl:leading-none">{{ stat.name }}</span></dt>
          <dd :key="stat.value" class="arrive">{{ stat.value }}</dd>
        </div>
      </dl>
      <p class="flex items-center gap-1.5"><px-icon name="coin" style="--px: 2px" />{{ store.day.points }}<span class="sr-only"> points</span></p>
      <p class="flex shrink-0 items-baseline gap-2.5 whitespace-nowrap px-1" :class="store.evening && 'alarm text-coral'"><span class="sr-only">Time </span>{{ store.clock }}<span class="text-lg leading-none @max-2xl:hidden" :class="!store.evening && 'text-ice'">{{ store.remaining }} left</span></p>
      <button type="button" class="-mr-1.5 grid size-9 place-items-center hover:bg-line focus-visible:-outline-offset-4 lg:size-11" aria-label="Pause" @click="store.paused = true"><px-icon name="pause" style="--px: 2.5px" /></button>
    </div>
    <!-- The day goes by along the bottom edge. -->
    <span class="absolute inset-x-0 bottom-0 h-1.5 bg-deep lg:h-2" aria-hidden="true"><span class="block h-full" :class="store.evening ? 'alarm bg-coral' : 'bg-sun'" :style="{ width: `${store.progress * 100}%` }" /></span>
  </section>
</template>
