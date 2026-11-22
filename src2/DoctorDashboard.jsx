import { useMemo, useState } from 'react'
import './doctor-dashboard.css'

const patients = [
  {
    id: 1,
    initials: 'SA',
    name: 'Sarah A.',
    lastScan: '2 days ago',
    status: 'Follow-up',
    acne: 'Moderate',
    pigmentation: 'Mild',
    texture: 'Moderate',
    wrinkles: 'Mild',
    radiance: 'Good'
  },
  {
    id: 2,
    initials: 'MK',
    name: 'Maryam K.',
    lastScan: '4 days ago',
    status: 'Monitoring',
    acne: 'Mild',
    pigmentation: 'Moderate',
    texture: 'Mild',
    wrinkles: 'Mild',
    radiance: 'Fair'
  },
  {
    id: 3,
    initials: 'LN',
    name: 'Lina N.',
    lastScan: '1 week ago',
    status: 'Stable',
    acne: 'Mild',
    pigmentation: 'Mild',
    texture: 'Good',
    wrinkles: 'Good',
    radiance: 'Good'
  }
]

const parameters = [
  'Acne',
  'Pigmentation',
  'Texture',
  'Wrinkles',
  'Radiance'
]

function DoctorPortrait() {
  return (
    <div className="doctor-portrait">
      <svg viewBox="0 0 180 180" role="img" aria-label="Female doctor illustration">
        <circle cx="90" cy="90" r="90" fill="#E8E8D8" />
        <path d="M35 180 Q38 125 90 122 Q142 125 145 180" fill="#78917B" />
        <path d="M65 119 L90 145 L115 119 L125 180 L55 180 Z" fill="#F8F7F0" />
        <path d="M62 58 Q62 20 90 20 Q120 20 120 60 L117 105 Q108 132 90 132 Q72 132 63 105 Z" fill="#493B34" />
        <ellipse cx="90" cy="79" rx="29" ry="39" fill="#DDAF91" />
        <path d="M60 72 Q55 28 91 25 Q128 27 120 75 Q111 51 91 48 Q72 50 60 72" fill="#493B34" />
        <path d="M61 73 Q53 104 70 126 L57 114 Q46 88 61 73" fill="#493B34" />
        <path d="M119 73 Q127 104 110 126 L123 114 Q134 88 119 73" fill="#493B34" />
        <circle cx="79" cy="80" r="2.5" fill="#493B34" />
        <circle cx="101" cy="80" r="2.5" fill="#493B34" />
        <path d="M84 98 Q90 102 96 98" stroke="#9D6657" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path d="M69 119 L90 145 L111 119" stroke="#D9D8CA" strokeWidth="2" fill="none" />
        <path d="M90 145 L82 180 M90 145 L98 180" stroke="#D9D8CA" strokeWidth="2" />
        <circle cx="111" cy="151" r="9" fill="#78917B" />
        <path d="M111 146 L111 156 M106 151 L116 151" stroke="#FFFFFF" strokeWidth="2" />
      </svg>
    </div>
  )
}

