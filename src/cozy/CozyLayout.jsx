import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { getStreaks, getUser, localDate, useActivity, API_URL } from '../lib/activity'
import { House, Books, NotePencil, Target, MagnifyingGlass, GearSix, BookOpenText, UserCircle } from '@phosphor-icons/react'
// import { addTime } from './time'
import cat from './assets/cat.png'
import './cozy.css'

const NAV = [
  { label: 'Home', mobile: 'Library', to: '/', Icon: House },
  { label: 'My Library', Icon: Books, to: '/library', desktopOnly: true },
  { label: 'Highlights', Icon: NotePencil, to: '/notes' },
  { label: 'Goals', Icon: Target, to: '/progress' },
  { label: 'Search', Icon: MagnifyingGlass, to: '/search', desktopOnly: true },
  { label: 'Settings', Icon: GearSix, to: '/settings' },
]
const TITLES = { '/reader': 'Reader', '/progress': 'Progress', '/library': 'My Library', '/notes': 'Highlights', '/search': 'Search', '/settings': 'Settings' }

export default function CozyLayout() {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [menu, setMenu] = useState(false)
  const theme = 'dark'
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const home = pathname === '/'
  const isReader = pathname === '/reader'
  const user = getUser()
  const firstName = (user.name || 'Reader').trim().split(' ')[0]
  const { map, reload } = useActivity(60)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('theme', theme)
  }, [theme])

  useEffect(() => {
    const t = setInterval(reload, 60000)
    return () => clearInterval(t)
  }, [reload])

  const { current } = getStreaks(map)

  // counts website time, and time with the open book while in the reader
  // Track overall Smart Reader website usage in MongoDB
useEffect(() => {
  const token = localStorage.getItem("token");

  if (!token) return;

  const timer = setInterval(() => {
    if (document.visibilityState !== "visible") return;

    fetch(`${API_URL}/api/activity/site-time`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        date: localDate(),
        seconds: 5,
      }),
    }).catch((error) => {
      console.error("Website time save failed:", error);
    });
  }, 5000);

  return () => clearInterval(timer);
}, []);

  const logout = () => {
    ;['token', 'user', 'lastBookId'].forEach(k => localStorage.removeItem(k))
    navigate('/login')
  }

  return (
    <div className={'cozy' + (isReader ? ' reading' : '')}>
      <div className="cz-stars" aria-hidden="true">{[6, 28, 44, 63, 81, 94].map((x, i) => <i key={x} style={{ left: x + '%', height: 14 + (i % 3) * 12 }}></i>)}</div>
      <aside className="cz-nav">
        <div className="cz-logo"><BookOpenText size={44} weight="duotone" /><span>Smart<br />Reader</span></div>
        <nav>
          {NAV.map(({ label, mobile, to, Icon, desktopOnly }) => {
            const cls = 'cz-link' + (desktopOnly ? ' cz-desk' : '')
            const body = <><Icon size={26} weight="fill" /><span className="cz-desk">{label}</span><span className="cz-mob">{mobile || label}</span></>
            return <NavLink key={label} to={to} end className={cls}>{body}</NavLink>
          })}
        </nav>
        <div className="cz-quote cz-desk"><img src={cat} alt="" /><p>“Just one<br />more chapter…”<br />♡</p></div>
      </aside>

      <main className={home ? 'cz-main' : 'cz-main cz-page bg-bg text-ink font-inter'}>
        <header className={'cz-top' + (home ? '' : ' cz-bar')}>
          {home ? <>
            <div className="cz-logo cz-mob"><BookOpenText size={42} weight="duotone" /><span>Smart<br />Reader ♡</span></div>
            <div className="cz-title cz-desk"><h1>My Library ♡</h1><p>A whole world of stories, just for you ✨</p></div>
            <button type="button" className="cz-round cz-mob" aria-label="Search" onClick={() => setOpen(!open)}><MagnifyingGlass size={22} /></button>
            <label className={'cz-search' + (open ? ' open' : '')}>
              <MagnifyingGlass size={20} />
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search your books..." />
            </label>
          </> : <b className="cz-title">{TITLES[pathname]}</b>}
          <div className="cz-profile">
            <button type="button" className="cz-round" aria-label="Profile" onClick={() => setMenu(!menu)}><UserCircle size={34} weight="fill" /></button>
            {menu && (
              <div className="cz-menu">
                <span>{user.email}</span>
                <span>🔥 {current} day streak</span>
                <button type="button" onClick={() => { setMenu(false); navigate('/reader') }}>Continue reading</button>
                <button type="button" onClick={logout}>Logout</button>
              </div>
            )}
          </div>
        </header>
        <Outlet context={{ query, firstName }} />
      </main>
    </div>
  )
}
