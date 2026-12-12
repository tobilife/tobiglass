// <script src="tobiglass-icons.global.js">: 아이콘 전부(Lucide 와 직접 그린 것)를 등록하고 <tobi-icon> 을 정의한다. 전역 TobiGlassIcons.
import { registerIcons } from './api'
import * as lucide from './lucide'
import * as own from './own'

const { LUCIDE_ALIASES, LUCIDE_VERSION: _version, ...icons } = lucide
registerIcons({ ...icons, ...own }, LUCIDE_ALIASES)

export * from './api'
export { LUCIDE_VERSION } from './lucide'
