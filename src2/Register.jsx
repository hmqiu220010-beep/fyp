import './App.css'

export default function Register({ onLogin }) {
  return (
    <main className="login-page">
     <section className="login-card register-card">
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
        </div>

        <h2 className="register-heading">Create your account</h2>
        <form className="login-form" onSubmit={e => e.preventDefault()}>
          <label htmlFor="full-name">Full name</label>
          <input id="full-name" type="text" placeholder="Enter your full name" required />

          <label htmlFor="email">Email address</label>
          <input id="email" type="email" placeholder="Enter your email address" required />

          <label htmlFor="register-password">Password</label>
          <input id="register-password" type="password" placeholder="Create a password" required />

          <label htmlFor="date-of-birth">Date of birth</label>
          <input id="date-of-birth" type="date" required />

          <button type="submit">Create account</button>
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