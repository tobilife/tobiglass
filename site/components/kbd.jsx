import { Kbd, KbdGroup } from 'tobiglass/react/kbd'

export default function Demo() {
  return (
    <p>
      Press{' '}
      <KbdGroup>
        <Kbd>Ctrl</Kbd>
        <Kbd>K</Kbd>
      </KbdGroup>{' '}
      to search, or <Kbd>Esc</Kbd> to close.
    </p>
  )
}
