<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue'
import { drawParade, PARADE, STILL } from '../game/parade'

const canvas = useTemplateRef('canvas')
let frame = 0
let observer: ResizeObserver
onMounted(() => {
  const element = canvas.value!
  const ctx = element.getContext('2d')!
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  let time = still ? STILL : 0
  // Whole pixels first, then the browser fits the picture: squares stay square at any size.
  observer = new ResizeObserver(() => {
    const zoom = Math.max(1, Math.ceil((element.clientWidth / PARADE.width) * devicePixelRatio))
    element.width = PARADE.width * zoom
    element.height = PARADE.height * zoom
    ctx.setTransform(zoom, 0, 0, zoom, 0, 0)
    ctx.imageSmoothingEnabled = false
    drawParade(ctx, time)
  })
  observer.observe(element)
  if (still) return
  let last = performance.now()
  const loop = (now: number) => {
    time += Math.min(0.1, (now - last) / 1000)
    last = now
    drawParade(ctx, time)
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
  <canvas ref="canvas" class="block w-full" :style="{ aspectRatio: `${PARADE.width} / ${PARADE.height}` }" aria-hidden="true" />
</template>
