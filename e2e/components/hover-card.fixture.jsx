import { HoverCard, HoverCardContent, HoverCardTrigger } from '../../src/react/hover-card.tsx'

export function App() {
  return (
    <>
      <div id="byline" style={{ color: '#fff', fontSize: 16 }}>
        Written by{' '}
        <HoverCard delay={150} closeDelay={100}>
          <HoverCardTrigger href="#ada" className="who">
            @ada
          </HoverCardTrigger>
          <HoverCardContent className="card" align="start">
            <strong className="name">Ada Lovelace</strong>
            <span>Wrote the first program, for the Analytical Engine.</span>
            <a href="#follow" className="follow">
              Follow
            </a>
          </HoverCardContent>
        </HoverCard>{' '}
        in 1843.
      </div>
      <button id="after">After</button>
    </>
  )
}
