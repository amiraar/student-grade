<script setup>
import { computed } from 'vue'
import { VisAxis, VisGroupedBar, VisXYContainer } from '@unovis/vue'
import { useReducedMotion } from 'motion-v'
import { ChartContainer, ChartCrosshair, ChartTooltip, ChartTooltipContent, componentToString } from '@/components/ui/chart'

// counts: [{ grade: 'A', count: 1 }, ...] for A to E, from gradeCounts()
// total: how many results were counted, so saved results without an A to E grade are told apart from none
const props = defineProps({
  counts: { type: Array, required: true },
  total: { type: Number, required: true }
})

const chartConfig = {
  count: { label: 'Siswa', color: 'var(--chart-1)' }
}

const hasResults = computed(() => props.counts.some((item) => item.count > 0))
const label = computed(() => `Sebaran grade: ${props.counts.map((item) => `${item.grade} ${item.count} siswa`).join(', ')}`)
const positions = computed(() => props.counts.map((_, i) => i))
const highest = computed(() => Math.max(...props.counts.map((item) => item.count)))

// Bars appear without movement for people who asked their system for less motion (same source as the page motion)
const reduceMotion = useReducedMotion()

const tooltip = componentToString(chartConfig, ChartTooltipContent, {
  labelFormatter: (i) => `Grade ${props.counts[i]?.grade ?? ''}`,
  class: 'border-slate-200 bg-white text-slate-900'
})
</script>

<template>
  <div v-if="hasResults" role="img" :aria-label="label">
    <ChartContainer :config="chartConfig" class="aspect-auto h-56" aria-hidden="true">
      <VisXYContainer :data="counts" :duration="reduceMotion ? 0 : undefined" :x-domain="[-0.5, counts.length - 0.5]" :y-domain="[0, highest]">
        <VisGroupedBar :x="(_, i) => i" :y="(d) => d.count" :color="chartConfig.count.color" :rounded-corners="4" :group-max-width="48" :bar-min-height="0" />
        <VisAxis type="x" :tick-values="positions" :tick-format="(i) => counts[i]?.grade ?? ''" :grid-line="false" :domain-line="false" />
        <VisAxis type="y" :num-ticks="Math.min(highest, 4)" :tick-format="(v) => (Number.isInteger(v) ? String(v) : '')" :domain-line="false" />
        <ChartTooltip />
        <ChartCrosshair :template="tooltip" :color="chartConfig.count.color" />
      </VisXYContainer>
    </ChartContainer>
  </div>
  <p v-else-if="total > 0" class="text-sm text-slate-500">Tidak ada hasil dengan grade A–E untuk digambar.</p>
  <p v-else class="text-sm text-slate-500">Belum ada siswa yang dinilai.</p>
</template>
