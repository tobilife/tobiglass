import { ScrollArea } from '../../src/react/scroll-area.tsx'

const lines = Array.from({ length: 40 }, (_, i) => <p key={i}>Release note line {i + 1}</p>)

export function App() {
  return (
    <>
      <ScrollArea id="notes" label="Release notes" style={{ width: 280, height: 160 }}>
        {lines}
      </ScrollArea>
      <ScrollArea id="wide" label="Wide table" orientation="horizontal" style={{ width: 240 }}>
        <div style={{ width: 900, padding: 8 }}>A row far wider than its box</div>
      </ScrollArea>
      <ScrollArea id="links" label="Links" style={{ width: 240, height: 100 }}>
        {Array.from({ length: 12 }, (_, i) => (
          <p key={i}>
            <a href={`#link-${i}`}>Link {i + 1}</a>
          </p>
        ))}
      </ScrollArea>
      <ScrollArea id="short" label="Short notes" style={{ width: 240, height: 160 }}>
        <p>Fits without scrolling</p>
      </ScrollArea>
    </>
  )
}
