import { Select, SelectContent, SelectItem, SelectTrigger } from 'tobiglass/react/select'

export default function Demo() {
  return (
    <Select name="role" defaultValue="editor">
      <SelectTrigger aria-label="Role" />
      <SelectContent>
        <SelectItem value="viewer">Viewer</SelectItem>
        <SelectItem value="editor">Editor</SelectItem>
        <SelectItem value="admin">Admin</SelectItem>
        <SelectItem value="owner" disabled>
          Owner
        </SelectItem>
      </SelectContent>
    </Select>
  )
}
