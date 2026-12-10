// <script src="tobiglass-icons.global.js">: 아이콘 전부를 등록하고 <tobi-icon> 을 정의한다. 전역 TobiGlassIcons.
import { registerIcons } from './api'
import * as lucide from './lucide'

const { LUCIDE_ALIASES, LUCIDE_VERSION: _version, ...icons } = lucide
registerIcons(icons, LUCIDE_ALIASES)

export * from './api'
export { LUCIDE_VERSION } from './lucide'
