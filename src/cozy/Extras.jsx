export const StarLamp = () => (
  <svg className="cz-decor glow" viewBox="0 0 100 100" aria-hidden="true">
    <path d="M50 6 63 35 95 39 72 61 78 94 50 78 22 94 28 61 5 39 37 35Z" fill="#ffe3a3" stroke="#f2b56b" strokeWidth="6" strokeLinejoin="round" />
    <path d="M36 55q4 5 8 0M56 55q4 5 8 0M46 63q4 4 8 0" fill="none" stroke="#5a3420" strokeWidth="3" strokeLinecap="round" />
  </svg>
)
export const Diffuser = () => (
  <svg className="cz-decor" viewBox="0 0 70 120" aria-hidden="true">
    <path d="M35 62 10 4M35 62 26 2M35 62 46 3M35 62 62 8" stroke="#b9824f" strokeWidth="3" />
    <rect x="25" y="55" width="20" height="14" fill="#8a5a36" />
    <rect x="10" y="66" width="50" height="52" rx="12" fill="#e8b98a" opacity=".85" />
    <rect x="21" y="80" width="28" height="26" rx="3" fill="#f8e3c6" />
    <text x="35" y="99" textAnchor="middle" fontSize="18" fill="#a4514a">♡</text>
  </svg>
)
export const Note = ({ children, hang }) => <div className={'cz-note' + (hang ? ' hang' : '')} aria-hidden="true">{children}</div>
