import { CheckboxGroup, CheckboxGroupItem } from 'tobiglass/react/checkbox-group'

export default function Demo() {
  return (
    <CheckboxGroup label="Notifications" description="Choose how we reach you." name="notify" selectAll="All channels" defaultValue={['email']}>
      <CheckboxGroupItem value="email">Email</CheckboxGroupItem>
      <CheckboxGroupItem value="push" description="On every device you are signed in on">
        Push
      </CheckboxGroupItem>
      <CheckboxGroupItem value="sms">Text message</CheckboxGroupItem>
    </CheckboxGroup>
  )
}
