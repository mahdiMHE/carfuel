import { useEffect, useState } from 'react'
import Reveal from './Reveal'
import Badges from './Badges'
import { PfChart, PfDatabase, PfTerminal } from './Illustrations'
import {
  NAV, CONTACT, HERO, ABOUT, SERVICES, JOB_LINE, PORTFOLIO, SKILLS, EDUCATION, FOOTER,
} from './data'
import './resume.css'

const ILLUSTRATIONS = { chart: PfChart, database: PfDatabase, terminal: PfTerminal }

function Logo() {
  return (
    <svg width="38" height="38" viewBox="0 0 40 40">
      <circle cx="20" cy="20" r="20" fill="#4cb470" />
      <path d="M0 22a20 20 0 0 0 40 0z" fill="#2d3b55" opacity=".85" />
      <path d="M11 29V11l9 11 9-11v18" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

function Tags({ items }) {
  return (
    <div className="tags">
      {items.map((t, i) => (
        <Reveal key={t} as="span" variant="z" delay={0.1 + i * 0.05}>{t}</Reveal>
      ))}
    </div>
  )
}

function SectionTitle({ small, title }) {
  return (
    <Reveal className="cen">
      <small>{small}</small>
      <h2>{title}</h2>
    </Reveal>
  )
}

export default function Resume() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('theme') === 'dark' ? 'dark' : 'light'
    } catch {
      return 'light'
    }
  })
  const [scrolled, setScrolled] = useState(false)
  // اگر کاربر «کاهش حرکت» را در سیستم‌عامل فعال کرده، انیمیشن‌ها خاموش می‌شوند
  const [animate] = useState(
    () => !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  )

  useEffect(() => {
    try {
      localStorage.setItem('theme', theme)
    } catch {
      /* حافظه در دسترس نیست */
    }
  }, [theme])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // عنوان تب مرورگر + اسکرول نرم بین بخش‌ها (فقط روی همین صفحه)
  useEffect(() => {
    const prevTitle = document.title
    document.title = 'مهدی اشراقی | رزومه'
    const root = document.documentElement
    const prevScroll = root.style.scrollBehavior
    if (animate) root.style.scrollBehavior = 'smooth'
    return () => {
      document.title = prevTitle
      root.style.scrollBehavior = prevScroll
    }
  }, [animate])

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))

  return (
    <div className={`rp${animate ? ' js' : ''}`} data-theme={theme}>
      <header className={scrolled ? 'sc' : ''}>
        <div className="w rnav">
          <a href="#home" className="logo">
            <Logo />
            مهدی
          </a>
          <nav className="menu">
            {NAV.map((n) => (
              <a key={n.href} href={n.href}>{n.label}</a>
            ))}
          </nav>
          <div className="na">
            <button className="tg" type="button" onClick={toggleTheme} aria-label="تغییر حالت روشن و تاریک" title="حالت تاریک / روشن">
              <svg className="moon" viewBox="0 0 24 24">
                <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
              </svg>
              <svg className="sun" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
              </svg>
            </button>
            <a href="#contact" className="rbtn">تماس با من</a>
          </div>
        </div>
      </header>

      {/* ---------- خانه ---------- */}
      <section id="home" className="w hero">
        <Reveal variant="r" delay={0.1}>
          <h3>{HERO.greeting}</h3>
          <h1>برنامه‌نویس و <span>توسعه دهنده وب.</span></h1>
          <p>{HERO.text}</p>
          <div className="soc">
            <a href={`mailto:${CONTACT.email}`} title="ایمیل">
              <svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
            </a>
            <a href={`tel:${CONTACT.phoneHero}`} title="تلفن">
              <svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" /></svg>
            </a>
            <a href="#contact" title="تهران">
              <svg viewBox="0 0 24 24"><path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z" /><circle cx="12" cy="10" r="2.5" /></svg>
            </a>
            <a href="#exp" title="سوابق">
              <svg viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V5h6v2" /></svg>
            </a>
          </div>
        </Reveal>

        <Reveal variant="z" delay={0.3} className="ph">
          <svg className="bg" viewBox="0 0 440 440" aria-hidden="true">
            <path d="M110 40c90-50 250-30 300 60s-20 230-110 285-210 20-250-60S40 80 110 40z" style={{ fill: 'var(--mint)' }} />
          </svg>
          <img src={HERO.photo} alt="مهدی اشراقی" width="600" height="600" />
          <Badges />
        </Reveal>
      </section>

      {/* ---------- درباره من ---------- */}
      <section id="about" className="w sec">
        <div className="about">
          <Reveal variant="l" delay={0.15}>
            <small>بیشتر با من آشنا شوید</small>
            <h2>درباره من</h2>
            <p>{ABOUT.text}</p>
            <Tags items={ABOUT.tags} />
            <a href="#contact" className="rbtn">استخدام من</a>
          </Reveal>
        </div>
      </section>

      {/* ---------- خدمات ---------- */}
      <section id="service" className="w sec" style={{ paddingTop: 20 }}>
        <SectionTitle small="کارهایی که برای شما انجام می‌دهم" title="خدمات" />
        <div className="cards">
          {SERVICES.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.15} className={`rcard${s.on ? ' on' : ''}`}>
              <div className="t">
                {s.icon}
                <h4>{s.title}</h4>
              </div>
              <p>{s.text}</p>
            </Reveal>
          ))}
        </div>
        <Reveal className="more">
          <a href="#exp" className="rbtn o">مشاهده سوابق</a>
        </Reveal>
      </section>

      {/* ---------- سوابق ---------- */}
      <section id="exp" className="mint sec">
        <div className="w">
          <SectionTitle small="سابقه شغلی و دستاوردهای من" title="سابقه شغلی" />
          <Reveal as="p" className="job">
            <b>{JOB_LINE.role}</b>
            {JOB_LINE.rest}
          </Reveal>
          <div className="cards">
            {PORTFOLIO.map((p, i) => {
              const Illustration = ILLUSTRATIONS[p.illustration]
              return (
                <Reveal key={p.title} delay={i * 0.15} className="pf">
                  <Illustration />
                  <h4>{p.title}</h4>
                  <b>{p.sub}</b>
                  <p>{p.text}</p>
                </Reveal>
              )
            })}
          </div>
        </div>
      </section>

      {/* ---------- مهارت‌ها ---------- */}
      <section id="skills" className="w sec">
        <SectionTitle small="تخصص‌های من" title="مهارت‌ها" />
        <div className="cards">
          {SKILLS.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.15} className="rcard sk">
              <div className="top">
                <div className="ic">{s.icon}</div>
                <h4>{s.title}</h4>
                <small>{s.sub}</small>
              </div>
              <Tags items={s.tags} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- تحصیلات ---------- */}
      <section id="edu" className="w sec" style={{ paddingTop: 50 }}>
        <SectionTitle small="مسیر تحصیلی" title="تحصیلات" />
        <div className="cards">
          {EDUCATION.map((e, i) => (
            <Reveal key={e.degree} delay={i * 0.15} className={`ed${e.on ? ' on' : ''}`}>
              <div className="hd">{e.degree}</div>
              <h5>{e.field}</h5>
              <ul>
                {e.items.map((li) => (
                  <li key={li}>{li}</li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- فوتر / تماس ---------- */}
      <footer id="contact">
        <div className="w">
          <div className="fg">
            <Reveal delay={0}>
              <a href="#home" className="logo" style={{ fontSize: 24, marginBottom: 12 }}>
                <Logo />
                مهدی
              </a>
              <p>{FOOTER.about}</p>
            </Reveal>
            <Reveal delay={0.12}>
              <h6>خدمات</h6>
              <ul>
                {FOOTER.services.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </Reveal>
            <Reveal delay={0.24}>
              <h6>لینک‌های سریع</h6>
              <ul>
                {FOOTER.links.map((l) => (
                  <li key={l.href}><a href={l.href}>{l.label}</a></li>
                ))}
              </ul>
            </Reveal>
            <Reveal delay={0.36}>
              <h6>تماس</h6>
              <ul className="c">
                <li>{FOOTER.city}</li>
                <li><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></li>
                <li><a href={`tel:${CONTACT.phoneFooter}`}>{CONTACT.phoneFooterText}</a></li>
              </ul>
            </Reveal>
          </div>
          <Reveal className="cp">{FOOTER.copyright}</Reveal>
        </div>
      </footer>
    </div>
  )
}
