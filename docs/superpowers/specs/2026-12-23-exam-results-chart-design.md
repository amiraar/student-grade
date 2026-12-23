# Exam results chart and motion: design

Approved by the owner on 2026-12-23.

## Intent

Help a teacher read an exam's results at a glance, and make page changes feel smoother, using the libraries the owner picked: Motion for Vue (`motion-v`) and the chart from shadcn-vue (the community Vue port of shadcn/ui, built on Unovis).

## Goals

- One bar chart on the Exam Results page: how many students got each grade, A to E, above the student list.
- Hovering a bar shows its count.
- No graded students yet: a message in place of the chart.
- Motion replaces the CSS `fade-in` when a page opens; result list items appear one after another; chart bars grow in on load.
- Users who chose reduced motion in their system see no movement.

## Non-goals

- No new pages, no backend or API change: the chart uses the results the page already loads (`GET /api/exams/:id/results?per_page=200`).
- No restyling of other components.
- No Anime.js (owner chose Motion only), no React.

## Constraints

- Frontend is Vue 3, JavaScript (no TypeScript), Vite, Tailwind 4.
- shadcn/ui itself is React-only; shadcn-vue supports JavaScript via `"typescript": false` in `components.json` and path aliases in `jsconfig.json` (its docs, `03.components-json.md`). Its Vite guide is written for TypeScript, so setup follows the JavaScript options.
- `motion-v` lists peers `vue >=3.0.0` and `@vueuse/core >=10.0.0` (npm, version 2.15.0).
- Existing E2E tests (contrast with axe, 360 px phone width, Indonesian labels) must keep passing.

## Approaches

1. **shadcn-vue chart (Unovis) + motion-v** (chosen by the owner): composable chart parts matching shadcn's design, Vue-native animation components.
2. Plain Unovis or a chart drawn with CSS bars, CSS-only animation: fewer dependencies, but not the libraries the owner asked for.
3. shadcn/ui React chart mounted in Vue: rejected, heavy and awkward.

## Left to the builder

- Exact colours per grade, within the contrast the axe test requires.
- Whether the stagger uses a Motion variant or per-item delay.
- How reduced motion is wired (Motion's own setting or a media query), as long as nothing moves.
