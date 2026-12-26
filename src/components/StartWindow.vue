<script setup lang="ts">
import ThumbBubble from './ThumbBubble.vue'
import { NAME } from '../about'
import { useDay } from '../stores/day'
import TeamParade from './TeamParade.vue'

const store = useDay()
const steps = [
  { icon: 'storm', tile: 'bg-coral!', text: 'Tap a bubble' },
  { icon: 'eye', tile: '', text: 'Look at the map' },
  { icon: 'thumb', tile: '', text: 'Pick an answer' },
] as const
</script>

<template>
  <section class="frame arrive m-auto w-[min(32rem,calc(100%-1rem))] p-4 text-center sm:p-5" aria-label="Start">
    <h1 class="flex flex-col items-center gap-2 whitespace-nowrap text-[min(13vw,4.25rem)] leading-none">
      {{ NAME.title }}
      <span class="bg-sun px-3 pb-1 text-3xl leading-none text-deep sm:text-4xl sm:leading-none">{{ NAME.subtitle }}</span>
    </h1>
    <!-- The whole cast: seven people and the boss. -->
    <TeamParade class="mt-5" />
    <p class="mt-4 text-2xl max-[380px]:text-xl leading-tight">Seven travellers. One shift. Keep everyone safe for 90 seconds!</p>
    <!-- On a short screen the button comes first: the game explains itself anyway. -->
    <ol class="mt-5 grid grid-cols-3 gap-2 max-[380px]:text-lg [@media(max-height:39rem)]:hidden [@media(max-height:43rem)]:mt-2">
      <li v-for="step in steps" :key="step.text" class="grid content-start justify-items-center gap-2 leading-none">
        <span v-if="step.icon === 'thumb'" class="flex h-14 items-center justify-center">
          <ThumbBubble class="w-10 sm:w-12" />
          <ThumbBubble down class="w-10 sm:w-12" />
        </span>
        <span v-else class="tile size-14" :class="step.tile"><px-icon :name="step.icon" style="--px: 3px" /></span>
        {{ step.text }}
      </li>
    </ol>
    <button type="button" class="frame btn btn-main mt-5 min-h-14 w-[calc(100%-8px)] text-3xl leading-none" @click="store.start()"><span class="blink">Start the day</span></button>
    <p class="mt-4 text-lg leading-none text-ice">The toy version of a real platform I worked on. I added the lava.</p>
  </section>
</template>
