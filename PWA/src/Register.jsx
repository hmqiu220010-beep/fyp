import { useState } from 'react'
import './App.css'
import Logo from './Logo.jsx'
import { signUp } from './db.js'

export default function Register({ onLogin }) {
  const [role, setRole] = useState('patient')
  const [form, setForm] = useState({ fullName: '', email: '', password: '', dateOfBirth: '' })
  const [agreed, setAgreed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [checkEmail, setCheckEmail] = useState(false)

  const set = field => event => setForm(previous => ({ ...previous, [field]: event.target.value }))

  const submit = async event => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const { needsConfirmation } = await signUp({ ...form, email: form.email.trim(), role })
      // Without email confirmation the user is signed in straight away (App switches screens).
      if (needsConfirmation) setCheckEmail(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (checkEmail) {
    return (
      <main className="login-page">
        <section className="login-card register-card">
          <div className="brand">
            <Logo className="flower-logo" />
            <h1>DERMÉA</h1>
          </div>
          <h2 className="register-heading">Check your email</h2>
          <p className="auth-message">
            We sent a confirmation link to <strong>{form.email}</strong>. Open it, then log in.
          </p>
          <form className="login-form" onSubmit={e => { e.preventDefault(); onLogin() }}>
            <button type="submit">Go to log in</button>
          </form>
        </section>
      </main>
    )
  }

  return (
    <main className="login-page">
      <section className="login-card register-card">
        <div className="brand">
          <Logo className="flower-logo" />
          <h1>DERMÉA</h1>
        </div>

        <h2 className="register-heading">Create your account</h2>

        <div className="role-toggle" role="radiogroup" aria-label="I am a">
          {[['patient', 'Patient'], ['doctor', 'Doctor']].map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={role === value}
              className={role === value ? 'active' : ''}
              onClick={() => setRole(value)}
            >
              {label}
            </button>
          ))}
        </div>

        <form className="login-form" onSubmit={submit}>
          <label htmlFor="full-name">Full name</label>
          <input id="full-name" type="text" placeholder="Enter your full name" autoComplete="name"
            value={form.fullName} onChange={set('fullName')} required />

          <label htmlFor="email">Email address</label>
          <input id="email" type="email" placeholder="Enter your email address" autoComplete="email"
            value={form.email} onChange={set('email')} required />

          <label htmlFor="register-password">Password</label>
          <input id="register-password" type="password" placeholder="At least 6 characters"
            autoComplete="new-password" minLength={6}
            value={form.password} onChange={set('password')} required />

          {role === 'patient' && (
            <>
              <label htmlFor="date-of-birth">Date of birth</label>
              <input id="date-of-birth" type="date" max={new Date().toISOString().slice(0, 10)}
                value={form.dateOfBirth} onChange={set('dateOfBirth')} required />
            </>
          )}

          <label className="consent">
            <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} required />
            <span>
              {role === 'patient'
                ? 'I agree that my face photos are analysed by AI and stored in my account. DERMÉA is a cosmetic assessment, not a medical diagnosis.'
                : 'I confirm I am a healthcare professional and will keep patient information confidential.'}
            </span>
          </label>

          {error && <p className="auth-error" role="alert">{error}</p>}

          <button type="submit" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
        </form>

        <p className="signup-text">
          Already have an account?{' '}
          <a href="#" onClick={e => { e.preventDefault(); onLogin() }}>
            Log in
          </a>
        </p>
      </section>
    </main>
  )
}
