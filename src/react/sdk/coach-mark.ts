// Popover와 같은 UI SDK 모듈이지만 따로 둔다: 어댑터를 함께 쓰면 공유 청크가 생겨 CoachMark만 불러도 Popover가 딸려 온다
export { createPopoverController, Popover, PopoverArrow, PopoverClose, PopoverContent, PopoverDescription, type PopoverProps, PopoverTitle } from '@ui-sdk/react/popover'
