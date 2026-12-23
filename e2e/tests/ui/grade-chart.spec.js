import { test, expect, loginAs, selectWithOption } from './fixtures.js'
import { answers, createClass, createExam, createStudent, newTeacher } from '../helpers.js'

test('results page shows how many students got each grade', async ({ page, request }) => {
  const { api, token } = await newTeacher(request)
  const klass = await createClass(api)
  const exam = await createExam(api, klass.id)
  // STANDARD_KEY, weights 70/20/10: ABCDE/BS/AB = 100 (A); ABCDA/BS/AB = 56 + 20 + 10 = 86 (B)
  const sheets = [
    { name: 'Ayu Sempurna', pg: 'ABCDE' },
    { name: 'Bima Baik', pg: 'ABCDA' },
    { name: 'Bunga Baik', pg: 'ABCDA' }
  ]
  for (const sheet of sheets) {
    const student = await createStudent(api, klass.id, { name: sheet.name })
    const graded = await api.post('/grade', { exam_id: exam.id, student_id: student.id, answers: { pg: answers(sheet.pg), bs: answers('BS'), mj: answers('AB') } })
    expect(graded.status).toBe(200)
  }

  await loginAs(page, token)
  await page.goto(`/exams/${exam.id}/results`)
  await expect(page.getByRole('img', { name: 'Sebaran grade: A 1 siswa, B 2 siswa, C 0 siswa, D 0 siswa, E 0 siswa' })).toBeVisible()

  // The chart shows the whole exam, not the filtered list
  await selectWithOption(page, 'Semua grade').selectOption('A')
  await expect(page.getByText('Bima Baik')).toBeHidden()
  await expect(page.getByRole('img', { name: 'Sebaran grade: A 1 siswa, B 2 siswa, C 0 siswa, D 0 siswa, E 0 siswa' })).toBeVisible()
})

test('results page without graded students shows a message instead of the chart', async ({ page, request }) => {
  const { api, token } = await newTeacher(request)
  const klass = await createClass(api)
  await createStudent(api, klass.id)
  const exam = await createExam(api, klass.id)

  await loginAs(page, token)
  await page.goto(`/exams/${exam.id}/results`)
  // The ungraded list is filled by the same load as the chart: once it shows, loading is over
  await expect(page.getByRole('heading', { name: 'Belum dinilai (1)' })).toBeVisible()
  await expect(page.getByText('Belum ada siswa yang dinilai.')).toBeVisible()
  await expect(page.getByRole('img', { name: /Sebaran grade/ })).toHaveCount(0)
})

// One A and two B results, graded through the API
const gradedExam = async (request) => {
  const { api, token } = await newTeacher(request)
  const klass = await createClass(api)
  const exam = await createExam(api, klass.id)
  for (const [name, pg] of [['Ayu Sempurna', 'ABCDE'], ['Bima Baik', 'ABCDA'], ['Bunga Baik', 'ABCDA']]) {
    const student = await createStudent(api, klass.id, { name })
    const graded = await api.post('/grade', { exam_id: exam.id, student_id: student.id, answers: { pg: answers(pg), bs: answers('BS'), mj: answers('AB') } })
    expect(graded.status).toBe(200)
  }
  return { exam, token }
}

const CHART = 'Sebaran grade: A 1 siswa, B 2 siswa, C 0 siswa, D 0 siswa, E 0 siswa'

// Drawn bar heights in grade order, read from the SVG
const barHeights = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[role="img"] svg *')]
      .filter((el) => [...el.classList].some((name) => name.endsWith('-bar')))
      .sort((a, b) => a.getBBox().x - b.getBBox().x)
      .map((el) => Math.round(el.getBBox().height))
  )

