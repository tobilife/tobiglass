import { useState } from 'react'

import { TimePicker } from '../../src/react/time-picker.tsx'

export function App() {
  const [sent, setSent] = useState('')
  const [picked, setPicked] = useState('')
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
          <TimePicker aria-label="Start" name="start" defaultValue="09:30" min="08:00" max="18:00" onValueChange={setPicked} />
        </div>
        <div id="end">
          <TimePicker aria-label="End" name="end" step={15} />
        </div>
        <div id="gb">
          <TimePicker aria-label="Departure" name="gb" locale="en-GB" step={60} defaultValue="14:00" />
        </div>
        <div id="off">
          <TimePicker aria-label="Closed" name="off" defaultValue="12:00" disabled />
        </div>
        <button type="submit">Save</button>
        <button type="reset">Reset</button>
      </form>
      <output id="sent">{sent}</output>
      <output id="picked">{picked}</output>
    </>
  )
}
