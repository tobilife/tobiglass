import { Timeline, TimelineDescription, TimelineItem, TimelineTime, TimelineTitle } from '../../src/react/timeline.tsx'

const EVENTS = [
  ['ordered', 'Ordered', 'complete', '2026-12-01T09:30', 'Dec 1, 9:30 AM', 'Paid by card.'],
  ['packed', 'Packed', 'complete', '2026-12-02T14:05', 'Dec 2, 2:05 PM', 'Two boxes.'],
  ['shipped', 'Shipped', 'current', '2026-12-03T08:10', 'Dec 3, 8:10 AM', 'With the courier.'],
  ['delivered', 'Delivered', 'upcoming', '2026-12-05', 'Dec 5', 'Expected by noon.'],
]

export function App() {
  return (
    <>
      <button type="button" id="before">
        Before
      </button>
      <Timeline id="order" aria-label="Order history" style={{ width: 360 }}>
        {EVENTS.map(([id, title, status, iso, when, note]) => (
          <TimelineItem key={id} id={id} status={status}>
            <TimelineTitle>{title}</TimelineTitle>
            <TimelineTime dateTime={iso}>{when}</TimelineTime>
            <TimelineDescription>{note}</TimelineDescription>
          </TimelineItem>
        ))}
      </Timeline>
      <button type="button" id="after">
        After
      </button>
    </>
  )
}
