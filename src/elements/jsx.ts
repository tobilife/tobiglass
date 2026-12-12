// React JSX 타입: `<tobi-*>` 태그를 React 19의 JSX에 선언한다. 타입만 있고 실행되는 코드는 없다.
// `import type {} from 'tobiglass/elements/jsx'` 한 줄이면 된다 (React 타입이 없는 프로젝트에 강제하지 않으려고 따로 둔다).
import type { DetailedHTMLProps, HTMLAttributes } from 'react'

import type { TobiCheckbox } from './checkbox'
import type { TobiDialog } from './dialog'
import type { TobiDisclosure } from './disclosure'
import type { TobiListbox } from './listbox'
import type { TobiRadio, TobiRadioGroup } from './radio-group'
import type { TobiSegmented } from './segmented'
import type { TobiSlider } from './slider'
import type { TobiSwitch } from './switch'
import type { TobiToaster } from './toast'

type Tag<E extends HTMLElement, A> = DetailedHTMLProps<HTMLAttributes<E>, E> & A

interface Field {
  name?: string
  disabled?: boolean
}

interface Choice extends Field {
  required?: boolean
  orientation?: 'vertical' | 'horizontal'
}

export interface TobiElementsJSX {
  'tobi-switch': Tag<TobiSwitch, Field & { checked?: boolean; value?: string }>
  'tobi-checkbox': Tag<TobiCheckbox, Field & { checked?: boolean; indeterminate?: boolean; value?: string }>
  'tobi-slider': Tag<TobiSlider, Field & { min?: number | string; max?: number | string; step?: number | string; value?: number | string }>
  'tobi-segmented': Tag<TobiSegmented, Field & { value?: string }>
  'tobi-dialog': Tag<TobiDialog, { open?: boolean; label?: string; 'no-light-dismiss'?: boolean | '' }>
  'tobi-toaster': Tag<TobiToaster, { label?: string; max?: number | string }>
  'tobi-radio-group': Tag<TobiRadioGroup, Choice & { value?: string }>
  'tobi-radio': Tag<TobiRadio, { value?: string; checked?: boolean; disabled?: boolean }>
  'tobi-listbox': Tag<TobiListbox, Choice & { value?: string; multiple?: boolean }>
  'tobi-disclosure': Tag<TobiDisclosure, object>
}

declare module 'react' {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements extends TobiElementsJSX {}
  }
}
