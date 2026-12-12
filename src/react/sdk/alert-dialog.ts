// UI SDK는 src/react/sdk/ 안에서만 불러온다 (switch.ts의 설명 참고).
// 경고 대화상자는 Dialog와 따로 다시 내보낸다: 어댑터를 나눠 써야 공유 청크가 생기지 않는다
export { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, type AlertDialogProps, AlertDialogTitle, AlertDialogTrigger } from '@ui-sdk/react/alert-dialog'
