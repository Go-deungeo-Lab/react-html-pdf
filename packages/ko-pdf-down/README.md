# ko-pdf-down

**한국어 문서를 깔끔한 여러 페이지 PDF로.** 버튼 하나로 HTML을 PDF로 내려받는 React 컴포넌트 / 함수입니다.

ko-pdf-down은 한국어 문서를 PDF로 내려받기 위해 처음 만든 라이브러리입니다. 이후 긴 문서, 웹폰트, Tailwind v4 색상 같은 문제를 고치면서 언어와 상관없이 쓸 수 있게 되었고, 영어권 사용자를 위해 [react-html-pdf](https://www.npmjs.com/package/react-html-pdf)라는 이름으로 확장했습니다. ko-pdf-down은 내부적으로 react-html-pdf를 사용하므로 기능과 API가 같고, 업데이트도 함께 반영됩니다.

- **한국어 서비스라면 ko-pdf-down:** 버튼 기본 문구가 `'PDF 다운로드'`이고, 문서도 한국어입니다.
- **영어를 포함해 여러 언어로 서비스한다면 [react-html-pdf](https://www.npmjs.com/package/react-html-pdf)를 추천합니다:** 버튼 기본 문구가 `'Download PDF'`이고, 영어 문서와 영어 데모를 제공합니다.

**[▶ 라이브 데모](https://go-deungeo-lab.github.io/react-html-pdf/iframe.html?id=playground-pdf-test--playground-ko&viewMode=story)**: 설치 없이 브라우저에서 바로 PDF를 만들어 보세요.

![긴 문서 비교: html2pdf.js는 빈 페이지, react-to-pdf는 검은 페이지, react-html-pdf는 모든 페이지 정상](https://raw.githubusercontent.com/Go-deungeo-Lab/react-html-pdf/main/docs/comparison-long-docs.png)

## 특징

- **한국어 기본값**: 단어 단위 줄바꿈(`word-break: keep-all`), 한글 폰트 우선 글꼴
- **페이지 경계에서 글자가 잘리지 않음**: 줄 사이 빈 공간을 찾아 페이지를 넘깁니다
- **긴 문서도 빈 PDF 없이**: 나눠서 렌더링해 160쪽까지 테스트했습니다
- **여러 웹폰트**: `style.fonts`에 등록하면 로딩이 끝난 뒤 캡처합니다
- **Tailwind v4 색상(`oklch()`) 지원**, CSS 리셋을 써도 제목 · 목록 · 표 모양 유지
- **Blob 반환**으로 미리보기 · 업로드 가능
- TypeScript 타입 포함, ESM / CommonJS, React 16.8 ~ 19

## 설치

```bash
npm install ko-pdf-down
```

## 사용법

```tsx
import { PdfDownloadButton } from 'ko-pdf-down';

const App = () => (
  <PdfDownloadButton
    fileName="보고서.pdf"
    content="<h1>분기 보고서</h1><p>안녕하세요, PDF!</p>"
    style={{ headerText: '분기 보고서', footerText: '© 2026 우리 회사' }}
    onDownloadComplete={() => console.log('완료')}
    onError={(e) => console.error(e)}
  />
);
```

함수로 직접 호출할 수도 있습니다. `autoDownload: false`를 주면 다운로드 대신 `Blob`을 돌려줍니다.

```ts
import { generatePdf } from 'ko-pdf-down';

const blob = await generatePdf({ content, fileName: '보고서.pdf', autoDownload: false });
```

전체 옵션, 여러 폰트 사용법, 주의사항은 **[한국어 문서(README.ko.md)](https://github.com/Go-deungeo-Lab/react-html-pdf/blob/main/README.ko.md)** 를 참고하세요. ko-pdf-down에서도 똑같이 동작합니다.

## 1.x에서 업데이트

2.0.0부터 내부 구현이 react-html-pdf로 바뀌었습니다. import 코드는 그대로 써도 됩니다.

- 긴 문서(약 40쪽 이상)가 빈 PDF로 나오던 문제가 고쳐졌습니다.
- 제목 · 목록 · 표에 기본 문서 스타일이 적용됩니다. 끄려면 `style.defaultStyles: false`를 주세요.
- HTML 태그가 들어 있는 `content`에서는 줄바꿈(`\n`)을 `<br>`로 바꾸지 않습니다. 예전처럼 항상 바꾸려면 `style.lineBreaks: 'preserve'`를 주세요.

## 라이선스

MIT © 9bfish8 (Godeungeo)
