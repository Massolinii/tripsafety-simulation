<script setup lang="ts">
defineProps<{ down?: boolean }>()
</script>

<template>
  <svg aria-hidden="true" viewBox="0 0 24 24" shape-rendering="crispEdges" class="shrink-0" fill="#10142f">
    <path d="M4 0h16v1h2v2h1v15h-1v2h-2v1h-6v1h-2v1h-2v1H8v-3H4v-1H2v-2H1V3h1V1h2z" />
    <path :fill="down ? '#cc5360' : '#34958e'" d="M4 2h16v1h1v15h-1v1h-7v1h-2v1H10v-2H4v-1H3V3h1z" />
    <path :fill="down ? '#ff8d7f' : '#84e7bf'" d="M4 2h16v1h1v13h-1v1H4v-1H3V3h1z" />
    <path fill="#fff" opacity=".8" d="M4 3h6v1H5v2H4zm13 0h2v1h-2z" />
    <g :transform="down ? 'translate(0 21) scale(1 -1)' : undefined">
      <path d="M5 9h5V8h1V6h1V4h3v1h1v4h3v1h1v4h-1v2h-1v1h-7v-1H9v1H5z" />
      <path fill="#fff" d="M10 10h1V9h1V7h1V5h1v1h1v3h-1v1h4v1h1v2h-1v2h-1v1h-6v-1h-1z" />
      <path fill="#b4cdfb" d="M10 13h1v1h6v-1h1v2h-1v1h-6v-1h-1z" />
      <path fill="#5a68b8" d="M6 10h3v6H6z" />
      <path fill="#b4cdfb" d="M6 10h1v5H6z" />
    </g>
  </svg>
</template>
