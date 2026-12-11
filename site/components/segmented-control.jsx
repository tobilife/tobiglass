import { SegmentedControl, SegmentedControlItem } from 'tobiglass/react/segmented-control'

export default function Demo() {
  return (
    <SegmentedControl aria-label="Period" name="period" defaultValue="week">
      <SegmentedControlItem value="day">Day</SegmentedControlItem>
      <SegmentedControlItem value="week">Week</SegmentedControlItem>
      <SegmentedControlItem value="month">Month</SegmentedControlItem>
    </SegmentedControl>
  )
}
