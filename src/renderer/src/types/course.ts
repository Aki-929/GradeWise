export interface GradeCutoff {
  grade: string
  min: string
  enabled: boolean
}
export interface Assignment {
  id: string
  name: string
  earned: string
  possible: string
  isNA: boolean
}
export interface GradeCategory {
  id: string
  name: string
  weight: string
  assignments: Assignment[]
}
export interface Course {
  id: string
  name: string
  units: number
  isPNP: boolean
  gradeCutoffs: GradeCutoff[]
  categories: GradeCategory[]
}
export function createDefaultCutoffs(): GradeCutoff[] {
  return [
    ['A+', '97'], ['A', '93'], ['A-', '90'],
    ['B+', '87'], ['B', '83'], ['B-', '80'],
    ['C+', '77'], ['C', '73'], ['C-', '70'],
    ['D+', '67'], ['D', '63'], ['D-', '60'], ['F', '0']
  ].map(([grade, min]) => ({ grade, min, enabled: true }))
}
