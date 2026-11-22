import { useCallback, useEffect, useState } from 'react'
import './App.css'
import Logo from './Logo.jsx'
import Register from './Register.jsx'
import Home from './home.jsx'
import DoctorDashboard from './DoctorDashboard.jsx'
import { useReminders } from './reminders.js'
import { ReminderToast } from './Reminders.jsx'
import * as db from './db.js'

// What the screens use for the signed-in person.
const toUser = profile => ({
  id: profile.id,
  role: profile.role,
  name: profile.full_name,
  email: profile.email,
  dateOfBirth: profile.date_of_birth,
  specialty: profile.specialty,
  clinic: profile.clinic
})

export default function App() {
  const [session, setSession] = useState(undefined) // undefined while checking
  const [profile, setProfile] = useState(null)
  const [page, setPage] = useState('login') // login | register (when signed out)
  const [scans, setScans] = useState([])
  const [patients, setPatients] = useState([])
  const [loadError, setLoadError] = useState('')
  const [reminder, dismissReminder] = useReminders(profile?.role === 'patient')

  // Keep track of who is signed in (also restores the session after a refresh).
  useEffect(() => {
    if (!db.isConfigured) return undefined
    db.supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = db.supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user?.id

  const loadData = useCallback(async () => {
    if (!userId) return
    setLoadError('')
    try {
      const own = await db.getProfile(userId)
      setProfile(own)
      if (own.role === 'doctor') setPatients(await db.listPatients())
      else setScans(await db.listScans(userId))
    } catch (err) {
      setLoadError(err.message)
    }
  }, [userId])

  useEffect(() => {
    if (userId) {
      loadData()
    } else {
      setProfile(null)
      setScans([])
      setPatients([])
    }
  }, [userId, loadData])

  const logout = async () => {
    await db.signOut()
    setPage('login')
  }

  // ---------------------------------------------------------------- screens

  if (!db.isConfigured) {
    return (
      <main className="login-page">
        <section className="login-card">
          <div className="brand"><Logo className="flower-logo" /><h1>DERMÉA</h1></div>
          <p className="auth-message">
            The database is not set up yet. Add <code>VITE_SUPABASE_URL</code> and{' '}
            <code>VITE_SUPABASE_ANON_KEY</code> to the <code>.env</code> file and restart.
          </p>
        </section>
      </main>
    )
  }

  if (session === undefined || (session && !profile && !loadError)) {
    return <main className="app-loading">Loading…</main>
  }

  if (session && loadError) {
    return (
      <main className="login-page">
        <section className="login-card">
          <div className="brand"><Logo className="flower-logo" /><h1>DERMÉA</h1></div>
          <p className="auth-error">{loadError}</p>
          <form className="login-form" onSubmit={e => { e.preventDefault(); loadData() }}>
            <button type="submit">Try again</button>
          </form>
          <p className="signup-text"><a href="#" onClick={e => { e.preventDefault(); logout() }}>Log out</a></p>
        </section>
      </main>
    )
  }

  if (session && profile?.role === 'patient') {
    return (
      <>
        <ReminderToast reminder={reminder} onClose={dismissReminder} />
        <Home
          user={toUser(profile)}
          scans={scans}
          onNewScan={async result => {
            const scan = await db.saveScan(profile.id, result)
            setScans(previous => [scan, ...previous])
            return scan
          }}
          onUserChange={async changes => {
            const updated = await db.updateProfile(profile.id, {
              ...(changes.name !== undefined ? { full_name: changes.name } : {}),
              ...(changes.dateOfBirth !== undefined ? { date_of_birth: changes.dateOfBirth } : {})
            })
            setProfile(updated)
          }}
          onLogout={logout}
        />
      </>
    )
  }

  if (session && profile?.role === 'doctor') {
    const updatePatient = (id, change) =>
      setPatients(previous => previous.map(p => (p.id === id ? { ...p, ...change(p) } : p)))

    return (
      <DoctorDashboard
        doctor={toUser(profile)}
        patients={patients}
        onRefresh={loadData}
        onSaveProfile={async changes => setProfile(await db.updateProfile(profile.id, changes))}
        actions={{
          setStatus: async (id, status) => {
            await db.setPatientStatus(id, status)
            updatePatient(id, () => ({ status }))
          },
          addNote: async (id, text) => {
            const note = await db.addNote(profile.id, id, text)
            updatePatient(id, p => ({ notes: [note, ...p.notes] }))
          },
          deleteNote: async (id, noteId) => {
            await db.deleteNote(noteId)
            updatePatient(id, p => ({ notes: p.notes.filter(n => n.id !== noteId) }))
          }
        }}
        onLogout={logout}
      />
    )
  }

  if (page === 'register') {
    return <Register onLogin={() => setPage('login')} />
  }

  return <Login onRegister={() => setPage('register')} />
}

function Login({ onRegister }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async event => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      await db.signIn(email.trim(), password)
      // App switches to the right screen (patient or doctor) once signed in.
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="brand">
          <Logo className="flower-logo" />
          <h1>DERMÉA</h1>
          <p className="tagline">Healthy skin begins with understanding.</p>
        </div>

        <form className="login-form" onSubmit={submit}>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            placeholder="Enter your email"
            autoComplete="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            placeholder="Enter your password"
            autoComplete="current-password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
          />

          {error && <p className="auth-error" role="alert">{error}</p>}

          <button type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>

          <p className="signup-text">
            Don't have an account?{' '}
            <a href="#" onClick={e => { e.preventDefault(); onRegister() }}>Create account</a>
          </p>
        </form>
      </section>
    </main>
  )
}
