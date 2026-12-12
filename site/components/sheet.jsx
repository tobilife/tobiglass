import { Button } from 'tobiglass/react/button'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetTitle, SheetTrigger } from 'tobiglass/react/sheet'

export default function Demo() {
  return (
    <Sheet>
      <SheetTrigger render={<Button className="btn" />}>Show inspector</SheetTrigger>
      <SheetContent>
        <SheetTitle>Inspector</SheetTitle>
        <SheetDescription>Size and colour of the selected layer. Drag the panel back to the edge, press Escape or Close.</SheetDescription>
        <label className="stack">
          Opacity
          <input type="range" defaultValue={80} />
        </label>
        <SheetFooter>
          <SheetClose render={<Button className="btn primary" />}>Done</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
