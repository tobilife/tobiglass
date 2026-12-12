// UI SDK는 src/react/sdk/ 안에서만 불러온다 (switch.ts의 설명 참고).
// 컨텍스트 메뉴는 Menu에 MenuContextTrigger(오른쪽 클릭, 길게 누르기, Shift+F10)를 단 것이다. menu.ts와 따로 다시 내보낸다: 어댑터를 나눠 써야 공유 청크가 생기지 않는다
export { Menu, MenuCheckboxItem, MenuContent, MenuContextTrigger, MenuGroup, MenuGroupLabel, MenuItem, MenuItemIndicator, type MenuProps, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuShortcut, MenuSub, MenuSubTrigger } from '@ui-sdk/react/menu'
