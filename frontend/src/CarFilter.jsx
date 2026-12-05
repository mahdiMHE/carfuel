import { useCars } from './useCars'

/** انتخاب ماشین برای فیلتر لیست‌ها؛ با carFilter.js هم‌گام با آدرس صفحه (?car=) */
export default function CarFilter({ carId, onChange }) {
  const { cars, status } = useCars()
  // شناسه‌ی داخل آدرس ممکن است ماشین حذف‌شده یا ماشین کاربر دیگری باشد
  const known = carId == null || cars.some((c) => c.id === carId)

  return (
    <div className="d-flex align-items-center gap-2">
      <select
        className="form-select form-select-sm form-select-solid"
        style={{ minWidth: 170 }}
        aria-label="فیلتر ماشین"
        value={carId ?? ''}
        disabled={status === 'loading'}
        onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
      >
        <option value="">همه‌ی ماشین‌ها</option>
        {!known && <option value={carId}>ماشین انتخاب‌شده</option>}
        {cars.map((c) => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
      </select>
      {carId != null && (
        <button type="button" className="btn btn-sm btn-light" onClick={() => onChange(null)}>
          نمایش همه
        </button>
      )}
    </div>
  )
}
