import { contextBridge, ipcRenderer } from 'electron'
import type { SavedState } from '../shared/storage'

contextBridge.exposeInMainWorld('gradeWise', {
  load: (): Promise<SavedState> => ipcRenderer.invoke('gradewise:load'),
  save: (state: SavedState): Promise<void> => ipcRenderer.invoke('gradewise:save', state),
  reset: (): Promise<void> => ipcRenderer.invoke('gradewise:reset')
})
