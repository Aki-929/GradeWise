import type { Course } from '../renderer/src/types/course'

export type Language = 'en' | 'zh'
export interface SavedState {
  version: 1
  language: Language
  courses: Course[]
  calculatedIds: string[]
}

export const MAX_BYTES = 5 * 1024 * 1024
export const emptyState = (): SavedState => ({
  version: 1, language: 'en', courses: [], calculatedIds: []
})

const record = (x: unknown): Record<string, unknown> => {
  if (!x || typeof x !== 'object' || Array.isArray(x)) throw new Error('Invalid data')
  return x as Record<string, unknown>
}
const str = (x: unknown): string => {
  if (typeof x !== 'string' || x.length > 10000) throw new Error('Invalid text')
  return x
}
const bool = (x: unknown): boolean => {
  if (typeof x !== 'boolean') throw new Error('Invalid boolean')
  return x
}
const arr = (x: unknown): unknown[] => {
  if (!Array.isArray(x) || x.length > 10000) throw new Error('Invalid list')
  return x
}

export function parseState(input: unknown): SavedState {
  const data = record(input)
  if (data.version !== 1 || (data.language !== 'en' && data.language !== 'zh')) {
    throw new Error('Unsupported data format')
  }
  const courses = arr(data.courses).map((value): Course => {
    const c = record(value)
    const units = c.units
    if (typeof units !== 'number' || !Number.isFinite(units) || units <= 0) {
      throw new Error('Invalid units')
    }
    return {
      id: str(c.id), name: str(c.name), units, isPNP: bool(c.isPNP),
      gradeCutoffs: arr(c.gradeCutoffs).map((value) => {
        const g = record(value)
        return { grade: str(g.grade), min: str(g.min), enabled: bool(g.enabled) }
      }),
      categories: arr(c.categories).map((value) => {
        const g = record(value)
        return {
          id: str(g.id), name: str(g.name), weight: str(g.weight),
          assignments: arr(g.assignments).map((value) => {
            const a = record(value)
            return {
              id: str(a.id), name: str(a.name), earned: str(a.earned),
              possible: str(a.possible), isNA: bool(a.isNA)
            }
          })
        }
      })
    }
  })
  const ids = new Set(courses.map(c => c.id))
  if (ids.size !== courses.length) throw new Error('Duplicate course id')
  return {
    version: 1, language: data.language, courses,
    calculatedIds: [...new Set(arr(data.calculatedIds).map(str))].filter(id => ids.has(id))
  }
}
