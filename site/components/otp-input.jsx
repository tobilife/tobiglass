import { OTPInput } from 'tobiglass/react/otp-input'

export default function Demo() {
  return <OTPInput aria-label="Verification code" name="code" groups={[3, 3]} />
}
