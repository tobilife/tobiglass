import { Separator } from 'tobiglass/react/separator'

export default function Demo() {
  return (
    <div className="stack" style={{ width: 'min(360px, 100%)', justifyItems: 'stretch' }}>
      <button type="button" className="btn">Continue with a passkey</button>
      <Separator>or</Separator>
      <button type="button" className="btn">Continue with email</button>
      <Separator />
      <div className="row" style={{ height: 24 }}>
        <span>Edit</span>
        <Separator orientation="vertical" decorative />
        <span>Share</span>
      </div>
    </div>
  )
}
