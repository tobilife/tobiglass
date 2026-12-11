// React 컴포넌트 시험용 앱: 서버에서 렌더한 HTML을 브라우저에서 수화(hydrate)한다 (e2e/react.test.mjs가 묶는다).
import { createElement as h, useState } from 'react'

import { Button } from '../../src/react/button.tsx'
import { Checkbox } from '../../src/react/checkbox.tsx'
import { SegmentedControl, SegmentedControlItem } from '../../src/react/segmented-control.tsx'
import { Slider } from '../../src/react/slider.tsx'
import { Switch } from '../../src/react/switch.tsx'

function Controlled() {
  const [on, setOn] = useState(false)
  return h('div', null, h(Switch, { id: 'ctl', checked: on, onCheckedChange: setOn, 'aria-label': 'Controlled' }), h('output', { id: 'ctl-out' }, String(on)))
}

export function App() {
  return h(
    'div',
    null,
    h(
      'form',
      // 제출은 세기만 한다: 페이지가 떠나지 않게
      { id: 'form', onSubmit: (e) => { e.preventDefault(); window.submits = (window.submits ?? 0) + 1 } },
      h('label', { id: 'wifi-label' }, 'Wi-Fi ', h(Switch, { id: 'sw', name: 'wifi' })),
      h(Switch, { id: 'off', name: 'off', disabled: true, 'aria-label': 'Off' }),
      h(Slider, { id: 'sl', name: 'vol', min: 0, max: 10, step: 1, defaultValue: 4, 'aria-label': 'Volume' }),
      h(SegmentedControl, { id: 'seg', name: 'view', defaultValue: 'b', 'aria-label': 'View' }, h(SegmentedControlItem, { value: 'a' }, 'Alpha'), h(SegmentedControlItem, { value: 'b' }, 'Beta'), h(SegmentedControlItem, { value: 'c', disabled: true }, 'Gamma'), h(SegmentedControlItem, { value: 'd' }, 'Delta')),
      h(Checkbox, { id: 'cb', name: 'agree', value: 'yes', 'aria-label': 'Agree' }),
      h(Checkbox, { id: 'mixed', name: 'all', defaultChecked: 'indeterminate', 'aria-label': 'All' }),
      h(Button, { id: 'btn', className: 'btn' }, 'Save'),
      h('button', { type: 'reset', id: 'reset' }, 'Reset'),
    ),
    h('div', { dir: 'rtl' }, h(Slider, { id: 'rtl-sl', name: 'rtl', min: 0, max: 10, defaultValue: 5, 'aria-label': 'RTL volume' }), h(SegmentedControl, { id: 'rtl-seg', name: 'rtlview', defaultValue: 'a', 'aria-label': 'RTL view' }, h(SegmentedControlItem, { value: 'a' }, 'A'), h(SegmentedControlItem, { value: 'b' }, 'B'))),
    h(Controlled),
  )
}
