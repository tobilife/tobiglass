import { TagInput } from 'tobiglass/react/tag-input'

export default function Demo() {
  return <TagInput name="topics" defaultValue={['design', 'research']} aria-label="Topics" placeholder="Add a topic" style={{ width: 'min(360px, 80vw)' }} />
}
