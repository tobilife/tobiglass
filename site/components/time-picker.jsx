import { TimePicker } from 'tobiglass/react/time-picker'

export default function Demo() {
  return <TimePicker aria-label="Pickup time" name="pickup" defaultValue="12:30" min="09:00" max="21:00" step={15} />
}
