import { useEffect, useState } from 'react'
import './report.css'
import { API_URL, displayLevel, scoreLabel, severityOf } from './api.js'

// Table 3.3: score for each level (same as scoring.py).
const SEVERITY_SCORES = { Good: 95, Mild: 80, Moderate: 55, Severe: 20 }

const parameterInfo = [
  {
    key: 'acne',
    name: 'Acne',
    icon: '✿',
    explanations: {
      Mild: 'A small number of occasional blemishes or breakouts may be present.',
      Moderate: 'More noticeable breakouts may appear across several areas of the face.',
      Severe: 'Frequent or widespread breakouts may be present and need extra attention.'
    }
  },
  {
    key: 'pigmentation',
    name: 'Pigmentation',
    icon: '☀',
    explanations: {
      Mild: 'A few small areas of uneven skin tone or dark spots may be visible.',
      Moderate: 'More noticeable uneven skin tone or multiple dark spots may be present.',
      Severe: 'Widespread or pronounced areas of uneven pigmentation may be visible.'
    }
  },
  {
    key: 'texture',
    name: 'Texture',
    icon: '❋',
    explanations: {
      Mild: 'Slight unevenness or visible pores may appear in some areas.',
      Moderate: 'Uneven texture and more noticeable pores may appear across the skin.',
      Severe: 'Pronounced uneven texture or visibly enlarged pores may be present.'
    }
  },
  {
    key: 'wrinkles',
    name: 'Wrinkles',
    icon: '♡',
    explanations: {
      Mild: 'Fine lines may be visible in a few areas of the face.',
      Moderate: 'More noticeable lines or wrinkles may appear in several areas.',
      Severe: 'Pronounced lines or deeper wrinkles may be visible.'
    }
  },
  {
    key: 'radiance',
    name: 'Radiance',
    icon: '✦',
    explanations: {
      Mild: 'The skin may appear slightly dull or less bright in some areas.',
      Moderate: 'Noticeable dullness or an uneven-looking glow may be present.',
      Severe: 'The skin may appear significantly dull with limited visible radiance.'
    }
  }
]

const BASIC_TIPS = [
  'Use a gentle cleanser.',
  'Apply moisturizer daily.',
  'Remember sunscreen.'
]

// Turns a scan (a new analysis, or a saved/dummy one) into what the page shows.
function buildReport(scan) {
  const result = scan.result
  const parameters = parameterInfo.map(info => {
    const detail = result?.parameters[info.key]
    const level = detail?.level ?? scan.parameters[info.key]
    const severity = severityOf(level)
    return {
      ...info,
      level,
      severity,
      score: detail?.score ?? SEVERITY_SCORES[severity],
      reason: detail?.reason,
      source: detail?.source,
      reliability: detail?.reliability,
      agreement: detail?.agreement,
      checks: detail?.checks
    }
  })

  const sorted = [...parameters].sort((a, b) => b.score - a.score)
  const best = sorted.filter(p => p.severity === 'Good').slice(0, 2)
  const worst = sorted[sorted.length - 1]

  const insights = []
  if (result?.feedback?.summary) {
    insights.push({ icon: '🌿', title: 'Your skin at a glance', text: result.feedback.summary })
  }
  if (best.length) {
    insights.push({
      icon: '♡',
      title: 'Your strongest areas',
      text: `${best.map(p => p.name).join(' and ')} ${best.length > 1 ? 'are' : 'is'} looking healthy.`
    })
  }
  if (worst.severity !== 'Good') {
    insights.push({
      icon: '☀️',
      title: `Pay attention to ${worst.name.toLowerCase()}`,
      text: worst.reason || `Your ${worst.name.toLowerCase()} result is ${worst.level.toLowerCase()}.`
    })
  }

  return {
    parameters,
    insights,
    score: scan.score,
    skinAge: result?.skin_age,
    tips: result?.feedback?.tips?.length ? result.feedback.tips : BASIC_TIPS,
    seeDermatologist: result?.feedback?.see_dermatologist ?? parameters.some(p => p.severity === 'Severe'),
    warnings: result?.quality?.warnings || [],
    photo: result?.face_image,
    confidence: result?.confidence,
  }
}

// "High / Medium / Low" colour for a confidence value (same bands as skin_analysis.py).
const confidenceTone = value => (value >= 80 ? 'high' : value >= 60 ? 'medium' : 'low')

