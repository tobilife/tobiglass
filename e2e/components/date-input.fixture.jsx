import { useState } from 'react'

import { DateInput } from '../../src/react/date-input.tsx'

export function App() {
  const [value, setValue] = useState('')
  const [sent, setSent] = useState('')
  return (
    <>
      <form
        id="form"
        onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          setSent(JSON.stringify([data.get('due'), data.get('closed')]))
        }}
      >
        <div id="due">
          <DateInput aria-label="Due date" name="due" locale="en-US" defaultValue="2026-10-16" />
        </div>
        <div id="off">
          <DateInput aria-label="Closed on" name="closed" locale="en-US" defaultValue="2026-01-05" disabled />
        </div>
        <button type="submit">Save</button>
      </form>
      <output id="sent">{sent}</output>
      <div id="empty">
        <DateInput aria-label="Birthday" locale="en-US" onValueChange={(next) => setValue(String(next))} />
      </div>
      <output id="value">{value}</output>
      <div id="gb">
        <DateInput aria-label="Arrival" locale="en-GB" defaultValue="2026-10-16" />
      </div>
    </>
  )
}
