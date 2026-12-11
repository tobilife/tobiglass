import { Badge } from 'tobiglass/react/badge'

export default function Demo() {
  return (
    <div className="row">
      <Badge>Draft</Badge>
      <Badge tone="accent">New</Badge>
      <Badge tone="success">Live</Badge>
      <Badge tone="warning">Due soon</Badge>
      <Badge tone="danger">Failed</Badge>
      <Badge tone="accent" glass>Glass</Badge>
    </div>
  )
}
