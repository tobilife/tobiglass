import { HoverCard, HoverCardContent, HoverCardTrigger } from 'tobiglass/react/hover-card'

export default function Demo() {
  return (
    <div style={{ fontSize: 16, maxWidth: 460 }}>
      The first program was written by{' '}
      <HoverCard>
        <HoverCardTrigger href="https://en.wikipedia.org/wiki/Ada_Lovelace">Ada Lovelace</HoverCardTrigger>
        <HoverCardContent>
          <strong style={{ fontSize: 16 }}>Ada Lovelace</strong>
          <span>Mathematician, 1815–1852. Her notes on the Analytical Engine hold the first published algorithm.</span>
        </HoverCardContent>
      </HoverCard>{' '}
      in 1843.
    </div>
  )
}
