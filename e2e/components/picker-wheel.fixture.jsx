import { useState } from 'react'

import { PickerWheel } from '../../src/react/picker-wheel.tsx'

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'))
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'))

export function App() {
  const [hour, setHour] = useState('')
  const [sent, setSent] = useState('')
  return (
    <>
      <form
        id="form"
        onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          setSent(JSON.stringify([data.get('hour'), data.get('minute'), data.get('size')]))
        }}
        style={{ display: 'flex', gap: 12 }}
      >
        <PickerWheel id="hour" aria-label="Hour" name="hour" options={HOURS} defaultValue="09" onValueChange={(value) => setHour(String(value))} />
        <PickerWheel id="minute" aria-label="Minute" name="minute" options={MINUTES} defaultValue="30" />
        <PickerWheel
          id="size"
          aria-label="Size"
          name="size"
          options={[{ value: 's', label: 'Small' }, { value: 'm', label: 'Medium', disabled: true }, { value: 'l', label: 'Large' }, { value: 'xl', label: 'Extra large' }]}
          defaultValue="s"
        />
        <button type="submit">Save</button>
        <button type="reset">Reset</button>
      </form>
      <output id="hour-value">{hour}</output>
      <output id="sent">{sent}</output>
    </>
  )
}
