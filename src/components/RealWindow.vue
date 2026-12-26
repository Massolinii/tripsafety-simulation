<script setup lang="ts">
import type { VNode } from 'vue'
import { AUTHOR } from '../about'
import { TOOLS } from '../kinds'
import { useDay } from '../stores/day'

const store = useDay()
const lost = store.day.phase === 'over'
const usedAll = TOOLS.every(({ id }) => store.day.used[id])
const focusOn = ({ el }: VNode) => (el as HTMLElement).focus()
</script>

<template>
  <section class="frame arrive m-auto w-[min(32rem,calc(100%-1rem))] p-4 [--edge:#ffcf57]! sm:p-5" aria-labelledby="real">
    <div class="flex items-center gap-4">
      <span class="tile h-22 w-20 shrink-0 content-start overflow-hidden pt-1" aria-hidden="true"><px-person look="boss" mood="happy" style="--px: 5px" /></span>
      <div>
        <h1 id="real" tabindex="-1" class="text-4xl leading-none text-sun outline-none sm:text-5xl sm:leading-none" @vue:mounted="focusOn">Yes, it's real!</h1>
        <p class="mt-1.5 leading-tight">{{ lost ? 'And nobody can do it alone: companies use a platform for it.' : 'Companies use a platform to look after people who travel.' }} I built its front end.</p>
      </div>
    </div>

    <h2 class="mt-5 text-2xl leading-none">{{ usedAll ? 'You have just used its main tools:' : 'These are its main tools:' }}</h2>
    <ul class="mt-3 grid gap-1.5">
      <li v-for="tool in TOOLS" :key="tool.id" class="flex min-h-11 items-center gap-3 bg-deep px-3 py-1.5 leading-none">
        <span class="grid w-7 shrink-0 place-items-center"><px-icon :name="tool.icon" style="--px: 2px" /></span>
        <p><span class="text-sun">{{ tool.name }}</span> {{ tool.real }}</p>
        <span v-if="store.day.used[tool.id]" class="ml-auto shrink-0 text-ice"><span class="sr-only">Used today: </span>x{{ store.day.used[tool.id] }}</span>
      </li>
    </ul>

    <div class="mt-5 grid grid-cols-2 gap-3">
      <button type="button" class="frame btn min-h-13 text-2xl leading-none" @click="store.start()">Play again</button>
      <a :href="AUTHOR.site" class="frame btn btn-main grid min-h-13 place-items-center text-center text-2xl leading-none">More by {{ AUTHOR.nick }}</a>
    </div>
    <p class="mt-4 text-center text-lg leading-tight text-ice">The real one is private, so I made this toy.<br>People, places and lava are made up.</p>
  </section>
</template>
