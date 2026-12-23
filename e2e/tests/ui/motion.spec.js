import { test, expect, loginAs } from './fixtures.js'
import { newTeacher } from '../helpers.js'

const STILL = new Set(['none', 'matrix(1, 0, 0, 1, 0, 0)'])

// Records the page container's transform on every frame for 1 s from the moment it appears
async function sampleTransforms(page, path) {
  await page.addInitScript(() => {
    window.__transforms = []
    let seenAt = null
    const tick = (now) => {
      const el = document.querySelector('main > *')
      if (el) {
        seenAt ??= now
        window.__transforms.push(getComputedStyle(el).transform)
      }
      if (seenAt === null || now - seenAt < 1000) requestAnimationFrame(tick)
      else window.__sampled = true
    }
    requestAnimationFrame(tick)
  })
  await page.goto(path)
  await page.waitForFunction(() => window.__sampled === true)
  return page.evaluate(() => [...new Set(window.__transforms)])
}

test('pages slide in when motion is allowed', async ({ page, request }) => {
  const { token } = await newTeacher(request)
  await loginAs(page, token)
  const transforms = await sampleTransforms(page, '/classes')
  expect(transforms.some((value) => !STILL.has(value)), transforms.join(' | ')).toBe(true)
})

test('with reduced motion nothing on the page moves', async ({ page, request }) => {
  const { token } = await newTeacher(request)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await loginAs(page, token)
  const transforms = await sampleTransforms(page, '/classes')
  expect(transforms.filter((value) => !STILL.has(value))).toEqual([])
})
