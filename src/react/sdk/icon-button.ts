// Button과 같은 UI SDK 모듈이지만 따로 둔다: 어댑터 하나를 둘이 쓰면 공유 청크가 생겨 Button 없이 IconButton만 불러도 둘 다 딸려 온다
export { Button, type ButtonProps } from '@ui-sdk/react/button'
