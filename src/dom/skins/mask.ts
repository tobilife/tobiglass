/**
 * 선 아이콘 하나(24×24 경로)를 CSS `mask`로 그리는 값. 색은 `background`가 정한다 (`currentColor`면 글 색).
 * 페이지에 SVG 요소를 넣지 않고 꾸밈만으로 그린다: 커스텀 요소가 페이지의 자식(목록 항목, `<summary>`)을 고치지 않게.
 */
export const maskIcon = (path: string): string =>
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='${path}'/%3E%3C/svg%3E") center/contain no-repeat`
