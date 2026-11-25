// محتوای رزومه — برای تغییر متن‌ها فقط همین فایل را ویرایش کنید.

export const NAV = [
  { href: '#home', label: 'خانه' },
  { href: '#about', label: 'درباره من' },
  { href: '#service', label: 'خدمات' },
  { href: '#exp', label: 'سوابق' },
  { href: '#skills', label: 'مهارت‌ها' },
  { href: '#edu', label: 'تحصیلات' },
  { href: '#contact', label: 'تماس' },
]

export const CONTACT = {
  email: 'mahdi@mhes.ir',
  phoneHero: '+989171353069',   // شماره‌ی دکمه‌ی تلفن بالای صفحه
  phoneFooter: '+989365164335', // شماره‌ی پایین صفحه
  phoneFooterText: '0936 516 4335',
}

export const HERO = {
  greeting: 'سلام، من مهدی هستم',
  text:
    'مهدی اشراقی، برنامه‌نویس و توسعه دهنده وب با سابقه تخصصی در تحلیل، طراحی و توسعه بک اند و فرانت اند سامانه‌های نرم‌افزاری. به رزومه من خوش آمدید.',
  photo: '/images/mahdi.webp',
}

export const ABOUT = {
  text:
    'برنامه‌نویس ارشد، راهبر فنی و مسلط به کار تیمی با بیش از 10 سال سابقه فعالیت تخصصی. دارای ذهنی خلاق و مسئله‌محور با توانایی بالا در بهینه‌سازی عملکرد سیستم‌ها و مدیریت زمان‌بندی پروژه‌ها. دارای تجربه تحلیل و طراحی سیستم‌های نرم‌افزاری، استخراج و مستندسازی نیازمندی‌های ذی‌نفعان، مدل‌سازی فرآیندها (UML و BPMN) و بهبود فرآیندها. مسلط به ابزارهای هوش مصنوعی جهت تسریع فرآیندهای توسعه نرم‌افزار؛ سخت‌کوش، متعهد و نتیجه‌گرا.',
  tags: ['PHP', 'Symfony', 'Laravel', 'Python', 'Django', 'Database', 'Git', 'MySQL', 'UML', 'BPMN', 'HTML.CSS'],
}

export const SERVICES = [
  {
    title: 'تحلیل و طراحی سیستم',
    text: 'درک نیازمندی‌های ذی‌نفعان، مدل‌سازی با UML و BPMN، تهیه مستندات تحلیل و طراحی، ERD و جداول داده با Visual Paradigm.',
    icon: (
      <svg viewBox="0 0 24 24">
        <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c1 1 1 2 1 2.5h6c0-.5 0-1.5 1-2.5A6 6 0 0 0 12 3z" />
      </svg>
    ),
  },
  {
    title: 'توسعه وب',
    on: true,
    text: 'توسعه، معماری و نگهداری سیستم‌های تحت وب با Symfony، Python، Django و PHP، بهینه‌سازی کوئری‌ها و مدیریت پایگاه‌های داده حجیم.',
    icon: (
      <svg viewBox="0 0 24 24">
        <rect x="3" y="4" width="18" height="12" rx="2" />
        <path d="M8 20h8M12 16v4" />
      </svg>
    ),
  },
  {
    title: 'رهبری تیم فنی',
    text: 'ترسیم نقشه راه فنی، اسکرام‌بندی، code review، مدیریت git issues و هدایت پروژه‌ها از فاز تحلیل تا استقرار.',
    icon: (
      <svg viewBox="0 0 24 24">
        <path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 5l-4 14" />
      </svg>
    ),
  },
]

export const JOB_LINE = {
  role: 'برنامه‌نویس و توسعه دهنده',
  rest: ' · گروه داده‌ورز پیوند، اصفهان · فروردین ۱۳۹۵ تا شهریور ۱۴۰۵',
}

