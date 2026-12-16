import type { Course } from '../types/course'
import { calculateCourseGrade } from './gradeCalculator'
export const UC_GRADE_POINTS: Record<string, number> = {
  'A+': 4, A: 4, 'A-': 3.7, 'B+': 3.3, B: 3, 'B-': 2.7,
  'C+': 2.3, C: 2, 'C-': 1.7, 'D+': 1.3, D: 1, 'D-': 0.7, F: 0
}
export interface GPAResult {
  gpa: number | null
  totalGradePoints: number
  gradedUnits: number
  countedCourses: number
}
export function getGradePoints(letterGrade: string): number | null {
  return UC_GRADE_POINTS[letterGrade] ?? null
}
export function getDisplayGrade(letterGrade: string, isPNP: boolean): string {
  if (!isPNP) return letterGrade
  const points = getGradePoints(letterGrade)
  return points === null ? '—' : points >= 1.7 ? 'P' : 'NP'
}
export function calculateUCGPA(courses: Course[], calculatedIds: string[]): GPAResult {
  let totalGradePoints = 0, gradedUnits = 0, countedCourses = 0
  for (const c of courses) {
    if (c.isPNP || !calculatedIds.includes(c.id) || !Number.isFinite(c.units) || c.units <= 0) continue
    const result = calculateCourseGrade(c)
    if (result.status !== 'ready') continue
    const points = getGradePoints(result.letterGrade)
    if (points === null) continue
    totalGradePoints += points * c.units
    gradedUnits += c.units
    countedCourses += 1
  }
  return { gpa: gradedUnits > 0 ? totalGradePoints / gradedUnits : null, totalGradePoints, gradedUnits, countedCourses }
}
