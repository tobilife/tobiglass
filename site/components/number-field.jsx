import { Field, FieldDescription, FieldLabel } from 'tobiglass/react/field'
import { NumberField } from 'tobiglass/react/number-field'

export default function Demo() {
  return (
    <Field name="guests" style={{ width: 200 }}>
      <FieldLabel>Guests</FieldLabel>
      <NumberField min={1} max={12} defaultValue={2} />
      <FieldDescription>Up to 12 per booking.</FieldDescription>
    </Field>
  )
}
