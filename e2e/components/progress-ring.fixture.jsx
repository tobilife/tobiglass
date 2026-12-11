import { ProgressRing } from '../../src/react/progress-ring.tsx'

export function App() {
  return (
    <>
      <div id="wrap" style={{ display: 'flex', gap: 16, alignItems: 'start' }}>
        <ProgressRing id="upload" value={40} aria-label="Uploading" showValue size={64} />
        <ProgressRing id="export" value={75} label="Exporting" />
        <ProgressRing id="done" value={100} aria-label="Done" />
        <ProgressRing id="busy" value={null} aria-label="Preparing" />
      </div>
      <button type="button" id="after">
        After
      </button>
    </>
  )
}
