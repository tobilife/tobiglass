import { Field, FieldLabel } from 'tobiglass/react/field'
import { Textarea } from 'tobiglass/react/textarea'

export default function Demo() {
  return (
    <Field name="note" style={{ width: 340 }}>
      <FieldLabel>Note to the courier</FieldLabel>
      <Textarea autoResize placeholder="Leave it with the neighbour" />
    </Field>
  )
}
