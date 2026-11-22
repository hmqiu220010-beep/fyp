// The DERMÉA flower: six petals around a centre (same mark as the app icon).
// Uses the current text colour, so it can be green on light pages or cream on green.
export default function Logo({ size = 48, className = '', centre = '#E2B48F' }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="-180 -180 360 360"
      fill="none"
      aria-hidden="true"
    >
      <g stroke="currentColor" strokeWidth="18" fill="currentColor" fillOpacity="0.08">
        {[0, 60, 120, 180, 240, 300].map(angle => (
          <ellipse key={angle} cx="0" cy="-96" rx="40" ry="66" transform={`rotate(${angle})`} />
        ))}
      </g>
      <circle r="26" fill={centre} />
    </svg>
  )
}
