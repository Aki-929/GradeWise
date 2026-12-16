import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { createDefaultCutoffs } from '../src/renderer/src/types/course.ts'
import { calculateCategoryScore, calculateCourseGrade } from '../src/renderer/src/utils/gradeCalculator.ts'

// Native Node test runner does not resolve extensionless TypeScript imports;
// test the application's same GPA source with the import explicitly resolved.
const gpaURL = new URL('../src/renderer/src/utils/gpaCalculator.ts', import.meta.url)
const gradeURL = new URL('./gradeCalculator.ts', gpaURL)
const gpaJS = stripTypeScriptTypes(readFileSync(gpaURL, 'utf8'))
  .replace("'./gradeCalculator'", JSON.stringify(gradeURL.href))
const { calculateUCGPA, getDisplayGrade } = await import('data:text/javascript;base64,' + Buffer.from(gpaJS).toString('base64'))
const assignment = (earned, possible = '100', isNA = false) => ({ id: crypto.randomUUID(), name: 'Test', earned, possible, isNA })
const category = (weight, assignments) => ({ id: crypto.randomUUID(), name: 'Test', weight, assignments })
const course = (id, units, score, isPNP = false) => ({
  id, name: 'Test', units, isPNP, gradeCutoffs: createDefaultCutoffs(), categories: [category('100', [assignment(score)])]
})
test('N/A marks are excluded, including their possible points', () => {
  const result = calculateCategoryScore([assignment('85'), assignment('90'), assignment('80', '100', true)])
  assert.equal(result.percentage, 87.5)
})
test('ungraded category weights are normalized', () => {
  const c = course('a', 4, '90')
  c.categories = [category('20', [assignment('90')]), category('10', [assignment('100')]),
    category('40', [assignment('80')]), category('30', [assignment('', '100', true)])]
  const result = calculateCourseGrade(c)
  assert.equal(result.status, 'ready')
  assert.equal(result.isFinal, false)
  assert.equal(result.gradedWeight, 70)
  assert.ok(Math.abs(result.percentage - 85.71428571428571) < 1e-9)
})
test('invalid weights, empty active scores, and invalid cutoffs prevent calculation', () => {
  const c = course('a', 4, '90')
  c.categories[0].weight = '99'
  assert.equal(calculateCourseGrade(c).status, 'invalid')
  c.categories[0].weight = '100'
  c.categories[0].assignments[0].earned = ''
  assert.equal(calculateCourseGrade(c).status, 'invalid')
  c.categories[0].assignments[0].earned = '90'
  c.gradeCutoffs[1].min = '98'
  assert.equal(calculateCourseGrade(c).status, 'invalid')
})
test('UC GPA uses units, excludes P/NP, and counts F units', () => {
  const cs = [course('a', 4, '95'), course('b', 3, '85'), course('c', 5, '92'), course('d', 4, '91', true)]
  const ids = cs.map(c => c.id)
  assert.equal(calculateUCGPA(cs, ids).gpa, 3.625)
  cs.push(course('f', 4, '0'))
  assert.equal(calculateUCGPA(cs, [...ids, 'f']).gpa, 2.71875)
  assert.equal(getDisplayGrade('C-', true), 'P')
  assert.equal(getDisplayGrade('D+', true), 'NP')
})
