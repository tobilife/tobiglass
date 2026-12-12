// tobiglass/elements/radio-group: <tobi-radio-group>과 <tobi-radio>만 정의한다 (모듈 빌드의 진입점, tsup.config.ts)
import { TobiRadio, TobiRadioGroup } from './radio-group'
import { define } from './shared'

define('tobi-radio-group', TobiRadioGroup)
define('tobi-radio', TobiRadio)

export { TobiRadio, TobiRadioGroup }
