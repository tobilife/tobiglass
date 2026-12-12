import { useState } from 'react'

import { DateRangePicker } from '../../src/react/date-range-picker.tsx'

// 오늘을 정해 둔다: 시험이 돌리는 날에 따라 달이 바뀌지 않게
const TODAY = '2026-10-12'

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
          setSent(JSON.stringify([data.get('from'), data.get('to')]))
        }}
      >
        <div id="stay">
          <DateRangePicker
            startName="from"
            endName="to"
            locale="en-US"
            today={TODAY}
            defaultValue={['2026-10-16', '2026-10-20']}
            presets={[{ label: 'Long weekend', value: ['2026-10-23', '2026-10-26'] }]}
            onValueChange={(next) => setValue(JSON.stringify(next))}
          />
        </div>
        <button type="submit">Book</button>
      </form>
      <output id="value">{value}</output>
      <output id="sent">{sent}</output>
      <div id="trip">
        <DateRangePicker variant="button" name="trip" locale="en-US" today={TODAY} defaultMonth="2026-10" />
      </div>
    </>
  )
}