export default function DoctorDashboard({ onLogout }) {
  const [activeTab, setActiveTab] = useState('Dashboard')
  const [selectedPatient, setSelectedPatient] = useState(null)
  const [filter, setFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [showNotifications, setShowNotifications] = useState(false)

  const [profile, setProfile] = useState({
    name: 'Dr. Ayesha',
    specialty: 'Dermatologist',
    email: '',
    clinic: ''
  })

  const updateProfile = (field, value) => {
    setProfile(previous => ({ ...previous, [field]: value }))
  }

  const counts = {
    All: patients.length,
    Stable: patients.filter(p => p.status === 'Stable').length,
    Monitoring: patients.filter(p => p.status === 'Monitoring').length,
    'Follow-up': patients.filter(p => p.status === 'Follow-up').length
  }

  const filteredPatients = useMemo(() => {
    return patients.filter(patient => {
      const matchesStatus = filter === 'All' || patient.status === filter
      const matchesSearch = patient.name.toLowerCase().includes(search.toLowerCase())
      return matchesStatus && matchesSearch
    })
  }, [filter, search])

  const openPatients = status => {
    setSelectedPatient(null)
    setFilter(status)
    setSearch('')
    setActiveTab('Patients')
  }

  const openPatient = patient => {
    setSelectedPatient(patient)
    setShowNotifications(false)
  }

  const statusClass = status => status.toLowerCase().replace('-', '')

  const backToDashboard = () => {
    setSelectedPatient(null)
    setActiveTab('Dashboard')
    setFilter('All')
    setSearch('')
    setShowNotifications(false)
  }

  return (
    <main className="doctor-page">

      {selectedPatient ? (
        <section className="patient-detail">
          <button className="back-button" onClick={() => setSelectedPatient(null)}>
            ← Back to {activeTab === 'Patients' ? 'patients' : 'dashboard'}
          </button>

          <div className="patient-detail-header">
            <div className="patient-avatar large-avatar">
              {selectedPatient.initials}
            </div>
            <div>
              <h1>{selectedPatient.name}</h1>
              <p>Last scan: {selectedPatient.lastScan}</p>
              <span className={`patient-status ${statusClass(selectedPatient.status)}`}>
                {selectedPatient.status}
              </span>
            </div>
          </div>

          <div className="detail-heading">
            <div>
              <span className="eyebrow">PATIENT OVERVIEW</span>
              <h2>Skin Assessment</h2>
            </div>
            <span className="demo-label">Demo data</span>
          </div>

          <p className="section-description">
            Overview of the five skin assessment parameters.
          </p>

          <div className="parameter-list">
            {parameters.map(name => (
              <div className="parameter-row" key={name}>
                <span>{name}</span>
                <strong>{selectedPatient[name.toLowerCase()]}</strong>
              </div>
            ))}
          </div>

          <section className="patient-history">
            <span className="eyebrow">RECORDS</span>
            <h2>Assessment History</h2>
            <div className="history-timeline">
              <div className="timeline-dot" />
              <div>
                <strong>Latest assessment</strong>
                <span>{selectedPatient.lastScan}</span>
                <p>Current sample assessment record.</p>
              </div>
            </div>
            <div className="history-notice">
              Previous assessment records will appear here once patient
              history is connected to the database.
            </div>
          </section>
        </section>

      ) : activeTab === 'Dashboard' ? (

        <>
          <header className="doctor-header">
            <div className="welcome-copy">
              <p className="doctor-date">
                {new Date().toLocaleDateString('en-US', {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric'
                })}
              </p>
              <h1>Welcome back, {profile.name}</h1>
              <p>Here is your patient overview for today.</p>
            </div>

            <div className="header-actions">
              <div className="notification-wrap">
                <button
                  className="notification-button"
                  onClick={() => setShowNotifications(!showNotifications)}
                  aria-label="Notifications"
                >
                  ♧
                  <span className="notification-dot" />
                </button>

                {showNotifications && (
                  <div className="notification-panel">
                    <strong>Notifications</strong>
                    <p>You have {counts['Follow-up']} sample patient marked for follow-up.</p>
                    <p className="notification-note">Demo notification</p>
                  </div>
                )}
              </div>
              <button className="doctor-logout" onClick={onLogout}>Log out</button>
            </div>
          </header>

          <section className="doctor-welcome-card">
            <div>
              <span className="eyebrow">YOUR PRACTICE</span>
              <h2>A clearer view of skin health.</h2>
              <p>Review patient assessments and keep track of their progress.</p>
            </div>
            <DoctorPortrait />
          </section>

          <section className="doctor-section">
            <div className="section-title-row">
              <div>
                <span className="eyebrow">AT A GLANCE</span>
                <h2>Patient Overview</h2>
              </div>
              <span className="demo-label">Sample records</span>
            </div>

            <div className="doctor-stats">
              <button className="doctor-stat total-stat" onClick={() => openPatients('All')}>
                <span className="stat-icon">♧</span>
                <span>Total Patients</span>
                <strong>{counts.All}</strong>
                <small>View all patients →</small>
              </button>
              <button className="doctor-stat stable-stat" onClick={() => openPatients('Stable')}>
                <span className="stat-icon">♡</span>
                <span>Stable</span>
                <strong>{counts.Stable}</strong>
                <small>View patients →</small>
              </button>
              <button className="doctor-stat monitoring-stat" onClick={() => openPatients('Monitoring')}>
                <span className="stat-icon">◷</span>
                <span>Monitoring</span>
                <strong>{counts.Monitoring}</strong>
                <small>View patients →</small>
              </button>
              <button className="doctor-stat followup-stat" onClick={() => openPatients('Follow-up')}>
                <span className="stat-icon">✳</span>
                <span>Follow-up</span>
                <strong>{counts['Follow-up']}</strong>
                <small>View patients →</small>
              </button>
            </div>
          </section>

          <section className="doctor-section">
            <div className="doctor-section-heading">
              <div>
                <span className="eyebrow">PATIENT LIST</span>
                <h2>Patients Requiring Attention</h2>
              </div>
              <button onClick={() => openPatients('All')}>View all →</button>
            </div>

            {patients.filter(p => p.status !== 'Stable').map(patient => (
              <button className="doctor-patient" key={patient.id} onClick={() => openPatient(patient)}>
                <div className="patient-avatar">{patient.initials}</div>
                <div className="patient-info">
                  <strong>{patient.name}</strong>
                  <span>Last scan: {patient.lastScan}</span>
                </div>
                <span className={`patient-status ${statusClass(patient.status)}`}>
                  {patient.status}
                </span>
                <span className="patient-arrow">›</span>
              </button>
            ))}
          </section>

          <section className="doctor-section">
            <div className="section-title-row">
              <div>
                <span className="eyebrow">ASSESSMENT OVERVIEW</span>
                <h2>AI Skin Trends</h2>
              </div>
              <span className="demo-label">Illustrative</span>
            </div>
            <div className="trends-card">
              <p>Example parameter overview</p>
              <div className="trend-bars">
                {[
                  ['Acne', 65],
                  ['Pigmentation', 42],
                  ['Texture', 55],
                  ['Wrinkles', 30],
                  ['Radiance', 76]
                ].map(([name, value]) => (
                  <div className="trend-row" key={name}>
                    <span>{name}</span>
                    <div className="trend-track">
                      <div className="trend-fill" style={{ width: `${value}%` }} />
                    </div>
                  </div>
                ))}
              </div>
              <p className="chart-disclaimer">
                Illustrative values only. Real trends require connected assessment history.
              </p>
            </div>
          </section>

          <section className="doctor-section">
            <div className="section-title-row">
              <div>
                <span className="eyebrow">LATEST UPDATES</span>
                <h2>Recent Activity</h2>
              </div>
            </div>
            <div className="activity-card">
              {patients.map(patient => (
                <button className="activity-item" key={patient.id} onClick={() => openPatient(patient)}>
                  <span className="activity-icon">♡</span>
                  <span className="activity-copy">
                    <strong>{patient.name}</strong>
                    <small>Sample assessment · {patient.lastScan}</small>
                  </span>
                  <span className="activity-arrow">›</span>
                </button>
              ))}
            </div>
          </section>
        </>

      ) : activeTab === 'Patients' ? (

        <section className="patients-page">
          <button className="back-button" onClick={backToDashboard}>
            ← Back to Dashboard
          </button>

          <span className="eyebrow">PATIENT MANAGEMENT</span>
          <h1>Patients</h1>
          <p className="section-description">Search and select a patient to view their skin assessment.</p>

          <div className="patient-search">
            <span>⌕</span>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search patient name..."
            />
          </div>

          <div className="patient-filters">
            {['All', 'Stable', 'Monitoring', 'Follow-up'].map(status => (
              <button
                key={status}
                className={filter === status ? 'active' : ''}
                onClick={() => setFilter(status)}
              >
                {status}
                <span>{counts[status]}</span>
              </button>
            ))}
          </div>

          <p className="patient-result-count">
            Showing {filteredPatients.length} {filteredPatients.length === 1 ? 'patient' : 'patients'}
          </p>

          {filteredPatients.length ? filteredPatients.map(patient => (
            <button className="doctor-patient" key={patient.id} onClick={() => openPatient(patient)}>
              <div className="patient-avatar">{patient.initials}</div>
              <div className="patient-info">
                <strong>{patient.name}</strong>
                <span>Last scan: {patient.lastScan}</span>
              </div>
              <span className={`patient-status ${statusClass(patient.status)}`}>
                {patient.status}
              </span>
              <span className="patient-arrow">›</span>
            </button>
          )) : (
            <div className="empty-patients">
              <span>♡</span>
              <strong>No patients found</strong>
              <p>Try another name or status filter.</p>
            </div>
          )}
        </section>

      ) : (

        <section className="doctor-profile">
          <button className="back-button profile-back-button" onClick={backToDashboard}>
            ← Back to Dashboard
          </button>

          <span className="eyebrow">ACCOUNT SETTINGS</span>
          <h1>My Profile</h1>
          <p className="section-description">Manage your professional information.</p>

          <div className="profile-card">
            <DoctorPortrait />
            <h2>{profile.name}</h2>
            <p className="profile-specialty">{profile.specialty}</p>
            <span className="profile-role">DOCTOR ACCOUNT</span>
          </div>

          <div className="profile-form">
            <h2>Professional Information</h2>

            <label>Full Name</label>
            <input value={profile.name} onChange={e => updateProfile('name', e.target.value)} />

            <label>Specialty</label>
            <input value={profile.specialty} onChange={e => updateProfile('specialty', e.target.value)} />

            <label>Email Address</label>
            <input type="email" placeholder="Enter your email" value={profile.email} onChange={e => updateProfile('email', e.target.value)} />

            <label>Clinic / Hospital</label>
            <input placeholder="Enter clinic name" value={profile.clinic} onChange={e => updateProfile('clinic', e.target.value)} />
          </div>

          <p className="profile-note">Profile changes are temporary and will reset when the page reloads until account storage is connected.</p>

          <button className="profile-logout" onClick={onLogout}>Log Out</button>
        </section>
      )}

      <nav className="doctor-nav">
        {[
          ['Dashboard', '⌂'],
          ['Patients', '♙'],
          ['Profile', '○']
        ].map(([tab, icon]) => (
          <button
            key={tab}
            className={activeTab === tab ? 'active' : ''}
            onClick={() => {
              setSelectedPatient(null)
              setActiveTab(tab)
              setShowNotifications(false)
            }}
          >
            <span className="nav-icon">{icon}</span>
            <span>{tab}</span>
          </button>
        ))}
      </nav>
    </main>
  )
}