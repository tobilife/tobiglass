import { useState } from 'react'

import { Calendar } from '../../src/react/calendar.tsx'

// 오늘을 정해 둔다: 시험이 돌리는 날에 따라 달이 바뀌지 않게
const TODAY = '2026-10-12'

export function App() {
  const [picked, setPicked] = useState('')
  const [range, setRange] = useState('')
  const [sent, setSent] = useState('')
  return (
    <>
      <div id="single">
        <Calendar locale="en-US" today={TODAY} min="2026-09-01" defaultValue="2026-10-16" onValueChange={(value) => setPicked(String(value))} />
      </div>
      <output id="picked">{picked}</output>
      <form
        id="form"
        onSubmit={(event) => {
          event.preventDefault()
          setSent(JSON.stringify(new FormData(event.currentTarget).getAll('stay')))
        }}
      >
        <div id="range">
          <Calendar mode="range" name="stay" months={2} locale="en-US" today={TODAY} defaultMonth="2026-10" onValueChange={(value) => setRange(JSON.stringify(value))} />
        </div>
        <button type="submit">Book</button>
      </form>
      <output id="range-value">{range}</output>
      <output id="sent">{sent}</output>
      <div id="gb">
        <Calendar locale="en-GB" today={TODAY} defaultMonth="2026-10" glass />
      </div>
    </>
  )
}
