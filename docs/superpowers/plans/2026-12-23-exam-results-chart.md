# Exam Results Chart and Motion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A grade-distribution bar chart (A–E) on the Exam Results page, and Motion-driven page entry and list stagger that stay still under reduced motion.

**Architecture:** A pure `gradeCounts()` helper turns the results the page already loads into five counts. A `GradeChart` component renders them with the shadcn-vue chart (Unovis underneath). A `PageEnter` component built on `motion-v` replaces the CSS `fade-in` class; `MotionConfig reducedMotion="user"` in `App.vue` and Unovis `duration: 0` keep things still for users who ask for reduced motion.

**Tech Stack:** Vue 3 (JavaScript), Vite 8, Tailwind 4, `motion-v` 2.15.0, shadcn-vue chart (`@unovis/ts` / `@unovis/vue` 1.9.x, `reka-ui`, `@vueuse/core`), Node test runner, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-23-exam-results-chart-design.md`

## Global Constraints

- No backend or API change; chart data comes from `GET /api/exams/:id/results?per_page=200`, the request `loadExam()` in `ExamResults.vue` already makes.
- No restyling of other components; the only CSS additions are the `--chart-1` … `--chart-5` variables and removal of the `.fade-in` rules.
- JavaScript only: `components.json` has `"typescript": false`; no `.ts` files added to `frontend/src`.
- All user-visible text in Indonesian.
- Reduced motion: nothing moves (no transform animation); opacity may still change.
- Existing E2E suite (axe colour contrast, 360 px phone, all pages) keeps passing.

## Review Focus

- More than 200 graded students: counts cover only the first 200 rows the page loads. Acceptable for class sizes in this app; the chart's label must not claim a total it did not count (label lists per-grade counts only).
- A grade filter or search on the page must not change the chart (it reflects the whole exam). Test in Task 2.
- A result row with a grade outside A–E (bad data) must not break the chart; it is ignored. Test in Task 1.
- Screen readers: the SVG chart needs a text alternative with the counts. Test in Task 2 (`role="img"` + `aria-label`).
- Phone width 360 px: the chart must not overflow horizontally. Covered by the existing `mobile.spec.js` "every page fits" test once the chart is on the page; run it in Task 2.

---

### Task 1: `gradeCounts` helper

**Files:**
- Create: `frontend/src/lib/gradeCounts.js`
- Test: `tests/gradeCounts.test.js`

**Interfaces:**
- Produces: `gradeCounts(results: Array<{ grade: string }>) -> Array<{ grade: 'A'|'B'|'C'|'D'|'E', count: number }>`, always 5 items in order A, B, C, D, E.

- [ ] **Step 1: Write the failing test** (pattern of `tests/answerKey.test.js`)

```js
test('counts each grade in order A to E, zero when absent', () => {
  assert.deepEqual(gradeCounts([{ grade: 'B' }, { grade: 'A' }, { grade: 'B' }]), [
    { grade: 'A', count: 1 }, { grade: 'B', count: 2 }, { grade: 'C', count: 0 }, { grade: 'D', count: 0 }, { grade: 'E', count: 0 }
  ])
})
test('no results gives five zeros', () => {
  assert.deepEqual(gradeCounts([]).map((g) => g.count), [0, 0, 0, 0, 0])
})
test('grades outside A to E are ignored', () => {
  assert.deepEqual(gradeCounts([{ grade: 'Z' }, { grade: null }, { grade: 'E' }]).map((g) => g.count), [0, 0, 0, 0, 1])
})
```

- [ ] **Step 2: Run** `npm test` from the repo root. Expected: FAIL, cannot find `frontend/src/lib/gradeCounts.js`.
- [ ] **Step 3: Implement** `gradeCounts` in `frontend/src/lib/gradeCounts.js` (plain ESM, no imports).
- [ ] **Step 4: Run** `npm test`. Expected: all tests pass (22 existing + 3 new).
- [ ] **Step 5: Commit** `feat(results): count results per grade`

### Task 2: shadcn-vue chart setup and `GradeChart` on Exam Results

**Files:**
- Create: `frontend/jsconfig.json` (`"compilerOptions": { "baseUrl": ".", "paths": { "@/*": ["./src/*"] } }`)
- Create: `frontend/components.json` (fields per shadcn-vue `03.components-json.md`; `"typescript": false`, `tailwind.css: "src/style.css"`, aliases `components: "@/components"`, `ui: "@/components/ui"`, `utils: "@/lib/utils"`)
- Modify: `frontend/vite.config.js` (add `resolve.alias` `'@'` → `fileURLToPath(new URL('./src', import.meta.url))`)
- Create (by CLI): `frontend/src/components/ui/chart/*`, `frontend/src/lib/utils.js`
- Create: `frontend/src/components/GradeChart.vue`
- Modify: `frontend/src/pages/ExamResults.vue`, `frontend/src/style.css` (only `--chart-1` … `--chart-5`)
- Test: `e2e/tests/ui/grade-chart.spec.js`

**Interfaces:**
- Consumes: `gradeCounts` (Task 1).
- Produces: `<GradeChart :counts="Array<{grade, count}>" />`. Root element has `role="img"` and `aria-label` exactly `Sebaran grade: A {n} siswa, B {n} siswa, C {n} siswa, D {n} siswa, E {n} siswa`. When every count is 0 it renders only `<p>Belum ada siswa yang dinilai.</p>` (no `role="img"`). Exposes no events.

- [ ] **Step 1: Write the failing E2E tests** in `e2e/tests/ui/grade-chart.spec.js` (setup via `newTeacher`, `createClass`, `createStudent`, `createExam`, `answers`, `loginAs` as in `manage.spec.js`)

```js
test('results page shows how many students got each grade', async ({ page, request }) => {
  // three students graded: ABCDE/BS/AB = 100 (A), ABCDA/BS/AB = 86 (B) twice
  await page.goto(`/exams/${exam.id}/results`)
  await expect(page.getByRole('img', { name: 'Sebaran grade: A 1 siswa, B 2 siswa, C 0 siswa, D 0 siswa, E 0 siswa' })).toBeVisible()
  await page.getByRole('combobox').selectOption('A') // grade filter
  await expect(page.getByRole('img', { name: /B 2 siswa/ })).toBeVisible() // chart ignores the filter
})
test('results page without graded students shows a message instead of the chart', async ({ page, request }) => {
  await page.goto(`/exams/${exam.id}/results`)
  await expect(page.getByText('Belum ada siswa yang dinilai.')).toBeVisible()
  await expect(page.getByRole('img', { name: /Sebaran grade/ })).toHaveCount(0)
})
```

- [ ] **Step 2: Run** `cd e2e && npx playwright test --project=desktop grade-chart`. Expected: both FAIL (no such element).
- [ ] **Step 3: Set up shadcn-vue** — write `jsconfig.json`, `components.json`, the Vite alias; run `cd frontend && npx shadcn-vue@latest add chart`. Then `git diff`: keep the chart files, `lib/utils.js`, the new dependencies in `package.json`/lockfile and the `--chart-*` variables; revert any other change to `style.css` or existing files. If the CLI cannot run non-interactively, follow the docs' manual path instead: `npm install @unovis/ts @unovis/vue reka-ui @vueuse/core clsx tailwind-merge`, copy `apps/v4/registry/new-york-v4/ui/chart/*` from unovue/shadcn-vue (dev branch) with TypeScript annotations removed, and add the `--chart-*` block from the chart docs.
- [ ] **Step 4: Implement** `GradeChart.vue`: `ChartContainer` + `VisXYContainer` (`:data="counts"`, `:duration` 0 when `window.matchMedia('(prefers-reduced-motion: reduce)').matches`, otherwise left to Unovis' default) + `VisGroupedBar` (`x` = index, `y` = count) + `VisAxis type="x"` labelled A–E + `ChartTooltip`/`ChartCrosshair` showing the count, following the "Usage" section of shadcn-vue `components/chart.md`. In `ExamResults.vue` keep the rows from `allResultsRes` in a new `allResults` ref inside `loadExam()` and render `<GradeChart :counts="gradeCounts(allResults)" />` between the filters and the result list.
- [ ] **Step 5: Run** `npx playwright test --project=desktop grade-chart` → PASS; then `npx playwright test contrast mobile` → PASS (axe, 360 px width); `cd frontend && npm run build` → succeeds.
- [ ] **Step 6: Check by hand** with the run skill: hover a bar, the count appears; on first load the bars grow in (Unovis documents `duration` for data-update transitions; first-render animation is unverified, so if bars do not grow in, report it rather than adding a workaround); screenshot attached to the PR.
- [ ] **Step 7: Commit** `feat(results): grade distribution chart with shadcn-vue`

### Task 3: Motion page entry and result stagger

**Files:**
- Create: `frontend/src/components/PageEnter.vue`
- Modify: `frontend/src/App.vue` (wrap the layout in `<MotionConfig reducedMotion="user">`), the 13 pages that use `class="… fade-in"` (replace that element with `<PageEnter class="…">` keeping other classes and `v-if`), `frontend/src/pages/ExamResults.vue` (stagger), `frontend/src/style.css` (remove `.fade-in` and `@keyframes fade-in`), `frontend/package.json` (`motion-v`)
- Test: `e2e/tests/ui/motion.spec.js`

**Interfaces:**
- Consumes: nothing from earlier tasks.
- Produces: `<PageEnter>`: a `motion.div` from `motion-v` with `:initial="{ opacity: 0, y: 8 }"`, `:animate="{ opacity: 1, y: 0 }"`, `:transition="{ duration: 0.6 }"` (same feel as the old `fade-in`: 0.6 s, 8 px), default slot.

- [ ] **Step 1: Write the failing E2E tests** in `e2e/tests/ui/motion.spec.js`. Helper: from the moment of navigation, sample `getComputedStyle(document.querySelector('main > *')).transform` on every animation frame for 800 ms and return the distinct values.

```js
test('pages slide in when motion is allowed', async ({ page }) => {
  // no emulation: expect at least one sampled transform that is not 'none' / identity
})
test('with reduced motion nothing on the page moves', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  // expect every sampled transform to be 'none' or 'matrix(1, 0, 0, 1, 0, 0)'
})
```

- [ ] **Step 2: Run** `npx playwright test --project=desktop motion`. Expected: first PASSES on the old CSS `fade-in` (proves the sampler sees movement), second FAILS (CSS `fade-in` ignores reduced motion).
- [ ] **Step 3: Implement** — `npm install motion-v` in `frontend`; `PageEnter.vue`; `MotionConfig` in `App.vue`; replace every `fade-in` usage; remove the CSS rules. In `ExamResults.vue` wrap each result row in `motion.div` with `:initial="{ opacity: 0, y: 6 }"`, `:animate="{ opacity: 1, y: 0 }"`, `:transition="{ delay: Math.min(index, 10) * 0.04 }"`.
- [ ] **Step 4: Run** `npx playwright test --project=desktop motion` → both PASS; `grep -rn "fade-in" frontend/src` → no matches; `npm run build` → succeeds.
- [ ] **Step 5: Run the full suite** `cd e2e && npx playwright test` → all pass (contrast waits for running animations; mobile width).
- [ ] **Step 6: Commit** `feat(ui): page entry and list motion with motion-v, still under reduced motion`
