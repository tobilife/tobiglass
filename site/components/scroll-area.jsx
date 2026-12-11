import { ScrollArea } from 'tobiglass/react/scroll-area'

const releases = ['2.4 Faster glass on large pages', '2.3 Pagination and split views', '2.2 Right-to-left fixes', '2.1 Reduced transparency everywhere', '2.0 React components', '1.9 WebGL fallback for Safari', '1.8 Spring presses', '1.7 Forced colours', '1.6 Rim light', '1.5 Smaller bundle', '1.4 Custom elements', '1.3 Server rendering', '1.2 Dark mode tokens', '1.1 Shared filters', '1.0 First release']

export default function Demo() {
  return (
    <ScrollArea label="Release notes" style={{ width: 'min(320px, 80vw)', height: 200, borderRadius: 16, border: '1px solid var(--tobi-edge)' }}>
      <ul style={{ margin: 0, padding: '8px 20px 8px 16px', lineHeight: 1.5, listStyle: 'none' }}>
        {releases.map((line) => (
          <li key={line} style={{ padding: '6px 0', borderBottom: '1px solid var(--tobi-edge)' }}>
            {line}
          </li>
        ))}
      </ul>
    </ScrollArea>
  )
}
