import { Rating } from 'tobiglass/react/rating'

export default function Demo() {
  return (
    <div className="stack">
      <Rating aria-label="Your rating" name="rating" defaultValue={4} />
      <Rating aria-label="Your rating in half stars" name="half" step={0.5} defaultValue={3.5} />
      <Rating readOnly value={4.6} />
    </div>
  )
}
