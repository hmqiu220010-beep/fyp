// Talks to the Python analysis server (PWA/server.py).
import { supabase } from './db.js'

// Locally the app forwards /api to server.py. Online the server has its own
// address, set as VITE_API_URL (e.g. https://dermea-api.onrender.com).
export const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

export async function analyseSkin(file, age) {
  const query = age ? `?age=${encodeURIComponent(age)}` : ''
  const headers = { 'Content-Type': file.type || 'image/jpeg' }
  // The server only analyses photos for signed-in users.
  const { data: auth } = supabase ? await supabase.auth.getSession() : { data: {} }
  if (auth?.session) headers.Authorization = `Bearer ${auth.session.access_token}`
  let response
  try {
    response = await fetch(`${API_URL}/api/analyze${query}`, { method: 'POST', headers, body: file })
  } catch {
    throw new Error(navigator.onLine
      ? 'Could not reach the analysis server. Is it running?'
      : 'You are offline. Connect to the internet and try again.')
  }

  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error || 'Analysis failed.')
  return data
}

// Display helpers shared by the report, history and doctor pages.

const LEVEL_RANK = {
  None: 0, Smooth: 0, Radiant: 0,
  Mild: 1, Fine: 1, Low: 1, Balanced: 1,
  Moderate: 2, Medium: 2, Dull: 2,
  Severe: 3, Deep: 3, High: 3, Rough: 3
}

// What users see instead of the internal "None" level.
export function displayLevel(level) {
  return level === 'None' ? 'Clear' : level
}

// Her design uses Good / Mild / Moderate / Severe for colours.
export function severityOf(level) {
  return ['Good', 'Mild', 'Moderate', 'Severe'][LEVEL_RANK[level] ?? 0]
}

export function scoreLabel(score) {
  if (score >= 90) return 'Excellent'
  if (score >= 70) return 'Good'
  if (score >= 40) return 'Fair'
  return 'Needs attention'
}

// The one-line status shown on history cards, e.g. "Mild Acne".
export function mainConcern(parameters) {
  const names = { acne: 'Acne', pigmentation: 'Pigmentation', texture: 'Texture', wrinkles: 'Wrinkles', radiance: 'Radiance' }
  let worst = null
  for (const [key, level] of Object.entries(parameters)) {
    const rank = LEVEL_RANK[level] ?? 0
    if (rank > 0 && (!worst || rank > worst.rank)) worst = { key, level, rank }
  }
  if (!worst) return { status: 'Healthy skin', severity: 'Good' }
  return { status: `${worst.level} ${names[worst.key]}`, severity: severityOf(worst.level) }
}
