// جای منوی کشویی کاربر: بالای دکمه، هم‌تراز لبه‌ی «شروع» آن (راست در فارسی، چپ در انگلیسی)،
// و همیشه داخل صفحه. خروجی برای position: fixed است (bottom + right یا left).
export function placeMenu(rect, vw, { width = 275, gap = 8, margin = 8, dir = 'rtl' } = {}) {
  const bottom = window.innerHeight - rect.top + gap
  const maxHeight = Math.max(120, rect.top - gap - margin)
  const limit = Math.max(margin, vw - width - margin)

  if (dir === 'ltr') {
    return { bottom, left: Math.min(Math.max(rect.left, margin), limit), maxHeight }
  }
  return { bottom, right: Math.min(Math.max(vw - rect.right, margin), limit), maxHeight }
}