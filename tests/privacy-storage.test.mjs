import { test } from 'node:test'
import assert from 'node:assert/strict'
import { emptyState, parseState } from '../src/shared/storage.ts'

const example = () => ({
  version: 1, language: 'zh',
  calculatedIds: ['c1'],
  courses: [{
    id: 'c1', name: 'ECN 001', units: 4, isPNP: false,
    gradeCutoffs: [{ grade: 'A', min: '90', enabled: true }, { grade: 'F', min: '0', enabled: true }],
    categories: [{ id: 'cat1', name: '期末考试', weight: '100',
      assignments: [{ id: 'a1', name: 'Final', earned: '85', possible: '100', isNA: true }] }]
  }]
})

test('reset defaults contain no data and use English', () => {
  assert.deepEqual(parseState(emptyState()), {version: 1, language: 'en', courses: [], calculatedIds: []})
})

test('round trip preserves Chinese, grades, N/A, and calculated course IDs', () => {
  const state = example()
  assert.deepEqual(parseState(JSON.parse(JSON.stringify(state))), state)
})

test('in-progress empty numerical inputs are preserved', () => {
  const state = example()
  state.courses[0].categories[0].assignments[0].earned = ''
  assert.deepEqual(parseState(state), state)
})

test('invalid version or units are rejected', () => {
  const data = example()
  assert.throws(() => parseState({ ...data, version: 2 }))
  data.courses[0].units = -1
  assert.throws(() => parseState(data))
})

test('unknown fields are not saved; stale course IDs are removed', () => {
  const state = example()
  state.secret = 'not persisted'
  state.calculatedIds.push('missing', 'c1')
  const parsed = parseState(state)
  assert.equal('secret' in parsed, false)
  assert.deepEqual(parsed.calculatedIds, ['c1'])
})
