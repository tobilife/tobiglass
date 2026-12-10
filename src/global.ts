// <script src="tobiglass.global.js"> 한 줄: data-glass 자동 부착 + 커스텀 엘리먼트 + window.TobiGlass API
import './elements/index'
import { observeGlass } from './dom/auto'
import { observeMotion } from './dom/motion'

if (typeof document !== 'undefined') {
  observeGlass(document)
  observeMotion()
}

export * from './index'
export * from './elements/index'
