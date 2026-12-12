import { DateInput } from 'tobiglass/react/date-input'

export default function Demo() {
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <DateInput aria-label="Due date" name="due" defaultValue="2026-12-24" />
      <DateInput aria-label="Meeting" name="meeting" granularity="minute" defaultValue="2026-12-24T09:30" />
    </div>
  )
}
