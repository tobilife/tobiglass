[🇺🇸 English](README.md) · [🇰🇷 한국어](README.ko.md)

# tobiGlass

[![CI](https://github.com/tobilife/tobiglass/actions/workflows/ci.yml/badge.svg)](https://github.com/tobilife/tobiglass/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

프레임워크를 가리지 않는 리퀴드 글래스. 요소 뒤에 있는 화면을 브라우저 컴포지터가 직접, 실시간으로 굴절시킵니다. Chromium에서는 페이지 스냅샷이 없고, 런타임 의존성도 없습니다. Safari와 Firefox에서는 다시 그린 페이지 그림을 WebGL2로 굽히며, 이 코드는 그 엔진에서만 불러옵니다.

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
| Safari 17+, Firefox 105+, iOS의 모든 브라우저 | 다시 그린 페이지 그림 위의 WebGL2 굴절. 흐림, 색, 테두리 빛도 같습니다. |
| WebGL2 없음, 컨텍스트 잃음, 투명도 줄이기, 강제 색상 | frost 폴백: 흐림, 채도, 같은 테두리 빛. 굴절은 없습니다. |
| `backdrop-filter` 미지원 | 색과 테두리 빛만 |

다른 엔진은 `backdrop-filter`에서 SVG 필터를 그리지 않아서, 네이티브 굴절은 Chromium에서만 됩니다. 감지는 보수적으로 합니다(`CSS.supports`만 믿지 않습니다). 다른 엔진이 지원하게 되면 `setRefractionSupport(true)`로 켤 수 있습니다.

**WebGL 경로.** 다른 엔진에서 유리는 frost로 시작하고, 첫 유리에서 별도 조각(gzip 약 11 kB, 스크립트 태그 번들 옆의 `tobiglass.webgl.global.js`, ESM에서는 나뉜 청크)을 불러옵니다. 유리 뒤 영역을 Canvas 2D로 다시 그려 하나뿐인 WebGL2 컨텍스트에 한 번 올리고, 각 유리를 같은 광학 계산으로 셰이더에서 그려 유리 내용 뒤의 `<canvas>`에 넣습니다. 다시 그리는 때는 그림이 바뀔 수 있을 때뿐입니다: 붙이기와 크기 변경, 스크롤 상자 안의 스크롤, DOM·스타일 변경, 이미지·폰트 로드, 전환·애니메이션 끝, 테마 변경. 재생 중인 `<video>`나 `data-glass-source`를 단 `<canvas>`는 매 프레임 다시 그립니다. 페이지 자체를 스크롤할 때는 다시 그리지 않습니다: 그림을 페이지 좌표로 두고 자리만 옮기며, 고정된 유리 아래로 페이지가 스크롤하는 동안에는 다음에 그릴 때 스크롤 방향으로 화면 하나만큼 더 그려 두어, 그만큼은 다시 그리지 않고 굴절합니다. 고정(fixed, sticky) 요소나 고정 배경이 든 그림은 스크롤하면 달라지므로 스크롤할 때 다시 그립니다. `--glass-mode: webgl`로 이 경로를 강제할 수 있습니다(테스트용으로 Chromium에서도).

`setRefractionBackend('frost')`는 WebGL 경로를 모두 끄고(조각을 불러오지 않습니다), `'webgl'`은 Chromium에서도 `mode: 'auto'`인 유리를 이 경로로 그립니다. 기본은 `'auto'`입니다. 스크립트 태그 번들은 `<script src="…/tobiglass.global.js" data-webgl="off">`로 `'frost'`와 같은 설정을 합니다(CSP나 예산 때문에 두 번째 스크립트를 쓸 수 없는 페이지). 두 설정 모두 Chromium의 네이티브 굴절에는 영향이 없습니다.

다시 그린 그림은 근사입니다. 배경(색, 이미지, linear·radial·conic 그라디언트), 테두리, 글자, 이미지, 같은 출처이거나 CORS인 비디오와 캔버스, 불투명도, overflow 자르기, 쌓임 순서, 열린 shadow root를 그립니다. 박스·글자 그림자, `::before`와 `::after`, 회전과 기울이기, 마스크와 `clip-path`, 인라인 SVG, iframe, CORS 없는 다른 출처 이미지, 혼합 모드, 폼 컨트롤의 기본 모양, 다른 유리는 빠집니다.

## 설치

**스크립트 태그.** 파일 하나, gzip 약 21 kB, 전부 포함 (Safari와 Firefox는 같은 폴더의 `tobiglass.webgl.global.js`도 받습니다):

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
| `tobiglass/react` | `<Glass>`, `useGlass`, 움직임 훅. React 18 이상. `"use client"`가 붙어 있습니다. |
| `tobiglass/react/<name>` | 진입점 하나에 React 컴포넌트 하나: `button`, `switch`, `slider`, `checkbox`, `segmented-control`, `toggle`, `badge`, `card`, `field`, `input`, `textarea`, `radio-group`, `accordion`, `dialog`, `drawer`, `toast`, `select`, `tag-input`, `stepper`, `kbd`, `menu`, `popover`, `progress`, `tabs`, `tooltip`, `combobox`, `date-picker`, `carousel`. React 19와 UI SDK. `"use client"`가 붙어 있습니다. |
| `tobiglass/elements/jsx` | 타입 전용: `<tobi-*>` 태그를 React JSX에 선언합니다. |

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
| `--glass-mode` | `auto` | `auto`, `refract`, `webgl`, `frost`, `off` |

`--glass-*` 값을 실행 중에 바꾸면 스크립트가 알 수 없으므로 `glassOf(element)?.refresh()`를 불러 주세요. 크기 변화는 자동으로 따라갑니다.

스크립트에서도 같은 옵션을 씁니다(스크립트 > CSS > 기본값).

```ts
import { attachGlass, attachPress } from 'tobiglass'

const glass = attachGlass(element, { depth: 40, dispersion: 0.1 })
glass.update({ depth: 60 })
await glass.ready // 굴절이 켜지면 풀립니다 (대부분의 모양은 바로)
glass.destroy()

attachPress(button) // 젤 같은 누름: 부풀고, 끌면 따라오고, 놓으면 출렁이며 돌아옵니다
```

### 비용

필터가 걸린 유리는 화면에 있는 동안 프레임마다 GPU 렌더 패스를 하나 더 씁니다(굴절이든 frost든 같습니다). tobiglass는 이 비용에 상한을 둡니다.

- 화면에서 한 화면 이상 떨어진 유리는 필터를 내려놓고(틴트, 그림자, `data-tobiglass`는 유지) 다가오기 전에 다시 겁니다. 긴 페이지도 보이는 부분만큼만 듭니다.
- 맵은 작은 모서리와 변 조각으로 만들고 필터가 늘여 붙입니다. 그래서 큰 패널도 첫 프레임부터 굴절하고, 크기가 바뀌어도 같은 조각을 다시 씁니다. 자를 수 없는 둥근 모양은 맵 전체를 만들고, 큰 것은 메인 스레드 밖에서 인코딩하므로 처음에는 흐림과 색만 보이다가 곧 굴절이 더해집니다. `handle.ready`가 그때 풀립니다.
- 한 화면에서 필터를 쓰는 유리 면적은 최대 1.5화면입니다(작은 것부터: 버튼·칩은 싸고 많고 굴절이 가장 잘 보입니다). 나머지는 틴트와 그림자만 남기고 `data-tobiglass-idle="budget"`을 받습니다. 프레임이 늦으면 상한이 내려가고, 회복하면 돌아옵니다. `setGlassBudget(viewports, { adaptive })`로 바꾸고 `glassBudget()`으로 읽습니다.
- 함께 붙는 유리(페이지 로드, 삽입된 마크업, 컨트롤 업그레이드)는 한 번에 읽고 한 번에 써서, 요소마다가 아니라 한 번만 레이아웃을 계산합니다.

한 화면의 유리 수는 적당히(수백 개가 아니라 수십 개) 두고, 살아 있는 페이지를 여러 개 동시에 띄우지 마세요. 템플릿 갤러리가 그림을 보여 주고 살아 있는 미리보기는 하나만 여는 이유입니다.

## Tailwind CSS

tobiglass는 Tailwind와 함께 쓰도록 설계했습니다. 기본 스타일은 `@layer base` 안에 있어서 모든 유틸리티(`bg-*`, `shadow-*`, `rounded-*`, `border-*`)가 이기고, 유리는 `rounded-*`가 준 모양을 그대로 따라갑니다.

Tailwind v4:

```css
@import "tailwindcss";
@import "tobiglass/tailwind.css";
/* 또는 같은 유틸리티를 플러그인으로: @plugin "tobiglass/tailwind"; */
```

Tailwind v3 (`tailwind.config.js`):

```js
import tobiglass from 'tobiglass/tailwind'
export default { content: ['./src/**/*.{html,js,tsx}'], plugins: [tobiglass] }
```

라이브러리를 한 번 불러오고(`import 'tobiglass/auto'` 또는 `<script>` 태그) 클래스를 씁니다.

```html
<nav class="tobi-glass glass-depth-32 glass-tint-white/10 rounded-full px-6 py-3 shadow-lg">…</nav>
<button class="tobi-glass tobi-press glass-ior-[1.6] rounded-2xl px-5 py-2.5 dark:glass-tint-black/20">저장</button>
```

| 클래스 | 정하는 것 |
| --- | --- |
| `tobi-glass`, `tobi-press` | `data-glass`, `data-glass-press`와 같음 |
| `glass-depth-32`, `glass-bevel-16`, `glass-ior-1.5`, `glass-blur-2`, `glass-dispersion-0.25`, `glass-light-315` | 해당 `--glass-*` 숫자. 대괄호로 아무 값: `glass-ior-[1.6]` |
| `glass-saturate-140`, `glass-brightness-103`, `glass-specular-60` | Tailwind의 `saturate-150`처럼 퍼센트 |
| `glass-tint-white/10`, `glass-tint-sky-500/20`, `glass-solid-zinc-900` | 테마 색과 투명도 |
| `glass-profile-{convex,circle,lip}`, `glass-{auto,refract,frost,off}` | 단면과 모드 |

클래스 변경을 따라갑니다. 요소에 `glass-frost`를 붙이거나, 유리에 `dark:glass-off`가 있을 때 `<html>`에 `dark`를 붙이면 옵션을 다시 읽습니다. 틴트와 그림자는 순수 CSS라 `hover:` 같은 상태 변형이 바로 먹습니다. 맵 옵션에 붙인 상태 변형(`hover:glass-depth-40`)은 다음 `refresh()` 전까지 반영되지 않습니다. 유리에 `backdrop-blur-*` 같은 `backdrop-*`는 쓰지 마세요. `backdrop-filter`는 라이브러리가 씁니다. 대신 `glass-blur-*`를 쓰세요.

## 아이콘

[Lucide](https://lucide.dev) 아이콘 전부(2,181개, ISC 라이선스)를 tobiglass 방식으로 그립니다. 조금 가는 1.75 선, 선택형 **duo** 번짐(같은 선을 넓고 옅게 한 겹 더 깔아 유리 속 빛처럼 보이게), 진짜 유리 위에 얹는 **타일**. [둘러보고 복사하기](https://tobilife.github.io/tobiglass/icons/)

패키지에서는 import 한 것만 번들에 들어갑니다.

```ts
import { ArrowRight, Check, icon, iconSvg, registerIcons } from 'tobiglass/icons'

button.append(icon(ArrowRight, { size: 20 }))             // <svg> 요소
const html = iconSvg(Check, { variant: 'duo', label: 'Done' }) // 문자열 (서버 렌더링용)
registerIcons({ ArrowRight, Check })                       // <tobi-icon name="check"> 가 동작
```

스크립트 태그로는 전부(약 120 kB gzip):

```html
<script src="https://tobilife.github.io/tobiglass/tobiglass-icons.global.js"></script>
<tobi-icon name="sparkles"></tobi-icon>
<tobi-icon name="bell" variant="duo" size="20" label="알림"></tobi-icon>
<tobi-icon name="sun" tile data-glass-press></tobi-icon>
```

| `<tobi-icon>` 속성 | 하는 일 |
| --- | --- |
| `name` | kebab-case Lucide 이름. 옛 이름도 됩니다 |
| `size` | px 또는 CSS 길이. 기본 `1em`이라 글자 크기를 따릅니다 |
| `stroke`, `absolute` | 선 굵기(기본 1.75). `absolute`면 크기와 상관없이 화면상 굵기가 같습니다 |
| `variant="duo"` | 번짐 층을 더합니다 |
| `label` | `role="img"`와 이름을 줍니다. 없으면 스크린 리더에서 숨깁니다 |
| `tile` | 아이콘 두 배 크기의 둥근 타일과 `data-glass` (`tobiglass/auto`나 메인 스크립트가 있으면 유리) |

색은 `currentColor`입니다. 아이콘마다 파일도 있습니다: `api/v1/icons/<name>.svg`, 목록은 `api/v1/icons.json`.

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

## 모션

유리처럼 속성으로 씁니다. `prefers-reduced-motion`이면 아무것도 숨기거나 움직이지 않고, 스크립트가 없으면 내용은 그냥 보입니다.

```html
<section data-reveal>화면에 들어올 때 올라오며 나타납니다</section>
<ul data-reveal-stagger="70"><li>하나씩</li><li>차례로</li><li>나타납니다</li></ul>
<article data-glass data-tilt="6">포인터 쪽으로 기웁니다</article>
<strong data-count>$48,210</strong>
<a href="#" data-toast="문서를 엽니다">Docs</a>
```

| 속성 | 하는 일 |
| --- | --- |
| `data-reveal` | 뷰포트에 닿을 때 한 번 들어옵니다. `up`(기본), `down`, `left`, `right`, `scale`, `fade`. `data-reveal-delay="ms"`, `--reveal-duration`. |
| `data-reveal-stagger="ms"` | 자식들을 차례로 나타냅니다. |
| `data-tilt="도"` | 스프링으로 포인터를 따라 기웁니다. 하이라이트용 `--pointer-x`, `--pointer-y`를 줍니다. 마우스와 펜만. |
| `data-count="ms"` | 글자 안의 숫자까지 셉니다. 접두·접미, 소수 자리, 구분 쉼표를 유지합니다. |
| `data-toast="글"` | 누르면 토스트를 띄웁니다(`data-toast-type`, `data-toast-description`). 엘리먼트 번들이 필요합니다. |

유리를 품은 그릇은 움직이기만 하고 흐려지지 않습니다. 조상의 투명도가 1보다 작으면 그 안의 유리가 뒤 페이지를 보지 못하기 때문입니다. 스크립트에서는 `observeMotion()`을 씁니다(`tobiglass/auto`와 글로벌 번들이 대신 부릅니다).

## React

```tsx
import { Glass, useGlass } from 'tobiglass/react'

<Glass as="button" press glass={{ depth: 40 }} className="rounded-full px-6 h-12">저장</Glass>

const ref = useGlass<HTMLDivElement>({ bevel: 20 })
<div ref={ref} className="rounded-3xl p-6" />
```

서버 렌더링에 안전합니다. 유리는 요소가 마운트될 때 붙고, 요소가 바뀌면 새 요소로 옮겨 갑니다. 진입점이 `"use client"`로 시작하므로 Next.js 서버 컴포넌트에서 바로 import할 수 있습니다.

움직임 속성은 훅으로도 씁니다. `useReveal('up', { delay })`이나 `useTilt(8)`을 요소에 펼쳐 넣고(속성이 서버 마크업에도 들어갑니다), `usePress()`는 ref를 돌려주고, `useCountUp(1280)`은 요소가 화면에 들어오면 세기 시작하는 `{ ref, value }`를 돌려줍니다. `prefers-reduced-motion`이면 아무것도 숨기거나 움직이지 않습니다.

### 컴포넌트

`Switch`, `Slider`, `Checkbox`, `SegmentedControl`, `Button`은 동작(역할, 키보드, 폼 값, 라벨, RTL, 제어·비제어 상태)을 [UI SDK](https://www.npmjs.com/package/@ui-sdk/react)에서, 겉모습은 `<tobi-*>` 엘리먼트와 같은 스킨에서 가져옵니다. React 19와 `@ui-sdk/react`, `@ui-sdk/core`(`>=0.1.0-beta.25 <0.2.0`)가 필요하며, 둘은 선택 피어 의존성이라 이 진입점을 쓸 때만 설치하면 됩니다. UI SDK가 세그먼트 컨트롤을 아직 실험 단계로 두므로 `SegmentedControl`은 UI SDK 판에 따라 바뀔 수 있고, 문서 페이지에도 그렇게 적혀 있습니다.

```tsx
import { Switch } from 'tobiglass/react/switch'
import { Slider } from 'tobiglass/react/slider'
import { SegmentedControl, SegmentedControlItem } from 'tobiglass/react/segmented-control'

<label>Wi-Fi <Switch name="wifi" checked={on} onCheckedChange={setOn} /></label>
<Slider name="volume" defaultValue={40} aria-label="음량" />
<SegmentedControl name="view" defaultValue="list" aria-label="보기">
  <SegmentedControlItem value="list">목록</SegmentedControlItem>
  <SegmentedControlItem value="grid">격자</SegmentedControlItem>
</SegmentedControl>
```

props는 UI SDK의 것(`checked`, `onCheckedChange`, `value`, `onValueChange`, `render` 등)에 `glass`(유리 옵션 또는 `false`), `motion`(`false`면 스프링 없음), `Button`에는 `press`를 더했습니다. 컴포넌트마다 스타일시트를 React 19를 통해 `<head>`에 한 번 넣으므로, 서버에서 렌더한 마크업도 수화 전부터 모양이 맞습니다. 엘리먼트와 다른 점: React `Switch`는 클릭과 키보드로 바뀌지만 손잡이를 끌어서 바꾸지는 않고, `Slider`는 손잡이 하나짜리 가로형이며, UI SDK는 세그먼트 컨트롤을 실험 단계로 표시합니다.

템플릿에서 가져온 컴포넌트도 있습니다: `Toggle`과 `ToggleGroup`, `Badge`, `Card`, `Input`·`Textarea`와 함께 쓰는 `Field`, `RadioGroup`, `Accordion`, `Dialog`, `Drawer`, `toast()`와 함께 쓰는 `Toaster`, `Select`, `TagInput`, `Stepper`, `Kbd`, `Menu`, `Popover`, `Progress`, `Tabs`(고른 탭 아래로 유리 렌즈가 미끄러집니다), `Tooltip`, `Combobox`, `DatePicker`, `Carousel`(슬라이드 위에 둥근 유리 화살표). 선택·콤보박스 목록, 메뉴, 팝오버, 툴팁, 날짜 고르기의 달력은 최상위 레이어(top layer)에 유리 패널로 열리고, `--popup-tint` 하나로 함께 색을 바꿉니다. 모두 같은 색 토큰(`--tobi-accent`, `--tobi-panel`, `--tobi-ink` 등, `light-dark()`)을 쓰므로 `:root`에 이 값만 바꾸면 한꺼번에 다시 꾸밀 수 있습니다. 움직임도 같은 방식입니다: 체크박스, 라디오, 글자 입력 칸은 페이지가 `--tobi-dur-1`, `--tobi-dur-2`, `--tobi-ease-out`, `--tobi-ease-spring`을 정하면 그 값을 쓰고, 정하지 않으면 원래 타이밍을 지킵니다.

```tsx
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from 'tobiglass/react/dialog'
import { Toaster, toast } from 'tobiglass/react/toast'

<Dialog>
  <DialogTrigger>삭제</DialogTrigger>
  <DialogContent>
    <DialogTitle>이 파일을 지울까요?</DialogTitle>
    <DialogClose onClick={() => toast.success('지웠습니다')}>삭제</DialogClose>
  </DialogContent>
</Dialog>
<Toaster />
```

컴포넌트마다 살아 있는 예제, props, 쓰기 좋은 곳과 피할 곳을 담은 페이지가 [tobilife.github.io/tobiglass/components](https://tobilife.github.io/tobiglass/components/)에 있습니다. 사이트는 [shadcn](https://ui.shadcn.com/docs/registry) 레지스트리이기도 합니다: `npx shadcn@latest add https://tobilife.github.io/tobiglass/r/dialog.json`은 `tobiglass` 패키지의 컴포넌트를 다시 내보내는 `components/ui/glass-dialog.tsx`를 만들고 패키지를 설치합니다. 그래서 tobiglass가 npm에 올라간 뒤부터 동작합니다.

커스텀 엘리먼트는 React 19에서 일반 태그처럼 씁니다. JSX 타입이 필요하면 프로젝트 어디에든 한 번만 적습니다.

```ts
import type {} from 'tobiglass/elements/jsx'
```

## 템플릿

[![템플릿 갤러리](docs/templates.png)](https://tobilife.github.io/tobiglass/templates/)

[갤러리](https://tobilife.github.io/tobiglass/templates/)에서 바로 복사해 쓰는 페이지입니다. 각각 HTML 파일 하나로 독립해 있고, 라이트·다크 테마, 휴대폰 배치, 키보드를 지원하고, 들어오는 움직임과 호버 반응이 있으며(줄인 움직임 설정을 따릅니다), 모든 컨트롤이 눌렀을 때 실제로 반응합니다.

| 분류 | 들어 있는 것 |
| --- | --- |
| Marketing | 히어로, 기능 소개, 후기, 요금표, FAQ, 대기 명단, 푸터, 변경 기록 |
| Auth, Forms | 로그인·가입, 인증 코드, 비밀번호 재설정, 주소, 문의, 단계별 폼, 설문 |
| App | 채팅, 받은편지함, 달력, 칸반, 메모, 파일, 날씨, 플레이어, 대시보드 |
| Navigation, Feedback | 커맨드 팔레트, 사이드바, 탭, 시트, 토스트, 알림, 빈 상태·오류 화면 |
| Commerce, Content, Data | 쇼핑 페이지, 글, 갤러리, 차트, 표, 상태 페이지 |

갤러리에서 검색과 분류 필터로 전체 목록을 볼 수 있고, [`catalog.json`](https://tobilife.github.io/tobiglass/api/v1/catalog.json)이 같은 목록의 기계용 버전입니다.

카드의 **Copy code**는 파일을 그대로 줍니다. **Copy prompt**는 같은 코드에 AI 코딩 도구용 이식 지침을 붙여 줍니다. 붙여 넣고 `[where it goes in my app]`만 채워 보내면 됩니다.

템플릿은 `templates/NN-slug.html`이고 첫 줄이 메타데이터입니다. `npm run build:site`는 바깥 자원을 부르거나, 두 테마 중 하나가 없거나, 줄인 움직임 규칙 없이 애니메이션하거나, 들어오는 움직임이 없거나, 인라인 이벤트 핸들러를 쓰거나, `alt` 없는 이미지가 있는 템플릿을 거부합니다. 그다음 브라우저 테스트가 모든 템플릿을 두 테마로, 휴대폰 크기 화면에서 열고, 더 넓은 글꼴로 너비를 다시 확인하고, 버튼과 링크를 전부 눌러 봅니다. 눌러도 아무 일이 없는 컨트롤이 하나라도 있으면 빌드가 실패합니다. 전체 규칙은 [`docs/templates-authoring.md`](docs/templates-authoring.md)에 있고, `node scripts/check-template.mjs templates/<파일>`로 파일 하나만 검사할 수 있습니다.

## AI 코딩 에이전트에서 쓰기

- [`llms.txt`](https://tobilife.github.io/tobiglass/llms.txt): API 설명과 전체 템플릿 목록.
- [`api/v1/catalog.json`](https://tobilife.github.io/tobiglass/api/v1/catalog.json): 카탈로그. 항목마다 코드(`api/v1/t/NN.html`)와 프롬프트(`api/v1/t/NN.prompt.txt`) 주소가 있습니다.
- [`skills/tobiglass/SKILL.md`](skills/tobiglass/SKILL.md): 스킬을 지원하는 에이전트용. 무엇을 언제 쓰고 무엇을 하면 안 되는지.

### 새 페이지 디자인: `tobiglass-design`

[`skills/tobiglass-design/`](skills/tobiglass-design/SKILL.md)은 [hallmark](https://github.com/Nutlope/hallmark)를 본뜬 디자인 스킬입니다. 에이전트가 이 스타일로 새 페이지를 만들되, 매번 같은 페이지로 수렴하지 않게 합니다.

```sh
npx skills add tobilife/tobiglass --skill tobiglass-design
```

- **테마**는 레이아웃이 아니라 재료입니다: `light-dark()` 토큰, 장면(유리가 굴절시킬 선명한 디테일의 인라인 SVG), 유리 설정, 글꼴, 컨트롤, 모션, 말투. `theme.mjs deal`이 프롬프트에 맞고 최근 빌드와 다른 테마 셋을 내놓습니다. 테마마다 라이트·다크 미리보기 그림이 있습니다.
- **구조**: `theme.mjs draw`가 페이지 구조, 히어로, 내비, 푸터, 유리를 둘 곳, 뺄 섹션 둘을 뽑습니다.
- **바닥 규칙**: 모든 페이지가 지키는 열네 가지(토큰만 사용, 두 테마, 장면 위의 유리, 실제로 반응하는 컨트롤, 가로 스크롤 없음, 사실은 지어내지 않음). `lint.mjs <page> --render`가 소스와 Chromium(여덟 가지 폭, 두 테마, 반응 없는 컨트롤 포함)에서 검사합니다.
- **게이트**: 고치거나 스탬프에 면제 사유를 적는 Reflex 검사(아이브로 라벨, 아이콘 카드 셋, 지어낸 수치, 온통 유리)와 넘기기 전에 답하는 Finish 검사.

[`examples/tidal`](skills/tobiglass-design/examples/tidal/index.html)은 이 스킬로 만든 페이지입니다. lint를 통과하며 단위 테스트에 들어 있습니다.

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
