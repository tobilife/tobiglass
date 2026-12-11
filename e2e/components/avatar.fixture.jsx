import { Avatar, AvatarFallback, AvatarImage } from '../../src/react/avatar.tsx'

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='

export function App() {
  return (
    <>
      <div id="loaded">
        <Avatar size="lg">
          <AvatarImage src={PNG} alt="Ada Lovelace" />
          <AvatarFallback>AL</AvatarFallback>
        </Avatar>
      </div>
      <div id="broken">
        <Avatar shape="square" size={56}>
          <AvatarImage src="missing-photo.png" alt="Grace Hopper" />
          <AvatarFallback>GH</AvatarFallback>
        </Avatar>
      </div>
    </>
  )
}
