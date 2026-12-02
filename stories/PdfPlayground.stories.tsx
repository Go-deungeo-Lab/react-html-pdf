import React, { useEffect, useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { generatePdf, PdfFont, PdfGeneratorOptions } from '../src/utils/pdfGenerator';
import PdfDownloadButton from '../src/components/PdfDownloadButton';

type PdfStyle = NonNullable<PdfGeneratorOptions['style']>;

interface Preset {
    label: string;
    description: string;
    content: string;
    style: PdfStyle;
}

const fontsource = (pkg: string, file: string) =>
    `https://cdn.jsdelivr.net/npm/@fontsource/${pkg}/files/${file}.woff2`;

const LATIN_RANGE = 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';
const KOREAN_RANGE = 'U+1100-11FF, U+3000-303F, U+3130-318F, U+A960-A97F, U+AC00-D7AF, U+D7B0-D7FF, U+FF00-FFEF';

/** 한글 + 영문 서브셋을 한 쌍으로 등록 (공백/숫자/영문도 같은 폰트로 나오게) */
const webFont = (family: string, pkg: string, weight = 400): PdfFont[] => {
    const name = pkg.split('@')[0];
    return [
        { family, weight, unicodeRange: KOREAN_RANGE, src: fontsource(pkg, `${name}-korean-${weight}-normal`) },
        { family, weight, unicodeRange: LATIN_RANGE, src: fontsource(pkg, `${name}-latin-${weight}-normal`) }
    ];
};

/** 테스트용 한글 웹폰트 (jsDelivr의 @fontsource) */
const WEB_FONT_GROUPS: { label: string; fonts: PdfFont[] }[] = [
    { label: 'Noto Sans KR 400', fonts: webFont('Noto Sans KR', 'noto-sans-kr@5.3.1') },
    { label: 'Noto Sans KR 700', fonts: webFont('Noto Sans KR', 'noto-sans-kr@5.3.1', 700) },
    { label: 'Nanum Myeongjo 400', fonts: webFont('Nanum Myeongjo', 'nanum-myeongjo@5.3.0') },
    { label: 'Nanum Myeongjo 700', fonts: webFont('Nanum Myeongjo', 'nanum-myeongjo@5.3.0', 700) },
    { label: 'Nanum Pen Script', fonts: webFont('Nanum Pen Script', 'nanum-pen-script@5.3.0') },
    { label: 'Black Han Sans', fonts: webFont('Black Han Sans', 'black-han-sans@5.3.0') },
    { label: 'Jua', fonts: webFont('Jua', 'jua@5.3.0') },
    { label: 'Gowun Dodum', fonts: webFont('Gowun Dodum', 'gowun-dodum@5.3.0') }
];
const WEB_FONTS = WEB_FONT_GROUPS.flatMap((g) => g.fonts);

const fontLabel = (f: PdfFont) =>
    `${f.family}${f.weight ? ` ${f.weight}` : ''}${f.unicodeRange === KOREAN_RANGE ? ' (한글)' : f.unicodeRange === LATIN_RANGE ? ' (영문)' : ''}`;

const longText = Array.from(
    { length: 200 },
    (_, i) => `${i + 1}. 긴 문서 테스트 문장입니다. 페이지가 자동으로 나뉘고 줄 중간이 잘리지 않는지 확인하세요.`
).join('\n');

const PRESETS: Record<string, Preset> = {
    basic: {
        label: '기본 한글',
        description: '가장 단순한 한글 문서',
        content: '<h1>안녕하세요!</h1>\n<p>이것은 <b>react-html-pdf</b> 한글 PDF 테스트입니다.</p>\n<p>가나다라마바사 아자차카타파하</p>',
        style: {}
    },
    long: {
        label: '긴 문서 (여러 페이지)',
        description: '200줄, 여러 페이지 분할 확인',
        content: longText,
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
        content: `<h2 style="color: oklch(0.55 0.2 260)">oklch 색상 제목</h2>
<div style="background: oklch(0.95 0.05 150); border: 2px solid oklch(0.6 0.15 150); padding: 12px; border-radius: 8px">
  초록 계열 oklch 배경 박스입니다.
</div>
<p style="color: color-mix(in srgb, red 50%, blue)">color-mix()로 섞은 보라색 글자</p>
<p style="background: linear-gradient(to right, oklch(0.8 0.1 30), oklch(0.8 0.1 250)); padding: 8px">oklch 그라디언트</p>`,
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
        style: { fonts: WEB_FONTS, fontFamily: "'Gowun Dodum', sans-serif", headerText: '여러 폰트 테스트' }
    },
    xss: {
        label: 'XSS 이스케이프',
        description: '헤더/푸터/워터마크의 HTML이 글자 그대로 나와야 정상 (alert 뜨면 안 됨)',
        content: '<p>헤더와 푸터에 &lt;img onerror&gt; 코드를 넣었습니다. PDF에 태그가 글자로 보이면 정상입니다.</p>',
        style: {
            headerText: '<img src=x onerror="alert(\'XSS header\')"><b>굵게?</b>',
            footerText: '<script>alert("XSS footer")</script>',
            watermark: '<i>WM</i>'
        }
    }
};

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

const Playground: React.FC = () => {
    const [presetKey, setPresetKey] = useState('basic');
    const [content, setContent] = useState(PRESETS.basic.content);
    const [style, setStyle] = useState<PdfStyle>(PRESETS.basic.style);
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
        setLogs((prev) => [{ time: new Date().toLocaleTimeString('ko-KR'), type, message }, ...prev].slice(0, 30));

    const applyPreset = (key: string) => {
        setPresetKey(key);
        setContent(PRESETS[key].content);
        setStyle(PRESETS[key].style);
        log('info', `프리셋 적용: ${PRESETS[key].label}`);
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
            log('success', `미리보기 생성: ${pages}페이지, ${(blob.size / 1024).toFixed(0)}KB, ${Math.round(performance.now() - t0)}ms`);
        } catch (e) {
            log('error', `실패: ${(e as Error).message}`);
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

    const numberValue = (v: string) => (v === '' ? undefined : Number(v));

    return (
        <div className="min-h-screen bg-slate-50 p-6 font-sans text-slate-900">
            <div className="mx-auto max-w-7xl">
                <h1 className="text-2xl font-bold">react-html-pdf Playground</h1>
                <p className="mt-1 text-sm text-slate-500">
                    프리셋을 고르거나 직접 내용을 바꾼 뒤 <b>미리보기</b>로 결과를 확인하세요. 아래 버튼들은 실제로 파일을 다운로드합니다.
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                    {Object.entries(PRESETS).map(([key, p]) => (
                        <button
                            key={key}
                            type="button"
                            title={p.description}
                            onClick={() => applyPreset(key)}
                            className={`rounded-full border px-3 py-1 text-sm ${presetKey === key ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300 bg-white hover:bg-slate-100'}`}
                        >
                            {p.label}
                        </button>
                    ))}
                </div>
                <p className="mt-2 text-xs text-slate-500">확인 포인트: {PRESETS[presetKey].description}</p>

                <div className="mt-4 grid gap-6 lg:grid-cols-2">
                    {/* 왼쪽: 입력 */}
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
                            <Field label="fontSize (기본 12)">
                                <input type="number" className={inputClass} value={style.fontSize ?? ''} placeholder="12" onChange={(e) => setOpt('fontSize', numberValue(e.target.value))} />
                            </Field>
                            <Field label="lineHeight (기본 1.5)">
                                <input type="number" step="0.1" className={inputClass} value={style.lineHeight ?? ''} placeholder="1.5" onChange={(e) => setOpt('lineHeight', numberValue(e.target.value))} />
                            </Field>
                            <Field label="margin (기본 20)">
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
                                    <option value="png">png (기본, 선명)</option>
                                    <option value="jpeg">jpeg (사진용)</option>
                                </select>
                            </Field>
                            <Field label="imageQuality (jpeg, 기본 0.92)">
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
                        </div>

                        <div className="rounded-lg border border-slate-200 p-3">
                            <p className="text-xs font-medium text-slate-600">폰트 (style.fonts / fontFamily)</p>
                            <div className="mt-2 grid gap-3 sm:grid-cols-2">
                                <Field label="fontFamily (기본 글꼴)">
                                    <input
                                        className={inputClass}
                                        value={style.fontFamily ?? ''}
                                        placeholder="비우면 한글 시스템 폰트"
                                        onChange={(e) => setOpt('fontFamily', e.target.value)}
                                    />
                                </Field>
                                <Field label="내 폰트 파일 추가 (ttf / otf / woff / woff2)">
                                    <div className="flex gap-2">
                                        <input
                                            className={`${inputClass} w-28`}
                                            value={uploadFamily}
                                            onChange={(e) => setUploadFamily(e.target.value)}
                                            placeholder="폰트 이름"
                                        />
                                        <input
                                            type="file"
                                            accept=".ttf,.otf,.woff,.woff2"
                                            className="min-w-0 flex-1 text-xs"
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (!file || !uploadFamily.trim()) return;
                                                addFont({ family: uploadFamily.trim(), src: URL.createObjectURL(file) });
                                                log('info', `폰트 파일 등록: ${uploadFamily.trim()} (${file.name}) → content에서 font-family: '${uploadFamily.trim()}' 로 사용`);
                                                e.target.value = '';
                                            }}
                                        />
                                    </div>
                                </Field>
                            </div>

                            <p className="mt-3 text-xs text-slate-500">웹폰트 추가 (클릭)</p>
                            <div className="mt-1 flex flex-wrap gap-1">
                                {WEB_FONT_GROUPS.map((g) => (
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

                            <p className="mt-3 text-xs text-slate-500">등록된 폰트 ({style.fonts?.length ?? 0})</p>
                            <div className="mt-1 flex flex-wrap gap-1">
                                {(style.fonts ?? []).map((f) => (
                                    <span key={f.src} className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-xs text-blue-800">
                                        {fontLabel(f)}
                                        <button type="button" className="text-blue-400 hover:text-blue-700" onClick={() => removeFont(f)} aria-label={`${fontLabel(f)} 제거`}>×</button>
                                    </span>
                                ))}
                                {!style.fonts?.length && <span className="text-xs text-slate-400">없음</span>}
                            </div>
                        </div>

                        <details className="text-xs text-slate-500">
                            <summary className="cursor-pointer">현재 style 옵션 (코드에 그대로 복사 가능)</summary>
                            <pre className="mt-2 overflow-auto rounded bg-slate-900 p-3 text-slate-100">{JSON.stringify(style, null, 2)}</pre>
                        </details>

                        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                            <button
                                type="button"
                                onClick={preview}
                                disabled={busy}
                                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
                            >
                                {busy ? '생성 중…' : '미리보기 (다운로드 안 함)'}
                            </button>
                        </div>

                        <div>
                            <p className="mb-2 text-xs font-medium text-slate-600">실제 다운로드 버튼 (variant / size)</p>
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
                                        onDownloadStart={() => { startedAt.current = performance.now(); log('info', `[${variant}] 다운로드 시작`); }}
                                        onDownloadComplete={() => log('success', `[${variant}] 다운로드 완료 (${Math.round(performance.now() - startedAt.current)}ms)`)}
                                        onError={(e) => log('error', `[${variant}] 에러: ${e.message}`)}
                                    />
                                ))}
                                <PdfDownloadButton content={content} size="lg" text="큰 버튼" style={style} fileName={fileName} />
                                <PdfDownloadButton content={content} disabled text="disabled" />
                                <PdfDownloadButton content={content} isLoading text="isLoading" />
                            </div>
                        </div>
                    </div>

                    {/* 오른쪽: 결과 */}
                    <div className="flex flex-col gap-4">
                        <div className="flex h-[640px] items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white">
                            {pdfUrl ? (
                                <iframe title="PDF 미리보기" src={pdfUrl} className="h-full w-full" />
                            ) : (
                                <p className="text-sm text-slate-400">‘미리보기’를 누르면 생성된 PDF가 여기에 표시됩니다</p>
                            )}
                        </div>

                        <div className="rounded-xl border border-slate-200 bg-white p-4">
                            <div className="mb-2 flex items-center justify-between">
                                <p className="text-xs font-medium text-slate-600">이벤트 로그</p>
                                <button type="button" className="text-xs text-slate-400 hover:text-slate-600" onClick={() => setLogs([])}>지우기</button>
                            </div>
                            <ul data-testid="event-log" className="max-h-48 space-y-1 overflow-auto font-mono text-xs">
                                {logs.length === 0 && <li className="text-slate-400">아직 기록이 없습니다</li>}
                                {logs.map((l, i) => (
                                    <li key={i} className={l.type === 'error' ? 'text-red-600' : l.type === 'success' ? 'text-emerald-700' : 'text-slate-600'}>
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
        layout: 'fullscreen'
    }
} satisfies Meta<typeof Playground>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground_: Story = {
    name: 'Playground'
};
