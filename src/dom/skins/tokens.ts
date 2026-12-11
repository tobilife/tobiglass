/**
 * 템플릿들이 함께 쓰는 색 토큰. `light-dark()`라서 페이지의 `color-scheme`을 따른다.
 * `:where(:root)`라서 페이지가 같은 이름을 정하면 언제나 그쪽이 이긴다.
 * 움직임 토큰(`--tobi-dur-1`, `--tobi-dur-2`, `--tobi-ease-out`, `--tobi-ease-spring`)은 여기 넣지 않는다:
 * 스킨이 대체값과 함께 읽으므로, 페이지가 정할 때만 바이트가 든다.
 */
export const TOKENS =
  ':where(:root){--tobi-ink:light-dark(#0b1020,#fff);--tobi-soft:light-dark(rgb(11 16 32/.7),rgb(255 255 255/.72));--tobi-tint:light-dark(rgb(255 255 255/.34),rgb(255 255 255/.09));--tobi-panel:light-dark(rgb(255 255 255/.55),rgb(30 32 44/.5));--tobi-line:light-dark(rgb(255 255 255/.5),rgb(255 255 255/.16));--tobi-edge:light-dark(rgb(11 16 32/.2),rgb(255 255 255/.24));--tobi-well:light-dark(rgb(255 255 255/.6),rgb(255 255 255/.08));--tobi-accent:light-dark(#0a66ff,#3b9bff);--tobi-on-accent:#fff;--tobi-success:light-dark(#1a7f37,#30d158);--tobi-warning:light-dark(#8a5a00,#ffd60a);--tobi-danger:light-dark(#c4001a,#ff6961)}'
