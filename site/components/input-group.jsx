import { Input } from 'tobiglass/react/input'
import { InputGroup, InputGroupAddon } from 'tobiglass/react/input-group'

export default function Demo() {
  return (
    <div className="stack" style={{ width: 'min(360px, 80vw)' }}>
      <InputGroup>
        <InputGroupAddon id="demo-url-prefix">https://</InputGroupAddon>
        <Input name="website" aria-label="Website" aria-describedby="demo-url-prefix" placeholder="example.com" />
      </InputGroup>
      <InputGroup>
        <InputGroupAddon>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="m3 7 9 6 9-6" />
          </svg>
        </InputGroupAddon>
        <Input name="email" aria-label="Email name" aria-describedby="demo-email-domain" placeholder="you" />
        <InputGroupAddon id="demo-email-domain">@tobiglass.dev</InputGroupAddon>
      </InputGroup>
    </div>
  )
}
