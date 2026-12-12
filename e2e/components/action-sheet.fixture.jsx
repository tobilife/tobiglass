import { useState } from 'react'

import { ActionSheet, ActionSheetAction, ActionSheetCancel, ActionSheetContent, ActionSheetDescription, ActionSheetTitle, ActionSheetTrigger } from '../../src/react/action-sheet.tsx'

export function App() {
  const [answer, setAnswer] = useState('')
  return (
    <>
      <ActionSheet
        onOpenChange={(open, details) => {
          if (!open) setAnswer(details.returnValue || details.reason)
        }}
      >
        <ActionSheetTrigger className="t-photo">Photo options</ActionSheetTrigger>
        <ActionSheetContent className="c-photo">
          <ActionSheetTitle>Edit photo</ActionSheetTitle>
          <ActionSheetDescription>Choose what to do with this photo.</ActionSheetDescription>
          <ActionSheetAction value="share" className="x-share">
            Share
          </ActionSheetAction>
          <ActionSheetAction value="duplicate" className="x-duplicate">
            Duplicate
          </ActionSheetAction>
          <ActionSheetAction value="delete" destructive className="x-delete">
            Delete photo
          </ActionSheetAction>
          <ActionSheetCancel className="x-cancel" />
        </ActionSheetContent>
      </ActionSheet>
      <output id="answer">{answer}</output>
    </>
  )
}
