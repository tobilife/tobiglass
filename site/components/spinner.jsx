import { Spinner } from 'tobiglass/react/spinner'

export default function Demo() {
  return (
    <div className="row">
      <Spinner />
      <Spinner size={32} label="Syncing" />
      <button type="button" className="btn" aria-busy="true">
        <Spinner label={false} size={16} /> Uploading
      </button>
    </div>
  )
}
