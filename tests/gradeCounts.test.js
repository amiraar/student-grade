import test from 'node:test'
import assert from 'node:assert/strict'
import { gradeCounts } from '../frontend/src/lib/gradeCounts.js'

test('counts each grade in order A to E, zero when absent', () => {
  assert.deepEqual(gradeCounts([{ grade: 'B' }, { grade: 'A' }, { grade: 'B' }]), [
    { grade: 'A', count: 1 },
    { grade: 'B', count: 2 },
    { grade: 'C', count: 0 },
    { grade: 'D', count: 0 },
    { grade: 'E', count: 0 }
  ])
})

test('no results gives five zeros', () => {
  assert.deepEqual(gradeCounts([]).map((g) => g.count), [0, 0, 0, 0, 0])
})

test('grades outside A to E are ignored', () => {
  assert.deepEqual(gradeCounts([{ grade: 'Z' }, { grade: null }, { grade: 'E' }]).map((g) => g.count), [0, 0, 0, 0, 1])
})
