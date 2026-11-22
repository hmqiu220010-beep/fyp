import { useState } from 'react'
import './profile.css'
import BottomNav from './BottomNav.jsx'
import AccuracyPage from './AccuracyPage.jsx'
import Reminders from './Reminders.jsx'
import { describeDue, loadReminderSettings, nextReminder } from './reminders.js'

function Profile({
  username = 'there',
  user,
  onNameChange,
  onLogout,
  onHome,
  onScan,
  onHistory,
  initialPage = 'profile'
}) {
  const [editingName, setEditingName] = useState(false)
  const [newName, setNewName] = useState(username)
  const [activePage, setActivePage] = useState(initialPage)
  const reminderSettings = loadReminderSettings()
  const remindersOn = reminderSettings.filter(r => r.enabled).length
  const upcoming = nextReminder(reminderSettings)

  const saveName = () => {
    const cleanedName = newName.trim()

    if (cleanedName) {
      onNameChange(cleanedName)
      setEditingName(false)
    }
  }

  if (activePage === 'accuracy' || activePage === 'reminders') {
    return (
      <main className="profile-page">
        {activePage === 'accuracy'
          ? <AccuracyPage onBack={() => setActivePage('profile')} />
          : <Reminders onBack={() => setActivePage('profile')} />}
        <BottomNav
          active="Profile"
          onSelect={label => {
            if (label === 'Home') onHome()
            if (label === 'Scan') onScan()
            if (label === 'History') onHistory()
            if (label === 'Profile') setActivePage('profile')
          }}
        />
      </main>
    )
  }

  if (activePage !== 'profile') {
    return (
      <main className="profile-page">
        <header className="profile-header">
          <button
            onClick={() => setActivePage('profile')}
            className="profile-back"
          >
            ←
          </button>
          <span>DERMÉA</span>
        </header>

        {activePage === 'privacy' ? (
          <section className="profile-info-page">
            <span className="profile-page-label">YOUR PRIVACY</span>
            <h1>Privacy & Data</h1>
            <p className="profile-page-intro">
              Your privacy matters to us. Here is how DERMÉA is designed to
              handle your information.
            </p>

            <div className="profile-info-card">
              <h3>Personal Information</h3>
              <p>
                Your profile may contain information such as your name,
                email address and date of birth. These details help
                personalize your app experience.
              </p>
            </div>

            <div className="profile-info-card">
              <h3>Skin Images</h3>
              <p>
                Images uploaded for skin analysis are used to generate
                preliminary skin assessment results. Always use images
                you are comfortable sharing with the application.
              </p>
            </div>

            <div className="profile-info-card">
              <h3>Skin Assessment Results</h3>
              <p>
                Your assessment results are intended to help you monitor
                changes in your skin over time. They are not a medical
                diagnosis.
              </p>
            </div>

            <div className="profile-info-card">
              <h3>Your Control</h3>
              <p>
                You should be able to review and manage your personal
                information. Data storage and deletion controls will
                depend on the application's connected backend.
              </p>
            </div>

            <p className="profile-info-note">
              Note: This is the application's informational privacy
              section. Actual data handling depends on the backend
              and privacy policy implemented for DERMÉA.
            </p>
          </section>
        ) : (
          <section className="profile-info-page">
            <span className="profile-page-label">GET TO KNOW US</span>
            <h1>About DERMÉA</h1>
            <p className="profile-page-intro">
              A smarter way to understand and monitor your skin health.
            </p>

            <div className="profile-about-banner">
              <span>✿</span>
              <h2>Care for your skin, every day.</h2>
              <p>
                DERMÉA combines image processing and artificial
                intelligence to provide preliminary skin assessments
                and personalized skincare insights.
              </p>
            </div>

            <div className="profile-info-card">
              <h3>Our Purpose</h3>
              <p>
                DERMÉA aims to make skin monitoring more accessible
                by helping users understand visible skin concerns
                and follow their progress over time.
              </p>
            </div>

            <div className="profile-info-card">
              <h3>Five Skin Parameters</h3>
              <ul>
                <li>Acne – visible blemishes and breakouts.</li>
                <li>Pigmentation – uneven skin tone and dark spots.</li>
                <li>Texture – visible pores and uneven texture.</li>
                <li>Wrinkles – visible fine lines and wrinkles.</li>
                <li>Radiance – the appearance of skin brightness.</li>
              </ul>
            </div>

            <div className="profile-info-card">
              <h3>Our Technology</h3>
              <p>
                The application uses image processing and AI-based
                analysis to examine uploaded facial images and
                generate preliminary results.
              </p>
            </div>

            <div className="profile-info-card">
              <h3>Important Notice</h3>
              <p>
                DERMÉA is designed for skin monitoring and educational
                purposes. It does not replace professional medical
                advice or a dermatologist's assessment.
              </p>
            </div>

            <p className="profile-version">DERMÉA · Version 1.0</p>
          </section>
        )}
      </main>
    )
  }

  return (
    <main className="profile-page">

      <header className="profile-header">
        <button onClick={onHome} className="profile-back">←</button>
        <span>DERMÉA</span>
      </header>

      <section className="profile-heading">
        <span>YOUR ACCOUNT</span>
        <h1>My Profile</h1>
        <p>Manage your personal information and preferences.</p>
      </section>

      <section className="profile-user-card">
        <div className="profile-avatar-large">
          <svg viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="49" fill="#E7EBDD" />
            <path d="M23 43 Q20 12 51 13 Q83 12 79 48 L76 71 L25 71Z" fill="#6F594B" />
            <ellipse cx="50" cy="53" rx="25" ry="31" fill="#EFC6A8" />
            <path d="M25 46 Q27 13 52 17 Q76 14 78 45 Q66 31 51 32 Q38 32 25 46Z" fill="#6F594B" />
            <path d="M38 53h5M58 53h5" stroke="#57453D" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M46 67 Q51 71 56 67" stroke="#B46F68" strokeWidth="2" fill="none" strokeLinecap="round" />
          </svg>
        </div>

        <div className="profile-user-info">
          <h2>{username.trim() || 'User'}</h2>
          <p>DERMÉA Member</p>
        </div>

        <button
          className="profile-edit-icon"
          onClick={() => {
            setNewName(username)
            setEditingName(true)
          }}
          aria-label="Edit name"
        >
          ✎
        </button>
      </section>

      {editingName && (
        <section className="profile-edit-card">
          <h3>Change Your Name</h3>
          <input
            type="text"
            value={newName}
            onChange={event => setNewName(event.target.value)}
            placeholder="Enter your name"
            autoFocus
          />
          <div className="profile-edit-actions">
            <button onClick={() => setEditingName(false)}>
              Cancel
            </button>
            <button onClick={saveName}>
              Save Changes
            </button>
          </div>
        </section>
      )}

      <section className="profile-section">
        <h3>Personal Information</h3>

        <div className="profile-option">
          <span className="profile-option-icon">♙</span>
          <div>
            <small>Full Name</small>
            <strong>{username.trim() || 'Not provided'}</strong>
          </div>
        </div>

        <div className="profile-option">
          <span className="profile-option-icon">✉</span>
          <div>
            <small>Email Address</small>
            <strong>{user?.email || 'Account email'}</strong>
          </div>
        </div>

        <div className="profile-option">
          <span className="profile-option-icon">▦</span>
          <div>
            <small>Date of Birth</small>
            <strong>
              {user?.dateOfBirth
                ? new Date(user.dateOfBirth).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
                : 'Not provided'}
            </strong>
          </div>
        </div>
      </section>

      <section className="profile-section">
        <h3>App Settings</h3>

        <button
          className="profile-option profile-clickable"
          onClick={() => setActivePage('reminders')}
        >
          <span className="profile-option-icon">⏰</span>
          <div className="profile-option-text">
            <strong>Skincare reminders</strong>
            <small>
              {remindersOn
                ? `${remindersOn} on · next ${describeDue(upcoming.due)}`
                : 'Routine and weekly scan reminders'}
            </small>
          </div>
          <span className="profile-arrow">›</span>
        </button>

        <button
          className="profile-option profile-clickable"
          onClick={() => setActivePage('privacy')}
        >
          <span className="profile-option-icon">♢</span>
          <div className="profile-option-text">
            <strong>Privacy & Data</strong>
            <small>Your information and privacy</small>
          </div>
          <span className="profile-arrow">›</span>
        </button>

        <button
          className="profile-option profile-clickable"
          onClick={() => setActivePage('accuracy')}
        >
          <span className="profile-option-icon">◎</span>
          <div className="profile-option-text">
            <strong>AI Accuracy</strong>
            <small>How reliable the skin analysis is</small>
          </div>
          <span className="profile-arrow">›</span>
        </button>

        <button
          className="profile-option profile-clickable"
          onClick={() => setActivePage('about')}
        >
          <span className="profile-option-icon">ⓘ</span>
          <div className="profile-option-text">
            <strong>About DERMÉA</strong>
            <small>Learn more about the application</small>
          </div>
          <span className="profile-arrow">›</span>
        </button>
      </section>

      <section className="profile-about">
        <span>✿</span>
        <h3>Care for your skin, every day.</h3>
        <p>DERMÉA helps you understand and monitor your skin health journey.</p>
        <small>Version 1.0</small>
      </section>

      <button
        onClick={onLogout}
        style={{
          width: '100%',
          margin: '22px 0 105px',
          padding: '15px',
          border: '1px solid #D9C9BE',
          borderRadius: '14px',
          background: '#FFFDFB',
          color: '#A45F52',
          fontSize: '15px',
          fontWeight: 600,
          cursor: 'pointer'
        }}
      >
        Log Out
      </button>

      <BottomNav
        active="Profile"
        onSelect={label => {
          if (label === 'Home') onHome()
          if (label === 'Scan') onScan()
          if (label === 'History') onHistory()
        }}
      />

    </main>
  )
}

export default Profile