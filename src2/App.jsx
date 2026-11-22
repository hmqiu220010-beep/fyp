import { useState } from 'react'
import './App.css'
import Register from './Register.jsx'
import Home from './home.jsx'
import DoctorDashboard from './DoctorDashboard.jsx'

export default function App() {
  const [page, setPage] = useState('login')
  const [username, setUsername] = useState('')

  if (page === 'home') {
    return (
      <Home
        username={username}
        onLogout={() => {
          setUsername('')
          setPage('login')
        }}
      />
    )
  }

  if (page === 'doctor') {
    return (
      <DoctorDashboard
        onLogout={() => {
          setUsername('')
          setPage('login')
        }}
      />
    )
  }

  if (page === 'register') {
    return <Register onLogin={() => setPage('login')} />
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="brand">
          <svg className="flower-logo" viewBox="0 0 64 64" fill="none">
            <g stroke="currentColor" strokeWidth="1.7">
              <ellipse cx="32" cy="17" rx="7" ry="12" />
              <ellipse cx="32" cy="47" rx="7" ry="12" />
              <ellipse cx="17" cy="32" rx="12" ry="7" />
              <ellipse cx="47" cy="32" rx="12" ry="7" />
              <ellipse cx="32" cy="32" rx="7" ry="12" transform="rotate(45 32 32)" />
              <ellipse cx="32" cy="32" rx="7" ry="12" transform="rotate(-45 32 32)" />
              <circle cx="32" cy="32" r="3" fill="currentColor" />
            </g>
          </svg>
          <h1>DERMÉA</h1>
          <p className="tagline">Healthy skin begins with understanding.</p>
        </div>

        <form
          className="login-form"
          onSubmit={e => {
            e.preventDefault()

            if (username.trim().toLowerCase() === 'doctor') {
              setPage('doctor')
            } else {
              setPage('home')
            }
          }}
        >
          <label htmlFor="username">Username</label>
          <input
            id="username"
            type="text"
            placeholder="Enter your username"
            value={username}
            onChange={e => setUsername(e.target.value)}
            required
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            placeholder="Enter your password"
            required
          />

          <button type="submit">Sign in</button>

          <p className="signup-text">
            Don't have an account?{' '}
            <a
              href="#"
              onClick={e => {
                e.preventDefault()
                setPage('register')
              }}
            >
              Create account
            </a>
          </p>
        </form>
      </section>
    </main>
  )
}