import { useState } from 'react'

import { Input } from '../../src/react/input.tsx'
import { InputGroup, InputGroupAddon } from '../../src/react/input-group.tsx'

export function App() {
  const [copied, setCopied] = useState(0)
  const [sent, setSent] = useState('')
  return (
    <form
      id="f"
      style={{ width: 400 }}
      onSubmit={(e) => {
        e.preventDefault()
        setSent(String(new FormData(e.currentTarget).get('site')))
      }}
    >
      <InputGroup id="g">
        <InputGroupAddon id="pre">https://</InputGroupAddon>
        <Input id="site" name="site" aria-label="Website" aria-describedby="pre post" />
        <InputGroupAddon id="post">.com</InputGroupAddon>
        <InputGroupAddon>
          <button type="button" id="copy" onClick={() => setCopied((c) => c + 1)}>
            Copy
          </button>
        </InputGroupAddon>
      </InputGroup>
      <output id="sent">{sent}</output>
      <output id="copied">{copied}</output>
    </form>
  )
}
