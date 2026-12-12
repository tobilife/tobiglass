import { FileDrop } from 'tobiglass/react/file-drop'

export default function Demo() {
  return (
    <div style={{ width: 'min(380px, 86vw)' }}>
      <FileDrop name="attachments" multiple maxFiles={4} accept="image/*,.pdf" maxSize={5_000_000} hint="Up to 4 images or PDFs, 5 MB each" />
    </div>
  )
}
