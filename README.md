# react-html-pdf

**Clean, multi-page PDFs from HTML — with zero configuration.** A React download button and a `generatePdf()` helper that turn any HTML into a PDF in the browser.

[한국어 README](./README.ko.md) · **[▶ Live demo (Playground)](https://go-deungeo-lab.github.io/react-html-pdf/iframe.html?id=playground-pdf-test--playground&viewMode=story)** — try it in your browser, no install needed.

![Long documents: html2pdf.js produces blank pages, react-to-pdf produces black pages, react-html-pdf renders every page](https://raw.githubusercontent.com/Go-deungeo-Lab/react-html-pdf/main/docs/comparison-long-docs.png)

## Why react-html-pdf?

html2pdf.js and react-to-pdf take the same basic approach: render the HTML to a canvas with html2canvas, then put the image into a PDF with jsPDF. That works well for short documents, but their default setups break in ways that are easy to miss. The image above shows real output from each library's default options.

| | html2pdf.js | react-to-pdf | **react-html-pdf** |
|---|---|---|---|
| Long documents | Past the browser's canvas size limit, **every page is blank, with no error** (60-page test) | **Pages filled with black** (57-page test) | Renders in chunks — **every page rendered** (tested up to 160 pages) |
| Page breaks | Slices at a fixed height, which can cut a line of text in half | Slices at a fixed height | Finds the blank space **between lines** to break the page |
| Tailwind v4 colors (`oklch()`, `color-mix()`) | Error ([#729](https://github.com/eKoopmans/html2pdf.js/issues/729), open) | Error ([#149](https://github.com/ivmarcos/react-to-pdf/issues/149), open) | Supported (uses the maintained [html2canvas-pro](https://www.npmjs.com/package/html2canvas-pro)) |
| Web fonts | You manage loading | You manage loading | Register them in `style.fonts`; they load before capture |
| Download button | Build your own | Hook | Ready-made component with loading state and callbacks |
| CJK line breaking | Browser default (breaks mid-word in Korean) | Browser default | `word-break: keep-all` by default |

> Some of these can be worked around in other libraries with extra options or CSS. react-html-pdf aims to get them right **by default**.

## Features

- **Line-aware page breaks**: long content is split into pages between lines, never through them
- **No length limit**: renders in chunks sized to the strictest browser limit (iOS Safari), so hundreds of pages work instead of silently turning blank
- **Multiple web fonts**: register several fonts and pick them per element; capture waits until they're loaded
- **Ready-to-use button**: loading state, start / complete / error callbacks, 4 variants × 3 sizes, no CSS framework required
- **Modern CSS**: `oklch()` and `color-mix()` (used by Tailwind v4) render correctly
- **Looks like a document on any page**: headings, lists, tables and links keep their default look even when your app uses a CSS reset like Tailwind's preflight (your own classes and inline styles still win)
- **Returns a Blob**: preview or upload the PDF instead of downloading it
- **Korean / CJK friendly**: word-level line breaking and a Korean-first font stack by default
- TypeScript types included, ESM and CommonJS, React 16.8 – 19

## Installation

```bash
npm install react-html-pdf
```

## Usage

### Button component

```tsx
import { PdfDownloadButton } from 'react-html-pdf';

const App = () => (
  <PdfDownloadButton
    text="Download PDF"
    fileName="report.pdf"
    content="<h1>Quarterly report</h1><p>Hello, PDF!</p>"
    style={{
      fontSize: 12,
      lineHeight: 1.5,
      margin: 20,
      headerText: 'Quarterly report',
      footerText: '© 2026 My Company'
    }}
    variant="primary"
    size="md"
    onDownloadComplete={() => console.log('done')}
    onError={(e) => console.error(e)}
  />
);
```

### Calling the function directly

```ts
import { generatePdf } from 'react-html-pdf';

await generatePdf({
  content: '<p>Hello</p>',
  fileName: 'report.pdf',
  style: { pageSize: 'letter', orientation: 'portrait' }
});

// Get a Blob without downloading (for previews, uploads, etc.)
const blob = await generatePdf({ content, fileName: 'report.pdf', autoDownload: false });
```

### Using multiple fonts

Register font files in `style.fonts`, then choose them with `fontFamily` (the default font) or `style="font-family: ..."` inside `content`. All fonts are loaded before the page is captured, so text never falls back to a default font.

```tsx
import { PdfDownloadButton, type PdfFont } from 'react-html-pdf';

const fonts: PdfFont[] = [
  { family: 'Merriweather', src: '/fonts/Merriweather-Regular.woff2', weight: 400 },
  { family: 'Merriweather', src: '/fonts/Merriweather-Bold.woff2', weight: 700 },
  { family: 'Bebas Neue', src: '/fonts/BebasNeue-Regular.woff2' }
];

<PdfDownloadButton
  fileName="report.pdf"
  style={{ fonts, fontFamily: "'Merriweather', serif" }}
  content={`
    <h1 style="font-family: 'Bebas Neue'">Headline in Bebas Neue</h1>
    <p>Body text in the default font (Merriweather)</p>
    <p style="font-weight: 700">Bold Merriweather</p>
  `}
/>
```

- `src` is a URL to a woff2 / woff / ttf / otf file. Files on another domain need CORS. For a file the user picked, pass `URL.createObjectURL(file)`.
- If one font is split into subset files (e.g. `@fontsource` latin / korean subsets), register each file under the same `family` with its own `unicodeRange`.
- Call `loadFonts(fonts)` ahead of time to make the first download faster.

## Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `content` | `string` | (required) | PDF body as an HTML string. Newlines in plain text become line breaks (see `lineBreaks`) |
| `fileName` | `string` | `'document.pdf'` | Name of the downloaded file |
| `text` | `string` | `'Download PDF'` | Button label |
| `style` | `PdfGeneratorOptions['style']` | `{}` | PDF options (see below) |
| `variant` | `'primary' \| 'secondary' \| 'outline' \| 'gradient'` | `'primary'` | Button style |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Button size |
| `isLoading` | `boolean` | | Control the loading state from outside |
| `disabled` | `boolean` | `false` | Disable the button |
| `className` | `string` | | Extra class for the button |
| `buttonStyle` | `React.CSSProperties` | | Override the button's inline styles |
| `onDownloadStart` / `onDownloadComplete` / `onError` | callbacks | | Download events |

### `style` options

| Option | Default | Description |
|---|---|---|
| `fontSize` | `12` | Body font size (px) |
| `lineHeight` | `1.5` | Line height |
| `margin` | `20` | Page margin (pt) |
| `fontFamily` | Korean-first system font stack | Default font |
| `textColor` | `'#000000'` | Text color |
| `backgroundColor` | `'#ffffff'` | Background color |
| `pageSize` | `'a4'` | `'a4' \| 'a3' \| 'letter' \| 'legal'` |
| `orientation` | `'portrait'` | `'portrait' \| 'landscape'` |
| `columns` | `1` | `1 \| 2` columns |
| `headerText` / `footerText` | | Text at the start / end of the document |
| `watermark` | | Watermark text |
| `imageFormat` | `'png'` | Page image format. `png` (compressed) is sharp for text; `jpeg` is smaller for photo-heavy pages |
| `imageQuality` | `0.92` | `jpeg` quality (0–1) |
| `fonts` | | Web fonts to load first: `PdfFont[]` (`family`, `src`, `weight?`, `style?`, `unicodeRange?`) |
| `defaultStyles` | `true` | Apply default document styles (headings, paragraphs, lists, tables, quotes, code, links) inside the PDF. They have the lowest priority, so inline styles and your classes override them. Set `false` to use only your page's CSS |
| `lineBreaks` | `'auto'` | How `\n` in `content` is handled. `'auto'`: converted to `<br>` only when there are no HTML block tags; `'preserve'`: always converted; `'html'`: never converted |

## Notes

- `content` is **rendered as HTML**. Escape or sanitize user input (e.g. with DOMPurify) before passing it in, to avoid XSS. `headerText`, `footerText` and `watermark` are escaped automatically.
- Pages are images, so text in the PDF can't be selected or searched.
- Browser only. In SSR frameworks it only runs when the button is clicked.

## `ko-pdf-down` (Korean edition)

This library started as [`ko-pdf-down`](https://www.npmjs.com/package/ko-pdf-down), a PDF button for Korean documents, which continues as its Korean edition. Since 2.0.0 it uses react-html-pdf internally, so features, API and updates are the same; only the button's default label is Korean (`'PDF 다운로드'`).

- **On ko-pdf-down 1.x:** run `npm install ko-pdf-down@latest`; your imports keep working.
- **Switching to react-html-pdf:** change the package name in your imports. The button's default label becomes `'Download PDF'` (set `text` to keep a Korean label).

```diff
- import { PdfDownloadButton } from 'ko-pdf-down';
+ import { PdfDownloadButton } from 'react-html-pdf';
```

## Development

```bash
npm install --legacy-peer-deps
npm run build        # build dist/
npm run storybook    # component playground
```

In Storybook's **Playground › PDF Test** ([live demo](https://go-deungeo-lab.github.io/react-html-pdf/iframe.html?id=playground-pdf-test--playground&viewMode=story)) you can pick presets (rich text, long document, ~50-page document, table, two columns, landscape A3, special characters, modern CSS, multiple fonts, Korean / CJK, XSS), upload your own font file, tweak options, and preview the resulting PDF.

Pushing to `main` builds the package and publishes `react-html-pdf` (root) and `ko-pdf-down` (`packages/ko-pdf-down`) to npm, each only when its `package.json` version isn't on npm yet.

## License

MIT © 9bfish8 (Godeungeo)
