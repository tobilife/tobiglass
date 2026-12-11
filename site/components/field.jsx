import { Field, FieldDescription, FieldError, FieldLabel } from 'tobiglass/react/field'
import { Input } from 'tobiglass/react/input'

export default function Demo() {
  return (
    <form className="stack" style={{ width: 320 }} onSubmit={(e) => e.preventDefault()}>
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <Input type="email" required placeholder="you@example.com" />
        <FieldDescription>We only send receipts.</FieldDescription>
        <FieldError match="typeMismatch">Enter an email address.</FieldError>
      </Field>
    </form>
  )
}