// `doctorView`: the same report, worded for a doctor looking at a patient's scan.
export default function Report({ username = 'there', scan, onBack, doctorView = false }) {
  const [expanded, setExpanded] = useState(null)
  const [showRoutine, setShowRoutine] = useState(false)
  // Accuracy measured on labelled test photos (evaluate.py), if it has been run.
  const [tested, setTested] = useState(null)

  useEffect(() => {
    fetch(`${API_URL}/api/accuracy`)
      .then(response => response.json())
      .then(data => setTested(data.accuracy || null))
      .catch(() => {})
  }, [])

  const report = buildReport(scan)
  const parameters = report.parameters
  const insights = report.insights
  const scanDate = new Date(scan.date)
  const date = scanDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })
  const isToday = scanDate.toDateString() === new Date().toDateString()
  const ageDifference = report.skinAge?.difference

  return (
    <main className="report-page">

      <header className="report-header">
        <button className="report-back" onClick={onBack} aria-label="Back">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M19 12H5M11 18l-6-6 6-6" />
          </svg>
        </button>
      </header>

      <section className="report-welcome">
        <div className="welcome-copy">
          {doctorView ? (
            <>
              <h1>{username}'s skin report</h1>
              <p>Patient scan, as the patient sees it.</p>
            </>
          ) : (
            <>
              <h1>Hi, {username}! ✨</h1>
              <p>
                Here's your skin report.{' '}
                {report.score >= 85 ? "You're glowing! 🌿" : 'Small steps make a big difference. 🌿'}
              </p>
            </>
          )}
        </div>
        {report.photo
          ? <img className="report-photo" src={report.photo} alt="Analysed photo" />
          : <div className="report-face">👩🏻‍🦰</div>}
      </section>

      {report.warnings.length > 0 && (
        <ul className="report-notes">
          {report.warnings.map(warning => <li key={warning}>{warning}</li>)}
        </ul>
      )}

      <section className="report-summary">
        <div className="summary-card">
          <small>Skin Age</small>
          {report.skinAge ? (
            <>
              <strong>{report.skinAge.estimated_age} <span>years</span></strong>
              <label>
                {ageDifference === 0
                  ? 'Same as your age ☺'
                  : `${Math.abs(ageDifference)} ${Math.abs(ageDifference) === 1 ? 'yr' : 'yrs'} ${ageDifference < 0 ? 'younger ☺' : 'older'}`}
              </label>
            </>
          ) : (
            <>
              <strong>-- </strong>
              <label>Add your date of birth</label>
            </>
          )}
        </div>

        <div className="summary-card">
          <small>Skin Health Score</small>
          <strong>{Math.round(report.score)} <span>/100</span></strong>
          <label>{scoreLabel(report.score)}{report.score >= 70 ? ' ☺' : ''}</label>
        </div>

        <div className="summary-card">
          <small>Analysis Date</small>
          <strong className="date-value">{date}</strong>
          <span className="date-time">
            {isToday
              ? 'Today'
              : scanDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
          </span>
        </div>
      </section>

      {report.confidence && (
        <section className={`confidence-card ${confidenceTone(report.confidence.value)}`}>
          <div
            className="confidence-ring"
            style={{ '--value': report.confidence.value }}
            role="img"
            aria-label={`Result confidence ${report.confidence.value} percent`}
          >
            <strong><span>{report.confidence.value}<small>%</small></span></strong>
          </div>
          <div className="confidence-copy">
            <small>Result confidence</small>
            <h2>{report.confidence.label} confidence</h2>
            <p>
              How sure DERMÉA is about this result. The AI checked your photo{' '}
              {report.confidence.checks > 1
                ? `${report.confidence.checks} times separately: the more the checks agree, the more reliable the result.`
                : 'once.'}
            </p>
            {report.confidence.penalties.length > 0 && (
              <ul>
                {report.confidence.penalties.map(p => (
                  <li key={p.reason}>−{p.points}: {p.reason}</li>
                ))}
              </ul>
            )}
            {tested && (
              <p className="confidence-tested">
                Overall tested accuracy: {Math.round(
                  Object.values(tested.parameters).reduce((sum, r) => sum + r.accuracy, 0) /
                  Object.values(tested.parameters).length * 100
                )}% on {tested.photos_tested} labelled test photos.
              </p>
            )}
          </div>
        </section>
      )}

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
                    className={`progress-${parameter.severity.toLowerCase()}`}
                    style={{ width: `${parameter.score}%` }}
                  />
                </div>

                <span className={`parameter-severity ${parameter.severity.toLowerCase()}`}>
                  {displayLevel(parameter.level)}
                </span>

                <span className="parameter-score">
                  {parameter.score} <small>/100</small>
                </span>

                <span className="parameter-arrow" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </span>
              </button>

              {expanded === index && (
                <div className="parameter-detail">
                  {parameter.reason && (
                    <p className="detail-reason">
                      {parameter.reason}
                      <span className="detail-source">
                        {parameter.source === 'Gemini' ? 'AI analysis' : parameter.source}
                      </span>
                    </p>
                  )}
                  {parameter.reliability != null && (
                    <p className={`detail-confidence ${confidenceTone(parameter.reliability)}`}>
                      <strong>Confidence {parameter.reliability}%</strong>
                      <span>
                        {parameter.agreement} of {parameter.checks} AI checks agreed
                        {tested?.parameters?.[parameter.key]
                          ? ` · tested accuracy ${Math.round(tested.parameters[parameter.key].accuracy * 100)}%`
                          : ''}
                      </span>
                    </p>
                  )}
                  {parameter.source === 'Image processing' && (
                    <p className="detail-confidence high">
                      <strong>Measured directly</strong>
                      <span>Calculated from the photo's brightness and evenness, not guessed by AI.</span>
                    </p>
                  )}
                  <p className="detail-intro">
                    {parameter.severity === 'Good' ? (
                      <>
                        Your result is <strong>{displayLevel(parameter.level)}</strong>,
                        the healthiest level: no visible problems were found.
                        For reference, here's what the other levels mean:
                      </>
                    ) : (
                      <>
                        Your result is <strong>{parameter.level}</strong>.
                        Here's what each severity level means:
                      </>
                    )}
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
              {report.tips.map(tip => <li key={tip}>{tip}</li>)}
            </ul>
            {report.seeDermatologist && (
              <p className="report-warning">
                Some results are more noticeable. Consider asking a dermatologist
                for a professional opinion.
              </p>
            )}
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