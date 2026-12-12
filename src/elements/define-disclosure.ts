// tobiglass/elements/disclosure: <tobi-disclosure>만 정의한다 (모듈 빌드의 진입점, tsup.config.ts)
import { TobiDisclosure } from './disclosure'
import { define } from './shared'

define('tobi-disclosure', TobiDisclosure)

export { TobiDisclosure }
