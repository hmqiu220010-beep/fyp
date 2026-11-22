// Small helpers shared by several screens.

export function initialsOf(name) {
  return (name || '?').split(/\s+/).filter(Boolean).map(part => part[0]).join('').slice(0, 2).toUpperCase()
}

// "Today", "Yesterday", "3 days ago", "2 weeks ago", ... (by calendar day)
export function timeAgo(dateString) {
  const startOfDay = date => new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const days = Math.round((startOfDay(new Date()) - startOfDay(new Date(dateString))) / 86400000)
  if (days <= 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 7) return `${days} days ago`
  if (days < 30) return `${Math.floor(days / 7)} week${days < 14 ? '' : 's'} ago`
  const months = Math.floor(days / 30)
  return `${months} month${months === 1 ? '' : 's'} ago`
}

export function ageFrom(dateOfBirth) {
  if (!dateOfBirth) return null
  const birth = new Date(dateOfBirth)
  const today = new Date()
  const age = today.getFullYear() - birth.getFullYear()
  const beforeBirthday =
    today.getMonth() < birth.getMonth() ||
    (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())
  return beforeBirthday ? age - 1 : age
}
