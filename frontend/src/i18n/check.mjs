// بررسی هم‌خوانی دیکشنری‌ها:   node src/i18n/check.mjs
// - هر کلیدی که در یک زبان هست باید در زبان دیگر هم باشد (فرم‌های جمع _one/_other یکی حساب می‌شوند)
// - متغیرهای {{name}} هر کلید در دو زبان باید یکی باشند
import fa from './fa.js'
import en from './en.js'

const flatten = (obj, prefix = '') =>
  Object.entries(obj).flatMap(([key, value]) =>
    value && typeof value === 'object' ? flatten(value, `${prefix}${key}.`) : [[`${prefix}${key}`, String(value)]]
  )

const base = (key) => key.replace(/_(zero|one|two|few|many|other)$/, '')
const vars = (text) => [...text.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]).sort().join(',')

const faEntries = flatten(fa)
const enEntries = flatten(en)
const faBase = new Set(faEntries.map(([k]) => base(k)))
const enBase = new Set(enEntries.map(([k]) => base(k)))

const problems = []
for (const key of faBase) if (!enBase.has(key)) problems.push(`فقط در fa.js: ${key}`)
for (const key of enBase) if (!faBase.has(key)) problems.push(`فقط در en.js: ${key}`)

const enMap = new Map(enEntries)
for (const [key, text] of faEntries) {
  if (enMap.has(key) && vars(text) !== vars(enMap.get(key))) {
    problems.push(`متغیرها فرق دارند: ${key}  (fa: ${vars(text) || '—'} | en: ${vars(enMap.get(key)) || '—'})`)
  }
}
for (const [key, text] of [...faEntries, ...enEntries]) {
  if (text.trim() === '') problems.push(`مقدار خالی: ${key}`)
}

if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
console.log(`OK — ${faBase.size} کلید در هر دو زبان`)
