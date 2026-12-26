<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { resultOf, type Grade } from '../game/day'
import { useDay } from '../stores/day'

const store = useDay()
// The day is over: these numbers do not change any more.
const { rows, total, grade } = resultOf(store.day)
const lost = grade === 'F'

const WORDS: Record<Grade, { title: string; text: string }> = {
  S: { title: 'Legendary!', text: 'Everybody wants to travel with you.' },
  A: { title: 'What a day!', text: 'Your team sends you a postcard.' },
  B: { title: 'Well done!', text: 'Everybody is home for dinner.' },
  C: { title: 'Not bad!', text: 'A few scratches, many stories.' },
  D: { title: 'Phew!', text: 'You made it, just about.' },
  F: { title: 'Game over', text: `The team gave up at ${store.clock}.` },
}
const words = WORDS[grade]

/** One row after the other, then the total, then the grade. Times in milliseconds. */
const ROW = 600
const COUNT = 420
const TOTAL_AT = 400 + rows.length * ROW
const GRADE_AT = TOTAL_AT + 1000
const elapsed = ref(0)
const counted = (value: number, from: number) => Math.round(value * Math.min(1, Math.max(0, (elapsed.value - from) / COUNT)))
const table = computed(() => rows.map((row, i) => {
  const from = 400 + i * ROW
  return { ...row, shown: elapsed.value >= from, value: counted(row.points, from + 120) }
}))
const sum = computed(() => counted(total, TOTAL_AT + 120))
const graded = computed(() => elapsed.value >= GRADE_AT)

let frame = 0
function skip() {
  cancelAnimationFrame(frame)
  elapsed.value = Infinity
}
onMounted(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return skip()
  const start = performance.now()
  const loop = (now: number) => {
    elapsed.value = now - start
    if (!graded.value) frame = requestAnimationFrame(loop)
  }
  frame = requestAnimationFrame(loop)
})
onBeforeUnmount(() => cancelAnimationFrame(frame))

/** Confetti after a good day, rain after a bad one. */
const bits = Array.from({ length: lost ? 22 : 26 }, (_, i) => ({
  left: `${(i * 37 + 5) % 100}%`,
  animationDelay: `-${((i * 0.37) % 2).toFixed(2)}s`,
  animationDuration: `${(lost ? 0.7 : 2) + (i % 5) * (lost ? 0.08 : 0.25)}s`,
  background: lost ? '#8aa0e8' : ['#ffcf57', '#84e7bf', '#ff8d7f', '#ffffff'][i % 4],
}))
</script>

<template>
  <section class="frame arrive m-auto w-[min(30rem,calc(100%-1rem))] p-4 sm:p-5" :class="lost ? '[--edge:#ff8d7f]!' : '[--edge:#ffcf57]!'" aria-label="End of the day" @click="skip">
    <div class="relative overflow-hidden" :class="lost ? 'bg-[#3a2347]' : 'bg-[#5a68b8]'" aria-hidden="true">
      <span v-for="(bit, i) in bits" :key="i" class="fall absolute top-0" :class="lost ? 'h-3 w-0.5' : 'size-1.5'" :style="bit" />
      <div class="relative flex justify-between px-3 pt-6"><px-person v-for="(item, i) in Object.values(store.day.people)" :key="item.id" :look="item.id" :mood="lost ? 'worried' : 'happy'" class="[--px:2.5px] sm:[--px:3px]" :class="!lost && 'cheer'" :style="{ animationDelay: `${(i % 3) * 0.15}s` }" /></div>
    </div>

    <div class="mt-4 flex items-center gap-4">
      <div class="mr-auto">
        <h1 class="text-4xl leading-none sm:text-5xl sm:leading-none" :class="lost ? 'text-coral' : 'text-sun'">{{ words.title }}</h1>
        <p class="mt-1 leading-none">{{ words.text }}</p>
      </div>
      <!-- The empty place first, then the seal lands on it. -->
      <px-seal :letter="grade" :empty="!graded" class="-my-2.5 shrink-0 [--px:2.5px] sm:-my-1 sm:[--px:3px]" aria-hidden="true" />
    </div>

    <p class="sr-only" role="status">Grade {{ grade }}, {{ total }} points. {{ rows.map(row => `${row.label}: ${row.count}`).join(', ') }}.</p>
    <div class="mt-4 grid gap-1.5" aria-hidden="true">
      <div v-for="row in table" :key="row.label" class="flex h-10 items-center gap-3 bg-deep px-3 leading-none">
        <template v-if="row.shown">
          <span class="grid w-7 place-items-center"><px-icon :name="row.icon" style="--px: 1.75px" /></span>
          <span class="arrive">{{ row.label }}</span><span class="text-ice">x{{ row.count }}</span>
          <span class="ml-auto tabular-nums text-sun">{{ row.value }}</span>
        </template>
      </div>
      <div class="flex h-12 items-center gap-3 bg-line px-3 text-3xl leading-none">
        <template v-if="elapsed >= TOTAL_AT"><span class="arrive">Total</span><span class="ml-auto tabular-nums text-sun">{{ sum }}</span><px-icon name="coin" style="--px: 2.5px" /></template>
      </div>
    </div>

    <div class="mt-5 grid grid-cols-2 gap-3">
      <button type="button" class="frame btn min-h-13 text-2xl leading-none" @click.stop="store.start()">Play again</button>
      <button type="button" class="frame btn btn-main min-h-13 text-2xl leading-none" @click.stop="store.real = true">Is this job real?</button>
    </div>
  </section>
</template>
