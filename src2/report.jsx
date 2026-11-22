import { useState } from 'react'
import './report.css'

const parameters = [
  {
    name: 'Acne',
    score: 78,
    severity: 'Mild',
    icon: '✿',
    explanations: {
      Mild: 'A small number of occasional blemishes or breakouts may be present.',
      Moderate: 'More noticeable breakouts may appear across several areas of the face.',
      Severe: 'Frequent or widespread breakouts may be present and need extra attention.'
    }
  },
  {
    name: 'Pigmentation',
    score: 72,
    severity: 'Mild',
    icon: '☀',
    explanations: {
      Mild: 'A few small areas of uneven skin tone or dark spots may be visible.',
      Moderate: 'More noticeable uneven skin tone or multiple dark spots may be present.',
      Severe: 'Widespread or pronounced areas of uneven pigmentation may be visible.'
    }
  },
  {
    name: 'Texture',
    score: 81,
    severity: 'Good',
    icon: '❋',
    explanations: {
      Mild: 'Slight unevenness or visible pores may appear in some areas.',
      Moderate: 'Uneven texture and more noticeable pores may appear across the skin.',
      Severe: 'Pronounced uneven texture or visibly enlarged pores may be present.'
    }
  },
  {
    name: 'Wrinkles',
    score: 88,
    severity: 'Good',
    icon: '♡',
    explanations: {
      Mild: 'Fine lines may be visible in a few areas of the face.',
      Moderate: 'More noticeable lines or wrinkles may appear in several areas.',
      Severe: 'Pronounced lines or deeper wrinkles may be visible.'
    }
  },
  {
    name: 'Radiance',
    score: 90,
    severity: 'Good',
    icon: '✦',
    explanations: {
      Mild: 'The skin may appear slightly dull or less bright in some areas.',
      Moderate: 'Noticeable dullness or an uneven-looking glow may be present.',
      Severe: 'The skin may appear significantly dull with limited visible radiance.'
    }
  }
]

const insights = [
  {
    icon: '🌿',
    title: 'Good overall skin balance',
    text: 'Your texture and radiance are among your strongest scores.'
  },
  {
    icon: '☀️',
    title: 'Pay attention to pigmentation',
    text: 'Consistent sun protection can help care for your skin.'
  },
  {
    icon: '♡',
    title: 'Keep your routine gentle',
    text: 'Daily cleansing and moisturizing support your skin.'
  }
]

export default function Report({ username = 'there', onBack }) {
  const [expanded, setExpanded] = useState(null)
  const [showRoutine, setShowRoutine] = useState(false)

  const date = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })

  return (
    <main className="report-page">

      <header className="report-header">
        <button className="report-back" onClick={onBack}>←</button>
      </header>

      <section className="report-welcome">
        <div className="welcome-copy">
          <h1>Hi, {username}! ✨</h1>
          <p>Here's your skin report. You're glowing! 🌿</p>
        </div>
        <div className="report-face">👩🏻‍🦰</div>
      </section>

      <section className="report-summary">
        <div className="summary-card">
          <small>Skin Age</small>
          <strong>22 <span>years</span></strong>
          <label>Good ☺</label>
        </div>

        <div className="summary-card">
          <small>Skin Health Score</small>
          <strong>82 <span>/100</span></strong>
          <label>Good ☺</label>
        </div>

        <div className="summary-card">
          <small>Analysis Date</small>
          <strong className="date-value">▦ {date}</strong>
          <span className="date-time">Today</span>
        </div>
      </section>

      <section className="parameter-section">
        <h2 className="report-section-title">Parameter Report</h2>

        <div className="parameter-list">
          {parameters.map((parameter, index) => (
            <div className="parameter-row" key={parameter.name}>
              <button
                className="parameter-main"
                onClick={() => setExpanded(expanded === index ? null : index)}
                aria-expanded={expanded === index}
              >
                <span className={`parameter-icon parameter-icon-${index}`}>
                  {parameter.icon}
                </span>

                <strong className="parameter-label">{parameter.name}</strong>

                <div className="parameter-progress">
                  <div
                    className={
                      parameter.severity === 'Mild'
                        ? 'progress-mild'
                        : 'progress-good'
                    }
                    style={{ width: `${parameter.score}%` }}
                  />
                </div>

                <span
                  className={`parameter-severity ${
                    parameter.severity === 'Mild' ? 'mild' : 'good'
                  }`}
                >
                  {parameter.severity}
                </span>

                <span className="parameter-score">
                  {parameter.score} <small>/100</small>
                </span>

                <span className="parameter-arrow">
                  {expanded === index ? '⌃' : '⌄'}
                </span>
              </button>

              {expanded === index && (
                <div className="parameter-detail">
                  <p className="detail-intro">
                    Your current sample result is <strong>{parameter.severity}</strong>.
                    Here's what each severity level means:
                  </p>

                  {Object.entries(parameter.explanations).map(
                    ([level, explanation]) => (
                      <div className="severity-explanation" key={level}>
                        <strong className={`detail-${level.toLowerCase()}`}>
                          {level}
                        </strong>
                        <p>{explanation}</p>
                      </div>
                    )
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="report-bottom-grid">

        <div className="insights-card">
          <h2>Key Insights</h2>

          {insights.map((item, index) => (
            <div className="insight-item" key={index}>
              <span>{item.icon}</span>
              <div>
                <strong>{item.title}</strong>
                <p>{item.text}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="recommendation-card">
          <div className="recommendation-copy">
            <h2>Personalized Recommendations</h2>
            <p>Focus on gentle skincare and daily protection.</p>
            <ul>
              <li>Use a gentle cleanser.</li>
              <li>Apply moisturizer daily.</li>
              <li>Remember sunscreen.</li>
            </ul>
            <button
              onClick={() => setShowRoutine(!showRoutine)}
              aria-expanded={showRoutine}
            >
              {showRoutine ? 'Hide Routine ↑' : 'View Routine →'}
            </button>
          </div>
          <div className="recommendation-image">🧴</div>
        </div>

      </section>

      {showRoutine && (
        <section className="report-routine" id="your-routine">
          <div className="routine-heading">
            <span>✿ YOUR SKINCARE PLAN</span>
            <h2>Your Routine</h2>
            <p>A simple routine based on the recommendations in this report.</p>
          </div>

          <div className="routine-time-card">
            <span className="routine-time-icon">☀</span>
            <div>
              <h3>Morning Routine</h3>
              <ol>
                <li>
                  <strong>Gentle cleanser</strong>
                  <p>Cleanse gently to remove overnight buildup.</p>
                </li>
                <li>
                  <strong>Moisturizer</strong>
                  <p>Apply moisturizer to support your skin barrier.</p>
                </li>
                <li>
                  <strong>Sunscreen</strong>
                  <p>Finish with broad-spectrum SPF 30 or higher.</p>
                </li>
              </ol>
            </div>
          </div>

          <div className="routine-time-card">
            <span className="routine-time-icon">☾</span>
            <div>
              <h3>Evening Routine</h3>
              <ol>
                <li>
                  <strong>Gentle cleanser</strong>
                  <p>Remove the day's dirt, sweat and sunscreen.</p>
                </li>
                <li>
                  <strong>Moisturizer</strong>
                  <p>Keep your skin hydrated overnight.</p>
                </li>
              </ol>
            </div>
          </div>

          <p className="routine-note">
            These are general skincare suggestions, not a medical prescription.
            Introduce new products carefully and seek professional advice for
            persistent skin concerns.
          </p>
        </section>
      )}

      <p className="report-disclaimer">
        This report provides preliminary skincare information and is not a medical diagnosis.
      </p>

    </main>
  )
}