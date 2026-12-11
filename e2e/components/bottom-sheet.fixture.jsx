import { useState } from 'react'

import { BottomSheet, BottomSheetClose, BottomSheetContent, BottomSheetDescription, BottomSheetTitle, BottomSheetTrigger } from '../../src/react/bottom-sheet.tsx'

export function App() {
  const [detent, setDetent] = useState('')
  const [clicks, setClicks] = useState(0)
  return (
    <>
      <BottomSheet onDetentChange={(next) => setDetent(String(next))}>
        <BottomSheetTrigger className="t-route">Directions</BottomSheetTrigger>
        <BottomSheetContent className="c-route">
          <BottomSheetTitle>Route</BottomSheetTitle>
          <BottomSheetDescription>Drag the handle up, or use the arrow keys on it, to see every step.</BottomSheetDescription>
          <BottomSheetClose className="x-done">Done</BottomSheetClose>
        </BottomSheetContent>
      </BottomSheet>
      <BottomSheet undimmedUntil="medium">
        <BottomSheetTrigger className="t-near">Nearby</BottomSheetTrigger>
        <BottomSheetContent className="c-near">
          <BottomSheetTitle>Nearby</BottomSheetTitle>
          <BottomSheetDescription>Cafés within a short walk.</BottomSheetDescription>
        </BottomSheetContent>
      </BottomSheet>
      <button type="button" id="behind" onClick={() => setClicks((n) => n + 1)}>
        Behind
      </button>
      <output id="detent">{detent}</output>
      <output id="clicks">{clicks}</output>
    </>
  )
}
