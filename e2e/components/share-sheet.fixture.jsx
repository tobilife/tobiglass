import { useState } from 'react'

import { ShareSheet, ShareSheetTrigger } from '../../src/react/share-sheet.tsx'

const icon = (d) => (
  <svg viewBox="0 0 24 24">
    <path d={d} />
  </svg>
)

export function App() {
  const [picked, setPicked] = useState('')
  const [copied, setCopied] = useState('')
  return (
    <>
      <ShareSheet
        url="https://example.com/post/42"
        title="Glass in the browser"
        onCopy={setCopied}
        targets={[
          { label: 'Email', icon: icon('M3 6h18v12H3zM3 7l9 6 9-6'), href: ({ url, title }) => `mailto:?subject=${encodeURIComponent(title ?? '')}&body=${encodeURIComponent(url)}` },
          { label: 'Messages', icon: icon('M4 5h16v11H8l-4 4z'), onSelect: ({ url }) => setPicked(url) },
        ]}
      >
        <ShareSheetTrigger id="share">Share</ShareSheetTrigger>
      </ShareSheet>
      <ShareSheet url="https://example.com/only-sheet" native={false}>
        <ShareSheetTrigger id="sheet-only">Share without the system sheet</ShareSheetTrigger>
      </ShareSheet>
      <output id="picked">{picked}</output>
      <output id="copied">{copied}</output>
    </>
  )
}
