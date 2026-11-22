import { useMemo, useState } from 'react'
import './history.css'

const scans = [
  {
    id: 1,
    date: 'May 31, 2025',
    time: '10:42 AM',
    score: 86,
    status: 'Mild Acne',
    severity: 'Mild',
    improvement: '+8 points'
  },
  {
    id: 2,
    date: 'May 20, 2025',
    time: '4:15 PM',
    score: 78,
    status: 'Moderate Acne',
    severity: 'Moderate',
    improvement: '+5 points'
  },
  {
    id: 3,
    date: 'May 10, 2025',
    time: '11:30 AM',
    score: 73,
    status: 'Moderate Acne',
    severity: 'Moderate',
    improvement: '+3 points'
  },
  {
    id: 4,
    date: 'April 28, 2025',
    time: '9:20 AM',
    score: 70,
    status: 'Moderate Acne',
    severity: 'Moderate',
    improvement: 'First scan'
  }
]

function ScanPreview() {
  return (
    <svg viewBox="0 0 100 110" className="scan-preview-art">
      <rect width="100" height="110" rx="12" fill="#E8E9E0" />
      <path d="M18 110V52Q18 12 50 10Q82 12 82 52V110Z" fill="#765F50" />
      <ellipse cx="50" cy="54" rx="25" ry="34" fill="#EFC6A8" />
      <path d="M25 48Q24 17 51 17Q77 17 76 48Q62 34 50 35Q37 34 25 48Z" fill="#765F50" />
      <path d="M39 54h5M57 54h5" stroke="#57453D" strokeWidth="2" strokeLinecap="round" />
      <path d="M45 70Q50 74 55 70" fill="none" stroke="#B46F68" strokeWidth="2" strokeLinecap="round" />
      <path d="M50 20V88" stroke="#B5A9D4" strokeWidth="1.5" strokeDasharray="3 2" />
      <path d="M50 22Q69 30 75 49L72 74Q64 88 50 88Z" fill="#9C91CB" opacity=".35" />
      <circle cx="63" cy="48" r="8" fill="#C9A0C8" opacity=".65" />
      <circle cx="65" cy="65" r="6" fill="#D9A1A1" opacity=".7" />
      <circle cx="58" cy="79" r="4" fill="#D9C47C" opacity=".8" />
      <path d="M50 20V88" stroke="#FFFDF9" strokeWidth="1" />
    </svg>
  )
}

function FaceIllustration() {
  return (
    <svg viewBox="0 0 150 150" className="history-face-art">
      <circle cx="75" cy="75" r="72" fill="#E9EDE2" />
      <path d="M31 150Q28 111 53 105H96Q122 113 120 150Z" fill="#9AAA87" />
      <path d="M43 67Q36 19 78 16Q119 17 111 76L104 108H46Z" fill="#70594B" />
      <ellipse cx="77" cy="68" rx="31" ry="39" fill="#EFC6A8" />
      <path d="M46 57Q48 19 79 23Q107 20 108 59Q92 43 77 45Q59 43 46 57Z" fill="#70594B" />
      <path d="M64 67h5M85 67h5" stroke="#57453D" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M72 84Q78 89 84 84" fill="none" stroke="#B46F68" strokeWidth="2" strokeLinecap="round" />
      <path d="M104 78Q118 84 113 101Q109 111 98 108" fill="none" stroke="#EFC6A8" strokeWidth="9" strokeLinecap="round" />
      <path d="M97 103Q91 91 96 82" fill="none" stroke="#EFC6A8" strokeWidth="9" strokeLinecap="round" />
      <circle cx="53" cy="79" r="5" fill="#E5A69A" opacity=".5" />
      <circle cx="98" cy="79" r="5" fill="#E5A69A" opacity=".5" />
      <path d="M22 41l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#C5B6D8" />
      <path d="M124 32l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill="#A8B98F" />
    </svg>
  )
}

