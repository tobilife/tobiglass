// UI SDK는 src/react/sdk/ 안에서만 불러온다: 버전이 바뀌어도 고칠 곳이 여기뿐이다.
// 컴포넌트마다 파일을 나누는 이유: 한 파일에 모으면 번들러가 공유 청크를 만들어 모든 컴포넌트를 함께 불러온다.
export { Switch, SwitchThumb, type SwitchState } from '@ui-sdk/react/switch'
