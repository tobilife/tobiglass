import { useState } from 'react'

import { SearchField } from '../../src/react/search-field.tsx'

export function App() {
  const [value, setValue] = useState('')
  const [sent, setSent] = useState('')
  return (
    <>
      <form
        id="f"
        onSubmit={(e) => {
          e.preventDefault()
          setSent(String(new FormData(e.currentTarget).get('q')))
        }}
      >
        <SearchField id="s" name="q" aria-label="Search docs" placeholder="Search" onValueChange={(v) => setValue(v)} style={{ width: 320 }} />
      </form>
      <output id="value">{value}</output>
      <output id="sent">{sent}</output>
      <div id="pre">
        <SearchField id="p" aria-label="Search people" defaultValue="Ada" style={{ width: 320 }} />
      </div>
    </>
  )
}
