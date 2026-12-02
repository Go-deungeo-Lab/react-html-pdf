import React, { useEffect, useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { generatePdf, PdfFont, PdfGeneratorOptions } from '../src/utils/pdfGenerator';
import PdfDownloadButton from '../src/components/PdfDownloadButton';

type PdfStyle = NonNullable<PdfGeneratorOptions['style']>;
type Lang = 'en' | 'ko';

interface Preset {
    label: string;
    description: string;
    content: string;
    style: PdfStyle;
}

/* ------------------------------------------------------------------ */
/* Web fonts (jsDelivr @fontsource)                                    */
/* ------------------------------------------------------------------ */

const fontsource = (pkg: string, file: string) =>
    `https://cdn.jsdelivr.net/npm/@fontsource/${pkg}/files/${file}.woff2`;

const LATIN_RANGE = 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';
const KOREAN_RANGE = 'U+1100-11FF, U+3000-303F, U+3130-318F, U+A960-A97F, U+AC00-D7AF, U+D7B0-D7FF, U+FF00-FFEF';

/** Korean font: register the Korean + Latin subsets as one family (so spaces / digits / Latin use the same font) */
const koreanFont = (family: string, pkg: string, weight = 400): PdfFont[] => {
    const name = pkg.split('@')[0];
    return [
        { family, weight, unicodeRange: KOREAN_RANGE, src: fontsource(pkg, `${name}-korean-${weight}-normal`) },
        { family, weight, unicodeRange: LATIN_RANGE, src: fontsource(pkg, `${name}-latin-${weight}-normal`) }
    ];
};

/** Latin font: one Latin subset file */
const latinFont = (family: string, pkg: string, weight = 400): PdfFont[] => {
    const name = pkg.split('@')[0];
    return [{ family, weight, unicodeRange: LATIN_RANGE, src: fontsource(pkg, `${name}-latin-${weight}-normal`) }];
};

const LATIN_FONT_GROUPS: { label: string; fonts: PdfFont[] }[] = [
    { label: 'Inter 400', fonts: latinFont('Inter', 'inter@5.3.0') },
    { label: 'Inter 700', fonts: latinFont('Inter', 'inter@5.3.0', 700) },
    { label: 'Merriweather 400', fonts: latinFont('Merriweather', 'merriweather@5.3.0') },
    { label: 'Merriweather 700', fonts: latinFont('Merriweather', 'merriweather@5.3.0', 700) },
    { label: 'Playfair Display 400', fonts: latinFont('Playfair Display', 'playfair-display@5.3.0') },
    { label: 'Playfair Display 700', fonts: latinFont('Playfair Display', 'playfair-display@5.3.0', 700) },
    { label: 'Bebas Neue', fonts: latinFont('Bebas Neue', 'bebas-neue@5.3.0') },
    { label: 'Dancing Script', fonts: latinFont('Dancing Script', 'dancing-script@5.3.0') },
    { label: 'Lobster', fonts: latinFont('Lobster', 'lobster@5.3.0') },
    { label: 'JetBrains Mono', fonts: latinFont('JetBrains Mono', 'jetbrains-mono@5.3.0') }
];

const KOREAN_FONT_GROUPS: { label: string; fonts: PdfFont[] }[] = [
    { label: 'Noto Sans KR 400', fonts: koreanFont('Noto Sans KR', 'noto-sans-kr@5.3.1') },
    { label: 'Noto Sans KR 700', fonts: koreanFont('Noto Sans KR', 'noto-sans-kr@5.3.1', 700) },
    { label: 'Nanum Myeongjo 400', fonts: koreanFont('Nanum Myeongjo', 'nanum-myeongjo@5.3.0') },
    { label: 'Nanum Myeongjo 700', fonts: koreanFont('Nanum Myeongjo', 'nanum-myeongjo@5.3.0', 700) },
    { label: 'Nanum Pen Script', fonts: koreanFont('Nanum Pen Script', 'nanum-pen-script@5.3.0') },
    { label: 'Black Han Sans', fonts: koreanFont('Black Han Sans', 'black-han-sans@5.3.0') },
    { label: 'Jua', fonts: koreanFont('Jua', 'jua@5.3.0') },
    { label: 'Gowun Dodum', fonts: koreanFont('Gowun Dodum', 'gowun-dodum@5.3.0') }
];

const LATIN_FONTS = LATIN_FONT_GROUPS.flatMap((g) => g.fonts);
const KOREAN_FONTS = KOREAN_FONT_GROUPS.flatMap((g) => g.fonts);

/* ------------------------------------------------------------------ */
/* UI text                                                             */
/* ------------------------------------------------------------------ */

const TEXT = {
    en: {
        intro: (
            <>Pick a preset or edit the content, then click <b>Preview</b> to see the result. The buttons at the bottom actually download the file.</>
        ),
        checkPoint: 'What to check',
        defaultHint: (v: string | number) => `(default ${v})`,
        imagePng: 'png (default, sharp)',
        imageJpeg: 'jpeg (for photos)',
        fontsTitle: 'Fonts (style.fonts / fontFamily)',
        fontFamily: 'fontFamily (default font)',
        fontFamilyPlaceholder: 'Empty = system font stack',
        uploadFont: 'Add your own font file (ttf / otf / woff / woff2)',
        uploadFamilyPlaceholder: 'Font name',
        latinFonts: 'Add Latin web fonts (click)',
        koreanFonts: 'Add Korean web fonts (click)',
        registered: (n: number) => `Registered fonts (${n})`,
        none: 'None',
        remove: 'Remove',
        styleJson: 'Current style options (copy into your code)',
        preview: 'Preview (no download)',
        generating: 'Generating…',
        downloadButtons: 'Real download buttons (variant / size)',
        bigButton: 'Large button',
        previewTitle: 'PDF preview',
        previewEmpty: 'Click “Preview” to show the generated PDF here',
        eventLog: 'Event log',
        clear: 'Clear',
        noLogs: 'Nothing logged yet',
        presetApplied: (label: string) => `Preset applied: ${label}`,
        previewDone: (pages: number, kb: string, ms: number) => `Preview generated: ${pages} ${pages === 1 ? 'page' : 'pages'}, ${kb}KB, ${ms}ms`,
        failed: (msg: string) => `Failed: ${msg}`,
        fontRegistered: (family: string, file: string) => `Font registered: ${family} (${file}) → use font-family: '${family}' in content`,
        downloadStart: (v: string) => `[${v}] download started`,
        downloadDone: (v: string, ms: number) => `[${v}] download complete (${ms}ms)`,
        downloadError: (v: string, msg: string) => `[${v}] error: ${msg}`,
        defaultStyles: 'defaultStyles (document styles)',
        on: 'on (default)',
        off: 'off',
        lineBreaks: 'lineBreaks (\\n handling)',
        lineBreaksAuto: 'auto (default)',
        latinSuffix: ' (Latin)',
        koreanSuffix: ' (Korean)'
    },
    ko: {
        intro: (
            <>프리셋을 고르거나 직접 내용을 바꾼 뒤 <b>미리보기</b>로 결과를 확인하세요. 아래 버튼들은 실제로 파일을 다운로드합니다.</>
        ),
        checkPoint: '확인 포인트',
        defaultHint: (v: string | number) => `(기본 ${v})`,
        imagePng: 'png (기본, 선명)',
        imageJpeg: 'jpeg (사진용)',
        fontsTitle: '폰트 (style.fonts / fontFamily)',
        fontFamily: 'fontFamily (기본 글꼴)',
        fontFamilyPlaceholder: '비우면 시스템 폰트',
        uploadFont: '내 폰트 파일 추가 (ttf / otf / woff / woff2)',
        uploadFamilyPlaceholder: '폰트 이름',
        latinFonts: '영문 웹폰트 추가 (클릭)',
        koreanFonts: '한글 웹폰트 추가 (클릭)',
        registered: (n: number) => `등록된 폰트 (${n})`,
        none: '없음',
        remove: '제거',
        styleJson: '현재 style 옵션 (코드에 그대로 복사 가능)',
        preview: '미리보기 (다운로드 안 함)',
        generating: '생성 중…',
        downloadButtons: '실제 다운로드 버튼 (variant / size)',
        bigButton: '큰 버튼',
        previewTitle: 'PDF 미리보기',
        previewEmpty: '‘미리보기’를 누르면 생성된 PDF가 여기에 표시됩니다',
        eventLog: '이벤트 로그',
        clear: '지우기',
        noLogs: '아직 기록이 없습니다',
        presetApplied: (label: string) => `프리셋 적용: ${label}`,
        previewDone: (pages: number, kb: string, ms: number) => `미리보기 생성: ${pages}페이지, ${kb}KB, ${ms}ms`,
        failed: (msg: string) => `실패: ${msg}`,
        fontRegistered: (family: string, file: string) => `폰트 파일 등록: ${family} (${file}) → content에서 font-family: '${family}' 로 사용`,
        downloadStart: (v: string) => `[${v}] 다운로드 시작`,
        downloadDone: (v: string, ms: number) => `[${v}] 다운로드 완료 (${ms}ms)`,
        downloadError: (v: string, msg: string) => `[${v}] 에러: ${msg}`,
        defaultStyles: 'defaultStyles (문서 기본 스타일)',
        on: '켜기 (기본)',
        off: '끄기',
        lineBreaks: 'lineBreaks (줄바꿈 처리)',
        lineBreaksAuto: 'auto (기본)',
        latinSuffix: ' (영문)',
        koreanSuffix: ' (한글)'
    }
};

/* ------------------------------------------------------------------ */
/* Presets                                                             */
/* ------------------------------------------------------------------ */

const xssStyle: PdfStyle = {
    headerText: '<img src=x onerror="alert(\'XSS header\')"><b>bold?</b>',
    footerText: '<script>alert("XSS footer")</script>',
    watermark: '<i>WM</i>'
};

const modernCss = (title: string, box: string, mix: string, gradient: string) => `<h2 style="color: oklch(0.55 0.2 260)">${title}</h2>
<div style="background: oklch(0.95 0.05 150); border: 2px solid oklch(0.6 0.15 150); padding: 12px; border-radius: 8px">
  ${box}
</div>
<p style="color: color-mix(in srgb, red 50%, blue)">${mix}</p>
<p style="background: linear-gradient(to right, oklch(0.8 0.1 30), oklch(0.8 0.1 250)); padding: 8px">${gradient}</p>`;

const PRESETS: Record<Lang, Record<string, Preset>> = {
    en: {
        basic: {
            label: 'Basic',
            description: 'The simplest document',
            content: '<h1>Hello!</h1>\n<p>This is a <b>react-html-pdf</b> test document.</p>\n<p>The quick brown fox jumps over the lazy dog.</p>',
            style: {}
        },
        richText: {
            label: 'Rich text',
            description: 'Headings, lists, quote, code, link and a bordered table keep their document look, even on pages with Tailwind preflight (defaultStyles)',
            content: `<h1>Project proposal</h1>
<p>This document shows the <b>default document styles</b>: headings, paragraphs, <a href="https://example.com">links</a>, <em>emphasis</em> and <code>inline code</code>.</p>
<h2>Goals</h2>
<ul>
  <li>Generate clean PDFs from HTML</li>
  <li>Keep headings and lists readable
    <ul><li>Nested bullet</li></ul>
  </li>
</ul>
<h2>Timeline</h2>
<ol><li>Design</li><li>Build</li><li>Ship</li></ol>
<blockquote>“Simplicity is prerequisite for reliability.”</blockquote>
<pre>npm install react-html-pdf</pre>
<hr>
<table border="1" cellpadding="6">
  <thead><tr><th>Phase</th><th>Owner</th><th>Status</th></tr></thead>
  <tbody><tr><td>Design</td><td>Alex</td><td>Done</td></tr><tr><td>Build</td><td>Sam</td><td>In progress</td></tr></tbody>
</table>`,
            style: { headerText: 'Rich text test' }
        },
        long: {
            label: 'Long document (multi-page)',
            description: '200 lines: pages split automatically, never through a line',
            content: Array.from(
                { length: 200 },
                (_, i) => `${i + 1}. This is a long document test line. Pages should split automatically without cutting a line in half.`
            ).join('\n'),
            style: { headerText: 'Long document test', footerText: '- End -' }
        },
        veryLong: {
            label: 'Very long (~50 pages)',
            description: 'Longer than the browser canvas limit (~40 pages). html2pdf.js / react-to-pdf produce blank or black pages here (takes 10–20 s)',
            content: Array.from(
                { length: 1000 },
                (_, i) => `<p>${i + 1}. The quick brown fox jumps over the lazy dog. Long documents must not turn into blank pages.</p>`
            ).join(''),
            style: { headerText: '~50-page test', footerText: '- End -' }
        },
        table: {
            label: 'Table',
            description: 'Table rendering and borders',
            content: `<h2>Monthly revenue report</h2>
<table style="width:100%; border-collapse:collapse;" border="1" cellpadding="6">
  <thead style="background:#f1f5f9"><tr><th>Month</th><th>Revenue</th><th>Status</th></tr></thead>
  <tbody>
${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m, i) => `    <tr><td>${m}</td><td style="text-align:right">$${((i + 3) * 12345.67).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td><td>OK</td></tr>`).join('')}
  </tbody>
</table>`,
            style: { headerText: '2026 Revenue', fontSize: 11 }
        },
        columns: {
            label: 'Two columns + watermark',
            description: 'Two-column layout, watermark, background color',
            content: Array.from({ length: 30 }, (_, i) => `${i + 1}. Two-column layout test sentence.`).join('\n'),
            style: { columns: 2, watermark: 'CONFIDENTIAL', backgroundColor: '#fffbeb', headerText: 'Two-column document' }
        },
        landscape: {
            label: 'Landscape A3',
            description: 'Page size / orientation, large text, text color',
            content: '<h1 style="color:#1d4ed8">Landscape A3 document</h1>\n<p>Check that the page size and orientation are applied to the PDF.</p>',
            style: { pageSize: 'a3', orientation: 'landscape', fontSize: 20, textColor: '#334155', margin: 40 }
        },
        special: {
            label: 'Special characters',
            description: 'Accents, symbols, math, emoji, other scripts, and a long URL that must wrap',
            content: '<p>Accents: Café, naïve, façade, Straße, Ærøskøbing, São Paulo</p>\n<p>Symbols: © ® ™ € £ ¥ § ¶ † ‡ • … → ← ✓ ✗</p>\n<p>Math: ∑ ∫ √ ∞ ≈ ≠ ≤ ≥ ± × ÷ π</p>\n<p>Emoji: 😀 🎉 📄 ✅ 🚀</p>\n<p>Other scripts: Ελληνικά · Русский · 日本語 · 中文 · 한국어</p>\n<p>https://example.com/a/very/long/url/that/should/wrap/inside/the/page/instead/of/overflowing/the/right/edge?query=string&amp;and=more</p>',
            style: {}
        },
        modernCss: {
            label: 'Modern CSS (oklch)',
            description: 'oklch() / color-mix() colors used by Tailwind v4. The original html2canvas throws an error here',
            content: modernCss('oklch heading', 'A green oklch background box.', 'Purple text mixed with color-mix()', 'oklch gradient'),
            style: {}
        },
        fonts: {
            label: 'Multiple fonts',
            description: 'Register several web fonts and use a different one per element (default font: Inter)',
            content: `<h1 style="font-family: 'Bebas Neue'; font-size: 40px">Headline in Bebas Neue</h1>
<p style="font-family: 'Merriweather'">Merriweather body text. The quick brown fox jumps over the lazy dog.</p>
<p style="font-family: 'Merriweather'; font-weight: 700">Merriweather bold (700)</p>
<p style="font-family: 'Playfair Display'; font-size: 20px">Playfair Display for elegant titles</p>
<p style="font-family: 'Playfair Display'; font-weight: 700; font-size: 20px">Playfair Display bold</p>
<p style="font-family: 'Dancing Script'; font-size: 26px">A handwritten note in Dancing Script</p>
<p style="font-family: 'Lobster'; font-size: 22px">Lobster display text</p>
<pre style="font-family: 'JetBrains Mono'; background: #f1f5f9; padding: 8px">const pdf = await generatePdf({ content });</pre>
<p>Text without a font-family uses the default font (Inter). <b>Bold Inter 700.</b></p>`,
            style: { fonts: LATIN_FONTS, fontFamily: "'Inter', sans-serif", headerText: 'Multiple fonts test' }
        },
        korean: {
            label: 'Korean / CJK',
            description: 'Korean text breaks lines between words (word-break: keep-all), not in the middle of a word',
            content: `<h2>대한민국 헌법 제1조</h2>
<p>${'대한민국은 민주공화국이다. 대한민국의 주권은 국민에게 있고, 모든 권력은 국민으로부터 나온다. '.repeat(4)}</p>
<p>日本語: 吾輩は猫である。名前はまだ無い。</p>
<p>中文: 学而时习之，不亦说乎？</p>`,
            style: { headerText: 'Korean / CJK test' }
        },
        xss: {
            label: 'XSS escaping',
            description: 'HTML in header / footer / watermark must appear as plain text (no alert should pop up)',
            content: '<p>The header and footer contain &lt;img onerror&gt; code. It is correct if the tags show up as text in the PDF.</p>',
            style: xssStyle
        }
    },
    ko: {
        basic: {
            label: '기본 한글',
            description: '가장 단순한 한글 문서',
            content: '<h1>안녕하세요!</h1>\n<p>이것은 <b>react-html-pdf</b> 한글 PDF 테스트입니다.</p>\n<p>가나다라마바사 아자차카타파하</p>',
            style: {}
        },
        richText: {
            label: '서식 있는 문서',
            description: '제목, 목록, 인용, 코드, 링크, 테두리 있는 표가 문서 모양 그대로 나오는지 확인 (Tailwind 같은 리셋 CSS가 있는 페이지에서도, defaultStyles)',
            content: `<h1>프로젝트 제안서</h1>
<p>이 문서는 <b>기본 문서 스타일</b>을 보여 줍니다: 제목, 문단, <a href="https://example.com">링크</a>, <em>강조</em>, <code>인라인 코드</code>.</p>
<h2>목표</h2>
<ul>
  <li>HTML로 깔끔한 PDF 만들기</li>
  <li>제목과 목록을 읽기 쉽게 유지
    <ul><li>하위 항목</li></ul>
  </li>
</ul>
<h2>일정</h2>
<ol><li>설계</li><li>개발</li><li>출시</li></ol>
<blockquote>“단순함은 신뢰성의 전제 조건이다.”</blockquote>
<pre>npm install react-html-pdf</pre>
<hr>
<table border="1" cellpadding="6">
  <thead><tr><th>단계</th><th>담당</th><th>상태</th></tr></thead>
  <tbody><tr><td>설계</td><td>민지</td><td>완료</td></tr><tr><td>개발</td><td>서준</td><td>진행 중</td></tr></tbody>
</table>`,
            style: { headerText: '서식 있는 문서 테스트' }
        },
        long: {
            label: '긴 문서 (여러 페이지)',
            description: '200줄, 여러 페이지 분할 확인',
            content: Array.from(
                { length: 200 },
                (_, i) => `${i + 1}. 긴 문서 테스트 문장입니다. 페이지가 자동으로 나뉘고 줄 중간이 잘리지 않는지 확인하세요.`
            ).join('\n'),
            style: { headerText: '긴 문서 테스트', footerText: '- 끝 -' }
        },
        veryLong: {
            label: '아주 긴 문서 (약 50쪽)',
            description: '브라우저 캔버스 한계(약 40쪽)를 넘는 문서. 다른 라이브러리는 빈 PDF가 나오는 길이입니다 (생성에 10~20초)',
            content: Array.from(
                { length: 1000 },
                (_, i) => `<p>${i + 1}. The quick brown fox jumps over the lazy dog. 다람쥐 헌 쳇바퀴에 타고파. Long documents must not turn into blank pages.</p>`
            ).join(''),
            style: { headerText: '약 50쪽 테스트', footerText: '- 끝 -' }
        },
        table: {
            label: '표',
            description: '테이블 렌더링과 테두리',
            content: `<h2>월별 매출 보고서</h2>
<table style="width:100%; border-collapse:collapse;" border="1" cellpadding="6">
  <thead style="background:#f1f5f9"><tr><th>월</th><th>매출</th><th>비고</th></tr></thead>
  <tbody>
${Array.from({ length: 12 }, (_, i) => `    <tr><td>${i + 1}월</td><td style="text-align:right">${((i + 3) * 1234567).toLocaleString('ko-KR')}원</td><td>정상</td></tr>`).join('')}
  </tbody>
</table>`,
            style: { headerText: '2026년 매출', fontSize: 11 }
        },
        columns: {
            label: '2단 + 워터마크',
            description: '2단 레이아웃, 워터마크, 배경색',
            content: Array.from({ length: 30 }, (_, i) => `${i + 1}. 2단 레이아웃 테스트 문장입니다.`).join('\n'),
            style: { columns: 2, watermark: '대외비', backgroundColor: '#fffbeb', headerText: '2단 문서' }
        },
        landscape: {
            label: '가로 A3',
            description: '용지 크기/방향, 큰 글씨, 글자색',
            content: '<h1 style="color:#1d4ed8">가로 방향 A3 문서</h1>\n<p>용지 크기와 방향이 PDF에 그대로 반영되는지 확인하세요.</p>',
            style: { pageSize: 'a3', orientation: 'landscape', fontSize: 20, textColor: '#334155', margin: 40 }
        },
        special: {
            label: '특수문자/이모지',
            description: '한자, 이모지, 기호, 영문 혼합',
            content: '<p>한자: 大韓民國 漢字</p>\n<p>이모지: 😀 🎉 📄 ✅</p>\n<p>기호: ①②③ ※ ★ ♥ → ← ℃ ㎡ ₩</p>\n<p>English mixed 한글 혼합 123,456원</p>\n<p>띄어쓰기없이아주긴한글문장이어떻게줄바꿈되는지확인하기위한테스트문장입니다아주아주아주아주아주아주아주아주길게</p>',
            style: {}
        },
        modernCss: {
            label: '최신 CSS (oklch)',
            description: 'Tailwind v4 등이 쓰는 oklch()/color-mix() 색상. 예전 html2canvas는 여기서 에러가 났습니다',
            content: modernCss('oklch 색상 제목', '초록 계열 oklch 배경 박스입니다.', 'color-mix()로 섞은 보라색 글자', 'oklch 그라디언트'),
            style: {}
        },
        fonts: {
            label: '여러 폰트',
            description: '웹폰트 여러 개를 등록하고 요소마다 다른 폰트 적용 (기본 글꼴은 고운돋움)',
            content: `<h1 style="font-family: 'Black Han Sans'">검은고딕 제목 (Black Han Sans)</h1>
<p style="font-family: 'Nanum Myeongjo'">나눔명조 본문입니다. 동해 물과 백두산이 마르고 닳도록.</p>
<p style="font-family: 'Nanum Myeongjo'; font-weight: 700">나눔명조 굵게 (700)</p>
<p style="font-family: 'Noto Sans KR'">본고딕 400 본문입니다.</p>
<p style="font-family: 'Noto Sans KR'; font-weight: 700">본고딕 700 굵게</p>
<p style="font-family: 'Jua'; font-size: 18px">주아체로 쓴 귀여운 문장</p>
<p style="font-family: 'Nanum Pen Script'; font-size: 24px">나눔손글씨 펜체로 쓴 메모</p>
<p>font-family를 지정하지 않은 문장은 기본 글꼴(고운돋움)로 나옵니다. English 123 ABC.</p>`,
            style: { fonts: KOREAN_FONTS, fontFamily: "'Gowun Dodum', sans-serif", headerText: '여러 폰트 테스트' }
        },
        xss: {
            label: 'XSS 이스케이프',
            description: '헤더/푸터/워터마크의 HTML이 글자 그대로 나와야 정상 (alert 뜨면 안 됨)',
            content: '<p>헤더와 푸터에 &lt;img onerror&gt; 코드를 넣었습니다. PDF에 태그가 글자로 보이면 정상입니다.</p>',
            style: xssStyle
        }
    }
};

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

interface LogEntry {
    time: string;
    type: 'info' | 'success' | 'error';
    message: string;
}

const countPages = async (blob: Blob): Promise<number> => {
    const text = await blob.text();
    return (text.match(/\/Type\s*\/Page(?!s)/g) || []).length;
};

const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
    <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
        {label}
        {children}
    </label>
);

const inputClass = 'rounded-md border border-slate-300 px-2 py-1.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none';

interface PlaygroundProps {
    /** Initial UI / preset language */
    initialLang?: Lang;
}

const Playground: React.FC<PlaygroundProps> = ({ initialLang = 'en' }) => {
    const [lang, setLang] = useState<Lang>(initialLang);
    const t = TEXT[lang];
    const presets = PRESETS[lang];

    const [presetKey, setPresetKey] = useState('basic');
    const [content, setContent] = useState(presets.basic.content);
    const [style, setStyle] = useState<PdfStyle>(presets.basic.style);
    const [fileName, setFileName] = useState('test.pdf');
    const [uploadFamily, setUploadFamily] = useState('My Font');
    const [pdfUrl, setPdfUrl] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [logs, setLogs] = useState<LogEntry[]>([]);
    const startedAt = useRef(0);

    useEffect(() => () => {
        if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    }, [pdfUrl]);

    const log = (type: LogEntry['type'], message: string) =>
        setLogs((prev) => [{ time: new Date().toLocaleTimeString(lang === 'ko' ? 'ko-KR' : 'en-US'), type, message }, ...prev].slice(0, 30));

    const applyPreset = (key: string, targetLang: Lang = lang) => {
        const list = PRESETS[targetLang];
        const k = list[key] ? key : 'basic';
        setPresetKey(k);
        setContent(list[k].content);
        setStyle(list[k].style);
        setLogs((prev) => [{ time: new Date().toLocaleTimeString(targetLang === 'ko' ? 'ko-KR' : 'en-US'), type: 'info' as const, message: TEXT[targetLang].presetApplied(list[k].label) }, ...prev].slice(0, 30));
    };

    const switchLang = (next: Lang) => {
        if (next === lang) return;
        setLang(next);
        applyPreset(presetKey, next);
    };

    const setOpt = <K extends keyof PdfStyle>(key: K, value: PdfStyle[K] | undefined) =>
        setStyle((prev) => {
            const next = { ...prev };
            if (value === undefined || value === '' || (typeof value === 'number' && Number.isNaN(value))) {
                delete next[key];
            } else {
                next[key] = value;
            }
            return next;
        });

    const preview = async () => {
        setBusy(true);
        const t0 = performance.now();
        try {
            const blob = await generatePdf({ content, fileName, style, autoDownload: false });
            const pages = await countPages(blob);
            setPdfUrl(URL.createObjectURL(blob));
            log('success', t.previewDone(pages, (blob.size / 1024).toFixed(0), Math.round(performance.now() - t0)));
        } catch (e) {
            log('error', t.failed((e as Error).message));
        } finally {
            setBusy(false);
        }
    };

    const addFont = (font: PdfFont) =>
        setStyle((prev) => {
            const list = prev.fonts ?? [];
            if (list.some((f) => f.src === font.src)) return prev;
            return { ...prev, fonts: [...list, font] };
        });

    const removeFont = (font: PdfFont) =>
        setStyle((prev) => {
            const list = (prev.fonts ?? []).filter((f) => f.src !== font.src);
            const next: PdfStyle = { ...prev, fonts: list };
            if (!list.length) delete next.fonts;
            return next;
        });

    const fontLabel = (f: PdfFont) =>
        `${f.family}${f.weight ? ` ${f.weight}` : ''}${f.unicodeRange === KOREAN_RANGE ? t.koreanSuffix : f.unicodeRange === LATIN_RANGE ? t.latinSuffix : ''}`;

    const numberValue = (v: string) => (v === '' ? undefined : Number(v));

    const fontButtons = (groups: { label: string; fonts: PdfFont[] }[]) => (
        <div className="mt-1 flex flex-wrap gap-1">
            {groups.map((g) => (
                <button
                    key={g.label}
                    type="button"
                    onClick={() => g.fonts.forEach(addFont)}
                    className="rounded border border-slate-300 bg-white px-2 py-0.5 text-xs hover:bg-slate-100"
                >
                    + {g.label}
                </button>
            ))}
        </div>
    );

    return (
        <div className="min-h-screen bg-slate-50 p-6 font-sans text-slate-900" lang={lang}>
            <div className="mx-auto max-w-7xl">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold">react-html-pdf Playground</h1>
                        <p className="mt-1 text-sm text-slate-500">{t.intro}</p>
                    </div>
                    <div className="inline-flex overflow-hidden rounded-lg border border-slate-300 bg-white text-sm" role="group" aria-label="Language">
                        {(['en', 'ko'] as const).map((l) => (
                            <button
                                key={l}
                                type="button"
                                data-lang={l}
                                aria-pressed={lang === l}
                                onClick={() => switchLang(l)}
                                className={`px-3 py-1.5 ${lang === l ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                            >
                                {l === 'en' ? 'English' : '한국어'}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                    {Object.entries(presets).map(([key, p]) => (
                        <button
                            key={key}
                            type="button"
                            data-preset={key}
                            title={p.description}
                            onClick={() => applyPreset(key)}
                            className={`rounded-full border px-3 py-1 text-sm ${presetKey === key ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300 bg-white hover:bg-slate-100'}`}
                        >
                            {p.label}
                        </button>
                    ))}
                </div>
                <p className="mt-2 text-xs text-slate-500">{t.checkPoint}: {presets[presetKey]?.description}</p>

                <div className="mt-4 grid gap-6 lg:grid-cols-2">
                    {/* Left: inputs */}
                    <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4">
                        <Field label="content (HTML)">
                            <textarea
                                className={`${inputClass} h-56 font-mono text-xs`}
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                            />
                        </Field>

                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                            <Field label="fileName">
                                <input className={inputClass} value={fileName} onChange={(e) => setFileName(e.target.value)} />
                            </Field>
                            <Field label="pageSize">
                                <select className={inputClass} value={style.pageSize ?? 'a4'} onChange={(e) => setOpt('pageSize', e.target.value as PdfStyle['pageSize'])}>
                                    {['a4', 'a3', 'letter', 'legal'].map((v) => <option key={v}>{v}</option>)}
                                </select>
                            </Field>
                            <Field label="orientation">
                                <select className={inputClass} value={style.orientation ?? 'portrait'} onChange={(e) => setOpt('orientation', e.target.value as PdfStyle['orientation'])}>
                                    <option>portrait</option>
                                    <option>landscape</option>
                                </select>
                            </Field>
                            <Field label={`fontSize ${t.defaultHint(12)}`}>
                                <input type="number" className={inputClass} value={style.fontSize ?? ''} placeholder="12" onChange={(e) => setOpt('fontSize', numberValue(e.target.value))} />
                            </Field>
                            <Field label={`lineHeight ${t.defaultHint(1.5)}`}>
                                <input type="number" step="0.1" className={inputClass} value={style.lineHeight ?? ''} placeholder="1.5" onChange={(e) => setOpt('lineHeight', numberValue(e.target.value))} />
                            </Field>
                            <Field label={`margin ${t.defaultHint(20)}`}>
                                <input type="number" className={inputClass} value={style.margin ?? ''} placeholder="20" onChange={(e) => setOpt('margin', numberValue(e.target.value))} />
                            </Field>
                            <Field label="columns">
                                <select className={inputClass} value={style.columns ?? 1} onChange={(e) => setOpt('columns', Number(e.target.value) as 1 | 2)}>
                                    <option value={1}>1</option>
                                    <option value={2}>2</option>
                                </select>
                            </Field>
                            <Field label="imageFormat">
                                <select className={inputClass} value={style.imageFormat ?? 'png'} onChange={(e) => setOpt('imageFormat', e.target.value as 'jpeg' | 'png')}>
                                    <option value="png">{t.imagePng}</option>
                                    <option value="jpeg">{t.imageJpeg}</option>
                                </select>
                            </Field>
                            <Field label={`imageQuality (jpeg) ${t.defaultHint(0.92)}`}>
                                <input type="number" step="0.05" min="0.1" max="1" className={inputClass} value={style.imageQuality ?? ''} placeholder="0.92" onChange={(e) => setOpt('imageQuality', numberValue(e.target.value))} />
                            </Field>
                            <Field label="textColor">
                                <input type="color" className="h-9 w-full" value={style.textColor ?? '#000000'} onChange={(e) => setOpt('textColor', e.target.value)} />
                            </Field>
                            <Field label="backgroundColor">
                                <input type="color" className="h-9 w-full" value={style.backgroundColor ?? '#ffffff'} onChange={(e) => setOpt('backgroundColor', e.target.value)} />
                            </Field>
                            <Field label="headerText">
                                <input className={inputClass} value={style.headerText ?? ''} onChange={(e) => setOpt('headerText', e.target.value)} />
                            </Field>
                            <Field label="footerText">
                                <input className={inputClass} value={style.footerText ?? ''} onChange={(e) => setOpt('footerText', e.target.value)} />
                            </Field>
                            <Field label="watermark">
                                <input className={inputClass} value={style.watermark ?? ''} onChange={(e) => setOpt('watermark', e.target.value)} />
                            </Field>
                            <Field label={t.defaultStyles}>
                                <select data-testid="default-styles" className={inputClass} value={style.defaultStyles === false ? 'off' : 'on'} onChange={(e) => setOpt('defaultStyles', e.target.value === 'off' ? false : undefined)}>
                                    <option value="on">{t.on}</option>
                                    <option value="off">{t.off}</option>
                                </select>
                            </Field>
                            <Field label={t.lineBreaks}>
                                <select className={inputClass} value={style.lineBreaks ?? 'auto'} onChange={(e) => setOpt('lineBreaks', e.target.value === 'auto' ? undefined : (e.target.value as 'preserve' | 'html'))}>
                                    <option value="auto">{t.lineBreaksAuto}</option>
                                    <option value="preserve">preserve</option>
                                    <option value="html">html</option>
                                </select>
                            </Field>
                        </div>

                        <div className="rounded-lg border border-slate-200 p-3">
                            <p className="text-xs font-medium text-slate-600">{t.fontsTitle}</p>
                            <div className="mt-2 grid gap-3 sm:grid-cols-2">
                                <Field label={t.fontFamily}>
                                    <input
                                        className={inputClass}
                                        value={style.fontFamily ?? ''}
                                        placeholder={t.fontFamilyPlaceholder}
                                        onChange={(e) => setOpt('fontFamily', e.target.value)}
                                    />
                                </Field>
                                <Field label={t.uploadFont}>
                                    <div className="flex gap-2">
                                        <input
                                            data-testid="upload-family"
                                            className={`${inputClass} w-28`}
                                            value={uploadFamily}
                                            onChange={(e) => setUploadFamily(e.target.value)}
                                            placeholder={t.uploadFamilyPlaceholder}
                                        />
                                        <input
                                            data-testid="upload-file"
                                            type="file"
                                            accept=".ttf,.otf,.woff,.woff2"
                                            className="min-w-0 flex-1 text-xs"
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (!file || !uploadFamily.trim()) return;
                                                addFont({ family: uploadFamily.trim(), src: URL.createObjectURL(file) });
                                                log('info', t.fontRegistered(uploadFamily.trim(), file.name));
                                                e.target.value = '';
                                            }}
                                        />
                                    </div>
                                </Field>
                            </div>

                            <p className="mt-3 text-xs text-slate-500">{t.latinFonts}</p>
                            {fontButtons(LATIN_FONT_GROUPS)}
                            <p className="mt-3 text-xs text-slate-500">{t.koreanFonts}</p>
                            {fontButtons(KOREAN_FONT_GROUPS)}

                            <p className="mt-3 text-xs text-slate-500">{t.registered(style.fonts?.length ?? 0)}</p>
                            <div className="mt-1 flex flex-wrap gap-1">
                                {(style.fonts ?? []).map((f) => (
                                    <span key={f.src} className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-xs text-blue-800">
                                        {fontLabel(f)}
                                        <button type="button" className="text-blue-400 hover:text-blue-700" onClick={() => removeFont(f)} aria-label={`${t.remove} ${fontLabel(f)}`}>×</button>
                                    </span>
                                ))}
                                {!style.fonts?.length && <span className="text-xs text-slate-400">{t.none}</span>}
                            </div>
                        </div>

                        <details className="text-xs text-slate-500">
                            <summary className="cursor-pointer">{t.styleJson}</summary>
                            <pre className="mt-2 overflow-auto rounded bg-slate-900 p-3 text-slate-100">{JSON.stringify(style, null, 2)}</pre>
                        </details>

                        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                            <button
                                type="button"
                                data-testid="preview"
                                onClick={preview}
                                disabled={busy}
                                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
                            >
                                {busy ? t.generating : t.preview}
                            </button>
                        </div>

                        <div>
                            <p className="mb-2 text-xs font-medium text-slate-600">{t.downloadButtons}</p>
                            <div className="flex flex-wrap items-center gap-2">
                                {(['primary', 'secondary', 'outline', 'gradient'] as const).map((variant) => (
                                    <PdfDownloadButton
                                        key={variant}
                                        text={variant}
                                        variant={variant}
                                        size="sm"
                                        content={content}
                                        fileName={fileName}
                                        style={style}
                                        onDownloadStart={() => { startedAt.current = performance.now(); log('info', t.downloadStart(variant)); }}
                                        onDownloadComplete={() => log('success', t.downloadDone(variant, Math.round(performance.now() - startedAt.current)))}
                                        onError={(e) => log('error', t.downloadError(variant, e.message))}
                                    />
                                ))}
                                <PdfDownloadButton content={content} size="lg" text={t.bigButton} style={style} fileName={fileName} />
                                <PdfDownloadButton content={content} disabled text="disabled" />
                                <PdfDownloadButton content={content} isLoading text="isLoading" />
                            </div>
                        </div>
                    </div>

                    {/* Right: result */}
                    <div className="flex flex-col gap-4">
                        <div className="flex h-[640px] items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white">
                            {pdfUrl ? (
                                <iframe title={t.previewTitle} src={pdfUrl} className="h-full w-full" />
                            ) : (
                                <p className="text-sm text-slate-400">{t.previewEmpty}</p>
                            )}
                        </div>

                        <div className="rounded-xl border border-slate-200 bg-white p-4">
                            <div className="mb-2 flex items-center justify-between">
                                <p className="text-xs font-medium text-slate-600">{t.eventLog}</p>
                                <button type="button" className="text-xs text-slate-400 hover:text-slate-600" onClick={() => setLogs([])}>{t.clear}</button>
                            </div>
                            <ul data-testid="event-log" className="max-h-48 space-y-1 overflow-auto font-mono text-xs">
                                {logs.length === 0 && <li className="text-slate-400">{t.noLogs}</li>}
                                {logs.map((l, i) => (
                                    <li key={i} data-type={l.type} className={l.type === 'error' ? 'text-red-600' : l.type === 'success' ? 'text-emerald-700' : 'text-slate-600'}>
                                        <span className="text-slate-400">{l.time}</span> {l.message}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

const meta = {
    title: 'Playground/PDF Test',
    component: Playground,
    parameters: {
        layout: 'fullscreen',
        controls: { disable: true },
        actions: { disable: true },
        interactions: { disable: true }
    },
    argTypes: {
        initialLang: { control: false }
    }
} satisfies Meta<typeof Playground>;

export default meta;
type Story = StoryObj<typeof meta>;

/** English (id: playground-pdf-test--playground, the existing demo link) */
export const Playground_: Story = {
    name: 'Playground',
    args: { initialLang: 'en' }
};

/** Korean (id: playground-pdf-test--playground-ko) */
export const PlaygroundKo: Story = {
    name: 'Playground (한국어)',
    args: { initialLang: 'ko' }
};
