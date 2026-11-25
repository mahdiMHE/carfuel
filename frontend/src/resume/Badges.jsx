// نشان‌های شناور دور عکس (PHP، MySQL، Git، ...)

export default function Badges() {
  return (
    <>
      <span className="bd i b1">
        <svg viewBox="0 0 24 24">
          <ellipse cx="12" cy="12" rx="10.5" ry="6.5" fill="#7a86b6" />
          <text x="12" y="14.8" textAnchor="middle" fontFamily="Arial,sans-serif" fontWeight="700" fontSize="8.5" fill="#fff">php</text>
        </svg>
        PHP
      </span>

      <span className="bd i b2">
        <svg viewBox="0 0 32 32">
          <path fill="#00758f" d="M2.5 13.5C4 12.6 6 12.3 7.3 11.2C7.8 8 10 5 13.5 4.5C16 4.2 17.5 5.2 18.5 6.6C19.2 5 20.8 3.4 23.5 3C22.5 5.2 22.8 7 23.8 8.8C26.8 12.3 27.8 16.5 27 21C28 20.8 29 20.2 29.8 19C30 21.8 28.6 24.2 25.8 25C24.8 25.3 23.8 24.8 23.3 23.8C23 18.2 20 14.7 15.5 14.6C12 14.5 9.5 15.3 7.2 14.8C5.5 14.5 3.8 14.3 2.5 13.5Z" />
          <circle cx="10.8" cy="9.2" r=".9" fill="#fff" />
          <path d="M5 13.2C8 14 11 13.4 14.5 13.8" stroke="#fff" strokeWidth=".8" fill="none" strokeLinecap="round" opacity=".8" />
        </svg>
        <em style={{ fontStyle: 'normal' }}>
          <span style={{ color: '#00758f' }}>My</span>
          <span style={{ color: '#f29111' }}>SQL</span>
        </em>
      </span>

      <span className="bd i b4">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="6" cy="5" r="2.2" />
          <circle cx="6" cy="19" r="2.2" />
          <circle cx="18" cy="9" r="2.2" />
          <path d="M6 7.2v9.6M18 11.2c0 3-3 4-8.5 5" />
        </svg>
        Git
      </span>

      <span className="bd i b5">
        <svg viewBox="0 0 24 24">
          <path d="M12 2.5c-3.5 0-5 1.2-5 3.2V8h5v1H5.8C3.7 9 2.5 10.8 2.5 13s1.2 4 3.3 4H8v-2.7c0-1.8 1.5-3.3 3.3-3.3h4c1.5 0 2.7-1.2 2.7-2.7V5.7c0-2-2-3.2-6-3.2z" fill="#3b6ea5" />
          <path d="M12 21.5c3.5 0 5-1.2 5-3.2V16h-5v-1h6.2c2.1 0 3.3-1.8 3.3-4s-1.2-4-3.3-4H16v2.7c0 1.8-1.5 3.3-3.3 3.3h-4c-1.5 0-2.7 1.2-2.7 2.7v2.6c0 2 2 3.2 6 3.2z" fill="#f2c230" />
          <circle cx="9.5" cy="5.3" r=".9" fill="#fff" />
          <circle cx="14.5" cy="18.7" r=".9" fill="#fff" />
        </svg>
        Python
      </span>

      <span className="bd i b6">
        <svg viewBox="0 0 24 24">
          <text x="12" y="17" textAnchor="middle" fontFamily="Arial,sans-serif" fontWeight="700" fontSize="15" fill="#fff">dj</text>
        </svg>
        Django
      </span>

      <span className="bd i b7">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 3h6M10 3v6l-5.5 9.5A2 2 0 0 0 6.3 21h11.4a2 2 0 0 0 1.8-2.5L14 9V3" />
          <path d="M7.5 15h9" stroke="#4cb470" />
        </svg>
        Flask
      </span>

      <span className="bd i b9">
        <svg viewBox="0 0 24 24">
          <rect x="2" y="2" width="20" height="20" rx="3" fill="#f7df1e" />
          <text x="12.5" y="18" textAnchor="middle" fontFamily="Arial,sans-serif" fontWeight="700" fontSize="11.5" fill="#222">JS</text>
        </svg>
        JavaScript
      </span>

      <span className="bd i b10">
        <svg viewBox="0 0 24 24">
          <path d="M3.5 2h17l-1.6 18.2L12 22.5l-6.9-2.3z" fill="#e44d26" />
          <text x="12" y="16.5" textAnchor="middle" fontFamily="Arial,sans-serif" fontWeight="700" fontSize="12" fill="#fff">5</text>
        </svg>
        HTML
      </span>

      <span className="bd i b11">
        <svg viewBox="0 0 24 24">
          <path d="M3.5 2h17l-1.6 18.2L12 22.5l-6.9-2.3z" fill="#1572b6" />
          <text x="12" y="16.5" textAnchor="middle" fontFamily="Arial,sans-serif" fontWeight="700" fontSize="12" fill="#fff">3</text>
        </svg>
        CSS
      </span>

      <span className="bd i b12">
        <svg viewBox="0 0 24 24">
          <path fill="#06b6d4" d="M12 4.8c-3.2 0-5.2 1.6-6 4.8 1.2-1.6 2.6-2.2 4.2-1.8.9.2 1.6.9 2.3 1.6C13.7 10.6 15 12 18 12c3.2 0 5.2-1.6 6-4.8-1.2 1.6-2.6 2.2-4.2 1.8-.9-.2-1.6-.9-2.3-1.6C16.3 6.2 15 4.8 12 4.8zM6 12c-3.2 0-5.2 1.6-6 4.8 1.2-1.6 2.6-2.2 4.2-1.8.9.2 1.6.9 2.3 1.6 1.2 1.2 2.5 2.6 5.5 2.6 3.2 0 5.2-1.6 6-4.8-1.2 1.6-2.6 2.2-4.2 1.8-.9-.2-1.6-.9-2.3-1.6C10.3 13.4 9 12 6 12z" />
        </svg>
        Tailwind
      </span>

      <span className="bd i b13">
        <svg viewBox="48 72 208 211" fill="none" stroke="#ff2d20" strokeWidth="10" strokeLinejoin="miter" strokeLinecap="butt">
          <path d="M60 105 97 84 134 105 97 126Z" />
          <path d="M60 105V228L134 271 207 228V187" />
          <path d="M134 105V186L170 166" />
          <path d="M97 126V208L134 186" />
          <path d="M97 208 134 229 207 187" />
          <path d="M134 229V271" />
          <path d="M170 125 207 104 244 125 207 146Z" />
          <path d="M170 125V166L207 187 244 166V125M207 146V187" />
        </svg>
        Laravel
      </span>

      <span className="bd i b8">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="3" width="16" height="18" rx="3" />
          <path d="m8 9 1.5 1.5L12 8M8 15l1.5 1.5L12 14M14.5 9.5H17M14.5 15.5H17" />
        </svg>
        Unit Test
      </span>
    </>
  )
}
