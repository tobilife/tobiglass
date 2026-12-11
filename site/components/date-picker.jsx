import { DatePicker, DatePickerContent, DatePickerHint, DatePickerInput, DatePickerTrigger } from 'tobiglass/react/date-picker'

export default function Demo() {
  return (
    <DatePicker name="due" defaultValue="2026-12-24">
      <DatePickerInput aria-label="Due date" />
      <DatePickerTrigger />
      <DatePickerHint />
      <DatePickerContent />
    </DatePicker>
  )
}
