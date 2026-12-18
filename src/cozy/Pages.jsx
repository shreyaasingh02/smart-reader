import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { API_URL, authHeaders, getUser, markBookOpened, onBecameVisible, readingNowId } from '../lib/activity'
import Library from './Library'

const pct = b => (b.totalPages && (b.lastPage || 1) > 1 ? Math.min(100, Math.round((b.lastPage / b.totalPages) * 100)) : 0)

function useBooks() {
  const navigate = useNavigate()
  const [books, setBooks] = useState([])
  useEffect(() => {
    const load = () => fetch(`${API_URL}/api/books`, { headers: authHeaders(false) })
      .then(res => (res.status === 401 ? navigate('/login') : res.json()))
      .then(data => Array.isArray(data) && setBooks(data.map(b => ({ ...b, progress: pct(b) }))))
      .catch(err => console.log('Could not load books', err))
    load()
    return onBecameVisible(load)
  }, [navigate])
  const open = async b => {
    localStorage.setItem('lastBookId', b._id)
    await markBookOpened(b._id)
    navigate('/reader')
  }
  return { books, open, nowId: readingNowId(books) }
}

const FILTERS = { All: () => true, Reading: b => b.progress > 0 && b.progress < 100, 'Not started': b => !b.progress, Finished: b => b.progress === 100 }

export function MyLibrary() {
  const { books, open, nowId } = useBooks()
  const [filter, setFilter] = useState('All')
  return (
    <div className="cz-body">
      <div className="cz-chips">
        {Object.keys(FILTERS).map(f => <button type="button" key={f} className={f === filter ? 'on' : ''} onClick={() => setFilter(f)}>{f}</button>)}
      </div>
      <Library shelvesOnly nowId={nowId} books={books.filter(FILTERS[filter])} onOpen={open} />
    </div>
  )
}

export function SearchPage() {
  const { books, open, nowId } = useBooks()
  const [q, setQ] = useState('')
  const found = books.filter(b => (b.title || '').toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="cz-body">
      <input className="cz-field" autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="🔍 Search your books..." />
      <Library shelvesOnly nowId={nowId} books={found} onOpen={open} />
      {q && !found.length && <p className="cz-empty">No books match “{q}”.</p>}
    </div>
  )
}

export function NotesPage() {
  const { books, open } = useBooks()
  const notes = books.flatMap(b => (b.highlights || []).filter(h => h.text).map(h => ({ h, b })))
  return (
    <div className="cz-body cz-cards">
      {notes.map(({ h, b }, i) => (
        <button type="button" className="cz-card" key={i} onClick={() => open(b)}>“{h.text}”<small>{b.title}</small></button>
      ))}
      {!notes.length && <p>Highlight a line while reading and it will appear here. ♡</p>}
    </div>
  )
}

export function SettingsPage() {
  const navigate = useNavigate()
  const user = getUser()
  const logout = () => {
    ;['token', 'user', 'lastBookId'].forEach(k => localStorage.removeItem(k))
    navigate('/login')
  }
  return (
    <div className="cz-body cz-cards">
      <div className="cz-card">Name<small>{user.name || 'Reader'}</small></div>
      <div className="cz-card">Email<small>{user.email}</small></div>
      <button type="button" className="cz-card" onClick={logout}>Logout<small>Sign out of Smart Reader</small></button>
    </div>
  )
}
