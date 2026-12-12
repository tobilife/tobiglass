import { ColorSwatch, ColorSwatches } from 'tobiglass/react/color-swatches'

const COLORS = [
  ['graphite', '#8e8e93', 'Graphite'],
  ['red', '#ff3b30', 'Red'],
  ['orange', '#ff9500', 'Orange'],
  ['yellow', '#ffcc00', 'Yellow'],
  ['green', '#34c759', 'Green'],
  ['blue', '#007aff', 'Blue'],
  ['purple', '#af52de', 'Purple'],
  ['pink', '#ff2d55', 'Pink'],
]

export default function Demo() {
  return (
    <ColorSwatches aria-label="Accent colour" name="accent" defaultValue="blue">
      {COLORS.map(([value, color, label]) => (
        <ColorSwatch key={value} value={value} color={color} label={label} />
      ))}
    </ColorSwatches>
  )
}
