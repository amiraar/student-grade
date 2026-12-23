import { test, expect, loginAs } from './fixtures.js'
import { createClass, createExam, newTeacher } from '../helpers.js'

// The failed requests these tests provoke are logged by the browser; nothing else may go wrong
test.use({ allowedErrors: [/Failed to load resource/] })

test('opening results of an exam that does not exist says so instead of waiting forever', async ({ page, request }) => {
  const { token } = await newTeacher(request)
  await loginAs(page, token)
  await page.goto('/exams/999999/results')
  await expect(page.getByText('Ujian tidak ditemukan')).toBeVisible()
  await expect(page.getByRole('status', { name: 'Memuat sebaran grade' })).toHaveCount(0)
})

test('a failed results list shows a message', async ({ page, request }) => {
  const { api, token } = await newTeacher(request)
  const klass = await createClass(api)
  const exam = await createExam(api, klass.id)
  // Only the list request carries a search parameter; the chart's request does not
  await page.route('**/api/exams/*/results?*', (route) => {
    if (new URL(route.request().url()).searchParams.has('search')) {
      return route.fulfill({ status: 500, json: { message: 'Server sedang bermasalah' } })
    }
    return route.fallback()
  })
  await loginAs(page, token)
  await page.goto(`/exams/${exam.id}/results`)
  await expect(page.getByText('Server sedang bermasalah')).toBeVisible()
  // The rest of the page still loaded
  await expect(page.getByText('Belum ada siswa yang dinilai.')).toBeVisible()
})
