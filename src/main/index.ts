import { app, BrowserWindow, ipcMain, session } from 'electron'
import type { IpcMainInvokeEvent } from 'electron'
import { join } from 'node:path'
import { mkdirSync, readFileSync, writeFileSync, renameSync, rmSync, statSync } from 'node:fs'
import { emptyState, parseState, MAX_BYTES } from '../shared/storage'

app.setName('GradeWise')
const dataDir = join(app.getPath('appData'), 'GradeWise')
mkdirSync(dataDir, { recursive: true })
app.setPath('userData', dataDir)
const dataFile = join(dataDir, 'grades.json')
const temporaryFile = join(dataDir, 'grades.json.tmp')
let mainWindow: BrowserWindow | null = null

function authorize(event: IpcMainInvokeEvent): void {
  if (!mainWindow || mainWindow.isDestroyed() ||
      event.sender !== mainWindow.webContents ||
      event.senderFrame !== mainWindow.webContents.mainFrame) {
    throw new Error('Unauthorized request')
  }
}

function registerStorage(): void {
  ipcMain.handle('gradewise:load', (event) => {
    authorize(event)
    try {
      if (statSync(dataFile).size > MAX_BYTES) throw new Error('Data too large')
      return parseState(JSON.parse(readFileSync(dataFile, 'utf8')))
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return emptyState()
      throw new Error('Unable to read saved data. No data was overwritten.')
    }
  })

  ipcMain.handle('gradewise:save', (event, input: unknown) => {
    authorize(event)
    const json = JSON.stringify(parseState(input))
    if (Buffer.byteLength(json, 'utf8') > MAX_BYTES) throw new Error('Data too large')
    try {
      mkdirSync(dataDir, { recursive: true })
      writeFileSync(temporaryFile, json, { encoding: 'utf8', mode: 0o600 })
      renameSync(temporaryFile, dataFile)
    } catch {
      // Keep the previous committed file intact if replacing it failed.
      try { rmSync(temporaryFile, { force: true }) } catch { /* reset can retry */ }
      throw new Error('Unable to save data')
    }
  })

  ipcMain.handle('gradewise:reset', (event) => {
    authorize(event)
    // Remove only files owned by the app; never recursively delete userData.
    rmSync(temporaryFile, { force: true })
    rmSync(dataFile, { force: true })
  })
}

function createWindow(): void {
  const devURL = !app.isPackaged ? process.env.ELECTRON_RENDERER_URL : undefined
  // A non-persistent Chromium session; all user state goes through the JSON bridge.
  const privateSession = session.fromPartition('gradewise')
  privateSession.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false))
  privateSession.setPermissionCheckHandler(() => false)
  privateSession.webRequest.onBeforeRequest((details, callback) => {
    const url = new URL(details.url)
    if (!['http:', 'https:', 'ws:', 'wss:', 'ftp:'].includes(url.protocol)) {
      callback({ cancel: false })
      return
    }
    // Only the local Vite development origin and its HMR socket are allowed in dev.
    let allowed = false
    if (devURL) {
      const origin = new URL(devURL)
      allowed = ['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname) &&
        url.hostname === origin.hostname && url.port === origin.port &&
        ['http:', 'https:', 'ws:', 'wss:'].includes(url.protocol)
    }
    callback({ cancel: !allowed })
  })
  mainWindow = new BrowserWindow({
    width: 1050, height: 780, minWidth: 650, minHeight: 480,
    title: 'GradeWise', show: false, autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      session: privateSession,
      contextIsolation: true, sandbox: true, nodeIntegration: false,
      webSecurity: true, webviewTag: false
    }
  })
  if (devURL) {
    mainWindow.webContents.on('before-input-event', (event, input) => {
      if (input.type === 'keyDown' && (input.key === 'F12' ||
          (input.control && input.shift && input.key.toLowerCase() === 'i'))) {
        event.preventDefault()
        mainWindow?.webContents.toggleDevTools()
      }
    })
  }
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  mainWindow.webContents.on('will-navigate', (event) => event.preventDefault())
  mainWindow.webContents.on('will-attach-webview', (event) => event.preventDefault())
  mainWindow.on('ready-to-show', () => mainWindow?.show())
  mainWindow.on('closed', () => { mainWindow = null })
  if (devURL) void mainWindow.loadURL(devURL)
  else void mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (mainWindow?.isMinimized()) mainWindow.restore()
    mainWindow?.focus()
  })
  app.whenReady().then(() => {
    registerStorage()
    createWindow()
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}
