import { Timeline, TimelineDescription, TimelineItem, TimelineTime, TimelineTitle } from 'tobiglass/react/timeline'

export default function Demo() {
  return (
    <Timeline aria-label="Order history" style={{ width: 'min(400px, 100%)' }}>
      <TimelineItem status="complete">
        <TimelineTitle>Ordered</TimelineTitle>
        <TimelineTime dateTime="2026-12-01T09:30">Dec 1, 9:30 AM</TimelineTime>
      </TimelineItem>
      <TimelineItem status="complete">
        <TimelineTitle>Packed</TimelineTitle>
        <TimelineTime dateTime="2026-12-02T14:05">Dec 2, 2:05 PM</TimelineTime>
      </TimelineItem>
      <TimelineItem status="current">
        <TimelineTitle>Shipped</TimelineTitle>
        <TimelineTime dateTime="2026-12-03T08:10">Dec 3, 8:10 AM</TimelineTime>
        <TimelineDescription>On its way with the courier.</TimelineDescription>
      </TimelineItem>
      <TimelineItem status="upcoming">
        <TimelineTitle>Delivered</TimelineTitle>
        <TimelineDescription>Expected Dec 5.</TimelineDescription>
      </TimelineItem>
    </Timeline>
  )
}
