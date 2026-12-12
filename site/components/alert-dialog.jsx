import { AlertDialog, AlertDialogAction, AlertDialogActions, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger } from 'tobiglass/react/alert-dialog'
import { Button } from 'tobiglass/react/button'

export default function Demo() {
  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button className="btn" />}>Delete photo</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>Delete this photo?</AlertDialogTitle>
        <AlertDialogDescription>It will be removed from all your devices.</AlertDialogDescription>
        <AlertDialogActions>
          <AlertDialogAction tone="cancel">Cancel</AlertDialogAction>
          <AlertDialogAction tone="destructive">Delete</AlertDialogAction>
        </AlertDialogActions>
      </AlertDialogContent>
    </AlertDialog>
  )
}
