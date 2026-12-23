<script setup>
import { computed } from 'vue'
import { m, useReducedMotion } from 'motion-v'

// Page content fades and rises 8 px into place, like the old CSS fade.
// Under reduced motion it only fades: no offset to start from, so nothing moves.
const props = defineProps({
  as: { type: String, default: 'div' }
})
const Tag = computed(() => m[props.as])
const reduceMotion = useReducedMotion()
</script>

<template>
  <component :is="Tag" :initial="{ opacity: 0, y: reduceMotion ? 0 : 8 }" :animate="{ opacity: 1, y: 0 }" :transition="{ duration: 0.6 }">
    <slot />
  </component>
</template>