test('the chart draws one bar per grade and hovering a bar shows its count', async ({ page, request }) => {
  const { exam, token } = await gradedExam(request)
  await loginAs(page, token)
  await page.goto(`/exams/${exam.id}/results`)
  await expect(page.getByRole('img', { name: CHART })).toBeVisible()

  // Bars grow in: wait until they settle, then B (2) is twice A (1) and C to E are flat
  await expect.poll(async () => {
    const [a, b, c, d, e] = await barHeights(page)
    return a > 0 && Math.abs(b - 2 * a) <= 1 && c === 0 && d === 0 && e === 0
  }).toBe(true)

  const bars = await page.evaluate(() =>
    [...document.querySelectorAll('[role="img"] svg *')]
      .filter((el) => [...el.classList].some((name) => name.endsWith('-bar')))
      .map((el) => { const box = el.getBoundingClientRect(); return { x: box.x + box.width / 2, y: box.y + box.height / 2 } })
      .sort((a, b) => a.x - b.x)
  )
  await page.mouse.move(bars[1].x, bars[1].y)
  const tip = page.getByText('Grade B', { exact: true })
  await expect(tip).toBeVisible()
  await expect(tip.locator('xpath=ancestor::div[contains(@class, "bg-white")][1]')).toContainText('2')
})

test('the chart fits a 360 px phone screen once it is drawn', async ({ page, request }) => {
  const { exam, token } = await gradedExam(request)
  await page.setViewportSize({ width: 360, height: 740 })
  await loginAs(page, token)
  await page.goto(`/exams/${exam.id}/results`)
  await expect(page.getByRole('img', { name: CHART })).toBeVisible()
  await expect.poll(async () => (await barHeights(page)).length).toBe(5)
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow, `page wider than the screen by ${overflow}px`).toBeLessThanOrEqual(0)
})

test('while the results load the chart area waits instead of saying nobody is graded', async ({ page, request }) => {
  const { exam, token } = await gradedExam(request)
  // Hold the class's student list: the chart's data arrives with it
  let release
  const held = new Promise((resolve) => { release = resolve })
  await page.route('**/api/students?*', async (route) => { await held; await route.continue() })
  await loginAs(page, token)
  await page.goto(`/exams/${exam.id}/results`)
  await expect(page.getByText('Ayu Sempurna')).toBeVisible()
  await expect(page.getByRole('status', { name: 'Memuat sebaran grade' })).toBeVisible()
  await expect(page.getByText('Belum ada siswa yang dinilai.')).toHaveCount(0)

  release()
  await expect(page.getByRole('img', { name: CHART })).toBeVisible()
  await expect(page.getByRole('status', { name: 'Memuat sebaran grade' })).toHaveCount(0)
})

test('typing in the search leaves the drawn chart untouched', async ({ page, request }) => {
  const { exam, token } = await gradedExam(request)
  await loginAs(page, token)
  await page.goto(`/exams/${exam.id}/results`)
  await expect(page.getByRole('img', { name: CHART })).toBeVisible()
  // B is twice A all through the grow-in, so wait for the bars to stop moving: same heights on two reads, no transition running
  let previous = ''
  await expect.poll(async () => {
    const heights = JSON.stringify(await barHeights(page))
    const animating = await page.locator('[role="img"] svg [animating]').count()
    const settled = heights === previous && animating === 0 && JSON.parse(heights)[0] > 0
    previous = heights
    return settled
  }, { intervals: [250] }).toBe(true)

  // Record every change to the chart's SVG from here on
  await page.evaluate(() => {
    window.chartChanges = 0
    new MutationObserver((records) => { window.chartChanges += records.length })
      .observe(document.querySelector('[role="img"] svg'), { subtree: true, attributes: true, childList: true, characterData: true })
  })
  await page.getByPlaceholder('Cari siswa').pressSequentially('Ayu')
  await expect(page.getByText('Bima Baik')).toBeHidden()
  // Give a redraw time to start: Unovis renders on the next frame and bars move for 600 ms
  await page.waitForTimeout(1000)
  expect(await page.evaluate(() => window.chartChanges)).toBe(0)
})
