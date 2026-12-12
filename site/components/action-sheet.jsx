import { ActionSheet, ActionSheetAction, ActionSheetCancel, ActionSheetContent, ActionSheetDescription, ActionSheetTitle, ActionSheetTrigger } from 'tobiglass/react/action-sheet'
import { Button } from 'tobiglass/react/button'

export default function Demo() {
  return (
    <ActionSheet>
      <ActionSheetTrigger render={<Button className="btn" />}>Photo options</ActionSheetTrigger>
      <ActionSheetContent>
        <ActionSheetTitle>Edit photo</ActionSheetTitle>
        <ActionSheetDescription>Choose what to do with this photo.</ActionSheetDescription>
        <ActionSheetAction value="share">Share</ActionSheetAction>
        <ActionSheetAction value="duplicate">Duplicate</ActionSheetAction>
        <ActionSheetAction value="delete" destructive>
          Delete photo
        </ActionSheetAction>
        <ActionSheetCancel />
      </ActionSheetContent>
    </ActionSheet>
  )
}
