import { BottomSheet, BottomSheetClose, BottomSheetContent, BottomSheetDescription, BottomSheetTitle, BottomSheetTrigger } from 'tobiglass/react/bottom-sheet'
import { Button } from 'tobiglass/react/button'

const STEPS = ['Head north on Elm Street', 'Turn right onto 5th Avenue', 'Keep left at the fork', 'Arrive at Riverside Park']

export default function Demo() {
  return (
    <BottomSheet>
      <BottomSheetTrigger render={<Button className="btn" />}>Directions</BottomSheetTrigger>
      <BottomSheetContent>
        <BottomSheetTitle>Riverside Park</BottomSheetTitle>
        <BottomSheetDescription>12 min walk. Drag the handle up, press it, or use the arrow keys on it to see every step.</BottomSheetDescription>
        <ol className="stack">
          {STEPS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <BottomSheetClose render={<Button className="btn primary" />}>Done</BottomSheetClose>
      </BottomSheetContent>
    </BottomSheet>
  )
}
