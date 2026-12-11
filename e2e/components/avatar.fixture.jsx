import { Avatar, AvatarFallback, AvatarImage } from '../../src/react/avatar.tsx'

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='

// 그림이 아닌 데이터: 네트워크나 파일 없이 불러오기가 실패한다 (콘솔 오류도 남기지 않는다)
const BROKEN = 'data:image/png;base64,bm90IGFuIGltYWdl'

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
          <AvatarImage src={BROKEN} alt="Grace Hopper" />
          <AvatarFallback>GH</AvatarFallback>
        </Avatar>
      </div>
    </>
  )
}
