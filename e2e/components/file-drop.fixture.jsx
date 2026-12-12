import { useState } from 'react'

import { FileDrop } from '../../src/react/file-drop.tsx'

export function App() {
  const [count, setCount] = useState(0)
  const [sent, setSent] = useState('')
  return (
    <>
      <form
        id="f"
        style={{ width: 360 }}
        onSubmit={(e) => {
          e.preventDefault()
          setSent(
            new FormData(e.currentTarget)
              .getAll('files')
              .filter((f) => f instanceof File && f.name)
              .map((f) => f.name)
              .join(','),
          )
        }}
      >
        <FileDrop name="files" multiple accept="image/*,.pdf" maxSize={2000} hint="Images or PDFs, up to 2 kB" onValueChange={(files, d) => {
            ;(window.__changes ??= []).push([d.added.length, d.removed.length, d.rejected.length].join('/'))
            setCount(files.length)
          }} />
        <button type="submit">Upload</button>
      </form>
      <output id="count">{count}</output>
      <output id="sent">{sent}</output>
    </>
  )
}
