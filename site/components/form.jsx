import { Form, FormControl, FormField } from 'tobiglass/react/form'

export default function Demo() {
  return (
    <Form style={{ width: 'min(360px, 84vw)' }} onSubmit={(e) => e.preventDefault()}>
      <FormField name="name" label="Name">
        <FormControl required autoComplete="name" />
      </FormField>
      <FormField name="email" label="Email" description="Press Create without filling it in to see the messages." messages={{ valueMissing: 'Enter your email.', typeMismatch: 'Enter an email address, like ada@example.com.' }}>
        <FormControl type="email" required autoComplete="email" />
      </FormField>
      <button type="submit">Create account</button>
    </Form>
  )
}
