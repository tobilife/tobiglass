// tobiglass/elements/listbox: <tobi-listbox>만 정의한다 (모듈 빌드의 진입점, tsup.config.ts)
import { TobiListbox } from './listbox'
import { define } from './shared'

define('tobi-listbox', TobiListbox)

export { TobiListbox }
