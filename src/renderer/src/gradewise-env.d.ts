import type { SavedState } from '../../shared/storage'
declare global {
  interface Window {
    gradeWise: {
      load(): Promise<SavedState>
      save(state: SavedState): Promise<void>
      reset(): Promise<void>
    }
  }
}
export {}
