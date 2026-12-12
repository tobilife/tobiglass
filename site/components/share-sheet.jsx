import { Button } from 'tobiglass/react/button'
import { ShareSheet, ShareSheetTrigger } from 'tobiglass/react/share-sheet'

const icon = (d) => (
  <svg viewBox="0 0 24 24">
    <path d={d} />
  </svg>
)

// 앱이 정하는 나눌 곳들. 함수로 주면 나눌 주소로 링크를 만든다
const TARGETS = [
  { label: 'Email', icon: icon('M3 6h18v12H3zM3 7l9 6 9-6'), href: ({ url, title }) => `mailto:?subject=${encodeURIComponent(title ?? '')}&body=${encodeURIComponent(url)}` },
  { label: 'Text message', icon: icon('M4 5h16v11H8l-4 4z'), href: ({ url }) => `sms:?&body=${encodeURIComponent(url)}` },
]

export default function Demo() {
  return (
    <ShareSheet url="https://example.com/posts/liquid-glass" title="Liquid glass in the browser" targets={TARGETS}>
      <ShareSheetTrigger render={<Button className="btn" />}>Share</ShareSheetTrigger>
    </ShareSheet>
  )
}
