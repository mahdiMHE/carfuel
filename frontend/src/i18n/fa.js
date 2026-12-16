// دیکشنری فارسی — زبان پیش‌فرض و fallback. کلیدها باید با en.js یکی باشند (node src/i18n/check.mjs)
export default {
  common: {
    appName: 'کارفیول',
    currency: 'تومان',
    loading: 'در حال بارگذاری…',
    save: 'ذخیره',
    cancel: 'انصراف',
    edit: 'ویرایش',
    delete: 'حذف',
    yes: 'بله',
    no: 'خیر',
    close: 'بستن',
    retry: 'تلاش دوباره',
    loginOrRegister: 'ورود / ثبت‌نام',
    saving: 'در حال ذخیره…',
    closeMessage: 'بستن پیام',
    loadFailed: 'دریافت اطلاعات از سرور انجام نشد.',
    serverUnreachable: 'ارتباط با سرور برقرار نشد.',
    saveFailed: 'ذخیره انجام نشد. دوباره تلاش کنید.',
    notAllowed: 'اجازه‌ی انجام این کار نیست؛ دوباره وارد شوید.',
  },
  units: {
    kilometer: 'کیلومتر',
    liter: 'لیتر',
  },
  nav: {
    fuelHeading: 'سوخت',
    fuelRecords: 'سوابق سوخت‌گیری',
    newFuel: 'ثبت سوخت‌گیری',
    cars: 'مدیریت ماشین‌ها',
    cards: 'مدیریت کارت‌ها',
    stats: 'آمار و مصرف',
    serviceHeading: 'سرویس',
    service: 'سرویس',
    main: 'منوی اصلی',
    fuelShort: 'سوخت‌گیری',
    carsShort: 'ماشین‌ها',
    cardsShort: 'کارت سوخت',
    serviceShort: 'سرویس',
    profile: 'پروفایل',
  },
  footer: {
    text: 'کارفیول - مدیریت ماشین، استفاده آزاد',
  },
  header: {
    newFuel: 'ثبت سوخت‌گیری',
  },
  user: {
    greeting: 'سلام',
    viewProfile: 'مشاهده و ویرایش پروفایل',
    displayMode: 'حالت نمایش',
    logout: 'خروج از حساب',
  },
  theme: {
    light: 'روشن',
    dark: 'تاریک',
    system: 'سیستم',
  },
  lang: {
    label: 'زبان',
    switchAria: 'تغییر زبان به انگلیسی',
  },
  layout: {
    themeCssMissing:
      'فایل استایل قالب پیدا نشد: {{path}}. مطمئن شوید collectstatic اجرا شده و (در حالت توسعه) پروکسی /static در Vite تنظیم است.',
    ltrHint:
      'برای نسخه‌ی انگلیسی، فایل style.bundle.css (نسخه‌ی چپ‌به‌راست قالب Metronic) را کنار style.bundle.rtl.css در پوشه‌ی static بگذارید.',
  },
  profile: {
    loginRequired: 'برای مشاهده‌ی پروفایل باید وارد شوید.',
    account: {
      title: 'اطلاعات حساب',
      subtitle: 'نام و ایمیل اختیاری‌اند',
    },
    fields: {
      username: 'نام کاربری',
      name: 'نام (اختیاری)',
      email: 'ایمیل (اختیاری)',
      currentPassword: 'رمز عبور فعلی',
      newPassword: 'رمز عبور جدید',
      confirmPassword: 'تکرار رمز عبور جدید',
    },
    hints: {
      usernameLocked: 'نام کاربری قابل تغییر نیست.',
      name: 'اگر وارد کنید، کنار نام کاربری شما نمایش داده می‌شود.',
      email: 'برای بازیابی رمز عبور استفاده می‌شود.',
    },
    placeholders: {
      name: 'مثلاً مهدی اشراقی',
    },
    password: {
      title: 'تغییر رمز عبور',
      subtitle: 'رمز جدید حداقل {{min}} کاراکتر باشد',
      notSet: 'برای این حساب هنوز رمز عبور تعیین نشده است؛ یک رمز عبور انتخاب کنید تا بتوانید از مرورگرهای دیگر هم وارد شوید.',
      showPasswords: 'نمایش رمزها',
      submit: 'تغییر رمز عبور',
      signOutNote: 'بعد از تغییر رمز، حساب شما از مرورگرها و دستگاه‌های دیگر خارج می‌شود.',
    },
    settings: {
      title: 'تنظیمات',
      subtitle: 'حالت نمایش، زبان و خروج از حساب',
    },
    flash: {
      infoSaved: 'اطلاعات پروفایل ذخیره شد.',
      passwordChanged: 'رمز عبور با موفقیت تغییر کرد.',
    },
    errors: {
      invalidEmail: 'ایمیل معتبر نیست.',
      currentRequired: 'رمز عبور فعلی را وارد کنید.',
      newTooShort: 'رمز جدید باید حداقل {{min}} کاراکتر باشد.',
      confirmMismatch: 'تکرار رمز جدید با رمز جدید یکی نیست.',
      passwordChangeFailed: 'تغییر رمز انجام نشد. دوباره تلاش کنید.',
    },
  },
  // پیام‌های شناخته‌شده‌ی جنگو (serverMessages.js)
  server: {
    loginRequired: 'برای این کار باید وارد شوید.',
    badRequest: 'درخواست نامعتبر است.',
    throttled: 'تعداد تلاش‌ها زیاد است؛ کمی بعد دوباره تلاش کنید.',
    invalidName: 'نام نامعتبر است.',
    nameTooLong: 'نام حداکثر 150 کاراکتر باشد.',
    invalidEmail: 'ایمیل معتبر نیست.',
    emailTaken: 'این ایمیل قبلاً برای حساب دیگری ثبت شده است.',
    currentRequired: 'رمز عبور فعلی را وارد کنید.',
    wrongCurrent: 'رمز عبور فعلی اشتباه است.',
    sameAsCurrent: 'رمز جدید باید با رمز فعلی فرق کند.',
    passwordTooShort: 'رمز عبور باید حداقل 8 کاراکتر باشد.',
    passwordTooLong: 'رمز عبور نباید بیشتر از 128 کاراکتر باشد.',
    passwordTooCommon: 'این رمز عبور بسیار رایج است؛ رمز دیگری انتخاب کنید.',
    passwordNumeric: 'رمز عبور نباید فقط عدد باشد.',
    passwordSimilar: 'رمز عبور نباید شبیه نام کاربری باشد.',
  },

fuelRecords: {
  loginRequired: 'برای مشاهده‌ی سوابق سوخت‌گیری وارد شوید یا ثبت‌نام کنید.',
  count: '{{count}} سوخت‌گیری ثبت شده است',
  addNew: 'ثبت سوخت‌گیری جدید',
  emptyForCar: 'برای این ماشین سوخت‌گیری ثبت نشده است.',
  empty: 'هنوز سوخت‌گیری ثبت نشده است.',
  noCar: 'بدون ماشین',
  confirmDelete: 'این سوخت‌گیری حذف شود؟',
  editRecord: 'ویرایش سوخت‌گیری تاریخ {{date}}',
  deleteRecord: 'حذف سوخت‌گیری تاریخ {{date}}',

  flash: {
    saved: 'سوخت‌گیری با موفقیت ذخیره شد.',
  },

  errors: {
    notAllowed: 'اجازه‌ی انجام این کار نیست؛ دوباره وارد شوید یا صفحه را بارگذاری کنید.',
    deleteFailed: 'حذف انجام نشد. دوباره تلاش کنید.',
    loadFailed: 'دریافت سوابق سوخت‌گیری از سرور انجام نشد. مطمئن شوید سرور جنگو اجرا است.',
  },

  fields: {
    fuelCard: 'کارت سوخت',
    odometer: 'کیلومتر خودرو',
    fuelAmount: 'مقدار سوخت',
    pricePerLiter: 'قیمت هر لیتر',
    totalCost: 'مبلغ کل سوخت‌گیری',
    consumption: 'مصرف سوخت',
  },

    zones: {
    green: 'کم',
    yellow: 'متوسط',
    red: 'زیاد',
  },
},

fuelForm: {
  form: {
    title: 'ثبت سوخت‌گیری',
    subtitle: 'اطلاعات سوخت‌گیری خود را وارد کنید',
  },

  loginRequired: 'برای انتخاب ماشین ابتدا وارد شوید.',

  fields: {
    vehicle: 'ماشین',
    fuelCard: 'کارت سوخت (اختیاری)',
    odometer: 'کیلومتر فعلی',
    date: 'تاریخ سوخت‌گیری',
    liters: 'مقدار سوخت (لیتر)',
    pricePerLiter: 'قیمت هر لیتر',
    totalPrice: 'قیمت کل سوخت‌گیری',
  },

  hints: {
    noCar: 'هنوز ماشینی ثبت نکرده‌اید.',
    addCar: 'افزودن ماشین',
    emptyCar: 'انتخاب ماشین',
    loginForCard: 'برای انتخاب کارت سوخت ابتدا وارد شوید.',
    noCards: 'هنوز کارت سوختی ثبت نکرده‌اید.',
    addCard: 'افزودن کارت سوخت',
    noCarCards: 'برای این ماشین کارت سوختی ثبت نشده است؛ می‌توانید از کارت ماشین‌های دیگر استفاده کنید.',
    noCard: 'بدون کارت سوخت',
    ownCards: 'کارت‌های این ماشین',
    otherCards: 'کارت‌های ماشین‌های دیگر',
    selectPrice: 'انتخاب کنید',
  },

  placeholders: {
    odometer: 'مثلاً 85,400',
    liters: 'مثلاً 40.5',
    totalPrice: 'مثلاً 120,000',
  },

  errors: {
    saveFailed: 'ذخیره انجام نشد. ورودی‌ها را بررسی کنید و دوباره تلاش کنید.',
  },
},


}