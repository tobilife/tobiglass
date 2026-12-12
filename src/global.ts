// <script src="tobiglass.global.js"> 한 줄: data-glass 자동 부착 + 커스텀 엘리먼트 + window.TobiGlass API
// 늦게 붙는 컨트롤(<tobi-radio-group>, <tobi-listbox>, <tobi-disclosure>)은 페이지에 그 태그가 보일 때 옆의 tobiglass.controls.global.js로 불러온다
import './elements/core'
import { observeGlass } from './dom/auto'
import { observeMotion } from './dom/motion'
import { watchControls } from './elements/load'

if (typeof document !== 'undefined') {
  observeGlass(document)
  observeMotion()
  watchControls(document)
}

export * from './index'
export * from './elements/core'
export { loadControls } from './elements/load'
// 컨트롤 파일이 유리 엔진을 함께 쓰려고 부른다 (src/elements/from-global.ts): 공개 API가 아니다
export { batchGlass } from './dom/glass'
