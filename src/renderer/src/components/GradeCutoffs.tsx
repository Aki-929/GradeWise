import type { GradeCutoff } from '../types/course'
import { createDefaultCutoffs } from '../types/course'
import { validateCutoffs } from '../utils/gradeCalculator'
import { useText } from '../i18n'

interface Props {
  cutoffs: GradeCutoff[]
  onChange: (cutoffs: GradeCutoff[]) => void
}

export default function GradeCutoffs({ cutoffs, onChange }: Props): React.JSX.Element {
  const t = useText()
  const valid = validateCutoffs(cutoffs)
  return (
    <details className="cutoff-panel">
      <summary>{t('Grade Cutoffs')}</summary>
      <div className="cutoff-content">
        <p className="cutoff-description">{t('Customize the minimum percentage required for each letter grade.')}</p>
        <div className="cutoff-grid">
          {cutoffs.map(item => (
            <div key={item.grade} className={'cutoff-item' + (!item.enabled ? ' disabled' : '')}>
              <div className="cutoff-label">
                <strong>{item.grade}</strong>
                <input type="checkbox" aria-label={t('Enable') + ' ' + item.grade}
                  checked={item.enabled} disabled={item.grade === 'F'}
                  onChange={() => onChange(cutoffs.map(c =>
                    c.grade === item.grade ? { ...c, enabled: !c.enabled } : c))}/>
              </div>
              <div className="cutoff-input">
                <input type="number" aria-label={item.grade} min="0" max="100" step="any"
                  value={item.min} disabled={!item.enabled || item.grade === 'F'}
                  onChange={e => onChange(cutoffs.map(c =>
                    c.grade === item.grade ? { ...c, min: e.target.value } : c))}/>
                <span>%</span>
              </div>
            </div>
          ))}
        </div>
        <div className="cutoff-footer">
          <span className={valid ? 'validation-success' : 'validation-error'}>
            {valid ? '✓ ' + t('Valid grading scale') : t('Invalid grading scale')}
          </span>
          <button type="button" className="secondary-button"
            onClick={() => onChange(createDefaultCutoffs())}>{t('Restore Defaults')}</button>
        </div>
        {!valid && <p className="validation-error">
          {t('Cutoffs must be between 0 and 100 and strictly decrease from A+ to F.')}
        </p>}
      </div>
    </details>
  )
}
