// 소스 파일을 읽는 노드 도우미: 테스트 파일이 node 타입 없이 타입 검사를 통과하도록 여기로 뺀다
import { readdirSync, readFileSync } from 'node:fs'

export const readText = (url) => readFileSync(url, 'utf8')
export const listDir = (url) => readdirSync(url)
