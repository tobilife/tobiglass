// Dialog와 같은 UI SDK 모듈이지만 따로 둔다: 어댑터를 함께 쓰면 공유 청크가 생겨 Lightbox만 불러도 Dialog가 딸려 온다
export { Dialog, DialogBackdrop, DialogClose, DialogContent, type DialogProps, DialogTitle, DialogTrigger } from '@ui-sdk/react/dialog'
