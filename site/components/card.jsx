import { Badge } from 'tobiglass/react/badge'
import { Button } from 'tobiglass/react/button'
import { Card, CardDescription, CardFooter, CardTitle } from 'tobiglass/react/card'

export default function Demo() {
  return (
    <Card style={{ width: 340 }}>
      <Badge tone="accent">Most popular</Badge>
      <CardTitle>Pro</CardTitle>
      <CardDescription>Unlimited projects, custom domains and priority support.</CardDescription>
      <CardFooter>
        <Button className="btn primary">Start trial</Button>
        <Button className="btn">Compare</Button>
      </CardFooter>
    </Card>
  )
}
