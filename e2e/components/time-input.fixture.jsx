import { useState } from 'react'

import { TimeInput } from '../../src/react/time-input.tsx'

export function App() {
  const [sent, setSent] = useState('')
  const [live, setLive] = useState('')
  return (
    <>
      <form
        id="form"
        onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          setSent(JSON.stringify([data.get('start'), data.get('end'), data.get('off')]))
        }}
      >
        <div id="start">
          <TimeInput aria-label="Start" name="start" defaultValue="09:30" onValueChange={(value) => setLive(String(value))} />
        </div>
        <div id="end">
          <TimeInput aria-label="End" name="end" />
        </div>
        <div id="gb">
          <TimeInput aria-label="Departure" name="gb" locale="en-GB" defaultValue="18:45" />
        </div>
        <div id="off">
          <TimeInput aria-label="Closed" name="off" defaultValue="12:00" disabled />
        </div>
        <button type="submit">Save</button>
        <button type="reset">Reset</button>
      </form>
      <output id="sent">{sent}</output>
      <output id="live">{live}</output>
    </>
  )
}
