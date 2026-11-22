// Skincare reminders: settings are saved on this device; reminders fire while
// DERMÉA is open (in a tab or as an installed app). Reminders when the app is
// fully closed need push messages from a server (added with hosting).
import { useCallback, useEffect, useRef, useState } from 'react'

const SETTINGS_KEY = 'dermea-reminders'
const FIRED_KEY = 'dermea-reminders-fired'
const LATE_WINDOW_MINUTES = 60 // a reminder missed by more than this is skipped

export const REMINDERS = [
  { id: 'morning', title: 'Morning routine', text: 'Cleanse, moisturise and apply sunscreen.', icon: '☀', time: '08:00', enabled: true },
  { id: 'sunscreen', title: 'Sunscreen top-up', text: 'Reapply sunscreen if you are outdoors.', icon: '◐', time: '13:00', enabled: false },
  { id: 'evening', title: 'Evening routine', text: 'Remove sunscreen and make-up, cleanse and moisturise.', icon: '☾', time: '21:00', enabled: true },
  { id: 'scan', title: 'Weekly skin scan', text: 'Take a new photo to track your progress.', icon: '◎', time: '10:00', day: 0, enabled: true }
]

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function read(key, fallback) {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch {
    return fallback
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // storage blocked (private mode): settings just won't be remembered
  }
}

export function loadReminderSettings() {
  const saved = read(SETTINGS_KEY, {})
  return REMINDERS.map(reminder => ({ ...reminder, ...saved[reminder.id] }))
}

export function saveReminderSettings(settings) {
  write(SETTINGS_KEY, Object.fromEntries(settings.map(r => [r.id, { enabled: r.enabled, time: r.time, day: r.day }])))
  window.dispatchEvent(new Event('dermea-reminders-changed'))
}

// The date this reminder is due on or after `from` (today's or the next one).
function nextDue(reminder, from = new Date()) {
  const [hours, minutes] = reminder.time.split(':').map(Number)
  for (let offset = 0; offset < 8; offset++) {
    const due = new Date(from)
    due.setDate(due.getDate() + offset)
    due.setHours(hours, minutes, 0, 0)
    if (reminder.day !== undefined && due.getDay() !== reminder.day) continue
    if (due >= from) return due
  }
  return null
}

export function nextReminder(settings) {
  return settings
    .filter(r => r.enabled)
    .map(r => ({ ...r, due: nextDue(r) }))
    .filter(r => r.due)
    .sort((a, b) => a.due - b.due)[0] || null
}

export function formatTime(time) {
  const [hours, minutes] = time.split(':').map(Number)
  const date = new Date()
  date.setHours(hours, minutes)
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

export function describeDue(due) {
  const today = new Date()
  const tomorrow = new Date(today)
  tomorrow.setDate(today.getDate() + 1)
  const time = due.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  if (due.toDateString() === today.toDateString()) return `today at ${time}`
  if (due.toDateString() === tomorrow.toDateString()) return `tomorrow at ${time}`
  return `${WEEKDAYS[due.getDay()]} at ${time}`
}

export function notificationStatus() {
  if (typeof Notification === 'undefined') return 'unsupported'
  return Notification.permission // 'granted' | 'denied' | 'default'
}

export async function askNotificationPermission() {
  if (typeof Notification === 'undefined') return 'unsupported'
  try {
    return await Notification.requestPermission()
  } catch {
    return Notification.permission
  }
}

// Shows a system notification if allowed (via the service worker when installed).
export async function showSystemNotification(title, body) {
  if (notificationStatus() !== 'granted') return false
  try {
    const registration = await navigator.serviceWorker?.getRegistration()
    if (registration) {
      await registration.showNotification(title, { body, icon: '/icon-192.png', badge: '/icon-192.png', tag: title })
    } else {
      new Notification(title, { body, icon: '/icon-192.png' })
    }
    return true
  } catch {
    return false
  }
}

// Checks every 30 seconds and returns the reminder to show in the app (or null).
export function useReminders(active) {
  const [current, setCurrent] = useState(null)
  const timer = useRef(null)

  useEffect(() => {
    if (!active) return undefined

    const check = () => {
      const now = new Date()
      const fired = read(FIRED_KEY, {})
      for (const reminder of loadReminderSettings()) {
        if (!reminder.enabled) continue
        const [hours, minutes] = reminder.time.split(':').map(Number)
        const due = new Date(now)
        due.setHours(hours, minutes, 0, 0)
        if (reminder.day !== undefined && due.getDay() !== reminder.day) continue
        const lateBy = (now - due) / 60000
        const key = due.toDateString()
        if (lateBy < 0 || lateBy > LATE_WINDOW_MINUTES || fired[reminder.id] === key) continue

        write(FIRED_KEY, { ...fired, [reminder.id]: key })
        showSystemNotification(`DERMÉA · ${reminder.title}`, reminder.text)
        setCurrent(reminder)
        break
      }
    }

    // "Send a test reminder" on the reminders page shows one straight away.
    const showTest = event => setCurrent(event.detail)

    check()
    timer.current = setInterval(check, 30000)
    window.addEventListener('dermea-show-reminder', showTest)
    return () => {
      clearInterval(timer.current)
      window.removeEventListener('dermea-show-reminder', showTest)
    }
  }, [active])

  const dismiss = useCallback(() => setCurrent(null), [])
  return [current, dismiss]
}
