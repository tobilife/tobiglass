import { useState } from 'react'

import { CoachMark } from '../../src/react/coach-mark.tsx'

const STEPS = [
  { anchor: '#search', title: 'Search everything', text: 'Find files, people and settings.' },
  { anchor: '#new', title: 'Start something new', text: 'Create a file from a template.' },
]

export function App() {
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState(0)
  const [log, setLog] = useState('')
  return (
    <>
      <button
        id="start"
        type="button"
        onClick={() => {
          setStep(0)
          setOpen(true)
        }}
      >
        Take the tour
      </button>
      <div id="bar" style={{ display: 'flex', gap: 200, marginTop: 24 }}>
        <button id="search" type="button">
          Search
        </button>
        <button id="new" type="button">
          New file
        </button>
      </div>
      <CoachMark
        steps={STEPS}
        open={open}
        onOpenChange={(next, details) => {
          setOpen(next)
          setLog(details.reason)
        }}
        step={step}
        onStepChange={setStep}
        onDone={() => setLog('done')}
      />
      <output id="log">{log}</output>
      <output id="step">{step}</output>
    </>
  )
}
