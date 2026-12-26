<script setup lang="ts">
import { computed } from 'vue'
import { toolFor } from '../game/day'
import { TOOLS } from '../kinds'
import { useDay } from '../stores/day'

const store = useDay()
/** A tool with a new request flashes. */
const called = computed(() => store.open.filter(({ fresh }) => fresh).map(({ problem }) => toolFor(problem)))
</script>

<template>
  <!-- A tool lights up the first time it does its job. -->
  <ul class="flex items-center gap-0.5 max-[380px]:gap-0 text-xl leading-none lg:gap-1.5" aria-label="Your tools">
    <li
      v-for="tool in TOOLS" :key="tool.id" class="flex h-7 items-center gap-2 px-1 max-[380px]:px-0.5 lg:h-9 lg:px-2.5"
      :class="[store.day.used[tool.id] || called.includes(tool.id) ? 'text-white' : 'text-[#8f9ddb]', store.tool === tool.id && 'bg-deep', called.includes(tool.id) && 'alarm bg-line']"
    >
      <px-icon :key="String(store.day.used[tool.id] > 0)" :name="tool.icon" class="[--px:1.25px] lg:[--px:1.75px]" :class="store.day.used[tool.id] ? 'stamp' : !called.includes(tool.id) && 'opacity-35 grayscale'" />
      <span class="max-lg:sr-only">{{ tool.name }}</span><span class="sr-only">{{ store.day.used[tool.id] ? ', in use' : ', not used yet' }}</span>
    </li>
  </ul>
</template>
