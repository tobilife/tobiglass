import { Disclosure, DisclosurePanel, DisclosureTrigger } from 'tobiglass/react/disclosure'

export default function Demo() {
  return (
    <Disclosure style={{ width: 'min(420px, 100%)' }}>
      <DisclosureTrigger>Shipping details</DisclosureTrigger>
      <DisclosurePanel>Orders placed before 2 PM leave the warehouse the same day and arrive in two to four days.</DisclosurePanel>
    </Disclosure>
  )
}
