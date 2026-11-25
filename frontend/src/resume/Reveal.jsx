import { useEffect, useRef, useState } from 'react'

/**
 * انیمیشن ظاهر شدن هنگام اسکرول (معادل اسکریپت IntersectionObserver در نسخه HTML)
 * variant: '' | 'r' | 'l' | 'z'  →  از راست، از چپ، زوم
 * delay: تأخیر انیمیشن بر حسب ثانیه
 */
export default function Reveal({
  as: Tag = 'div',
  variant = '',
  delay = 0,
  className = '',
  style,
  children,
  ...rest
}) {
  const ref = useRef(null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    if (!('IntersectionObserver' in window)) {
      setShown(true)
      return undefined
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true)
          io.disconnect()
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const classes = ['rv', variant && `rv-${variant}`, shown && 'in', className]
    .filter(Boolean)
    .join(' ')

  return (
    <Tag ref={ref} className={classes} style={{ '--d': `${delay}s`, ...style }} {...rest}>
      {children}
    </Tag>
  )
}
