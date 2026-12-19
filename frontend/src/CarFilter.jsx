import { useCars } from './useCars'
import { useI18n } from './i18n/useI18n'

/** Car picker for filtering lists; kept in sync with the page URL (?car=) via carFilter.js */
export default function CarFilter({ carId, onChange }) {
  const { t } = useI18n()
  const { cars, status } = useCars()
  // The id in the URL may belong to a deleted car or to another user's car
  const known = carId == null || cars.some((c) => c.id === carId)

  return (
    <div className="d-flex align-items-center gap-2">
      <select
        className="form-select form-select-sm form-select-solid"
        style={{ minWidth: 170 }}
        aria-label={t('carFilter.ariaLabel')}
        value={carId ?? ''}
        disabled={status === 'loading'}
        onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
      >
        <option value="">{t('carFilter.allCars')}</option>
        {!known && <option value={carId}>{t('carFilter.selectedCar')}</option>}
        {cars.map((c) => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
      </select>
      {carId != null && (
        <button type="button" className="btn btn-sm btn-light" onClick={() => onChange(null)}>
          {t('carFilter.showAll')}
        </button>
      )}
    </div>
  )
}