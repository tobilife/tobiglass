import { TimeInput } from 'tobiglass/react/time-input'

export default function Demo() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
      <TimeInput aria-label="Start time" name="start" defaultValue="09:30" />
      <TimeInput aria-label="Lap time" name="lap" granularity="second" hourCycle={24} defaultValue="00:04:12" />
    </div>
  )
}
