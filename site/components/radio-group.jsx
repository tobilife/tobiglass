import { Radio, RadioGroup } from 'tobiglass/react/radio-group'

export default function Demo() {
  return (
    <RadioGroup aria-label="Shipping" name="shipping" defaultValue="standard">
      <Radio value="standard">Standard, 3 to 5 days</Radio>
      <Radio value="express">Express, next day</Radio>
      <Radio value="pickup">Pick up in store</Radio>
    </RadioGroup>
  )
}
