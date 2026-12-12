[🇺🇸 English](README.md) · [🇰🇷 한국어](README.ko.md)

# tobiGlass

[![CI](https://github.com/tobilife/tobiglass/actions/workflows/ci.yml/badge.svg)](https://github.com/tobilife/tobiglass/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**웹을 위한 진짜 리퀴드 글래스.** 스넬의 법칙으로 계산한 변위 맵으로, 유리 뒤에 있는 화면을 실시간으로 굴절시킵니다. React 컴포넌트, 커스텀 엘리먼트, 평범한 HTML 속성으로 쓸 수 있고 런타임 의존성은 없습니다.

[![tobiGlass 사이트 둘러보기: 실제 페이지를 굴절시키는 유리 렌즈, 컴포넌트 문서, 템플릿 갤러리](docs/tour.webp)](https://tobilife.github.io/tobiglass/)

**[웹사이트](https://tobilife.github.io/tobiglass/)** · **[컴포넌트](https://tobilife.github.io/tobiglass/components/)** · **[템플릿](https://tobilife.github.io/tobiglass/templates/)** · **[아이콘](https://tobilife.github.io/tobiglass/icons/)** · **[llms.txt](https://tobilife.github.io/tobiglass/llms.txt)**

## 무엇이 들어 있나

- **굴절하는 유리.** Chromium에서는 `backdrop-filter: url(#filter)`로 컴포지터가 실제 배경을 굽히므로 비디오, 캔버스, iframe, 애니메이션까지 함께 굽습니다. Safari와 Firefox는 그 엔진에서만 불러오는 작은 WebGL2 청크로 같은 광학을 그립니다.
- **React 컴포넌트 40개.** 키보드, 역할, 폼 값, 라벨, RTL 같은 동작은 [UI SDK](https://www.npmjs.com/package/@ui-sdk/react)에서 가져옵니다. 컴포넌트마다 import가 하나이고, 자체 코드는 gzip 기준 3 kB 안팎입니다.
- **프레임워크 없이도.** 아무 요소에나 `data-glass`를 붙이면 되고, `<tobi-*>` 커스텀 엘리먼트는 폼 안에서 그대로 동작합니다.
- **바로 복사해 쓰는 페이지 302개.** [템플릿 갤러리](https://tobilife.github.io/tobiglass/templates/)에 있고, 각각 라이트·다크 테마를 갖춘 HTML 파일 하나입니다.
- **Lucide 아이콘 전부와 직접 그린 아이콘.** 조금 가는 선과 선택형 번짐으로 그렸고, Tailwind 유틸리티와 모션 속성도 들어 있습니다.
- **기본이 접근성.** 동작 줄이기, 투명도 줄이기, 강제 색상 설정을 모두 따릅니다.

## 빠르게 시작하기

### HTML, 빌드 없이

```html
<script src="https://tobilife.github.io/tobiglass/tobiglass.global.js"></script>

<nav data-glass style="border-radius: 999px">…</nav>
<button data-glass data-glass-press style="border-radius: 999px">시작하기</button>
<tobi-switch name="wifi" checked></tobi-switch>
```

파일 하나, gzip 기준 약 21 kB입니다. `data-glass` 요소를 모두 유리로 바꾸고, `<tobi-*>` 엘리먼트를 등록하고, API를 `window.TobiGlass`로 내놓습니다.

### React

```tsx
import { Glass } from 'tobiglass/react'
import { Switch } from 'tobiglass/react/switch'
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from 'tobiglass/react/dialog'
import { Toaster, toast } from 'tobiglass/react/toast'

export function Example() {
  return (
    <>
      <Glass as="button" press className="rounded-full px-6 h-12">저장</Glass>
      <label>Wi-Fi <Switch name="wifi" defaultChecked /></label>

      <Dialog>
        <DialogTrigger>삭제</DialogTrigger>
        <DialogContent>
          <DialogTitle>이 파일을 삭제할까요?</DialogTitle>
          <DialogClose onClick={() => toast.success('삭제했습니다')}>삭제</DialogClose>
        </DialogContent>
      </Dialog>
      <Toaster />
    </>
  )
}
```

모든 엔트리는 `"use client"`로 시작하고 서버 렌더링에도 안전해서, Next.js 서버 컴포넌트에서 불러와도 됩니다.

## 설치

tobiglass는 **아직 npm에 올라가 있지 않아서** 지금은 `npm install tobiglass`와 `npx shadcn add`가 동작하지 않습니다. 배포 전까지는 이렇게 쓰세요.

- **스크립트 태그:** 위처럼 `https://tobilife.github.io/tobiglass/tobiglass.global.js`를 씁니다.
- **패키지:** 이 저장소를 클론하고 `npm install && npm run build`를 실행한 뒤 `dist/`를 씁니다.

| Import | 주는 것 |
| --- | --- |
| `tobiglass` | `attachGlass`, `attachPress`, `observeGlass`, `setRefractionBackend`, 광학·스프링 도우미. 부수 효과 없음. |
| `tobiglass/auto` | 문서 안의 `data-glass` 요소를 지금과 나중 모두 유리로 바꿉니다. |
| `tobiglass/elements` | `<tobi-*>` 엘리먼트를 등록하고 `toast`를 내보냅니다. |
| `tobiglass/react` | `Glass`, `useGlass`, 모션 훅 `usePress`, `useReveal`, `useTilt`, `useCountUp`. React 18 이상. |
| `tobiglass/react/<name>` | 엔트리마다 컴포넌트 하나([아래 목록](#컴포넌트)). React 19와 `@ui-sdk/react`, `@ui-sdk/core` `>=0.1.0-beta.25 <0.2.0`(선택형 peer 의존성). |
| `tobiglass/tailwind`, `tobiglass/tailwind.css` | Tailwind v3 플러그인과 v4 스타일시트. |
| `tobiglass/icons` | 트리 셰이킹되는 이름 있는 export로 된 Lucide 아이콘과 tobiglass 자체 아이콘. |
| `tobiglass/elements/jsx` | 타입만: React JSX용 `<tobi-*>` 태그 선언. |

## 컴포넌트

이름을 누르면 웹사이트의 해당 페이지로 갑니다. 페이지마다 라이브 예제, props, 언제 쓰는지가 있습니다.

| 그룹 | 컴포넌트 |
| --- | --- |
| 동작 | [Button](https://tobilife.github.io/tobiglass/components/button/), [Icon button](https://tobilife.github.io/tobiglass/components/icon-button/), [Button group](https://tobilife.github.io/tobiglass/components/button-group/), [Toggle과 toggle group](https://tobilife.github.io/tobiglass/components/toggle/) |
| 선택 | [Switch](https://tobilife.github.io/tobiglass/components/switch/), [Checkbox](https://tobilife.github.io/tobiglass/components/checkbox/), [Radio group](https://tobilife.github.io/tobiglass/components/radio-group/), [Segmented control](https://tobilife.github.io/tobiglass/components/segmented-control/)(실험적), [Select](https://tobilife.github.io/tobiglass/components/select/), [Tabs](https://tobilife.github.io/tobiglass/components/tabs/) |
| 입력 | [Slider](https://tobilife.github.io/tobiglass/components/slider/), [Field](https://tobilife.github.io/tobiglass/components/field/), [Input](https://tobilife.github.io/tobiglass/components/input/), [Textarea](https://tobilife.github.io/tobiglass/components/textarea/), [Tag input](https://tobilife.github.io/tobiglass/components/tag-input/), [Stepper](https://tobilife.github.io/tobiglass/components/stepper/), [Combobox](https://tobilife.github.io/tobiglass/components/combobox/), [Date picker](https://tobilife.github.io/tobiglass/components/date-picker/) |
| 내비게이션 | [Breadcrumb](https://tobilife.github.io/tobiglass/components/breadcrumb/) |
| 오버레이 | [Dialog](https://tobilife.github.io/tobiglass/components/dialog/), [Drawer](https://tobilife.github.io/tobiglass/components/drawer/), [Menu](https://tobilife.github.io/tobiglass/components/menu/), [Popover](https://tobilife.github.io/tobiglass/components/popover/), [Tooltip](https://tobilife.github.io/tobiglass/components/tooltip/) |
| 피드백 | [Toast](https://tobilife.github.io/tobiglass/components/toast/), [Progress](https://tobilife.github.io/tobiglass/components/progress/), [Alert](https://tobilife.github.io/tobiglass/components/alert/), [Banner](https://tobilife.github.io/tobiglass/components/banner/), [Skeleton](https://tobilife.github.io/tobiglass/components/skeleton/), [Spinner](https://tobilife.github.io/tobiglass/components/spinner/), [Empty state](https://tobilife.github.io/tobiglass/components/empty-state/) |
| 표시 | [Badge](https://tobilife.github.io/tobiglass/components/badge/), [Card](https://tobilife.github.io/tobiglass/components/card/), [Accordion](https://tobilife.github.io/tobiglass/components/accordion/), [Kbd](https://tobilife.github.io/tobiglass/components/kbd/), [Carousel](https://tobilife.github.io/tobiglass/components/carousel/), [Avatar](https://tobilife.github.io/tobiglass/components/avatar/), [Avatar group](https://tobilife.github.io/tobiglass/components/avatar-group/), [Stat](https://tobilife.github.io/tobiglass/components/stat/) |
| 레이아웃 | [Separator](https://tobilife.github.io/tobiglass/components/separator/) |
| 데스크톱 | [Window](https://tobilife.github.io/tobiglass/components/window/), [Dock](https://tobilife.github.io/tobiglass/components/dock/), [Control tile](https://tobilife.github.io/tobiglass/components/control-tile/), [Liquid meter](https://tobilife.github.io/tobiglass/components/liquid-meter/) |

props는 UI SDK를 따릅니다(`checked`, `onCheckedChange`, `value`, `onValueChange`, `render`, …). tobiglass가 더하는 것은 `glass`(유리 옵션 또는 `false`), `motion`(`false`면 스프링 끔), `press`뿐입니다. 모든 컴포넌트가 `light-dark()`로 된 색 토큰(`--tobi-accent`, `--tobi-panel`, `--tobi-ink`, …)을 함께 쓰므로 `:root`에서 바꾸면 전부 함께 바뀝니다. 팝업은 최상위 레이어에 열리고 `--popup-tint`를 함께 씁니다.

## 아무 요소나 유리로

```html
<div data-glass class="card">…</div>
<button data-glass data-glass-press>저장</button>
<div data-glass="frost">항상 서리 유리</div>
```

요소는 그대로입니다. `<button>`은 키보드, 포커스, 폼 동작을 유지합니다. 유리는 요소의 크기와 `border-radius`를 따르고, 나머지는 모두 CSS 속성입니다.

| 속성 | 기본값 | 뜻 |
| --- | --- | --- |
| `--glass-bevel` | `16` | 굽는 테두리의 너비, px |
| `--glass-depth` | `24` | 유리 두께, px. 클수록 더 굽습니다. |
| `--glass-ior` | `1.5` | 굴절률 |
| `--glass-profile` | `convex` | `convex`, `circle`, `lip` |
| `--glass-dispersion` | `0` | 0~0.5, 테두리에서 색을 나눕니다 |
| `--glass-blur` | `0.5` | 서리, px |
| `--glass-saturate` | `1.4` | 배경 채도 |
| `--glass-brightness` | `1.03` | 배경 밝기 |
| `--glass-specular` | `0.6` | 테두리 빛, 0~1 |
| `--glass-light` | `315` | 빛의 방향, 위에서 시계 방향 각도 |
| `--glass-tint` | `rgb(255 255 255 / .1)` | 유리 몸체의 색 |
| `--glass-shadow` | 부드러운 그림자 | 아무 `box-shadow` |
| `--glass-mode` | `auto` | `auto`, `refract`, `webgl`, `frost`, `off` |

실행 중에 `--glass-*` 속성을 바꿨다면 `glassOf(element)?.refresh()`를 호출하세요. 크기 변화는 알아서 따라갑니다. 스크립트에서도 같은 옵션을 씁니다(스크립트가 CSS보다, CSS가 기본값보다 우선).

```ts
import { attachGlass, attachPress } from 'tobiglass'

const glass = attachGlass(element, { depth: 40, dispersion: 0.1 })
glass.update({ depth: 60 })
await glass.ready // 굴절이 켜지면 resolve
glass.destroy()

attachPress(button) // 젤처럼 눌림: 부풀고, 드래그를 따라가고, 튕겨 돌아옵니다
```

## 브라우저 지원

| 엔진 | 결과 |
| --- | --- |
| Chromium (Chrome, Edge, Android) | 실제 배경의 실시간 굴절, 선택형 색수차 |
| Safari 17+, Firefox 105+, 모든 iOS 브라우저 | 다시 그린 페이지 그림 위의 WebGL2 굴절, 같은 블러·틴트·테두리 빛 |
| WebGL2 없음, 컨텍스트 손실, 투명도 줄이기, 강제 색상 | 서리 유리: 블러, 채도, 테두리 빛. 굴절 없음 |
| `backdrop-filter` 자체가 없음 | 틴트와 테두리 빛만 |

`backdrop-filter` 안에서 SVG 필터를 그리는 엔진은 Chromium뿐이라, 실제 페이지를 굽히는 것도 Chromium뿐입니다. 다른 엔진에서는 유리가 서리 유리로 시작하고, 첫 유리가 생길 때 별도 청크(`tobiglass.webgl.global.js`, gzip 약 12 kB)를 불러옵니다. 이 청크는 유리 뒤 영역을 Canvas 2D로 다시 그리고, 공유 WebGL2 컨텍스트 하나에서 굽힙니다. 크기 변화, DOM·스타일 변화, 이미지·폰트 로드, 애니메이션 끝처럼 그림이 바뀔 수 있을 때만 다시 그리고, 페이지 스크롤에는 다시 그리지 않습니다. 재생 중인 `<video>`와 `data-glass-source`를 붙인 `<canvas>`는 매 프레임 다시 그립니다.

다시 그린 그림은 근사치입니다. 배경과 그라디언트, 테두리, 텍스트, 이미지, 같은 출처 또는 CORS 비디오·캔버스, 불투명도, 잘림, 쌓임 순서는 들어갑니다. 박스·텍스트 그림자, `::before`와 `::after`, 회전과 기울이기, 마스크와 `clip-path`, 인라인 SVG, iframe, CORS 없는 다른 출처 이미지, 블렌드 모드, 폼 컨트롤의 기본 모양, 다른 유리는 빠집니다.

`setRefractionBackend('frost')`는 WebGL 경로를 모든 곳에서 끄고, `'webgl'`은 테스트용으로 Chromium에서도 이 경로를 씁니다. 스크립트 태그에 `data-webgl="off"`를 붙이면 `'frost'`와 같습니다.

## 성능

아래 수치는 이 저장소의 CI가 헤드리스 Chromium에서 잰 값입니다.

| 항목 | 결과 |
| --- | --- |
| 스크립트 태그 번들 | gzip 20.7 kB (예산 22 kB) |
| WebGL 청크, 다른 엔진에서만 | gzip 11.8 kB (예산 14 kB) |
| React 컴포넌트 하나의 자체 코드 | 예산 gzip 3 kB (Date picker와 Dock 3.5 kB, Alert와 Banner 3.25 kB, Window 4.25 kB), CI가 매번 확인 |
| 900×500 패널, 붙이고 굴절할 때까지 | 7.8 ms (15회 중앙값) |
| 그 패널의 굴절 맵 | 모서리와 가장자리 조각으로 약 360,000 픽셀 대신 약 7,000 픽셀 |
| 갤러리 스크롤 프레임당 컴포지터 시간 | 29 ms에서 4 ms로 (1600×1000, 장치 픽셀 비율 2) |

필터가 걸린 유리는 프레임마다 GPU에 패스를 하나 더 쓰게 하므로, tobiglass는 전체 양을 제한합니다. 화면에서 한 뷰포트보다 멀리 있는 유리는 돌아올 때까지 필터를 내려놓습니다. 한 번에 필터가 걸리는 유리 면적은 최대 1.5 뷰포트이고 작은 면부터 채우며, 프레임이 늦으면 한도를 낮춥니다(`setGlassBudget`). 페이지를 스크롤하는 동안 유리는 흐림·색·테두리 빛은 그대로 두고 휘지 않다가, 스크롤이 멈추고 0.25초 뒤에 다시 휩니다. 움직이는 동안에는 가장자리 휨이 잘 보이지 않는데 프레임마다 드는 비용은 가장 크기 때문입니다(`setGlassScrollPause(ms)`, `0`이면 늘 휩니다). 함께 붙은 유리는 한 번에 재고 한 번에 씁니다. 한 화면의 유리는 수백 개가 아니라 수십 개 정도로 두세요.

## 그 밖에 들어 있는 것

**커스텀 엘리먼트.** `<tobi-switch>`, `<tobi-checkbox>`, `<tobi-slider>`, `<tobi-segmented>`는 폼과 연결됩니다. `FormData`에 들어가고, 폼과 함께 초기화되고, 자기 `<label>`에 반응합니다. `<tobi-dialog>`는 기본 `<dialog>`를 감싸고, `<tobi-toaster>`와 `toast()`는 알림을 띄웁니다.

```html
<tobi-dialog id="confirm" label="파일을 삭제할까요?">
  <h2>이 파일을 삭제할까요?</h2>
  <button data-close="cancel">취소</button>
  <button data-close="delete">삭제</button>
</tobi-dialog>
```

**Tailwind CSS.** 기본 스타일이 `@layer base`에 있어서 유틸리티가 항상 이기고, 유리는 `rounded-*`에서 모양을 가져옵니다.

```css
@import "tailwindcss";
@import "tobiglass/tailwind.css";
```

```html
<nav class="tobi-glass glass-depth-32 glass-tint-white/10 rounded-full px-6 py-3">…</nav>
```

**아이콘.** [Lucide](https://lucide.dev) 아이콘 전부(ISC 라이선스)와 같은 격자에 직접 그린 tobiglass 아이콘(MIT, 예: `window-sunk`, `porthole`, `tide-gauge`)을 1.75 선, 선택형 `duo` 번짐, 유리 타일로 그립니다. `tobiglass/icons`에서 쓰는 것만 import하거나, `tobiglass-icons.global.js`를 불러 `<tobi-icon name="sparkles">`로 씁니다. [둘러보기](https://tobilife.github.io/tobiglass/icons/)

**모션.** `data-reveal`, `data-reveal-stagger`, `data-tilt`, `data-count`, `data-toast`로 스크립트 없이 등장, 포인터 기울임, 숫자 세기, 토스트를 붙입니다. React에서는 `useReveal`, `useTilt`, `useCountUp`, `usePress`로 씁니다.

**템플릿.** 마케팅, 인증, 폼, 앱, 내비게이션, 피드백, 커머스, 콘텐츠, 데이터, 데스크톱 10개 분류에 302개 페이지가 있습니다. 모두 라이트·다크 테마, 휴대폰 레이아웃, 키보드 지원, 실제로 반응하는 컨트롤을 갖췄습니다. [갤러리](https://tobilife.github.io/tobiglass/templates/)의 카드마다 **Copy code**는 파일을, **Copy prompt**는 AI 코딩 도구용 안내가 붙은 코드를 줍니다.

**AI 코딩 에이전트용.** [`llms.txt`](https://tobilife.github.io/tobiglass/llms.txt)가 API를 설명하고, [`api/v1/catalog.json`](https://tobilife.github.io/tobiglass/api/v1/catalog.json)이 모든 템플릿을 나열합니다. 저장소에는 라이브러리를 쓰는 [`skills/tobiglass`](skills/tobiglass/SKILL.md)와 이 스타일로 새 페이지를 디자인하는 [`skills/tobiglass-design`](skills/tobiglass-design/SKILL.md) 스킬이 있습니다.

## 접근성

- `prefers-reduced-motion`이면 스프링과 등장 효과가 돌지 않습니다.
- `prefers-reduced-transparency`이면 유리가 불투명한 면이 됩니다(`--glass-solid`, 기본 `Canvas`).
- `forced-colors`이면 시스템 색과 실제 테두리가 유리를 대신합니다.
- 컨트롤은 기본 역할과, 필요한 곳의 로빙 탭 스톱을 유지하고 `dir="rtl"`을 따릅니다.
- 유리는 대비를 대신 확인해 주지 않습니다. 복잡한 배경 위의 글자는 읽힐 만큼 진한 틴트나 서리가 필요합니다.

## 알려진 한계

- **유리 안의 유리**는 페이지가 아니라 유리 부모의 내용만 봅니다. `backdrop-filter`가 부모를 배경 루트로 만들기 때문입니다. 형제 요소로 두세요.
- **굴절은 요소 아래에 있는 것만 읽습니다.** 테두리가 자기 상자 밖의 픽셀을 끌어오지는 못합니다.
- **타원 모서리**(`border-radius: 40px / 20px`)는 첫 값을 쓴 원형 모서리로 다룹니다.
- **Chromium 밖에서는** 다시 그린 페이지 그림을 굽히므로, [브라우저 지원](#브라우저-지원)에 적은 빈틈이 있습니다.
- **헤드리스 스크린샷**을 장치 픽셀 비율 1보다 큰 상태에서 `clip`으로 찍으면 Chromium이 필터를 빼먹습니다. 페이지 전체를 찍고 잘라내세요.

## 기여하기

```sh
npm install
npx playwright install chromium
npm run check   # 타입 검사, 단위 테스트, 빌드, 사이트 빌드, 브라우저 테스트, 크기 예산
```

`src/core`는 DOM 없는 순수 수학이고, `src/dom`이 이를 요소에 붙이며, `src/webgl`은 다른 엔진용 렌더러, `src/elements`와 `src/react`는 그 위에 있습니다. `templates/`와 `site/`가 웹사이트를 만듭니다. 위 영상은 [`scripts/tour`](scripts/tour)가 실제 사이트를 찍은 화면으로 [fframes](https://github.com/dmtrKovalenko/fframes)를 써서 만듭니다. [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md), [변경 기록](CHANGELOG.md)을 읽어 주세요.

## 라이선스

[MIT](LICENSE)
