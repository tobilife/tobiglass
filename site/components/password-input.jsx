import { Field, FieldLabel } from 'tobiglass/react/field'
import { PasswordInput } from 'tobiglass/react/password-input'

export default function Demo() {
  return (
    <Field name="password" style={{ width: 320 }}>
      <FieldLabel>Password</FieldLabel>
      <PasswordInput autoComplete="new-password" placeholder="At least 12 characters" />
    </Field>
  )
}
