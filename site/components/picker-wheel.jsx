import { PickerWheel } from 'tobiglass/react/picker-wheel'

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1))
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'))

export default function Demo() {
  return (
    <div role="group" aria-label="Alarm" style={{ display: 'flex', gap: 8 }}>
      <PickerWheel aria-label="Hour" name="hour" options={HOURS} defaultValue="7" />
      <PickerWheel aria-label="Minute" name="minute" options={MINUTES} defaultValue="30" />
      <PickerWheel aria-label="AM or PM" name="period" options={['AM', 'PM']} defaultValue="AM" />
    </div>
  )
}
