import { Avatar, AvatarFallback } from '../../src/react/avatar.tsx'
import { AvatarGroup } from '../../src/react/avatar-group.tsx'

const people = ['AL', 'GH', 'KJ', 'MH', 'BL', 'RT']

export function App() {
  return (
    <div id="wrap">
      <AvatarGroup label="Editors" max={3} total={12}>
        {people.map((p) => (
          <Avatar key={p} className={`a-${p}`}>
            <AvatarFallback>{p}</AvatarFallback>
          </Avatar>
        ))}
      </AvatarGroup>
      <AvatarGroup id="big" label="Owners" size="lg" max={2} total={5}>
        {people.slice(0, 2).map((p) => (
          <Avatar key={p} className={`big-${p}`}>
            <AvatarFallback>{p}</AvatarFallback>
          </Avatar>
        ))}
      </AvatarGroup>
    </div>
  )
}
