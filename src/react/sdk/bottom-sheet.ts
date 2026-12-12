// UI SDK는 src/react/sdk/ 안에서만 불러온다 (switch.ts의 설명 참고).
// 아래 시트는 Drawer 위에 세운다. drawer.ts와 따로 다시 내보낸다: 어댑터를 나눠 써야 공유 청크가 생기지 않는다
export { Drawer, DrawerBackdrop, DrawerClose, DrawerContent, DrawerDescription, DrawerHandle, type DrawerProps, DrawerTitle, DrawerTrigger, type SnapPoint } from '@ui-sdk/react/drawer'
