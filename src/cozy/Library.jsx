import { useEffect, useMemo, useRef, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { readingNowId } from '../lib/activity'
import cat from './assets/cat.png'
import bunny from './assets/bunny.png'
import mushroom from './assets/mushroom.png'
import calendar from './assets/calendar.png'
import notes from './assets/notes.png'
import vine from './assets/vine.png'
import pot from './assets/pot.png'
import diffuser from './assets/diffuser.png'
import bookvine from './assets/bookvine.png'
import jar from './assets/jar.png'
import vine2 from './assets/vine2.png'
import lamp from './assets/lamp.png'
import standing from './assets/standing.png'
import trail from './assets/trail.png'

// name: [image, height in px, share of the image that hangs below the shelf]
const D = {
  vine: [vine, 190, 0.44], vine2: [vine2, 165, 0.321], trail: [trail, 100, 0.038], bookvine: [bookvine, 112, 0.113],
  cat: [cat, 108], bunny: [bunny, 135], mushroom: [mushroom, 125], lamp: [lamp, 150], jar: [jar, 120], standing: [standing, 122],
  pot: [pot, 130], diffuser: [diffuser, 130], calendar: [calendar, 90], notes: [notes, 92],
}
// each side of a shelf is a small arrangement: [left items, right items]
const SHELVES = [
  [['vine', 'standing'], ['lamp', 'pot']],
  [['notes', 'cat'], ['diffuser', 'trail']],
  [['standing', 'mushroom'], ['jar', 'vine2']],
  [['vine', 'jar'], ['trail', 'bunny']],
]
const Group = ({ names }) => <div className="cz-group">{names.map(n => <Decor key={n} name={n} />)}</div>
const GLOW = ['lamp', 'jar', 'mushroom']
const COLORS = ['#e9b9b4', '#2b2d5c', '#f6dcc4', '#8a80b8', '#f1c27d', '#6d4a7c']

const Decor = ({ name }) => {
  const [src, h, hang = 0] = D[name]
  return <img className={'cz-decor' + (GLOW.includes(name) ? ' glow' : '') + (hang ? ' hang' : '')} style={{ '--h': h + 'px', '--hang': hang }} src={src} alt="" />
}

const FILTERS = { All: () => true, Reading: b => b.progress > 0 && b.progress < 100, 'Not started': b => !b.progress, Finished: b => b.progress === 100 }
const monthText = n => `${n} ${n === 1 ? 'book' : 'books'}`

export default function Library({ books = [], userName, booksThisMonth, onOpen, onAdd, onRemove, shelvesOnly, nowId: nowIdProp }) {
  const { query = '', firstName = 'Reader' } = useOutletContext() || {}
  const ref = useRef(null)
  const [width, setWidth] = useState(1000)
  const [filter, setFilter] = useState('All')

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])

  const nowId = useMemo(() => nowIdProp ?? readingNowId(books), [books, nowIdProp])
  const mobile = width < 600
  // On a phone the Home page has the All / Reading / Not started / Finished filters (desktop uses My Library)
  const useFilter = mobile && !shelvesOnly
  const shown = books
    .filter(b => (useFilter ? FILTERS[filter](b) : true))
    .filter(b => `${b.title} ${b.author || ''}`.toLowerCase().includes(query.toLowerCase()))
  const perRow = mobile ? 2 : Math.max(3, Math.min(5, Math.floor((width - 460) / 155)))

  // New shelves appear automatically as the book count grows
  const rows = []
  for (let i = 0; i < shown.length;) {
    const n = perRow
    rows.push(shown.slice(i, i + n))
    i += n
  }
  while (rows.length < 3) rows.push([])

  return (
    <div ref={ref}>
      {!shelvesOnly && <div className="cz-hello cz-mob">
        <div><h2>Hello, {userName || firstName}! ♡</h2><p>Keep reading, keep dreaming ✨</p></div>
        {booksThisMonth != null && <div className="cz-stat">📊 You’ve read<br />{monthText(booksThisMonth)} this month! 🎉</div>}
      </div>}
      {!shelvesOnly && booksThisMonth != null && <div className="cz-stat cz-desk">📊 You’ve read {monthText(booksThisMonth)} this month! 🎉</div>}
      {!shelvesOnly && <div className="cz-mob" style={{ marginBottom: 12 }}>
        <div className="cz-chips">
          {Object.keys(FILTERS).map(f => <button type="button" key={f} className={f === filter ? 'on' : ''} onClick={() => setFilter(f)}>{f}</button>)}
        </div>
      </div>}
      {onAdd && <button type="button" className="cz-add" onClick={onAdd}>+ Add book</button>}
      <div className="cz-case">
      <div className="cz-shelf cz-topshelf" aria-hidden="true">
        <Group names={['vine2', 'jar']} /><span className="cz-gap">✦ ˚ ✧</span>
        <Group names={['calendar', 'bunny', 'trail']} />
      </div>
      {rows.map((row, r) => {
        const [left, right] = SHELVES[r % SHELVES.length]
                return (
          <section className={'cz-shelf'} key={r}>
            <Group names={left} />
            <div className="cz-books" style={{ '--n': perRow }}>
              {row.map((b, i) => {
                const cover = b.coverUrl || b.cover_url || b.cover
                const pct = Math.round(b.progress || 0)
                return (
                  <div className="cz-slot" key={b.id || b._id || i}>
                  {b._id === nowId && <span className="cz-now">📖 Reading now</span>}
                  <button type="button" className="cz-book" onClick={() => onOpen?.(b)} aria-label={`${b.title}, ${pct}% read`}
                    style={{ '--c': COLORS[(r + i) % COLORS.length], color: [1, 3, 5].includes((r + i) % 6) ? '#fbe6cf' : '#2a1b16' }}>
                    {cover ? <img src={cover} alt="" /> : <span className="cz-cover"><b>{b.title}</b><small>{b.author}</small><i>✿ ♡ ✿</i></span>}
                    <span className="cz-pct"><span><em style={{ width: pct + '%' }} /></span>{pct}%</span>
                  </button>
                  {onRemove && <button type="button" className="cz-del" onClick={() => onRemove(b)} aria-label={`Delete ${b.title}`}>✕</button>}
                  </div>
                )
              })}
            </div>
            <Group names={right} />
          </section>
        )
      })}
      </div>
      {rows.length > 2 && <button type="button" className="cz-more" onClick={() => ref.current.closest('.cz-body, .cz-main').scrollBy({ top: 320, behavior: 'smooth' })}>Scroll for more books ↓</button>}
      {query && !shown.length && <p className="cz-empty">No books match “{query}”.</p>}
      {useFilter && !query && !shown.length && books.length > 0 && <p className="cz-empty">No books in “{filter}” yet.</p>}
    </div>
  )
}
