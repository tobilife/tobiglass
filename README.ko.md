[🇺🇸 English](README.md) · [🇰🇷 한국어](README.ko.md)

# tobiGlass

[![CI](https://github.com/tobilife/tobiglass/actions/workflows/ci.yml/badge.svg)](https://github.com/tobilife/tobiglass/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

프레임워크를 가리지 않는 리퀴드 글래스. 요소 뒤에 있는 화면을 브라우저 컴포지터가 직접, 실시간으로 굴절시킵니다. WebGL도, 페이지 스냅샷도, 런타임 의존성도 없습니다.

[![tobiGlass 데모](docs/demo.png)](https://tobilife.github.io/tobiglass/)

**[라이브 데모](https://tobilife.github.io/tobiglass/)** · **[템플릿](https://tobilife.github.io/tobiglass/templates/)** · **[AI용: llms.txt](https://tobilife.github.io/tobiglass/llms.txt)**

```html
<script src="https://tobilife.github.io/tobiglass/tobiglass.global.js"></script>

<button data-glass data-glass-press style="border-radius: 999px">시작하기</button>
<tobi-switch name="wifi" checked></tobi-switch>
```

## 왜 만들었나

굴절하는 유리에는 뒤쪽 화소가 필요한데, 페이지는 자기 화소를 읽을 수 없습니다. 그래서 보통은 DOM을 캔버스에 다시 그린 다음 그 그림을 WebGL로 굽힙니다. 이 "다시 그리기"는 불완전한 두 번째 브라우저 렌더러입니다. 가르치지 않은 것(그림자, 마스크, 회전, 가상 요소, 다른 출처의 이미지, 비디오)은 빠지고, 페이지가 바뀔 때마다 다시 그려야 합니다.

tobiGlass는 이 일을 컴포지터에 맡깁니다. 테두리 단면에 스넬의 법칙을 적용해 변위 맵을 만들고, 그것을 `backdrop-filter: url(#filter)`의 `feDisplacementMap`으로 겁니다. 뒤 배경이 진짜이므로 비디오, 캔버스, iframe, 변형, 애니메이션이 모두 굽고, 페이지가 움직이는 동안 스크립트는 아무것도 다시 그리지 않습니다.

## 브라우저 지원

| 엔진 | 결과 |
| --- | --- |
| Chromium (Chrome, Edge, Android) | 실시간 굴절, 색 분산(선택) |
| Safari, Firefox, iOS의 모든 브라우저 | frost 폴백: 흐림, 채도, 같은 테두리 빛. 굴절은 없습니다. |
| `backdrop-filter` 미지원 | 색과 테두리 빛만 |

다른 엔진은 `backdrop-filter`에서 SVG 필터를 그리지 않아서, 지금 굴절은 Chromium에서만 됩니다. 감지는 보수적으로 합니다(`CSS.supports`만 믿지 않습니다). 다른 엔진이 지원하게 되면 `setRefractionSupport(true)`로 켤 수 있습니다.

## 설치

**스크립트 태그.** 파일 하나, gzip 약 14 kB, 전부 포함:

```html
<script src="https://tobilife.github.io/tobiglass/tobiglass.global.js"></script>
```

`data-glass` 속성과 `<tobi-*>` 엘리먼트가 등록되고, API는 `window.TobiGlass`에 있습니다.

**패키지.** 아직 npm에 없습니다. 그때까지는 이 저장소를 클론해 `npm install && npm run build`를 실행하고 `dist/`를 쓰세요.

| import | 하는 일 |
| --- | --- |
| `tobiglass` | `attachGlass`, `attachPress`, `observeGlass`, 광학·스프링 도우미. 부수 효과 없음. |
| `tobiglass/auto` | 문서의 모든 `data-glass` 요소를 유리로 만듭니다. |
| `tobiglass/elements` | `<tobi-*>` 엘리먼트를 등록하고 `toast`를 내보냅니다. |
| `tobiglass/react` | `<Glass>`와 `useGlass`. |

## 어떤 요소든 유리로

```html
<div data-glass class="card">…</div>
<button data-glass data-glass-press>저장</button>
<div data-glass="frost">항상 frost</div>
```

나중에 추가되거나 제거되는 요소도 따라갑니다. 요소는 원래 그대로입니다. 네이티브 `<button>`의 키보드, 포커스, 폼, 스크린 리더 동작이 그대로 남습니다. 유리는 요소의 크기와 `border-radius`를 따르고, 나머지는 CSS로 정합니다.

| 속성 | 기본값 | 뜻 |
| --- | --- | --- |
| `--glass-bevel` | `16` | 굴절이 일어나는 테두리 폭 (px) |
| `--glass-depth` | `24` | 유리 두께 (px). 클수록 더 굽습니다. |
| `--glass-ior` | `1.5` | 굴절률 |
| `--glass-profile` | `convex` | `convex`, `circle`, `lip` |
| `--glass-dispersion` | `0` | 0–0.5, 테두리의 색 분산 |
| `--glass-blur` | `0.5` | 흐림 (px) |
| `--glass-saturate` | `1.4` | 뒤 배경 채도 |
| `--glass-brightness` | `1.03` | 뒤 배경 밝기 |
| `--glass-specular` | `0.6` | 테두리 빛, 0–1 |
| `--glass-light` | `315` | 빛 방향 (도, 위에서 시계 방향) |
| `--glass-tint` | `rgb(255 255 255 / .1)` | 유리 몸체의 색 |
| `--glass-shadow` | 부드러운 그림자 | 임의의 `box-shadow` |
| `--glass-mode` | `auto` | `auto`, `refract`, `frost`, `off` |

`--glass-*` 값을 실행 중에 바꾸면 스크립트가 알 수 없으므로 `glassOf(element)?.refresh()`를 불러 주세요. 크기 변화는 자동으로 따라갑니다.

스크립트에서도 같은 옵션을 씁니다(스크립트 > CSS > 기본값).

```ts
import { attachGlass, attachPress } from 'tobiglass'

const glass = attachGlass(element, { depth: 40, dispersion: 0.1 })
glass.update({ depth: 60 })
glass.destroy()

attachPress(button) // 젤 같은 누름: 부풀고, 끌면 따라오고, 놓으면 출렁이며 돌아옵니다
```

## 컨트롤

| 엘리먼트 | 역할 | 키보드 | 폼 값 |
| --- | --- | --- | --- |
| `<tobi-switch checked name value disabled>` | `switch` | Space, Enter | 켜졌을 때 `value` (기본 `on`) |
| `<tobi-checkbox checked indeterminate name value disabled>` | `checkbox` | Space | 선택됐을 때 `value` (기본 `on`) |
| `<tobi-slider min max step value name disabled>` | `slider` | 화살표, PageUp/PageDown, Home/End | 숫자 |
| `<tobi-segmented value name disabled>` + 자식 `<button value>` | `radiogroup` | 화살표, Home/End, 탭 정지 하나 | 선택된 값 |
| `<tobi-dialog open label no-light-dismiss>` | 네이티브 `<dialog>` | Escape, 포커스 가두기 | – |
| `<tobi-toaster position max>`와 `toast()` | `status` / `alert` | Tab으로 버튼 이동 | – |

입력 4종은 폼에 참여합니다. `FormData`에 들어가고, 폼 reset에 반응하고, `<label>`과 연결되고, `input` / `change`를 보냅니다.

```html
<tobi-dialog id="confirm" label="파일을 삭제할까요?">
  <h2>이 파일을 삭제할까요?</h2>
  <button data-close="cancel">취소</button>
  <button data-close="delete">삭제</button>
</tobi-dialog>
```

```js
confirm.show()
confirm.addEventListener('close', () => {
  if (confirm.returnValue === 'delete') TobiGlass.toast('삭제했습니다', { action: { label: '되돌리기', onClick: restore } })
})
```

`toast(title, options)`의 옵션은 `description`, `type`(`success`, `error`, `warning`), `duration`(ms, 0이면 닫을 때까지 유지), `action`입니다. 글자는 항상 텍스트로 넣고 HTML로 해석하지 않습니다.

## React

```tsx
import { Glass, useGlass } from 'tobiglass/react'

<Glass as="button" press glass={{ depth: 40 }} className="rounded-full px-6 h-12">저장</Glass>

const ref = useGlass<HTMLDivElement>({ bevel: 20 })
<div ref={ref} className="rounded-3xl p-6" />
```

서버 렌더링에 안전합니다. 유리는 effect에서 붙습니다. 커스텀 엘리먼트는 React 19에서 일반 태그처럼 씁니다.

## 템플릿

[![템플릿 갤러리](docs/templates.png)](https://tobilife.github.io/tobiglass/templates/)

[갤러리](https://tobilife.github.io/tobiglass/templates/)에서 바로 복사해 쓰는 페이지입니다. 각각 HTML 파일 하나로 독립해 있고, 라이트·다크 테마, 휴대폰 배치, 키보드, 줄인 움직임을 지원합니다.

| # | 템플릿 | 분류 |
| --- | --- | --- |
| 01 | 랜딩 히어로 | Marketing |
| 02 | 로그인 카드 | Auth |
| 03 | 요금표 | Marketing |
| 04 | 설정 패널 | App |
| 05 | 미디어 플레이어 | App |
| 06 | 탭 바가 있는 앱 셸 | Navigation |
| 07 | 확인 대화상자 | Feedback |
| 08 | 대시보드 | App |

카드의 **Copy code**는 파일을 그대로 줍니다. **Copy prompt**는 같은 코드에 AI 코딩 도구용 이식 지침을 붙여 줍니다. 붙여 넣고 `[where it goes in my app]`만 채워 보내면 됩니다.

템플릿은 `templates/NN-slug.html`이고 첫 줄이 메타데이터입니다. `npm run build:site`는 바깥 자원을 부르거나, 두 테마 중 하나가 없거나, 줄인 움직임 규칙 없이 애니메이션하거나, 인라인 이벤트 핸들러를 쓰거나, `alt` 없는 이미지가 있는 템플릿을 거부합니다. 그다음 브라우저 테스트가 모든 템플릿을 두 테마로, 휴대폰 크기 화면에서 열어 봅니다.

## AI 코딩 에이전트에서 쓰기

- [`llms.txt`](https://tobilife.github.io/tobiglass/llms.txt): API 설명과 전체 템플릿 목록.
- [`api/v1/catalog.json`](https://tobilife.github.io/tobiglass/api/v1/catalog.json): 카탈로그. 항목마다 코드(`api/v1/t/NN.html`)와 프롬프트(`api/v1/t/NN.prompt.txt`) 주소가 있습니다.
- [`skills/tobiglass/SKILL.md`](skills/tobiglass/SKILL.md): 스킬을 지원하는 에이전트용. 무엇을 언제 쓰고 무엇을 하면 안 되는지.

## 접근성

- `prefers-reduced-motion`: 스프링이 돌지 않고 상태가 즉시 바뀝니다.
- `prefers-reduced-transparency`: 유리가 불투명한 면이 됩니다(`--glass-solid`, 기본 `Canvas`).
- `forced-colors`: 시스템 색과 실제 테두리가 유리를 대신합니다.
- 컨트롤은 네이티브 역할을 쓰고, 필요한 곳은 탭 정지가 하나이며, `dir="rtl"`을 따릅니다.
- 대비는 유리가 대신 확인해 주지 않습니다. 복잡한 배경 위의 글자는 충분한 tint나 frost가 있어야 읽힙니다.

## 한계

- **Chromium 밖에서는 굴절이 없습니다.** iOS에서 굴절이 꼭 필요하다면 이 도구는 맞지 않습니다.
- **유리 안의 유리**는 페이지가 아니라 부모 유리의 내용만 봅니다. `backdrop-filter`가 부모를 backdrop root로 만들기 때문입니다. 형제로 배치하세요.
- **굴절은 요소 아래의 화소만 읽습니다.** 테두리가 자기 상자 밖의 화소를 끌어올 수는 없습니다.
- **타원 모서리**(`border-radius: 40px / 20px`)는 첫 값을 쓴 원형으로 처리합니다.
- **헤드리스 스크린샷**을 DPR 1 초과에서 `clip`으로 찍으면 Chromium이 필터를 빠뜨립니다. 전체를 찍고 잘라 내세요.

## 개발

```sh
npm install
npm run check   # 타입체크, 단위 테스트, 빌드, 사이트 빌드, 브라우저 테스트, 크기 예산
```

[CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md), [변경 기록](CHANGELOG.md)을 참고하세요.

## 라이선스

[MIT](LICENSE)
