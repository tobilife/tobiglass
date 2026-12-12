import { useState } from 'react'

import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetTitle, SheetTrigger } from '../../src/react/sheet.tsx'

export function App() {
  // 닫힐 때마다 이유를 쌓는다 (같은 이유가 두 번 와도 보인다)
  const [log, setLog] = useState([])
  return (
    <>
      <Sheet
        onOpenChange={(open, details) => {
          if (!open) setLog((list) => [...list, details.reason])
        }}
      >
        <SheetTrigger className="t-end">Inspector</SheetTrigger>
        <SheetContent className="c-end">
          <SheetTitle>Layer</SheetTitle>
          <SheetDescription>Details about the selected layer.</SheetDescription>
          <label>
            Name <input className="f-name" defaultValue="Layer 1" />
          </label>
          <SheetFooter>
            <SheetClose className="x-done">Done</SheetClose>
          </SheetFooter>
        </SheetContent>
      </Sheet>
      <Sheet side="start">
        <SheetTrigger className="t-start">Library</SheetTrigger>
        <SheetContent className="c-start" closeLabel="Close library">
          <SheetTitle>Library</SheetTitle>
          <SheetDescription>Your saved symbols.</SheetDescription>
        </SheetContent>
      </Sheet>
      <output id="closed">{log.join(' ')}</output>
      <div style={{ height: 2000 }} />
    </>
  )
}
