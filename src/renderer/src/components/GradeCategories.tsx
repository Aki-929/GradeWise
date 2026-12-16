import type { GradeCategory } from '../types/course'
import Assignments from './Assignments'
import { useText } from '../i18n'

interface Props {
  categories: GradeCategory[]
  onChange: (categories: GradeCategory[]) => void
}

export default function GradeCategories({ categories, onChange }: Props): React.JSX.Element {
  const t = useText()
  const total = categories.reduce((sum, c) => sum + (Number.isFinite(Number(c.weight)) ? Number(c.weight) : 0), 0)
  const valid = categories.length > 0 && Math.abs(total - 100) < 0.000001 &&
    categories.every(c => c.name.trim() && c.weight.trim() &&
      Number.isFinite(Number(c.weight)) && Number(c.weight) >= 0 && Number(c.weight) <= 100)
  const rounded = Number(total.toFixed(4))
  function update(id: string, patch: Partial<GradeCategory>): void {
    onChange(categories.map(c => c.id === id ? { ...c, ...patch } : c))
  }
  return (
    <section className="categories-section">
      <div className="categories-header">
        <h2>{t('Grade Categories')}</h2>
        <span className={'weight-badge ' + (valid ? 'valid' : 'invalid')}>{rounded}% / 100%</span>
      </div>
      <div className="category-list">
        {categories.map(c => (
          <div className="category-card" key={c.id}>
            <div className="category-fields">
              <div className="category-name-field">
                <label>{t('Category Name')}</label>
                <input type="text" aria-label={t('Category Name')} placeholder={t('e.g. Homework')}
                  value={c.name} onChange={e => update(c.id, { name: e.target.value })}/>
              </div>
              <div className="category-weight-field">
                <label>{t('Weight (%)')}</label>
                <input type="number" aria-label={t('Weight (%)')} min="0" max="100" step="any"
                  value={c.weight} onChange={e => update(c.id, { weight: e.target.value })}/>
              </div>
              <button type="button" className="category-delete-button" aria-label={t('Delete category')}
                onClick={() => {
                  if (window.confirm(t('Delete this category and all its assignments?'))) {
                    onChange(categories.filter(x => x.id !== c.id))
                  }
                }}>×</button>
            </div>
            <Assignments assignments={c.assignments ?? []} onChange={assignments => update(c.id, { assignments })}/>
          </div>
        ))}
      </div>
      {categories.length === 0 && <p className="category-empty">{t('No categories yet. Add a category to begin.')}</p>}
      <button type="button" className="add-category-button" onClick={() => onChange([
        ...categories, { id: crypto.randomUUID(), name: t('New Category'), weight: '0', assignments: [] }
      ])}>{t('+ Add Category')}</button>
      <div className={'weight-summary ' + (valid ? 'valid' : 'invalid')}>
        <div className="weight-summary-header"><strong>{t('Total Weight')}</strong><strong>{rounded}%</strong></div>
        <div className="weight-progress"><div className="weight-progress-fill"
          style={{ width: Math.min(Math.max(total, 0), 100) + '%' }}/></div>
        <p>{valid ? '✓ ' + t('Category weights are valid.') :
          t('Category weights must add up to 100%, with valid names and weights.')}</p>
      </div>
    </section>
  )
}
