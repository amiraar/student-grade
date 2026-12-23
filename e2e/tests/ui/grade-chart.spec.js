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
  await expect(page.getByText('Belum ada siswa yang dinilai.')).toBeVisible()
  await expect(page.getByRole('img', { name: /Sebaran grade/ })).toHaveCount(0)
})
