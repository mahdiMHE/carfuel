// پیام‌های فارسی که جنگو برمی‌گرداند ← کلید دیکشنری.
// راه‌حل موقت: تا وقتی خود جنگو ترجمه نشده (مرحله‌ی آخر)، پیام‌های شناخته‌شده برای کاربر انگلیسی ترجمه می‌شوند.
// پیامی که اینجا نباشد همان‌طور که از سرور آمده نمایش داده می‌شود.
// (عددهای داخل پیام‌ها همان مقدارهای ثابت سمت جنگوست: ۱۵۰، ۸ و ۱۲۸)
export const SERVER_MESSAGES = {
  'برای این کار باید وارد شوید.': 'server.loginRequired',
  'درخواست نامعتبر است.': 'server.badRequest',
  'تعداد تلاش‌ها زیاد است؛ کمی بعد دوباره تلاش کنید.': 'server.throttled',
  // پروفایل
  'نام نامعتبر است.': 'server.invalidName',
  'نام حداکثر 150 کاراکتر باشد.': 'server.nameTooLong',
  'ایمیل نامعتبر است.': 'server.invalidEmail',
  'ایمیل معتبر نیست.': 'server.invalidEmail',
  'این ایمیل قبلاً برای حساب دیگری ثبت شده است.': 'server.emailTaken',
  // رمز عبور
  'رمز عبور فعلی را وارد کنید.': 'server.currentRequired',
  'رمز عبور فعلی اشتباه است.': 'server.wrongCurrent',
  'رمز جدید باید با رمز فعلی فرق کند.': 'server.sameAsCurrent',
  'رمز عبور باید حداقل 8 کاراکتر باشد.': 'server.passwordTooShort',
  'رمز عبور نباید بیشتر از 128 کاراکتر باشد.': 'server.passwordTooLong',
  'این رمز عبور بسیار رایج است؛ رمز دیگری انتخاب کنید.': 'server.passwordTooCommon',
  'رمز عبور نباید فقط عدد باشد.': 'server.passwordNumeric',
  'رمز عبور نباید شبیه نام کاربری باشد.': 'server.passwordSimilar',
}

/** پیام سرور را به زبان فعلی برمی‌گرداند؛ اگر ناشناخته بود، همان را. */
export function localizeServerMessage(t, message) {
  const key = SERVER_MESSAGES[message]
  return key ? t(key) : message
}