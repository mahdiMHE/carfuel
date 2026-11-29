// جای منوی کشویی کاربر: بالای دکمه، هم‌تراز لبه‌ی راست آن (صفحه راست‌به‌چپ است)،
// و همیشه داخل صفحه. خروجی برای position: fixed با bottom و right است.
export function placeMenu(rect, vw, { width = 275, gap = 8, margin = 8 } = {}) {
  const bottom = window.innerHeight - rect.top + gap
  const maxRight = Math.max(margin, vw - width - margin)
  const right = Math.min(Math.max(vw - rect.right, margin), maxRight)
  return { bottom, right, maxHeight: Math.max(120, rect.top - gap - margin) }
}
