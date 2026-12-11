import { Spinner } from '../../src/react/spinner.tsx'

export function App() {
  return (
    <>
      <div id="labelled">
        <Spinner label="Saving" />
      </div>
      <button type="button" id="inside">
        <Spinner label={false} size={16} /> Uploading
      </button>
    </>
  )
}
