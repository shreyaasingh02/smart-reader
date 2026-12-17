import './App.css'

import { Book } from './My Components/Book'
import Home from './My Components/Home'
import Progress from './My Components/Progress'
import AppLayout from './cozy/CozyLayout'
import { SignUp } from './My Components/SignUp'
import { Login } from './My Components/Login'
import { PrivateComponent } from './My Components/PrivateComponent'

import { MyLibrary, NotesPage, SearchPage, SettingsPage } from './cozy/Pages'

import { BrowserRouter, Route, Routes } from 'react-router-dom'

function App() {
  return (
    <BrowserRouter>
      <Routes>

        <Route path='/login' element={<Login />} />
        <Route path='/signup' element={<SignUp />} />

        <Route element={<PrivateComponent />}>
          {/* One shared layout (sidebar + top bar) for every page */}
          <Route element={<AppLayout />}>
            <Route path='/' element={<Home />} />
            <Route path='/reader' element={<Book />} />
            <Route path='/progress' element={<Progress />} />
            <Route path='/library' element={<MyLibrary />} />
            <Route path='/notes' element={<NotesPage />} />
            <Route path='/search' element={<SearchPage />} />
            <Route path='/settings' element={<SettingsPage />} />
          </Route>
        </Route>

      </Routes>
    </BrowserRouter>
  )
}

export default App