// illustration: 'chart' | 'database' | 'terminal'
export const PORTFOLIO = [
  {
    illustration: 'chart',
    title: 'توسعه دهنده و برنامه نویس',
    sub: 'Developer & programmer',
    text: 'برنامه نویس و توسعه دهنده نرم افزار.',
  },
  {
    illustration: 'database',
    title: 'بهینه‌سازی پایگاه داده',
    sub: 'MySQL · MariaDB',
    text: 'بهینه‌سازی کوئری‌ها و مدیریت پایگاه‌های داده حجیم، همراه با مدیریت سرورهای لینوکس، Apache و Nginx.',
  },
  {
    illustration: 'terminal',
    title: 'هوش مصنوعی در توسعه',
    sub: 'Claude Code',
    text: 'یکپارچه‌سازی ابزارهای هوش مصنوعی مانند Claude Code در خطوط تولید کد برای افزایش بهره‌وری تیم.',
  },
]

export const SKILLS = [
  {
    title: 'برنامه‌نویسی و داده',
    sub: 'زبان‌ها، فریم‌ورک‌ها و پایگاه داده',
    icon: (
      <svg viewBox="0 0 24 24">
        <path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 5l-4 14" />
      </svg>
    ),
    tags: ['PHP', 'Symfony', 'Laravel', 'Python', 'Django', 'JavaScript', 'jQuery', 'Tailwind CSS', 'Bootstrap', 'HTML5', 'MySQL 8', 'MariaDB', 'SQL Server', 'Query Optimizer'],
  },
  {
    title: 'تحلیل و طراحی',
    sub: 'تسلط و آشنایی با روش‌ها و ابزارها',
    icon: (
      <svg viewBox="0 0 24 24">
        <rect x="3" y="4" width="7" height="6" rx="1" />
        <rect x="14" y="14" width="7" height="6" rx="1" />
        <path d="M10 7h4a3 3 0 0 1 3 3v4" />
      </svg>
    ),
    tags: ['UML', 'Visual Paradigm', 'BPMN', 'BPMS', 'RUP', 'Agile / Scrum', 'SQL', 'Web Service'],
  },
  {
    title: 'زیرساخت و ابزارها',
    sub: 'سرور، مدیریت پروژه و هوش مصنوعی',
    icon: (
      <svg viewBox="0 0 24 24">
        <rect x="3" y="4" width="18" height="6" rx="1" />
        <rect x="3" y="14" width="18" height="6" rx="1" />
        <path d="M7 7h.01M7 17h.01" />
      </svg>
    ),
    tags: ['Linux (Ubuntu)', 'Apache', 'Nginx', 'Git', 'GitLab Issues', 'Jira', 'Trello', 'Claude', 'Claude Agent', 'Gemini', 'ChatGPT'],
  },
]

export const EDUCATION = [
  {
    degree: 'کاردانی',
    field: 'نرم‌افزار کامپیوتر',
    items: ['دانشگاه آزاد واحد فسا', '۱۳۸۲ تا ۱۳۸۴', 'فارس، فسا'],
  },
  {
    degree: 'کارشناسی ناپیوسته',
    field: 'مهندسی تکنولوژی نرم‌افزار کامپیوتر',
    items: ['دانشگاه آزاد واحد زاهدشهر', '۱۳۸۵ تا ۱۳۸۷', 'فارس، فسا'],
  },
  {
    degree: 'کارشناسی ارشد',
    field: 'مهندسی تکنولوژی نرم‌افزار کامپیوتر',
    on: true,
    items: ['دانشگاه آزاد واحد اصفهان', '۱۳۹۱ تا ۱۳۹۳', 'اصفهان'],
  },
]

export const FOOTER = {
  about: 'برنامه‌نویس ارشد و تیم لید با بیش از ۱۱ سال سابقه در تحلیل، طراحی و توسعه سامانه‌های نرم‌افزاری.',
  services: ['تحلیل و طراحی سیستم', 'توسعه وب', 'رهبری تیم فنی', 'بهینه‌سازی پایگاه داده'],
  links: [
    { href: '#about', label: 'درباره من' },
    { href: '#exp', label: 'سوابق' },
    { href: '#skills', label: 'مهارت‌ها' },
    { href: '#edu', label: 'تحصیلات' },
  ],
  city: 'Tehran, Iran',
  copyright: '© مهدی اشراقی، تمامی حقوق محفوظ است.',
}