export default function History({ onHome, onScan, onProfile }) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const [filterOpen, setFilterOpen] = useState(false)

  const filteredScans = useMemo(() => {
    return scans.filter(scan => {
      const matchesSearch =
        scan.date.toLowerCase().includes(search.toLowerCase()) ||
        scan.status.toLowerCase().includes(search.toLowerCase())

      const matchesFilter =
        filter === 'All' || scan.severity === filter

      return matchesSearch && matchesFilter
    })
  }, [search, filter])

  return (
    <main className="history-page">

      <header className="history-header">
        <div className="history-heading">
          <span className="history-eyebrow">YOUR SKIN JOURNEY</span>
          <h1>My Scans</h1>
          <p>All your skin scans in one place.</p>
        </div>
        <div className="history-illustration">
          <FaceIllustration />
        </div>
      </header>

      <section className="history-summary">
        <div className="history-section-heading">
          <h2>Your Progress Summary</h2>
          <span>Overview</span>
        </div>

        <div className="history-metrics">
          <div className="metric-card">
            <span className="metric-icon">✦</span>
            <small>Total Scans</small>
            <strong>4</strong>
          </div>

          <div className="metric-card">
            <span className="metric-icon">↗</span>
            <small>Average Improvement</small>
            <strong>+5.3 <em>pts</em></strong>
          </div>

          <div className="metric-card">
            <span className="metric-icon">♡</span>
            <small>Best Score</small>
            <strong>86<em>/100</em></strong>
          </div>

          <div className="metric-card">
            <span className="metric-icon">◷</span>
            <small>Latest Scan</small>
            <strong>May 31</strong>
          </div>
        </div>
      </section>

      <section className="scan-history-section">
        <div className="history-section-heading">
          <h2>Previous Scans</h2>
          <span>{filteredScans.length} scans</span>
        </div>

        <div className="history-search-row">
          <div className="history-search">
            <span>⌕</span>
            <input
              type="text"
              placeholder="Search your scans..."
              value={search}
              onChange={event => setSearch(event.target.value)}
            />
          </div>

          <div className="history-filter-wrap">
            <button
              className={`history-filter-button ${filter !== 'All' ? 'selected' : ''}`}
              onClick={() => setFilterOpen(!filterOpen)}
            >
              <span>☷</span>
              Filter
            </button>

            {filterOpen && (
              <div className="history-filter-menu">
                {['All', 'Mild', 'Moderate', 'Severe'].map(option => (
                  <button
                    key={option}
                    className={filter === option ? 'chosen' : ''}
                    onClick={() => {
                      setFilter(option)
                      setFilterOpen(false)
                    }}
                  >
                    {option}
                    {filter === option && <span>✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="scan-history-list">
          {filteredScans.length > 0 ? (
            filteredScans.map(scan => (
              <article className="history-scan-card" key={scan.id}>
                <div className="scan-card-top">
                  <div>
                    <h3>{scan.date}</h3>
                    <span className="scan-time">◷ {scan.time}</span>
                  </div>
                  <span className={`scan-status ${scan.severity.toLowerCase()}`}>
                    {scan.status}
                  </span>
                </div>

                <div className="scan-card-content">
                  <div
                    className="history-score-gauge"
                    style={{ '--score': `${scan.score}%` }}
                  >
                    <div>
                      <strong>{scan.score}</strong>
                      <small>/100</small>
                    </div>
                  </div>

                  <div className="scan-card-details">
                    <span className="scan-score-label">Skin Health Score</span>
                    <strong>{scan.severity} skin condition</strong>
                    <span className="scan-improvement">
                      <span>↗</span> {scan.improvement}
                    </span>
                  </div>

                  <div className="scan-thumbnail">
                    <ScanPreview />
                    <span>Skin analysis</span>
                  </div>
                </div>
              </article>
            ))
          ) : (
            <div className="history-empty">
              <span>⌕</span>
              <strong>No scans found</strong>
              <p>Try another search or filter.</p>
            </div>
          )}
        </div>
      </section>

      <nav className="history-bottom-nav">
        <button onClick={onHome}>
          <span>⌂</span>
          <small>Home</small>
        </button>

        <button onClick={onScan}>
          <span>◎</span>
          <small>Scan</small>
        </button>

        <button className="active">
          <span>◷</span>
          <small>History</small>
        </button>

        <button onClick={onProfile}>
          <span>♙</span>
          <small>Profile</small>
        </button>
      </nav>

    </main>
  )
}