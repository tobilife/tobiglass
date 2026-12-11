import { Button } from 'tobiglass/react/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from 'tobiglass/react/dialog'

export default function Demo() {
  return (
    <Dialog>
      <DialogTrigger render={<Button className="btn" />}>Delete project</DialogTrigger>
      <DialogContent>
        <DialogTitle>Delete this project?</DialogTitle>
        <DialogDescription>Its pages and files go too. This can’t be undone.</DialogDescription>
        <DialogFooter>
          <DialogClose render={<Button className="btn" />}>Cancel</DialogClose>
          <DialogClose render={<Button className="btn primary" />}>Delete</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
