import { Avatar, AvatarFallback, AvatarImage } from 'tobiglass/react/avatar'

// 사진 대신 그린 얼굴: 문서 사이트가 바깥 사진에 기대지 않게 한다
const face = (hue) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="hsl(${hue} 70% 62%)"/><circle cx="32" cy="26" r="12" fill="hsl(${hue} 60% 88%)"/><path d="M10 64c2-14 12-22 22-22s20 8 22 22z" fill="hsl(${hue} 60% 88%)"/></svg>`)}`

export default function Demo() {
  return (
    <div className="row">
      <Avatar size="xl" glass>
        <AvatarImage src={face(210)} alt="Ada Lovelace" />
        <AvatarFallback>AL</AvatarFallback>
      </Avatar>
      <Avatar size="lg">
        <AvatarImage src={face(150)} alt="Grace Hopper" />
        <AvatarFallback>GH</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback>KJ</AvatarFallback>
      </Avatar>
      <Avatar size="lg" shape="square">
        <AvatarFallback>TG</AvatarFallback>
      </Avatar>
    </div>
  )
}
