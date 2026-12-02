# ko-pdf-down

**설정 없이 깔끔한 한국어 PDF.** 버튼 하나로 HTML을 PDF로 내려받는 React 컴포넌트 / 함수입니다.
Clean Korean PDFs from HTML with zero configuration — a React download button and helper.

**[▶ 라이브 데모 (Playground)](https://go-deungeo-lab.github.io/ko-pdf-down/?path=/story/playground-pdf-test--playground)** — 설치 없이 브라우저에서 바로 PDF를 만들어 보세요.

![html2pdf.js / react-to-pdf 기본 설정과 ko-pdf-down 비교](https://raw.githubusercontent.com/Go-deungeo-Lab/ko-pdf-down/main/docs/comparison.png)

## 왜 ko-pdf-down인가요?

html2pdf.js, react-to-pdf 같은 HTML → PDF 라이브러리도 한글은 잘 나옵니다. 모두 화면을 이미지로 캡처하는 방식이기 때문입니다. (한글이 깨지는 건 jsPDF `text()`처럼 PDF에 글자를 직접 쓰는 방식입니다.)

차이는 **한국어 문서에 맞춘 기본값**에 있습니다. 위 이미지는 같은 HTML을 각 라이브러리의 기본 설정으로 변환한 실제 결과입니다.

| | html2pdf.js · react-to-pdf (기본 설정) | ko-pdf-down |
|---|---|---|
| 한글 출력 | ✅ | ✅ |
| 줄 끝 줄바꿈 | 글자 단위 ("국 / 민으로부터") | **단어 단위** (`word-break: keep-all`) |
| 페이지 경계 | 고정 높이로 잘라 글자가 반으로 잘림 | **빈 줄을 찾아 줄 사이에서** 넘김 |
| 기본 글꼴 | 브라우저 기본 | 한글 폰트 우선 (Noto Sans KR → Apple SD Gothic Neo → 맑은 고딕 → 나눔고딕) |
| 여러 웹폰트 | 직접 로딩 관리 | `style.fonts`에 등록하면 로딩까지 처리 |
| 다운로드 버튼 | 직접 구현 | 로딩 상태 · 콜백 · 디자인 variant 포함 |

> 다른 라이브러리도 CSS에 `word-break: keep-all`을 넣거나 page-break 옵션을 조정하면 비슷하게 만들 수 있습니다. ko-pdf-down은 그런 설정 없이 **처음부터** 한국어 문서가 깔끔하게 나오도록 만든 라이브러리입니다.

## Features

- **한국어 기본값**: 단어 단위 줄바꿈, 한글 폰트 우선 글꼴
- **여러 페이지 자동 분할**: 긴 내용은 줄 사이에서 끊어 여러 페이지로 나눕니다
- **여러 폰트**: 웹폰트를 여러 개 등록하고 요소마다 골라 쓸 수 있습니다 (로딩 완료 후 캡처)
- **바로 쓰는 버튼**: 로딩 상태, 시작/완료/에러 콜백, 4가지 variant · 3가지 size. 별도 CSS 없이 동작합니다
- **최신 CSS 지원**: `oklch()`, `color-mix()` 등 Tailwind v4가 쓰는 색상 문법도 렌더링됩니다 (html2canvas-pro 사용)
- **Blob 반환**: 다운로드 없이 미리보기 · 서버 업로드에 사용할 수 있습니다
- **TypeScript 타입 포함**, ESM / CommonJS 모두 지원, React 16.8 ~ 19

## Installation

```bash
npm install ko-pdf-down
```

## Usage

### 버튼 컴포넌트

```tsx
import { PdfDownloadButton } from 'ko-pdf-down';

const App = () => (
  <PdfDownloadButton
    text="PDF 다운로드"
    fileName="example.pdf"
    content="<h1>안녕하세요!</h1><p>한글 PDF 테스트입니다.</p>"
    style={{
      fontSize: 12,
      lineHeight: 1.5,
      margin: 20,
      headerText: '문서 제목',
      footerText: '© 2026 My Company'
    }}
    variant="primary"
    size="md"
    onDownloadComplete={() => console.log('완료')}
    onError={(e) => console.error(e)}
  />
);
```

### 함수로 직접 호출

```ts
import { generatePdf } from 'ko-pdf-down';

await generatePdf({
  content: '<p>안녕하세요</p>',
  fileName: 'report.pdf',
  style: { pageSize: 'a4', orientation: 'portrait' }
});

// 다운로드하지 않고 Blob만 받기 (미리보기, 서버 업로드 등)
const blob = await generatePdf({ content, fileName: 'report.pdf', autoDownload: false });
```

### 여러 폰트 사용하기

`style.fonts`에 웹폰트 파일을 여러 개 등록하고, `fontFamily`(기본 글꼴)나 `content` 안의 `style="font-family: ..."`로 골라 쓰면 됩니다. PDF를 만들기 전에 폰트를 모두 불러온 뒤 캡처하므로, 폰트가 늦게 적용되어 기본 폰트로 찍히는 문제가 없습니다.

```tsx
import { PdfDownloadButton, type PdfFont } from 'ko-pdf-down';

const fonts: PdfFont[] = [
  { family: 'Nanum Myeongjo', src: '/fonts/NanumMyeongjo-Regular.woff2', weight: 400 },
  { family: 'Nanum Myeongjo', src: '/fonts/NanumMyeongjo-Bold.woff2', weight: 700 },
  { family: 'Black Han Sans', src: '/fonts/BlackHanSans-Regular.woff2' }
];

<PdfDownloadButton
  fileName="report.pdf"
  style={{ fonts, fontFamily: "'Nanum Myeongjo', serif" }}
  content={`
    <h1 style="font-family: 'Black Han Sans'">제목은 검은고딕</h1>
    <p>본문은 기본 글꼴(나눔명조)</p>
    <p style="font-weight: 700">굵은 나눔명조</p>
  `}
/>
```

- `src`는 woff2 / woff / ttf / otf 파일 URL입니다. 다른 도메인의 파일이면 CORS 허용이 필요합니다. 사용자가 고른 파일은 `URL.createObjectURL(file)`로 넘기면 됩니다.
- 한 폰트가 한글/영문 서브셋 파일로 나뉘어 있다면(예: `@fontsource`) 파일마다 `unicodeRange`를 지정해 같은 `family`로 등록하세요.
- `loadFonts(fonts)`를 미리 호출해 두면 첫 다운로드가 더 빨라집니다.

## Props

| Prop | Type | Default | 설명 |
|---|---|---|---|
| `content` | `string` | (필수) | PDF 본문 (HTML 문자열, `\n`은 줄바꿈으로 변환) |
| `fileName` | `string` | `'document.pdf'` | 저장될 파일명 |
| `text` | `string` | `'PDF 다운로드'` | 버튼 텍스트 |
| `style` | `PdfGeneratorOptions['style']` | `{}` | PDF 스타일 (아래 표 참고) |
| `variant` | `'primary' \| 'secondary' \| 'outline' \| 'gradient'` | `'primary'` | 버튼 스타일 |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | 버튼 크기 |
| `isLoading` | `boolean` | | 외부에서 로딩 상태 제어 |
| `disabled` | `boolean` | `false` | 비활성화 |
| `className` | `string` | | 버튼에 추가할 클래스 |
| `buttonStyle` | `React.CSSProperties` | | 버튼 인라인 스타일 덮어쓰기 |
| `onDownloadStart` / `onDownloadComplete` / `onError` | 콜백 | | 다운로드 이벤트 |

### `style` 옵션

| 옵션 | Default | 설명 |
|---|---|---|
| `fontSize` | `12` | 본문 글자 크기(px) |
| `lineHeight` | `1.5` | 줄 간격 |
| `margin` | `20` | 페이지 여백(pt) |
| `fontFamily` | 한글 시스템 폰트 스택 | 글꼴 |
| `textColor` | `'#000000'` | 글자색 |
| `backgroundColor` | `'#ffffff'` | 배경색 |
| `pageSize` | `'a4'` | `'a4' \| 'a3' \| 'letter' \| 'legal'` |
| `orientation` | `'portrait'` | `'portrait' \| 'landscape'` |
| `columns` | `1` | `1 \| 2` 단 |
| `headerText` / `footerText` | | 문서 처음/끝에 들어가는 텍스트 |
| `watermark` | | 워터마크 텍스트 |
| `imageFormat` | `'png'` | 페이지 이미지 형식. 텍스트 문서는 `png`(압축, 선명), 사진이 많으면 `jpeg`가 작음 |
| `imageQuality` | `0.92` | `jpeg` 품질 (0~1) |
| `fonts` | | 미리 불러올 웹폰트 목록 `PdfFont[]` (`family`, `src`, `weight?`, `style?`, `unicodeRange?`) |

## 주의사항

- `content`는 **HTML로 렌더링**됩니다. 사용자가 입력한 값을 그대로 넣으면 XSS 위험이 있으니 반드시 이스케이프하거나 sanitize(예: DOMPurify) 후 전달하세요. (`headerText`, `footerText`, `watermark`는 자동으로 이스케이프됩니다.)
- PDF는 이미지 기반이므로 PDF 안의 텍스트는 선택/검색되지 않습니다.
- 브라우저 전용입니다 (SSR 환경에서는 클릭 시점에만 실행됩니다).

## Development

```bash
npm install --legacy-peer-deps
npm run build        # dist/ 빌드
npm run storybook    # 컴포넌트 미리보기
```

Storybook의 **Playground › PDF Test** ([라이브 데모](https://go-deungeo-lab.github.io/ko-pdf-down/?path=/story/playground-pdf-test--playground))에서 프리셋(긴 문서, 표, 2단, 가로 A3, 특수문자, 최신 CSS, 여러 폰트, XSS)과 내 폰트 파일 업로드을 고르고 옵션을 바꿔 가며 결과 PDF를 바로 확인할 수 있습니다.

`main` 브랜치에 push하면 CI가 빌드 후, `package.json`의 버전이 npm에 아직 없을 때만 자동 배포합니다.

## License

MIT © 9bfish8 (Godeungeo)
