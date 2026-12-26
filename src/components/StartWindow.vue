<script setup lang="ts">
import { NAME } from '../about'
import { useDay } from '../stores/day'
import TeamParade from './TeamParade.vue'

const store = useDay()
const steps = [
  { icon: 'storm', tile: 'bg-coral!', text: 'Tap a bubble' },
  { icon: 'eye', tile: '', text: 'Look at the map' },
  { icon: 'thumb', tile: 'bg-line!', text: 'Pick an answer' },
] as const
</script>

<template>
  <section class="frame arrive m-auto w-[min(32rem,calc(100%-1rem))] p-4 text-center sm:p-5" aria-label="Start">
    <h1 class="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-6xl leading-none sm:text-7xl sm:leading-none">{{ NAME.first }}<span class="bg-sun px-3 pb-1 text-4xl leading-none text-deep">{{ NAME.second }}</span></h1>
    <!-- The whole cast: seven people and the boss. -->
    <TeamParade class="mt-5" />
    <p class="mt-4 text-2xl leading-tight">Seven people travel for work. Bring everybody through the day!</p>
    <!-- On a short screen the button comes first: the game explains itself anyway. -->
    <ol class="mt-5 grid grid-cols-3 gap-2 [@media(max-height:43rem)]:hidden">
      <li v-for="step in steps" :key="step.text" class="grid content-start justify-items-center gap-2 leading-none"><span class="tile size-14" :class="step.tile"><px-icon :name="step.icon" style="--px: 3px" /></span>{{ step.text }}</li>
    </ol>
    <button type="button" class="frame btn btn-main mt-5 min-h-14 w-[calc(100%-8px)] text-3xl leading-none" @click="store.start()"><span class="blink">Start the day</span></button>
    <p class="mt-4 text-lg leading-none text-ice">The toy version of a real platform I worked on. I added the lava.</p>
  </section>
</template>
