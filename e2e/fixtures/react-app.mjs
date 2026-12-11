// React 컴포넌트 시험용 앱: 서버에서 렌더한 HTML을 브라우저에서 수화(hydrate)한다 (e2e/react.test.mjs가 묶는다).
import { createElement as h, useState } from 'react'

import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } from '../../src/react/accordion.tsx'
import { Badge } from '../../src/react/badge.tsx'
import { Button } from '../../src/react/button.tsx'
import { Card, CardDescription, CardTitle } from '../../src/react/card.tsx'
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, CarouselViewport } from '../../src/react/carousel.tsx'
import { Checkbox } from '../../src/react/checkbox.tsx'
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxLabel, ComboboxList } from '../../src/react/combobox.tsx'
import { DatePicker, DatePickerContent, DatePickerInput, DatePickerTrigger } from '../../src/react/date-picker.tsx'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from '../../src/react/dialog.tsx'
import { Drawer, DrawerClose, DrawerContent, DrawerTitle, DrawerTrigger } from '../../src/react/drawer.tsx'
import { Field, FieldDescription, FieldLabel } from '../../src/react/field.tsx'
import { Input } from '../../src/react/input.tsx'
import { Kbd, KbdGroup } from '../../src/react/kbd.tsx'
import { Menu, MenuCheckboxItem, MenuContent, MenuItem, MenuSeparator, MenuShortcut, MenuTrigger } from '../../src/react/menu.tsx'
import { Popover, PopoverClose, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from '../../src/react/popover.tsx'
import { Progress, ProgressLabel, ProgressValue } from '../../src/react/progress.tsx'
import { Radio, RadioGroup } from '../../src/react/radio-group.tsx'
import { SegmentedControl, SegmentedControlItem } from '../../src/react/segmented-control.tsx'
import { Select, SelectContent, SelectItem, SelectTrigger } from '../../src/react/select.tsx'
import { Slider } from '../../src/react/slider.tsx'
import { Step, Stepper } from '../../src/react/stepper.tsx'
import { Switch } from '../../src/react/switch.tsx'
import { Tabs, TabsList, TabsPanel, TabsTab } from '../../src/react/tabs.tsx'
import { TagInput } from '../../src/react/tag-input.tsx'
import { Textarea } from '../../src/react/textarea.tsx'
import { toast, Toaster } from '../../src/react/toast.tsx'
import { Toggle, ToggleGroup } from '../../src/react/toggle.tsx'
import { Tooltip, TooltipContent, TooltipTrigger } from '../../src/react/tooltip.tsx'

// 템플릿에서 온 컴포넌트들: 폼 밖에서 동작만 본다 (폼에 드는 것은 위 form 안에)
function Kit() {
  return h(
    'section',
    { id: 'kit' },
    h(ToggleGroup, { 'aria-label': 'Format', multiple: true, defaultValue: ['bold'] }, h(Toggle, { value: 'bold' }, 'Bold'), h(Toggle, { value: 'italic' }, 'Italic')),
    h(Toggle, { id: 'pin' }, 'Pin'),
    h(Badge, { tone: 'accent' }, 'New'),
    h(Card, { id: 'card' }, h(CardTitle, null, 'Plan'), h(CardDescription, null, 'Pick one.')),
    h(
      Accordion,
      { id: 'faq' },
      h(AccordionItem, { value: 'ship' }, h(AccordionTrigger, null, 'When does it ship?'), h(AccordionPanel, null, 'In two days.')),
      h(AccordionItem, { value: 'return' }, h(AccordionTrigger, null, 'Can I return it?'), h(AccordionPanel, null, 'Within 30 days.')),
    ),
    h(Dialog, null, h(DialogTrigger, null, 'Open dialog'), h(DialogContent, null, h(DialogTitle, null, 'Delete file?'), h(DialogDescription, null, 'This cannot be undone.'), h(DialogFooter, null, h(DialogClose, null, 'Cancel')))),
    h(Drawer, null, h(DrawerTrigger, null, 'Open sheet'), h(DrawerContent, null, h(DrawerTitle, null, 'Filters'), h(DrawerClose, null, 'Done'))),
    h('button', { type: 'button', id: 'notify', onClick: () => toast.success('Saved', { description: 'All changes are stored.' }) }, 'Notify'),
    h(Toaster, null),
  )
}

// 3단계: 팝업(메뉴, 팝오버), 단계, 진행, 키캡
function Popups() {
  const [step, setStep] = useState(2)
  const [picked, setPicked] = useState('')
  const [fruit, setFruit] = useState('')
  const [due, setDue] = useState('')
  return h(
    'section',
    { id: 'popups' },
    h(
      Menu,
      null,
      h(MenuTrigger, null, 'Actions'),
      h(MenuContent, null, h(MenuItem, { value: 'rename', onSelect: () => setPicked('rename') }, 'Rename', h(MenuShortcut, null, 'R')), h(MenuItem, { value: 'copy', onSelect: () => setPicked('copy') }, 'Duplicate'), h(MenuSeparator), h(MenuCheckboxItem, { value: 'grid' }, 'Show grid')),
    ),
    h('output', { id: 'picked' }, picked),
    h(Popover, null, h(PopoverTrigger, null, 'Share'), h(PopoverContent, null, h(PopoverTitle, null, 'Share link'), h(PopoverDescription, null, 'Anyone with the link can view.'), h(PopoverClose, null, 'Copy link'))),
    h(Stepper, { id: 'steps', value: step, onValueChange: setStep }, h(Step, null, 'Cart'), h(Step, null, 'Shipping'), h(Step, null, 'Payment'), h(Step, null, 'Review')),
    h(Progress, { id: 'upload', value: 40 }, h(ProgressLabel, null, 'Upload'), h(ProgressValue)),
    h(Progress, { id: 'busy', value: null, 'aria-label': 'Loading' }),
    h(KbdGroup, { id: 'keys' }, h(Kbd, null, 'Ctrl'), h(Kbd, null, 'K')),
    h(Tabs, { id: 'tabs', defaultValue: 'plan' }, h(TabsList, { 'aria-label': 'Trip' }, h(TabsTab, { value: 'plan' }, 'Plan'), h(TabsTab, { value: 'pack' }, 'Packing list'), h(TabsTab, { value: 'go' }, 'Go')), h(TabsPanel, { value: 'plan' }, 'Three days by the sea.'), h(TabsPanel, { value: 'pack' }, 'Towel, hat, book.'), h(TabsPanel, { value: 'go' }, 'Train at nine.')),
    h(Tooltip, { delay: 0 }, h(TooltipTrigger, null, 'Archive'), h(TooltipContent, null, 'Moves it out of the inbox')),
    h(Combobox, { onValueChange: (v) => setFruit(String(v)) }, h(ComboboxLabel, null, 'Fruit'), h(ComboboxInput, { placeholder: 'Search fruits' }), h(ComboboxContent, null, h(ComboboxList, null, h(ComboboxItem, { value: 'apple' }, 'Apple'), h(ComboboxItem, { value: 'banana' }, 'Banana'), h(ComboboxItem, { value: 'cherry' }, 'Cherry')), h(ComboboxEmpty, null, 'No fruit found'))),
    h('output', { id: 'fruit' }, fruit),
    h(DatePicker, { defaultValue: '2026-10-16', onValueChange: (v) => setDue(String(v)) }, h(DatePickerInput, { 'aria-label': 'Due date' }), h(DatePickerTrigger), h(DatePickerContent)),
    h('output', { id: 'due' }, due),
    h(Carousel, { id: 'slides', 'aria-label': 'Photos', style: { width: 320 } }, h(CarouselViewport, null, h(CarouselContent, null, h(CarouselItem, null, h('div', { style: { height: 160, background: '#c33' } }, 'Red')), h(CarouselItem, null, h('div', { style: { height: 160, background: '#36c' } }, 'Blue')), h(CarouselItem, null, h('div', { style: { height: 160, background: '#3a6' } }, 'Green')))), h(CarouselPrevious), h(CarouselNext)),
  )
}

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
      h(RadioGroup, { name: 'plan', defaultValue: 'basic', 'aria-label': 'Plan' }, h(Radio, { value: 'basic' }, 'Basic'), h(Radio, { value: 'pro' }, 'Pro'), h(Radio, { value: 'team' }, 'Team')),
      h(Field, { name: 'email' }, h(FieldLabel, null, 'Email'), h(Input, { type: 'email' }), h(FieldDescription, null, 'For receipts only.')),
      h(Textarea, { name: 'note', 'aria-label': 'Note' }),
      h(Select, { name: 'role', defaultValue: 'viewer' }, h(SelectTrigger, { 'aria-label': 'Role' }), h(SelectContent, null, h(SelectItem, { value: 'viewer' }, 'Viewer'), h(SelectItem, { value: 'editor' }, 'Editor'), h(SelectItem, { value: 'owner', disabled: true }, 'Owner'))),
      h(TagInput, { name: 'topics', defaultValue: ['design'], 'aria-label': 'Topics', placeholder: 'Add a topic' }),
      h(Button, { id: 'btn', className: 'btn' }, 'Save'),
      h('button', { type: 'reset', id: 'reset' }, 'Reset'),
    ),
    h('div', { dir: 'rtl' }, h(Slider, { id: 'rtl-sl', name: 'rtl', min: 0, max: 10, defaultValue: 5, 'aria-label': 'RTL volume' }), h(SegmentedControl, { id: 'rtl-seg', name: 'rtlview', defaultValue: 'a', 'aria-label': 'RTL view' }, h(SegmentedControlItem, { value: 'a' }, 'A'), h(SegmentedControlItem, { value: 'b' }, 'B'))),
    h(Controlled),
    h(Kit),
    h(Popups),
  )
}
