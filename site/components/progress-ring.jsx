import { ProgressRing } from 'tobiglass/react/progress-ring'

export default function Demo() {
  return (
    <div className="row" style={{ gap: 32, alignItems: 'start' }}>
      <ProgressRing value={64} showValue size={64} aria-label="Uploading" />
      <ProgressRing value={100} label="Synced" />
      <ProgressRing value={null} label="Preparing" />
    </div>
  )
}
