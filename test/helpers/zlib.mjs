// node:zlib 감싸기: 테스트 tsconfig에는 Node 타입이 없어 .mjs로 둔다
import { crc32 as nodeCrc32, inflateSync } from 'node:zlib'

/** 표준 inflater로 zlib 스트림을 푼다. */
export const inflate = (bytes) => new Uint8Array(inflateSync(bytes))

/** PNG 조각의 CRC-32. */
export const crc32 = (bytes) => nodeCrc32(bytes) >>> 0
