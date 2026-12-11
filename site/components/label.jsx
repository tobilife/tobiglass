import { Input } from 'tobiglass/react/input'
import { Label } from 'tobiglass/react/label'

export default function Demo() {
  return (
    <div className="stack" style={{ width: 'min(320px, 80vw)', gap: 6 }}>
      <Label htmlFor="demo-full-name" required>
        Full name
      </Label>
      <Input id="demo-full-name" name="name" autoComplete="name" required />
    </div>
  )
}
