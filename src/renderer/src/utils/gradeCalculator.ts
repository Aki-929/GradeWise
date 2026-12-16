import type { Assignment, Course, GradeCutoff } from '../types/course'

export interface CategoryResult {
  status: 'empty' | 'invalid' | 'ready'
  percentage: number | null
}
export type CourseGradeResult =
  | { status: 'invalid' | 'empty'; message: string }
  | { status: 'ready'; percentage: number; letterGrade: string; gradedWeight: number; isFinal: boolean }

export function isValidAssignment(a: Assignment): boolean {
  if (a.isNA) return true
  const earned = Number(a.earned), possible = Number(a.possible)
  return a.name.trim() !== '' && a.earned.trim() !== '' && a.possible.trim() !== '' &&
    Number.isFinite(earned) && Number.isFinite(possible) && earned >= 0 && possible > 0 && earned <= possible
}

export function calculateCategoryScore(assignments: Assignment[]): CategoryResult {
  const completed = assignments.filter(a => !a.isNA)
  if (!completed.length) return { status: 'empty', percentage: null }
  if (!completed.every(isValidAssignment)) return { status: 'invalid', percentage: null }
  const earned = completed.reduce((sum, a) => sum + Number(a.earned), 0)
  const possible = completed.reduce((sum, a) => sum + Number(a.possible), 0)
  if (!Number.isFinite(earned) || !Number.isFinite(possible) || possible <= 0) {
    return { status: 'invalid', percentage: null }
  }
  return { status: 'ready', percentage: earned / possible * 100 }
}

export function validateCutoffs(cutoffs: GradeCutoff[]): boolean {
  const active = cutoffs.filter(c => c.enabled)
  const last = active[active.length - 1]
  if (!last || last.grade !== 'F' || Number(last.min) !== 0) return false
  const validGrades = ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'F']
  return active.every((c, i) => {
    const value = Number(c.min), rank = validGrades.indexOf(c.grade)
    return c.min.trim() !== '' && Number.isFinite(value) && value >= 0 && value <= 100 && rank >= 0 &&
      (i === 0 || (Number(active[i - 1].min) > value && validGrades.indexOf(active[i - 1].grade) < rank))
  })
}
export function calculateLetterGrade(percentage: number, cutoffs: GradeCutoff[]): string {
  return cutoffs.find(c => c.enabled && percentage + 1e-9 >= Number(c.min))?.grade ?? 'F'
}
export function calculateCourseGrade(course: Course): CourseGradeResult {
  if (!validateCutoffs(course.gradeCutoffs)) return { status: 'invalid', message: 'Please fix the grade cutoffs.' }
  if (!course.categories.length) return { status: 'empty', message: 'Add at least one category.' }
  if (!course.categories.every(c => c.name.trim() && c.weight.trim() && Number.isFinite(Number(c.weight)) &&
    Number(c.weight) >= 0 && Number(c.weight) <= 100)) {
    return { status: 'invalid', message: 'Please check category names and weights.' }
  }
  const total = course.categories.reduce((sum, c) => sum + Number(c.weight), 0)
  if (Math.abs(total - 100) >= 1e-6) return { status: 'invalid', message: 'Category weights must add up to 100%.' }
  let weighted = 0, gradedWeight = 0, isFinal = true
  for (const c of course.categories) {
    const weight = Number(c.weight)
    if (!weight) continue
    const assignments = c.assignments ?? []
    const result = calculateCategoryScore(assignments)
    if (result.status === 'invalid') return { status: 'invalid', message: 'Please check assignments in ' + c.name + '.' }
    if (result.percentage === null) { isFinal = false; continue }
    if (assignments.some(a => a.isNA)) isFinal = false
    weighted += result.percentage * weight
    gradedWeight += weight
  }
  if (gradedWeight <= 0) return { status: 'empty', message: 'No completed assignments yet.' }
  const percentage = weighted / gradedWeight
  return { status: 'ready', percentage, letterGrade: calculateLetterGrade(percentage, course.gradeCutoffs), gradedWeight, isFinal }
}
