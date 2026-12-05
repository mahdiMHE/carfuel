import { useSearchParams } from 'react-router-dom'

/**
 * فیلتر ماشین از آدرس صفحه: /fuel?car=3  یا  /fuel/services?car=3
 * صفحه‌ی ماشین‌ها با کلیک روی باکس سوخت‌گیری یا سرویس، با همین آدرس به لیست می‌آید.
 * [carId, setCarId] — carId عدد یا null (همه‌ی ماشین‌ها)
 */
export function useCarFilter() {
  const [params, setParams] = useSearchParams()
  const raw = params.get('car')
  const carId = raw && /^\d+$/.test(raw) ? Number(raw) : null

  const setCarId = (id) => {
    const next = new URLSearchParams(params)
    if (id) next.set('car', String(id))
    else next.delete('car')
    setParams(next, { replace: true })
  }

  return [carId, setCarId]
}
