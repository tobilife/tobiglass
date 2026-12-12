import { useState } from 'react'

import { AlertDialog, AlertDialogAction, AlertDialogActions, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger } from '../../src/react/alert-dialog.tsx'

export function App() {
  const [answer, setAnswer] = useState('')
  const [clicks, setClicks] = useState(0)
  // 닫힐 때 무엇으로 닫혔는지: 단추의 value, 없으면 이유(escape-key …)
  const answered = (open, details) => {
    if (!open) setAnswer(details.returnValue || details.reason)
  }
  return (
    <>
      <AlertDialog onOpenChange={answered}>
        <AlertDialogTrigger className="t-delete">Delete draft</AlertDialogTrigger>
        <AlertDialogContent className="c-delete">
          <AlertDialogTitle>Delete this draft?</AlertDialogTitle>
          <AlertDialogDescription>You can’t undo this.</AlertDialogDescription>
          <AlertDialogActions>
            <AlertDialogAction tone="cancel" value="cancel" className="a-cancel">
              Cancel
            </AlertDialogAction>
            <AlertDialogAction tone="destructive" value="delete" className="a-delete">
              Delete
            </AlertDialogAction>
          </AlertDialogActions>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog onOpenChange={answered}>
        <AlertDialogTrigger className="t-save">Close document</AlertDialogTrigger>
        <AlertDialogContent className="c-save">
          <AlertDialogTitle>Save changes?</AlertDialogTitle>
          <AlertDialogDescription>Your changes will be lost if you don’t save them.</AlertDialogDescription>
          <AlertDialogActions>
            <AlertDialogAction value="save" className="s-save">
              Save
            </AlertDialogAction>
            <AlertDialogAction tone="destructive" value="discard" className="s-discard">
              Don’t save
            </AlertDialogAction>
            <AlertDialogAction tone="cancel" value="cancel" className="s-cancel">
              Cancel
            </AlertDialogAction>
          </AlertDialogActions>
        </AlertDialogContent>
      </AlertDialog>
      <button type="button" id="behind" onClick={() => setClicks((n) => n + 1)}>
        Behind
      </button>
      <output id="answer">{answer}</output>
      <output id="clicks">{clicks}</output>
      <div style={{ height: 2000 }} />
    </>
  )
}
