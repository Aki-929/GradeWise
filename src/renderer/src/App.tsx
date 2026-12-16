import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { Course, GradeCutoff, GradeCategory } from './types/course'
import { createDefaultCutoffs } from './types/course'
import { emptyState } from '../../shared/storage'
import type { SavedState } from '../../shared/storage'
import GradeCutoffs from './components/GradeCutoffs'
import GradeCategories from './components/GradeCategories'
import { calculateCourseGrade } from './utils/gradeCalculator'
import { calculateUCGPA, getDisplayGrade } from './utils/gpaCalculator'
import { LanguageContext, useText } from './i18n'
import './gradewise.css'
import './privacy.css'

type SaveStatus = 'saved' | 'saving' | 'error'

// The renderer never receives arbitrary filesystem or Electron access.
export default function App(): React.JSX.Element {
  const [data, setData] = useState<SavedState | null>(null)
  const dataRef = useRef<SavedState | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [status, setStatus] = useState<SaveStatus>('saved')
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  const revision = useRef(0)
  const loadRevision = useRef(0)
  const pending = useRef<Promise<void>>(Promise.resolve())

  function install(state: SavedState): void {
    dataRef.current = state
    setData(state)
  }

  async function load(): Promise<void> {
    const request = ++loadRevision.current
    setLoadError(false)
    try {
      const loaded = await window.gradeWise.load()
      if (loadRevision.current !== request) return
      install(loaded)
      setStatus('saved')
    } catch {
      if (loadRevision.current === request) setLoadError(true)
    }
  }

  useEffect(() => { void load() }, [])

  function save(state: SavedState): void {
    const current = ++revision.current
    setStatus('saving')
    // IPC is sent immediately on every user edit. Main writes atomically.
    pending.current = window.gradeWise.save(state).then(
      () => { if (revision.current === current) setStatus('saved') },
      () => { if (revision.current === current) setStatus('error') }
    )
  }

  function update(fn: (state: SavedState) => SavedState): void {
    if (!dataRef.current || busyRef.current) return
    const next = fn(dataRef.current)
    install(next)
    save(next)
  }

  async function reset(): Promise<boolean> {
    if (busyRef.current) return false
    busyRef.current = true
    ++loadRevision.current
    setBusy(true)
    // Drain the previous save before requesting deletion.
    await pending.current
    ++revision.current
    try {
      await window.gradeWise.reset()
      install(emptyState())
      setStatus('saved')
      setLoadError(false)
      return true
    } catch {
      setStatus('error')
      return false
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  useEffect(() => {
    document.documentElement.lang = data?.language === 'zh' ? 'zh-CN' : 'en'
  }, [data?.language])

  if (!data) return (
    <main className="boot-screen">
      <h1>GradeWise</h1>
      {!loadError ? <p>Loading… / 正在加载…</p> : <>
        <p role="alert">Unable to load saved data. Nothing has been overwritten.<br/>无法读取已保存的数据，原文件未被覆盖。</p>
        <button className="secondary-button" onClick={() => void load()}>Retry / 重试</button>
        <button className="delete-button" disabled={busy} onClick={async () => {
          if (window.confirm('Delete all saved GradeWise data? / 删除全部已保存数据？')) {
            if (!await reset()) window.alert('Reset failed. / 重置失败。')
          }
        }}>Reset All Data / 重置全部数据</button>
      </>}
    </main>
  )

  return (
    <LanguageContext.Provider value={data.language}>
      <Workspace data={data} update={update} reset={reset}
        status={status} busy={busy} retry={() => {
          if (dataRef.current && !busyRef.current) save(dataRef.current)
        }}/>
    </LanguageContext.Provider>
  )
}

interface WorkspaceProps {
  data: SavedState
  update: (fn: (state: SavedState) => SavedState) => void
  reset: () => Promise<boolean>
  status: SaveStatus
  busy: boolean
  retry: () => void
}

function Workspace({ data, update, reset, status, busy, retry }: WorkspaceProps): React.JSX.Element {
  const t = useText()
  const { courses, calculatedIds } = data
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [courseName, setCourseName] = useState('')
  const [courseUnits, setCourseUnits] = useState('4')
  const [isPNP, setIsPNP] = useState(false)

  const selectedCourse = courses.find(c => c.id === selectedId) ?? courses[0]
  const gradeResult = selectedCourse && calculatedIds.includes(selectedCourse.id)
    ? calculateCourseGrade(selectedCourse) : null
  const gpa = calculateUCGPA(courses, calculatedIds)
  const statusLabel = t(status === 'saving' ? 'Saving…' : status === 'error' ? 'Save failed' : 'Saved locally')

  function openAddModal(): void {
    setEditingId(null); setCourseName(''); setCourseUnits('4'); setIsPNP(false); setShowModal(true)
  }
  function openEditModal(course: Course): void {
    setEditingId(course.id); setCourseName(course.name); setCourseUnits(String(course.units))
    setIsPNP(course.isPNP); setShowModal(true)
  }
  function saveCourse(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    const name = courseName.trim(), units = Number(courseUnits)
    if (!name || !Number.isFinite(units) || units <= 0) return
    const existing = courses.find(c => c.id === editingId)
    const course: Course = {
      id: editingId ?? crypto.randomUUID(), name, units, isPNP,
      gradeCutoffs: existing?.gradeCutoffs ?? createDefaultCutoffs(),
      categories: existing?.categories ?? []
    }
    update(s => ({ ...s, courses: editingId ? s.courses.map(c => c.id === editingId ? course : c) : [...s.courses, course] }))
    setSelectedId(course.id); setShowModal(false)
  }
  function deleteCourse(id: string): void {
    if (!window.confirm(t('Delete this course?'))) return
    update(s => ({ ...s, courses: s.courses.filter(c => c.id !== id), calculatedIds: s.calculatedIds.filter(x => x !== id) }))
    if (selectedId === id) setSelectedId(null)
  }
  function patchCourse(id: string, patch: Partial<Course>): void {
    update(s => ({ ...s, courses: s.courses.map(c => c.id === id ? { ...c, ...patch } : c) }))
  }
  function updateGradeCutoffs(id: string, gradeCutoffs: GradeCutoff[]): void { patchCourse(id, { gradeCutoffs }) }
  function updateCategories(id: string, categories: GradeCategory[]): void { patchCourse(id, { categories }) }
  function handleCalculate(id: string): void {
    if (!calculatedIds.includes(id)) update(s => ({ ...s, calculatedIds: [...s.calculatedIds, id] }))
    // Let the user immediately see the result card and validation errors.
    document.querySelector('.main-content')?.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <h1 className="logo">GradeWise</h1>
        <section className="courses">
          <h2>{t('MY COURSES')}</h2>
          <div className="course-list">
            {courses.map(c => {
              const r = calculatedIds.includes(c.id) ? calculateCourseGrade(c) : null
              return <button key={c.id} className={'course-item' + (selectedCourse?.id === c.id ? ' selected' : '')}
                onClick={() => setSelectedId(c.id)}>
                <strong>{c.name}</strong>
                <span>{c.units} {t('Units')} · {r?.status === 'ready'
                  ? getDisplayGrade(r.letterGrade, c.isPNP) : c.isPNP ? 'P/NP' : t('Letter Grade')}</span>
                {r?.status === 'ready' && <span>{r.percentage.toFixed(2)}%</span>}
              </button>
            })}
          </div>
          <button className="add-course" onClick={openAddModal}>{t('+ Add Course')}</button>
          {courses.length === 0 && <p className="empty-text">{t('No courses yet')}</p>}
        </section>
        <div className="sidebar-bottom">
          <section className="gpa-card">
            <p>{t('ESTIMATED UC GPA')}</p>
            <h2>{gpa.gpa === null ? '—' : gpa.gpa.toFixed(3)}</h2>
            <span>{Number(gpa.gradedUnits.toFixed(4))} {t('graded units')}</span>
            <span className="gpa-course-count">{gpa.countedCourses} {t('courses counted')}</span>
          </section>
          <p className={'privacy-label' + (status === 'error' ? ' save-error' : '')} role="status">🔒 {statusLabel}</p>
          <button className="settings-button" onClick={() => setShowSettings(true)}>⚙ {t('Settings')}</button>
          <footer className="author-footer">
            <p>{data.language === 'zh' ? '设计与开发 · Aki' : 'Designed & Developed by Aki'}</p>
            <span>© 2026 GradeWise</span>
          </footer>
        </div>
      </aside>
      <main className="main-content">
        {selectedCourse ? <>
          <header className="course-header">
            <div><h2>{selectedCourse.name}</h2><p className="course-subtitle">{selectedCourse.units} {t('Units')}</p></div>
            <div className="pnp-control"><span>P/NP</span>
              <button type="button" role="switch" aria-label={t('Pass / No Pass')} aria-checked={selectedCourse.isPNP}
                className={'toggle' + (selectedCourse.isPNP ? ' active' : '')}
                onClick={() => patchCourse(selectedCourse.id, { isPNP: !selectedCourse.isPNP })}><span/></button>
            </div>
          </header>
          <div className="course-actions">
            <button className="secondary-button" onClick={() => openEditModal(selectedCourse)}>{t('Edit Course')}</button>
            <button className="delete-button" onClick={() => deleteCourse(selectedCourse.id)}>{t('Delete Course')}</button>
          </div>
          <section className="grade-preview">
            <div className="grade-result-row">
              <div className="grade-result-main">
                <p>{t(gradeResult?.status === 'ready' && gradeResult.isFinal ? 'FINAL GRADE' : 'CURRENT GRADE')}</p>
                <h2>{gradeResult?.status === 'ready' ? gradeResult.percentage.toFixed(2) + '%' : '—'}</h2>
                {gradeResult?.status === 'ready' && <span>{Number(gradeResult.gradedWeight.toFixed(4))}% {t('of category weight graded')}</span>}
              </div>
              {gradeResult?.status === 'ready' && <div className={'letter-grade-card' + (selectedCourse.isPNP ? ' pnp-grade-card' : '')}>
                <strong>{getDisplayGrade(gradeResult.letterGrade, selectedCourse.isPNP)}</strong>
                <span>{selectedCourse.isPNP ? 'P/NP' : t('Letter Grade')}</span>
              </div>}
            </div>
            {!gradeResult && <p className="grade-result-message">{t('Enter your scores and click Calculate Grade.')}</p>}
            {gradeResult && gradeResult.status !== 'ready' && <p className="calculation-error" role="alert">{t(gradeResult.message)}</p>}
            {selectedCourse.isPNP && <p className="grade-pnp-label">{t('P/NP · Excluded from UC GPA')}</p>}
          </section>
          <GradeCutoffs cutoffs={selectedCourse.gradeCutoffs} onChange={v => updateGradeCutoffs(selectedCourse.id, v)}/>
          <GradeCategories categories={selectedCourse.categories ?? []} onChange={v => updateCategories(selectedCourse.id, v)}/>
          <button type="button" className="calculate-button" onClick={() => handleCalculate(selectedCourse.id)}>{t('Calculate Grade')}</button>
        </> : <>
          <header><h2>{t('My Courses')}</h2></header>
          <div className="empty-state"><h2>{t('No courses yet')}</h2>
            <p>{t('Create your first course to calculate your grades.')}</p>
            <button className="primary-button" onClick={openAddModal}>{t('+ Add Your First Course')}</button>
          </div>
        </>}
      </main>
      {showModal && <div className="modal-overlay">
        <form className="course-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" onSubmit={saveCourse}>
          <h2 id="modal-title">{t(editingId ? 'Edit Course' : 'Add Course')}</h2>
          <label htmlFor="course-name">{t('Course Name')}</label>
          <input id="course-name" type="text" placeholder="e.g. ECN 001" value={courseName}
            onChange={e => setCourseName(e.target.value)} required autoFocus/>
          <label htmlFor="course-units">{t('Course Units')}</label>
          <input id="course-units" type="number" min="0.01" step="any" value={courseUnits}
            onChange={e => setCourseUnits(e.target.value)} required/>
          <div className="modal-pnp"><div><strong>{t('Pass / No Pass')}</strong><p>{t('Exclude from GPA calculation.')}</p></div>
            <button type="button" role="switch" aria-label={t('Pass / No Pass')} aria-checked={isPNP}
              className={'toggle' + (isPNP ? ' active' : '')} onClick={() => setIsPNP(!isPNP)}><span/></button>
          </div>
          <div className="modal-actions">
            <button type="button" className="secondary-button" onClick={() => setShowModal(false)}>{t('Cancel')}</button>
            <button type="submit" className="primary-button" disabled={!courseName.trim() || !Number.isFinite(Number(courseUnits)) || Number(courseUnits) <= 0}>
              {t(editingId ? 'Save Changes' : 'Add Course')}</button>
          </div>
        </form>
      </div>}
      {showSettings && <div className="modal-overlay">
        <section className="course-modal settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">
          <div className="settings-heading"><h2 id="settings-title">{t('Settings')}</h2>
            <button type="button" className="settings-close" aria-label={t('Cancel')} disabled={busy} onClick={() => setShowSettings(false)}>×</button>
          </div>
          <div className="settings-group"><label htmlFor="language">{t('Language')}</label>
            <select id="language" value={data.language} disabled={busy}
              onChange={e => update(s => ({ ...s, language: e.target.value === 'zh' ? 'zh' : 'en' }))}>
              <option value="en">English</option><option value="zh">简体中文</option>
            </select>
          </div>
          <div className="settings-group privacy-group">
            <h3>{t('Privacy & Data')}</h3>
            <p>{t('No account or cloud storage.')}</p>
            <p>{t('Your course data is stored on this device.')}</p>
            <div className="save-status" role="status">{t('Save status')}: {statusLabel}</div>
            {status === 'error' && <button type="button" className="secondary-button" disabled={busy} onClick={retry}>{t('Retry Save')}</button>}
          </div>
          <button type="button" className="reset-button" disabled={busy} onClick={async () => {
            if (!window.confirm(t('Delete all courses, grades, GPA data and settings? This cannot be undone.'))) return
            if (await reset()) {
              setSelectedId(null); setEditingId(null); setCourseName(''); setCourseUnits('4')
              setIsPNP(false); setShowModal(false); setShowSettings(false)
            } else window.alert(t('Reset failed. Please try again.'))
          }}>{t('Reset All Data')}</button>
        </section>
      </div>}
    </div>
  )
}
