// All reads and writes to Supabase (accounts, scans, photos, notes).
// Security is enforced in the database (see supabase/schema.sql), not here.
import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isConfigured = Boolean(url && anonKey)
export const supabase = isConfigured ? createClient(url, anonKey) : null

const PHOTO_BUCKET = 'scan-photos'
const PHOTO_LINK_SECONDS = 60 * 60 // signed photo links last an hour

function check({ data, error }) {
  if (error) throw new Error(friendlyError(error))
  return data
}

function friendlyError(error) {
  const message = error.message || String(error)
  if (/invalid login credentials/i.test(message)) return 'Wrong email or password.'
  if (/email not confirmed/i.test(message)) return 'Please confirm your email first (check your inbox).'
  if (/already registered/i.test(message)) return 'An account with this email already exists. Try logging in.'
  if (/password should be at least/i.test(message)) return 'Password must be at least 6 characters.'
  if (/rate limit/i.test(message)) return 'Too many attempts. Please wait a minute and try again.'
  if (/failed to fetch|network/i.test(message)) return 'Could not reach the server. Check your internet connection.'
  return message
}

// ---------------------------------------------------------------- accounts

export async function signUp({ email, password, fullName, dateOfBirth, role }) {
  const data = check(await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName, date_of_birth: dateOfBirth || '', role } }
  }))
  // No session means Supabase wants the email confirmed first.
  return { needsConfirmation: !data.session }
}

export async function signIn(email, password) {
  check(await supabase.auth.signInWithPassword({ email, password }))
}

export async function signOut() {
  await supabase.auth.signOut()
}

export async function getProfile(userId) {
  return check(await supabase.from('profiles').select('*').eq('id', userId).single())
}

export async function updateProfile(userId, changes) {
  const allowed = {}
  for (const key of ['full_name', 'date_of_birth', 'specialty', 'clinic']) {
    if (key in changes) allowed[key] = changes[key] || null
  }
  if ('full_name' in allowed) allowed.full_name = allowed.full_name || ''
  check(await supabase.from('profiles').update(allowed).eq('id', userId))
  return getProfile(userId)
}

// ---------------------------------------------------------------- scans

// Turns a database row into the scan shape the screens use.
async function toScan(row, photoUrls) {
  return {
    id: row.id,
    date: row.created_at,
    score: Number(row.score),
    parameters: row.levels,
    result: { ...row.result, face_image: row.photo_path ? photoUrls[row.photo_path] : undefined }
  }
}

async function signedPhotoUrls(paths) {
  const wanted = [...new Set(paths.filter(Boolean))]
  if (!wanted.length) return {}
  const data = check(await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(wanted, PHOTO_LINK_SECONDS))
  return Object.fromEntries(data.filter(item => item.signedUrl).map(item => [item.path, item.signedUrl]))
}

async function rowsToScans(rows) {
  const urls = await signedPhotoUrls(rows.map(r => r.photo_path))
  return Promise.all(rows.map(row => toScan(row, urls)))
}

export async function listScans(patientId) {
  const rows = check(await supabase
    .from('scans')
    .select('*')
    .eq('patient_id', patientId)
    .order('created_at', { ascending: false }))
  return rowsToScans(rows)
}

function dataUrlToBlob(dataUrl) {
  const [header, base64] = dataUrl.split(',')
  const type = header.match(/data:(.*?);/)?.[1] || 'image/jpeg'
  const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0))
  return new Blob([bytes], { type })
}

// Saves a new analysis: the face photo goes to storage, the results to the database.
export async function saveScan(patientId, result) {
  const id = crypto.randomUUID ? crypto.randomUUID() : undefined
  let photoPath = null
  if (result.face_image?.startsWith('data:')) {
    photoPath = `${patientId}/${id || Date.now()}.jpg`
    check(await supabase.storage.from(PHOTO_BUCKET).upload(photoPath, dataUrlToBlob(result.face_image), {
      contentType: 'image/jpeg', upsert: false
    }))
  }

  // Images are not kept inside the results (the photo is in storage).
  const { face_image: _face, processed_image: _processed, ...stored } = result
  const row = check(await supabase.from('scans').insert({
    ...(id ? { id } : {}),
    patient_id: patientId,
    score: result.score,
    levels: Object.fromEntries(Object.entries(result.parameters).map(([key, p]) => [key, p.level])),
    result: stored,
    photo_path: photoPath
  }).select().single())

  // Show the photo straight away from the analysis (no need to download it again).
  return { ...(await toScan(row, {})), result: { ...row.result, face_image: result.face_image } }
}

// ---------------------------------------------------------------- doctor

// All patients with their scans (newest first) and notes.
export async function listPatients() {
  const [patients, scans, notes] = await Promise.all([
    supabase.from('profiles').select('*').eq('role', 'patient').order('full_name'),
    supabase.from('scans').select('*').order('created_at', { ascending: false }),
    supabase.from('notes').select('*').order('created_at', { ascending: false })
  ].map(async query => check(await query)))

  const allScans = await rowsToScans(scans)
  const scansByPatient = {}
  scans.forEach((row, index) => {
    (scansByPatient[row.patient_id] ||= []).push(allScans[index])
  })

  return patients.map(p => ({
    id: p.id,
    name: p.full_name || p.email || 'Patient',
    email: p.email,
    dateOfBirth: p.date_of_birth,
    status: p.status,
    scans: scansByPatient[p.id] || [],
    notes: notes
      .filter(n => n.patient_id === p.id)
      .map(n => ({ id: n.id, date: n.created_at, text: n.text }))
  }))
}

export async function setPatientStatus(patientId, status) {
  check(await supabase.rpc('set_patient_status', { patient: patientId, new_status: status }))
}

export async function addNote(doctorId, patientId, text) {
  const row = check(await supabase
    .from('notes')
    .insert({ doctor_id: doctorId, patient_id: patientId, text })
    .select()
    .single())
  return { id: row.id, date: row.created_at, text: row.text }
}

export async function deleteNote(noteId) {
  check(await supabase.from('notes').delete().eq('id', noteId))
}
