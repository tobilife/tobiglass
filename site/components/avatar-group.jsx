import { Avatar, AvatarFallback } from 'tobiglass/react/avatar'
import { AvatarGroup } from 'tobiglass/react/avatar-group'

const people = ['AL', 'GH', 'KJ', 'MH', 'BL']

export default function Demo() {
  return (
    <AvatarGroup label="Editors" max={4} total={12}>
      {people.map((p) => (
        <Avatar key={p} size="lg">
          <AvatarFallback>{p}</AvatarFallback>
        </Avatar>
      ))}
    </AvatarGroup>
  )
}
