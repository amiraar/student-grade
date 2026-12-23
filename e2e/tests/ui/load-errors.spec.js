import { test, expect, loginAs, selectWithOption } from './fixtures.js'
import { createClass, createExam, createStudent, newTeacher } from '../helpers.js'

// Every page that loads data says so when the server fails, instead of staying empty or claiming
// there is nothing yet. Each test fails one request with a 500 and checks the server's message shows.

// The failed requests are logged by the browser; anything else (an unhandled rejection) still fails
test.use({ allowedErrors: [/Failed to load resource/] })

const MESSAGE = 'Server sedang bermasalah'
const failRequests = (page, url, when = () => true) =>
  page.route(url, (route) =>
    when(new URL(route.request().url())) ? route.fulfill({ status: 500, json: { message: MESSAGE } }) : route.fallback()
  )

const setup = async (request) => {
  const { api, token } = await newTeacher(request)
  const klass = await createClass(api)
  const student = await createStudent(api, klass.id)
  const exam = await createExam(api, klass.id)
  return { api, token, klass, student, exam }
}

test('dashboard', async ({ page, request }) => {
  const { token } = await setup(request)
  await failRequests(page, '**/api/exams?*')
  await loginAs(page, token)
  await page.goto('/')
  await expect(page.getByText(MESSAGE)).toBeVisible()
  await expect(page.getByText('Belum ada ujian.')).toHaveCount(0)
})

test('class list', async ({ page, request }) => {
  const { token } = await setup(request)
  await failRequests(page, '**/api/classes?*')
  await loginAs(page, token)
  await page.goto('/classes')
  await expect(page.getByText(MESSAGE)).toBeVisible()
  await expect(page.getByText('Belum ada kelas.')).toHaveCount(0)
})

test('class detail', async ({ page, request }) => {
  const { token, klass } = await setup(request)
  await failRequests(page, `**/api/classes/${klass.id}/report`)
  await loginAs(page, token)
  await page.goto(`/classes/${klass.id}`)
  await expect(page.getByText(MESSAGE)).toBeVisible()
})

test('student list', async ({ page, request }) => {
  const { token } = await setup(request)
  await failRequests(page, '**/api/students?*')
  await loginAs(page, token)
  await page.goto('/students')
  await expect(page.getByText(MESSAGE)).toBeVisible()
  await expect(page.getByText('Belum ada siswa.')).toHaveCount(0)
})

test('student detail scores', async ({ page, request }) => {
  const { token, student } = await setup(request)
  await failRequests(page, `**/api/students/${student.id}/results?*`)
  await loginAs(page, token)
  await page.goto(`/students/${student.id}`)
  await expect(page.getByText(MESSAGE)).toBeVisible()
  // The student's own data still loaded
  await expect(page.getByRole('heading', { name: student.name })).toBeVisible()
  await expect(page.getByText('Belum ada nilai.')).toHaveCount(0)
})

test('exam list', async ({ page, request }) => {
  const { token } = await setup(request)
  await failRequests(page, '**/api/exams?*')
  await loginAs(page, token)
  await page.goto('/exams')
  await expect(page.getByText(MESSAGE)).toBeVisible()
  await expect(page.getByText('Belum ada ujian.')).toHaveCount(0)
})

test('exam detail', async ({ page, request }) => {
  const { token, exam } = await setup(request)
  await failRequests(page, `**/api/exams/${exam.id}`)
  await loginAs(page, token)
  await page.goto(`/exams/${exam.id}`)
  await expect(page.getByText(MESSAGE)).toBeVisible()
})

test('reports', async ({ page, request }) => {
  const { token } = await setup(request)
  await failRequests(page, '**/api/classes?*')
  await loginAs(page, token)
  await page.goto('/reports')
  await expect(page.getByText(MESSAGE)).toBeVisible()
})

test('answer sheet students', async ({ page, request }) => {
  const { token, exam } = await setup(request)
  await failRequests(page, '**/api/students?*')
  await loginAs(page, token)
  await page.goto(`/exams/${exam.id}/sheet`)
  await expect(page.getByText(MESSAGE)).toBeVisible()
  await expect(page.getByText('Kelas ini belum punya siswa.')).toHaveCount(0)
})

test('grading: class list', async ({ page, request }) => {
  const { token } = await setup(request)
  await failRequests(page, '**/api/classes?*')
  await loginAs(page, token)
  await page.goto('/grade')
  await expect(page.getByText(MESSAGE)).toBeVisible()
  await expect(page.getByText('Belum ada kelas.')).toHaveCount(0)
})

test('grading: picking a class', async ({ page, request }) => {
  const { token, klass } = await setup(request)
  await failRequests(page, '**/api/exams?*')
  await loginAs(page, token)
  await page.goto('/grade')
  await selectWithOption(page, '1. Pilih kelas').selectOption({ label: klass.name })
  await expect(page.getByText(MESSAGE)).toBeVisible()
})

test('grading: picking an exam', async ({ page, request }) => {
  const { token, klass, exam } = await setup(request)
  await failRequests(page, `**/api/exams/${exam.id}/results?*`)
  await loginAs(page, token)
  await page.goto('/grade')
  await selectWithOption(page, '1. Pilih kelas').selectOption({ label: klass.name })
  await selectWithOption(page, '2. Pilih ujian').selectOption(String(exam.id))
  await expect(page.getByText(MESSAGE)).toBeVisible()
})
