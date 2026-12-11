// Meter와 같은 UI SDK 모듈이지만 따로 둔다: 어댑터 하나를 둘이 쓰면 공유 청크가 생겨 Gauge만 불러도 Meter가 딸려 온다
export { Meter, MeterLabel, MeterValue, type MeterValueState } from '@ui-sdk/react/meter'
