import './bottom-nav.css'
import Logo from './Logo.jsx'

// One tab bar for the whole app, so every screen looks and behaves the same.
const ICONS = {
  home: <><path d="M4 10.5 12 4l8 6.5" /><path d="M6 9v10h12V9" /><path d="M10 19v-5h4v5" /></>,
  scan: <><path d="M4 8h4l2-3h4l2 3h4v11H4z" /><circle cx="12" cy="13" r="3.2" /></>,
  history: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></>,
  profile: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  patients: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6" /></>,
  dashboard: <><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="4" rx="1.5" /><rect x="13" y="10" width="7" height="10" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /></>
}

export const PATIENT_TABS = [
  ['Home', 'home'],
  ['Scan', 'scan'],
  ['History', 'history'],
  ['Profile', 'profile']
]

export const DOCTOR_TABS = [
  ['Dashboard', 'dashboard'],
  ['Patients', 'patients'],
  ['Profile', 'profile']
]

// On phones this is a tab bar at the bottom; on laptops/PCs it becomes a sidebar.
export default function BottomNav({ tabs = PATIENT_TABS, active, onSelect, subtitle }) {
  return (
    <nav className="app-nav" aria-label="Main">
      <div className="app-nav-brand" aria-hidden="true">
        <Logo size={40} className="app-nav-logo" />
        <div>
          <strong>DERMÉA</strong>
          <span>{subtitle || (tabs === DOCTOR_TABS ? 'Doctor portal' : 'Skin health')}</span>
        </div>
      </div>
      {tabs.map(([label, icon]) => (
        <button
          key={label}
          type="button"
          className={active === label ? 'active' : ''}
          aria-current={active === label ? 'page' : undefined}
          onClick={() => onSelect(label)}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {ICONS[icon]}
          </svg>
          <span>{label}</span>
        </button>
      ))}
    </nav>
  )
}
