// 늦게 붙는 컨트롤: 전역 번들이 페이지에서 이 태그를 보면 옆의 tobiglass.controls.global.js로 불러온다 (load.ts). window.TobiGlassControls
// 여기 더한 요소는 load.ts의 CONTROL_TAGS와 define-<이름>.ts에도 넣는다 (test/elements.test.ts가 맞는지 본다).
// 정의는 요소 파일이 아니라 여기와 define-<이름>.ts에서 한다: 모듈 빌드가 요소 파일을 공유 청크로 나누는데,
// 청크는 package.json의 sideEffects에 없어서 번들러가 `import 'tobiglass/elements'`의 정의를 버릴 수 있다
import { TobiDisclosure } from './disclosure'
import { TobiListbox } from './listbox'
import { TobiRadio, TobiRadioGroup } from './radio-group'
import { define } from './shared'

define('tobi-radio-group', TobiRadioGroup)
define('tobi-radio', TobiRadio)
define('tobi-listbox', TobiListbox)
define('tobi-disclosure', TobiDisclosure)

export { TobiDisclosure, TobiListbox, TobiRadio, TobiRadioGroup }
