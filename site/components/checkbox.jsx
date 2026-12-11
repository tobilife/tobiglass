import { Checkbox } from 'tobiglass/react/checkbox'

export default function Demo() {
  return (
    <div className="stack">
      <label className="row">
        <Checkbox name="all" defaultChecked="indeterminate" /> Select all
      </label>
      <label className="row">
        <Checkbox name="terms" defaultChecked /> Email me receipts
      </label>
    </div>
  )
}
