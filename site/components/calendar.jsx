import { Calendar } from 'tobiglass/react/calendar'

export default function Demo() {
  return <Calendar mode="range" name="stay" months={2} defaultValue={['2026-12-21', '2026-12-27']} unavailable={[{ from: '2026-12-08', to: '2026-12-10' }]} glass />
}
