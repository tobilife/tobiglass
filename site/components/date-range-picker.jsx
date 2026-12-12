import { DateRangePicker } from 'tobiglass/react/date-range-picker'

export default function Demo() {
  return (
    <div style={{ display: 'grid', gap: 16, justifyItems: 'start' }}>
      <DateRangePicker startName="check_in" endName="check_out" startLabel="Check-in" endLabel="Check-out" defaultValue={['2026-12-21', '2026-12-27']} presets={[{ label: 'Christmas week', value: ['2026-12-21', '2026-12-27'] }, { label: 'New Year', value: ['2026-12-30', '2027-01-02'] }]} />
      <DateRangePicker variant="button" name="trip" />
    </div>
  )
}
