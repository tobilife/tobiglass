// UI SDK는 src/react/sdk/ 안에서만 불러온다 (switch.ts의 설명 참고).
// 명령 팔레트는 Dialog(모달, ⌘K 단축키, 초점 가두기) 안에 Command(검색칸과 늘 열린 목록)를 넣은 것이다
export { Command, CommandEmpty, CommandGroup, CommandGroupLabel, CommandInput, CommandItem, type CommandProps, CommandList, CommandSeparator, CommandShortcut } from '@ui-sdk/react/command'
export { createDialogController, Dialog, DialogBackdrop, DialogContent, type DialogController, type DialogProps, DialogShortcut, DialogTitle, DialogTrigger } from '@ui-sdk/react/dialog'
