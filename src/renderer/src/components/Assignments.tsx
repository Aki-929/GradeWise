import type { Assignment } from '../types/course'
import { calculateCategoryScore, isValidAssignment } from '../utils/gradeCalculator'
import { useText } from '../i18n'

interface Props {
  assignments: Assignment[]
  onChange: (assignments: Assignment[]) => void
}

export default function Assignments({ assignments, onChange }: Props): React.JSX.Element {
  const t = useText()
  const result = calculateCategoryScore(assignments)
  const naCount = assignments.filter(a => a.isNA).length
  function update(id: string, patch: Partial<Assignment>): void {
    onChange(assignments.map(a => a.id === id ? { ...a, ...patch } : a))
  }
  return (
    <div className="assignments-section">
      {assignments.length > 0 && <div className="assignment-table-header">
        <span>{t('Assignment')}</span><span>{t('Earned')}</span>
        <span>{t('Possible')}</span><span>{t('N/A')}</span><span/>
      </div>}
      {assignments.map(a => (
        <div key={a.id} className={'assignment-row' +
          (a.isNA ? ' is-na' : '') + (!isValidAssignment(a) ? ' assignment-invalid' : '')}>
          <input type="text" aria-label={t('Assignment')} value={a.name}
            onChange={e => update(a.id, { name: e.target.value })}/>
          <input type={a.isNA ? 'text' : 'number'} aria-label={t('Earned')}
            min="0" step="any" placeholder="0" value={a.isNA ? 'N/A' : a.earned}
            disabled={a.isNA} onChange={e => update(a.id, { earned: e.target.value })}/>
          <input type="number" aria-label={t('Possible')} min="0.01" step="any"
            placeholder="100" value={a.possible} disabled={a.isNA}
            onChange={e => update(a.id, { possible: e.target.value })}/>
          <button type="button" role="switch" aria-label={t('Not completed') + ': ' + a.name}
            aria-checked={a.isNA} className={'toggle' + (a.isNA ? ' active' : '')}
            onClick={() => update(a.id, { isNA: !a.isNA })}><span/></button>
          <button type="button" className="assignment-delete" aria-label={t('Delete') + ' ' + a.name}
            onClick={() => onChange(assignments.filter(x => x.id !== a.id))}>×</button>
        </div>
      ))}
      {assignments.length === 0 && <p className="assignment-empty">{t('No assignments yet.')}</p>}
      <button type="button" className="add-assignment-button" onClick={() => onChange([
        ...assignments, { id: crypto.randomUUID(), name: t('New Assignment'), earned: '', possible: '100', isNA: false }
      ])}>{t('+ Add Assignment')}</button>
      <div className="category-average">
        <div className="category-average-row"><strong>{t('Category Average')}</strong>
          <strong>{result.percentage !== null ? result.percentage.toFixed(2) + '%' : '—'}</strong></div>
        <p>{naCount} {t('ungraded assignments skipped')}</p>
        {result.status === 'empty' && <p>{t('No completed assignments.')}</p>}
        {result.status === 'invalid' && <p className="assignment-error">{t('Enter valid scores or enable N/A.')}</p>}
      </div>
    </div>
  )
}
