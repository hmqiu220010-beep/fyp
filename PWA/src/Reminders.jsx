import { useEffect, useState } from 'react'
import './reminders.css'
import {
  WEEKDAYS, askNotificationPermission, describeDue, loadReminderSettings,
  nextReminder, notificationStatus, saveReminderSettings, showSystemNotification
} from './reminders.js'

// Skincare reminders settings page (opened from Profile).
export default function Reminders({ onBack }) {
  const [settings, setSettings] = useState(loadReminderSettings)
  const [permission, setPermission] = useState(notificationStatus)

  const update = (id, changes) => {
    const next = settings.map(r => (r.id === id ? { ...r, ...changes } : r))
    setSettings(next)
    saveReminderSettings(next)
  }

  const allow = async () => setPermission(await askNotificationPermission())

  const test = async () => {
    const reminder = settings.find(r => r.enabled) || settings[0]
    await showSystemNotification(`DERMÉA · ${reminder.title}`, reminder.text)
    window.dispatchEvent(new CustomEvent('dermea-show-reminder', { detail: reminder }))
  }

  const next = nextReminder(settings)

  return (
    <section className="reminders">
      <header className="profile-header">
        <button onClick={onBack} className="profile-back" aria-label="Back">←</button>
        <span>DERMÉA</span>
      </header>

      <div className="reminders-heading">
        <span className="profile-page-label">YOUR ROUTINE</span>
        <h1>Skincare reminders</h1>
        <p>Gentle reminders to keep your routine on track.</p>
      </div>

      <div className="reminder-next">
        <span aria-hidden="true">⏰</span>
        <p>
          {next
            ? <>Next: <strong>{next.title}</strong>, {describeDue(next.due)}</>
            : 'All reminders are off.'}
        </p>
      </div>

      <div className={`reminder-permission ${permission}`}>
        {permission === 'granted' && <p>✓ Notifications are on for this device.</p>}
        {permission === 'default' && (
          <>
            <p>Allow notifications so reminders can pop up on this device.</p>
            <button onClick={allow}>Allow notifications</button>
          </>
        )}
        {permission === 'denied' && (
          <p>
            Notifications are blocked for DERMÉA. You can turn them on in your browser or
            phone settings. Reminders will still show inside the app.
          </p>
        )}
        {permission === 'unsupported' && (
          <p>
            This browser can't show notifications (on iPhone, add DERMÉA to your home
            screen first). Reminders will still show inside the app.
          </p>
        )}
      </div>

      <div className="reminder-list">
        {settings.map(reminder => (
          <article className={`reminder-item ${reminder.enabled ? 'on' : ''}`} key={reminder.id}>
            <span className="reminder-icon" aria-hidden="true">{reminder.icon}</span>
            <div className="reminder-copy">
              <strong>{reminder.title}</strong>
              <small>{reminder.text}</small>
              <div className="reminder-when">
                {reminder.day !== undefined && (
                  <select
                    value={reminder.day}
                    onChange={e => update(reminder.id, { day: Number(e.target.value) })}
                    aria-label={`${reminder.title} day`}
                    disabled={!reminder.enabled}
                  >
                    {WEEKDAYS.map((day, index) => <option key={day} value={index}>{day}</option>)}
                  </select>
                )}
                <input
                  type="time"
                  value={reminder.time}
                  onChange={e => e.target.value && update(reminder.id, { time: e.target.value })}
                  aria-label={`${reminder.title} time`}
                  disabled={!reminder.enabled}
                />
              </div>
            </div>
            <button
              className={`profile-toggle ${reminder.enabled ? 'enabled' : ''}`}
              onClick={() => update(reminder.id, { enabled: !reminder.enabled })}
              role="switch"
              aria-checked={reminder.enabled}
              aria-label={`${reminder.title} reminder`}
            >
              <span />
            </button>
          </article>
        ))}
      </div>

      <button className="reminder-test" onClick={test}>Send a test reminder</button>

      <p className="reminder-note">
        Reminders arrive while DERMÉA is open, in a browser tab or as an installed app.
        They are saved on this device.
      </p>
    </section>
  )
}

// The small message that slides in when a reminder is due.
export function ReminderToast({ reminder, onClose }) {
  // Hides by itself after 10 seconds.
  useEffect(() => {
    if (!reminder) return undefined
    const timer = setTimeout(onClose, 10000)
    return () => clearTimeout(timer)
  }, [reminder, onClose])

  if (!reminder) return null
  return (
    <div className="reminder-toast" role="status">
      <span className="reminder-icon" aria-hidden="true">{reminder.icon}</span>
      <div>
        <strong>{reminder.title}</strong>
        <p>{reminder.text}</p>
      </div>
      <button onClick={onClose} aria-label="Dismiss reminder">✕</button>
    </div>
  )
}
