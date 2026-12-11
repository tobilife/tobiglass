import { Button } from 'tobiglass/react/button'
import { toast, Toaster } from 'tobiglass/react/toast'

export default function Demo() {
  return (
    <div className="row">
      <Button className="btn" onClick={() => toast.success('Saved', { description: 'Your changes are live.' })}>
        Save
      </Button>
      <Button className="btn" onClick={() => toast('Message archived', { action: { label: 'Undo', onAction: () => toast('Restored') } })}>
        Archive
      </Button>
      <Toaster />
    </div>
  )
}
