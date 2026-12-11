import { IconButton } from 'tobiglass/react/icon-button'

const icon = (d) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

export default function Demo() {
  return (
    <div className="row">
      <IconButton label="Share" size="lg">{icon('M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6')}</IconButton>
      <IconButton label="Like">{icon('M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z')}</IconButton>
      <IconButton label="Close" size="sm">{icon('M7 7l10 10M17 7 7 17')}</IconButton>
      <IconButton label="Delete" disabled>{icon('M5 7h14M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3')}</IconButton>
    </div>
  )
}
