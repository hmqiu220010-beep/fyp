import { useMemo, useState } from 'react'
import './doctor-dashboard.css'
import { initialsOf, timeAgo } from './utils.js'
import { displayLevel, mainConcern, scoreLabel, severityOf } from './api.js'
import BottomNav, { DOCTOR_TABS } from './BottomNav.jsx'
import Report from './report.jsx'

const STATUSES = ['Stable', 'Monitoring', 'Follow-up']

// Adds the details the screens show (latest scan, initials...) to a patient.
function withSummary(patient) {
  const latest = patient.scans[0]
  return {
    ...patient,
    initials: initialsOf(patient.name),
    latest,
    lastScan: latest ? timeAgo(latest.date) : 'No scans yet',
    score: latest ? Math.round(latest.score) : null
  }
}

const formatDate = date => new Date(date).toLocaleDateString('en-US', {
  month: 'short', day: 'numeric', year: 'numeric'
})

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

export default function DoctorDashboard({ doctor, patients: rawPatients, actions, onSaveProfile, onRefresh, onLogout }) {
  const patients = useMemo(() => rawPatients.map(withSummary), [rawPatients])
  const [activeTab, setActiveTab] = useState('Dashboard')
  const [selectedId, setSelectedId] = useState(null)
  const [openScan, setOpenScan] = useState(null)
  const [noteText, setNoteText] = useState('')
  const selectedPatient = patients.find(p => p.id === selectedId) || null

  // Share of scanned patients with a visible concern in each parameter (trends chart).
  const scanned = patients.filter(p => p.latest)
  const trends = parameters.map(name => {
    const withConcern = scanned.filter(p => severityOf(p.latest.parameters[name.toLowerCase()]) !== 'Good').length
    return [name, scanned.length ? Math.round((withConcern / scanned.length) * 100) : 0]
  })

  // Newest scans across all patients (recent activity).
  const recentScans = patients
    .flatMap(p => p.scans.map(scan => ({ scan, patient: p })))
    .sort((a, b) => new Date(b.scan.date) - new Date(a.scan.date))
    .slice(0, 6)
  const [filter, setFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [showNotifications, setShowNotifications] = useState(false)

  const [profile, setProfile] = useState({
    name: doctor?.name || '',
    specialty: doctor?.specialty || '',
    clinic: doctor?.clinic || ''
  })
  const [saveState, setSaveState] = useState('') // '' | 'saving' | 'saved' | error message
  const [actionError, setActionError] = useState('')
  const [refreshing, setRefreshing] = useState(false)

  const updateProfile = (field, value) => {
    setProfile(previous => ({ ...previous, [field]: value }))
    setSaveState('')
  }

  const saveProfile = async event => {
    event.preventDefault()
    setSaveState('saving')
    try {
      await onSaveProfile({ full_name: profile.name.trim(), specialty: profile.specialty.trim(), clinic: profile.clinic.trim() })
      setSaveState('saved')
    } catch (err) {
      setSaveState(err.message)
    }
  }

  // Runs a database action and shows a message if it fails.
  const run = async action => {
    setActionError('')
    try {
      await action()
      return true
    } catch (err) {
      setActionError(err.message)
      return false
    }
  }

  const refresh = async () => {
    setRefreshing(true)
    await onRefresh()
    setRefreshing(false)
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
  }, [patients, filter, search])

  const openPatients = status => {
    setSelectedId(null)
    setFilter(status)
    setSearch('')
    setActiveTab('Patients')
  }

  const openPatient = patient => {
    setSelectedId(patient.id)
    setOpenScan(null)
    setNoteText('')
    setShowNotifications(false)
  }

  const addNote = async () => {
    const text = noteText.trim()
    if (!text) return
    if (await run(() => actions.addNote(selectedPatient.id, text))) setNoteText('')
  }

  const statusClass = status => status.toLowerCase().replace('-', '')

  const backToDashboard = () => {
    setSelectedId(null)
    setActiveTab('Dashboard')
    setFilter('All')
    setSearch('')
    setShowNotifications(false)
  }

  if (selectedPatient && openScan) {
    return (
      <Report
        doctorView
        username={selectedPatient.name}
        scan={openScan}
        onBack={() => setOpenScan(null)}
      />
    )
  }

  return (
    <main className="doctor-page">

      {selectedPatient ? (
        <section className="patient-detail">
          <button className="back-button" onClick={() => setSelectedId(null)}>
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

          <div className="status-picker" role="radiogroup" aria-label="Patient status">
            <span>Mark patient as</span>
            <div>
              {STATUSES.map(status => (
                <button
                  key={status}
                  role="radio"
                  aria-checked={selectedPatient.status === status}
                  className={`${statusClass(status)} ${selectedPatient.status === status ? 'active' : ''}`}
                  onClick={() => run(() => actions.setStatus(selectedPatient.id, status))}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          {actionError && <p className="doctor-error" role="alert">{actionError}</p>}

          {selectedPatient.latest ? (
            <>
              <div className="detail-heading">
                <div>
                  <span className="eyebrow">LATEST SCAN</span>
                  <h2>Skin Assessment</h2>
                </div>
              </div>

              <p className="section-description">
                Skin health score: <strong>{selectedPatient.score}/100</strong>{' '}
                ({scoreLabel(selectedPatient.score)}) · {formatDate(selectedPatient.latest.date)}
              </p>

              <div className="parameter-list">
                {parameters.map(name => {
                  const level = selectedPatient.latest.parameters[name.toLowerCase()]
                  return (
                    <div className="parameter-row" key={name}>
                      <span>{name}</span>
                      <strong className={`level-${severityOf(level).toLowerCase()}`}>{displayLevel(level)}</strong>
                    </div>
                  )
                })}
              </div>
            </>
          ) : (
            <p className="section-description">This patient has no scans yet.</p>
          )}

          <section className="doctor-block">
            <div className="detail-heading">
              <div>
                <span className="eyebrow">RECORDS</span>
                <h2>All scans</h2>
              </div>
              <span className="demo-label">{selectedPatient.scans.length} scans</span>
            </div>
            <div className="patient-scans">
              {selectedPatient.scans.map((scan, index) => {
                const previous = selectedPatient.scans[index + 1]
                const change = previous ? Math.round(scan.score - previous.score) : null
                const concern = mainConcern(scan.parameters)
                return (
                  <button className="patient-scan" key={scan.id} onClick={() => setOpenScan(scan)}>
                    {scan.result?.face_image
                      ? <img src={scan.result.face_image} alt="" />
                      : <span className="patient-scan-placeholder" aria-hidden="true">◎</span>}
                    <span className="patient-scan-copy">
                      <strong>{formatDate(scan.date)}</strong>
                      <small>{concern.status}</small>
                    </span>
                    <span className="patient-scan-score">
                      <strong>{Math.round(scan.score)}</strong>
                      {change !== null && (
                        <small className={change >= 0 ? 'up' : 'down'}>
                          {change >= 0 ? '+' : ''}{change}
                        </small>
                      )}
                    </span>
                    <span className="patient-arrow">›</span>
                  </button>
                )
              })}
              {!selectedPatient.scans.length && (
                <p className="section-description">No scans yet.</p>
              )}
            </div>
          </section>

          <section className="doctor-block">
            <div className="detail-heading">
              <div>
                <span className="eyebrow">CLINICAL NOTES</span>
                <h2>Notes</h2>
              </div>
            </div>
            <div className="note-editor">
              <textarea
                value={noteText}
                onChange={e => setNoteText(e.target.value)}
                placeholder={`Add a note about ${selectedPatient.name}…`}
                rows={3}
                aria-label="New note"
              />
              <button onClick={addNote} disabled={!noteText.trim()}>Add note</button>
            </div>
            <div className="note-list">
              {selectedPatient.notes.map(note => (
                <article className="note" key={note.id}>
                  <div>
                    <small>{formatDate(note.date)} · {timeAgo(note.date)}</small>
                    <p>{note.text}</p>
                  </div>
                  <button
                    onClick={() => run(() => actions.deleteNote(selectedPatient.id, note.id))}
                    aria-label="Delete note"
                  >
                    ✕
                  </button>
                </article>
              ))}
              {!selectedPatient.notes.length && (
                <p className="section-description">No notes yet.</p>
              )}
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
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 20a2 2 0 0 0 4 0" /></svg>
                  <span className="notification-dot" />
                </button>

                {showNotifications && (
                  <div className="notification-panel">
                    <strong>Notifications</strong>
                    <p>
                      {counts['Follow-up']
                        ? `${counts['Follow-up']} ${counts['Follow-up'] === 1 ? 'patient is' : 'patients are'} marked for follow-up.`
                        : 'No patients need follow-up right now.'}
                    </p>
                  </div>
                )}
              </div>
              <button className="doctor-logout" onClick={refresh} disabled={refreshing} aria-label="Refresh patients">
                {refreshing ? 'Refreshing…' : '↻ Refresh'}
              </button>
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
            </div>

            <div className="doctor-stats">
              <button className="doctor-stat total-stat" onClick={() => openPatients('All')}>
                <span className="stat-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6" /></svg></span>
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

            {!patients.some(p => p.status !== 'Stable') && (
              <p className="section-description">
                {patients.length ? 'No patients need attention right now.' : 'No patients have signed up yet.'}
              </p>
            )}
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
            </div>
            <div className="trends-card">
              <p>Patients with a visible concern, by parameter</p>
              <div className="trend-bars">
                {trends.map(([name, value]) => (
                  <div className="trend-row" key={name}>
                    <span>{name}</span>
                    <div className="trend-track">
                      <div className="trend-fill" style={{ width: `${value}%` }} />
                    </div>
                    <small className="trend-value">{value}%</small>
                  </div>
                ))}
              </div>
              <p className="chart-disclaimer">
                Based on each patient's latest scan.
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
              {recentScans.map(({ scan, patient }) => (
                <button className="activity-item" key={scan.id} onClick={() => openPatient(patient)}>
                  <span className="activity-icon">♡</span>
                  <span className="activity-copy">
                    <strong>{patient.name}</strong>
                    <small>New scan · score {Math.round(scan.score)} · {timeAgo(scan.date)}</small>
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
            <h2>{profile.name || 'Your name'}</h2>
            <p className="profile-specialty">{profile.specialty || 'Add your specialty'}</p>
            <span className="profile-role">DOCTOR ACCOUNT</span>
          </div>

          <form className="profile-form" onSubmit={saveProfile}>
            <h2>Professional Information</h2>

            <label htmlFor="doctor-name">Full Name</label>
            <input id="doctor-name" value={profile.name} onChange={e => updateProfile('name', e.target.value)} required />

            <label htmlFor="doctor-specialty">Specialty</label>
            <input id="doctor-specialty" placeholder="e.g. Dermatologist" value={profile.specialty} onChange={e => updateProfile('specialty', e.target.value)} />

            <label htmlFor="doctor-email">Email Address</label>
            <input id="doctor-email" type="email" value={doctor?.email || ''} readOnly />

            <label htmlFor="doctor-clinic">Clinic / Hospital</label>
            <input id="doctor-clinic" placeholder="Enter clinic name" value={profile.clinic} onChange={e => updateProfile('clinic', e.target.value)} />

            <button className="profile-save" type="submit" disabled={saveState === 'saving'}>
              {saveState === 'saving' ? 'Saving…' : 'Save changes'}
            </button>
            {saveState === 'saved' && <p className="profile-saved">✓ Saved</p>}
            {saveState && !['saving', 'saved'].includes(saveState) && (
              <p className="doctor-error" role="alert">{saveState}</p>
            )}
          </form>

          <button className="profile-logout" onClick={onLogout}>Log Out</button>
        </section>
      )}

      <BottomNav
        tabs={DOCTOR_TABS}
        active={activeTab}
        onSelect={tab => {
          setSelectedId(null)
          setOpenScan(null)
          setActiveTab(tab)
          setShowNotifications(false)
          if (tab === 'Patients') {
            setFilter('All')
            setSearch('')
          }
        }}
      />
    </main>
  )
}