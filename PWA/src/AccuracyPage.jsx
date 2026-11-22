import { useEffect, useState } from 'react'
import './accuracy.css'
import { API_URL } from './api.js'

// Shows the real evaluation results from evaluate.py (data/evaluation/results.json).
// Nothing here is made up: if a test has not been run, the page says so.

const NAMES = {
  acne: 'Acne',
  wrinkles: 'Wrinkles',
  pigmentation: 'Pigmentation',
  texture: 'Texture'
}

const percent = value => (value == null ? '--' : `${Math.round(value * 100)}%`)

function Bar({ value, target }) {
  return (
    <div className="acc-bar" role="img" aria-label={`${percent(value)}${target ? `, target ${percent(target)}` : ''}`}>
      <span
        className={target && value < target ? 'below' : ''}
        style={{ width: `${Math.max(0, Math.min(1, value || 0)) * 100}%` }}
      />
      {target && <i className="acc-target" style={{ left: `${target * 100}%` }} />}
    </div>
  )
}

function ConfusionMatrix({ result }) {
  const used = result.classes
    .map((name, i) => ({ name, i }))
    .filter(({ i }) =>
      result.confusion_matrix[i].some(Boolean) || result.confusion_matrix.some(row => row[i]))
  return (
    <div className="acc-matrix-wrap">
      <table className="acc-matrix">
        <thead>
          <tr>
            <th scope="col">True ↓ / AI →</th>
            {used.map(c => <th scope="col" key={c.name}>{c.name}</th>)}
          </tr>
        </thead>
        <tbody>
          {used.map(row => (
            <tr key={row.name}>
              <th scope="row">{row.name}</th>
              {used.map(col => (
                <td key={col.name} className={row.i === col.i ? 'diagonal' : ''}>
                  {result.confusion_matrix[row.i][col.i]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// One accuracy test (e.g. the first version, or the improved version).
// While a test is unfinished, only parameters whose photos are all analysed are
// shown; the others are listed as still being tested.
function AccuracyCard({ eyebrow, title, intro, accuracy, dataset, targets }) {
  const all = Object.entries(accuracy.parameters)
  const perParameter = accuracy.photos_total / Math.max(1, Object.keys(NAMES).length)
  const unfinished = accuracy.photos_tested < accuracy.photos_total
  const tested = unfinished
    ? all.filter(([, r]) => (r.labelled_photos ?? 0) >= perParameter)
    : all
  const pending = Object.keys(NAMES).filter(key => !tested.some(([k]) => k === key))
  const averageAccuracy = tested.length
    ? tested.reduce((sum, [, r]) => sum + r.accuracy, 0) / tested.length
    : null
  const averageF1 = tested.length
    ? tested.reduce((sum, [, r]) => sum + r.f1, 0) / tested.length
    : null
  const passes = averageAccuracy >= targets.accuracy && averageF1 >= targets.f1

  return (
    <section className="acc-card">
      <div className="acc-card-head">
        <div>
          <span className="acc-eyebrow">{eyebrow}</span>
          <h2>{title}</h2>
        </div>
        {unfinished ? (
          <span className="acc-badge progress">In progress</span>
        ) : (
          <span className={`acc-badge ${passes ? 'pass' : 'fail'}`}>
            {passes ? 'Meets target' : 'Below target'}
          </span>
        )}
      </div>

      {intro && <p className="acc-muted acc-method">{intro}</p>}

      {tested.length > 0 && (
        <div className="acc-summary">
          <div>
            <small>{unfinished ? 'Average so far' : 'Average accuracy'}</small>
            <strong>{percent(averageAccuracy)}</strong>
          </div>
          <div>
            <small>{unfinished ? 'Average F1 so far' : 'Average F1 score'}</small>
            <strong>{averageF1.toFixed(2)}</strong>
          </div>
        </div>
      )}

      <div className="acc-rows">
        {tested.map(([key, r]) => (
          <details className="acc-row" key={key}>
            <summary>
              <span className="acc-name">{NAMES[key] || key}</span>
              <Bar value={r.accuracy} target={targets.accuracy} />
              <span className="acc-value">{percent(r.accuracy)}</span>
            </summary>
            <div className="acc-detail">
              <p>
                Precision {percent(r.precision)} · Recall {percent(r.recall)} ·
                F1 {r.f1.toFixed(2)}
              </p>
              <ConfusionMatrix result={r} />
              <p className="acc-muted">
                Numbers on the diagonal (highlighted) are correct answers.
              </p>
            </div>
          </details>
        ))}
        {unfinished && pending.map(key => (
          <div className="acc-row static" key={key}>
            <div className="acc-summary-line">
              <span className="acc-name">{NAMES[key]}</span>
              <span className="acc-pending">Still being tested</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

export default function AccuracyPage({ onBack }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch(`${API_URL}/api/accuracy`)
      .then(response => response.json())
      .then(setData)
      .catch(() => setError('Could not load the accuracy results. Is the server running?'))
  }, [])

  const accuracy = data?.accuracy
  const repeatability = data?.repeatability
  const targets = data?.targets || { accuracy: 0.7, f1: 0.7 }

  return (
    <section className="accuracy-page">
      {onBack && (
        <button className="acc-back" onClick={onBack} aria-label="Back">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M19 12H5M11 18l-6-6 6-6" />
          </svg>
        </button>
      )}

      <header className="acc-hero">
        <span className="acc-eyebrow">TRANSPARENCY</span>
        <h1>How accurate is DERMÉA?</h1>
        <p>
          Real test results for the AI skin analysis. Accuracy is measured by comparing
          the AI's answers with photos whose correct grades are already known.
        </p>
      </header>

      {error && <p className="acc-error">{error}</p>}
      {!data && !error && <p className="acc-muted">Loading results…</p>}

      {data && (
        <>
          {/* ---------------- Accuracy ---------------- */}
          {!accuracy && !data.first_version?.accuracy && (
            <section className="acc-card">
              <div className="acc-empty">
                <strong>Not measured yet</strong>
                <p>
                  The accuracy test needs a set of photos with known correct grades
                  (from the GlowMix dataset). Target from the project: accuracy above{' '}
                  {percent(targets.accuracy)} and F1 score above {targets.f1.toFixed(2)}.
                </p>
              </div>
            </section>
          )}

          {accuracy && (
            <AccuracyCard
              eyebrow="ACCURACY"
              title="Accuracy on labelled test photos"
              accuracy={accuracy}
              targets={targets}
            />
          )}

          {/* ---------------- Repeatability ---------------- */}
          <section className="acc-card">
            <div className="acc-card-head">
              <div>
                <span className="acc-eyebrow">CONSISTENCY</span>
                <h2>Same photo, same answer?</h2>
              </div>
              {repeatability?.photos > 0 && (
                <span className={`acc-badge ${repeatability.fully_identical >= 0.9 ? 'pass' : 'fail'}`}>
                  {percent(repeatability.fully_identical)} fully identical
                </span>
              )}
            </div>

            {!repeatability?.photos ? (
              <div className="acc-empty">
                <strong>Not measured yet</strong>
                <p>This test analyses the same photo several times and checks the answers match.</p>
              </div>
            ) : (
              <>
                <p className="acc-muted">
                  Each of {repeatability.photos} photos was analysed {repeatability.runs_per_photo} times.
                  This shows how often every run gave exactly the same grade.
                </p>
                <div className="acc-rows">
                  {Object.entries(repeatability.parameters).map(([key, value]) => (
                    <div className="acc-row static" key={key}>
                      <div className="acc-summary-line">
                        <span className="acc-name">{NAMES[key] || key}</span>
                        <Bar value={value} />
                        <span className="acc-value">{percent(value)}</span>
                      </div>
                    </div>
                  ))}
                  <div className="acc-row static">
                    <div className="acc-summary-line">
                      <span className="acc-name">Radiance</span>
                      <Bar value={1} />
                      <span className="acc-value">100%</span>
                    </div>
                    <p className="acc-small">
                      Measured by image processing (brightness and evenness), not AI, so the
                      same photo always gives the same result.
                    </p>
                  </div>
                </div>
              </>
            )}
          </section>

          <section className="acc-card acc-about">
            <h2>About these results</h2>
            <ul>
              <li>Last tested: {new Date(data.generated).toLocaleDateString('en-US', {
                month: 'long', day: 'numeric', year: 'numeric'
              })}</li>
              <li>
                DERMÉA gives a cosmetic skin assessment, not a medical diagnosis.
                A dermatologist should check any concern.
              </li>
            </ul>
          </section>
        </>
      )}
    </section>
  )
}
