import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas-pro';

/** PDF에 쓸 웹폰트. 등록 후 content에서 `font-family`로 사용합니다. */
export interface PdfFont {
    /** CSS에서 쓸 폰트 이름 (예: 'Nanum Myeongjo') */
    family: string;
    /** 폰트 파일 URL (woff2/woff/ttf/otf). 다른 도메인이면 CORS 허용이 필요합니다. */
    src: string;
    /** 굵기 (예: 400, 700, '100 900'). 기본값 'normal' */
    weight?: string | number;
    /** 'normal' | 'italic'. 기본값 'normal' */
    style?: string;
    /**
     * 이 파일이 담당하는 글자 범위 (CSS unicode-range, 예: 'U+AC00-D7AF').
     * 한글/영문 서브셋처럼 한 폰트가 여러 파일로 나뉘어 있을 때 지정합니다.
     */
    unicodeRange?: string;
}

export interface PdfGeneratorOptions {
    /** PDF 본문. HTML 문자열로 렌더링되므로 신뢰할 수 없는 사용자 입력은 미리 이스케이프해야 합니다. */
    content: string;
    fileName: string;
    /** false면 파일을 저장하지 않고 Blob만 반환합니다 (미리보기, 업로드 등). 기본값 true */
    autoDownload?: boolean;
    style?: {
        fontSize?: number;
        lineHeight?: number;
        margin?: number;
        fontFamily?: string;
        textColor?: string;
        backgroundColor?: string;
        pageSize?: 'a4' | 'a3' | 'letter' | 'legal';
        orientation?: 'portrait' | 'landscape';
        columns?: 1 | 2;
        /** 일반 텍스트로 출력됩니다 (HTML 이스케이프 처리) */
        headerText?: string;
        /** 일반 텍스트로 출력됩니다 (HTML 이스케이프 처리) */
        footerText?: string;
        /** 일반 텍스트로 출력됩니다 (HTML 이스케이프 처리) */
        watermark?: string;
        /** 페이지 이미지 형식. 텍스트 문서는 png(압축)가 선명하고, 사진이 많으면 jpeg가 작습니다. 기본값 'png' */
        imageFormat?: 'jpeg' | 'png';
        /** jpeg 품질 (0~1). 기본값 0.92 */
        imageQuality?: number;
        /**
         * 제목(h1~h6), 문단, 목록, 표, 인용, 코드 등에 기본 문서 스타일을 적용합니다. 기본값 true.
         * Tailwind preflight 같은 페이지 CSS가 제목 크기·목록 기호·표 테두리를 지워도 PDF는 문서처럼 보이게 합니다.
         * 우선순위가 가장 낮아서 인라인 스타일이나 직접 지정한 클래스가 항상 우선합니다.
         */
        defaultStyles?: boolean;
        /**
         * content의 줄바꿈(\n) 처리 방식. 기본값 'auto'.
         * - 'auto': HTML 블록 태그(p, div, h1, ul, table, br 등)가 없으면 줄바꿈을 <br>로 바꾸고, 있으면 HTML 그대로 사용
         * - 'preserve': 항상 줄바꿈을 <br>로 바꿈
         * - 'html': 줄바꿈을 바꾸지 않음 (HTML 레이아웃만 사용)
         */
        lineBreaks?: 'auto' | 'preserve' | 'html';
        /**
         * PDF 생성 전에 불러올 웹폰트 목록. 여러 개를 등록해 두고
         * fontFamily(기본 글꼴)나 content의 `style="font-family: ..."`로 골라 쓸 수 있습니다.
         */
        fonts?: PdfFont[];
    };
}

const DEFAULT_FONT_FAMILY =
    "'Noto Sans KR', 'Apple SD Gothic Neo', 'Malgun Gothic', 'Nanum Gothic', sans-serif";

const fontSource = (font: PdfFont): string =>
    /^\s*(url|local)\(/.test(font.src) ? font.src : `url("${font.src}")`;

const fontDescriptors = (font: PdfFont): FontFaceDescriptors => {
    const descriptors: FontFaceDescriptors = {
        weight: String(font.weight ?? 'normal'),
        style: font.style ?? 'normal'
    };
    if (font.unicodeRange) {
        descriptors.unicodeRange = font.unicodeRange;
    }
    return descriptors;
};

/** 지정한 document(메인 문서 또는 html2canvas가 만든 복제 iframe)에 폰트를 불러와 등록합니다. */
const addFontToDocument = async (doc: Document, font: PdfFont): Promise<void> => {
    const FontFaceCtor = (doc.defaultView as (Window & typeof globalThis) | null)?.FontFace;
    if (!FontFaceCtor || !doc.fonts) {
        return;
    }
    try {
        const face = await new FontFaceCtor(font.family, fontSource(font), fontDescriptors(font)).load();
        doc.fonts.add(face);
    } catch (error) {
        throw new Error(
            `Failed to load font: ${font.family} (${font.src}) - ${(error as Error)?.message ?? error}`
        );
    }
};

const fontCache = new Map<string, Promise<void>>();

/** 웹폰트를 불러와 현재 페이지의 document.fonts에 등록합니다. 같은 폰트는 한 번만 불러옵니다. */
export const loadFonts = async (fonts: PdfFont[] = []): Promise<void> => {
    if (typeof document === 'undefined') {
        return;
    }

    await Promise.all(
        fonts.map((font) => {
            const d = fontDescriptors(font);
            const key = `${font.family}|${d.weight}|${d.style}|${d.unicodeRange ?? ''}|${font.src}`;

            let promise = fontCache.get(key);
            if (!promise) {
                promise = addFontToDocument(document, font).catch((error) => {
                    fontCache.delete(key);
                    throw error;
                });
                fontCache.set(key, promise);
            }
            return promise;
        })
    );
};

const escapeHtml = (text: string): string =>
    text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

/** HTML 블록 태그가 있는지 (있으면 content를 HTML 문서로 보고 줄바꿈을 <br>로 바꾸지 않음) */
const BLOCK_TAG = /<(p|div|h[1-6]|ul|ol|li|dl|dt|dd|table|thead|tbody|tfoot|tr|td|th|blockquote|pre|hr|br|section|article|header|footer|main|nav|aside|figure|figcaption)\b/i;

/**
 * PDF 렌더링 영역에만 적용되는 기본 문서 스타일.
 * :where()로 감싸서 우선순위를 최소로 낮추고(인라인 스타일·사용자 클래스가 이김),
 * 문서 끝에 추가되므로 Tailwind preflight처럼 같은 우선순위의 리셋 CSS보다는 우선합니다.
 */
const documentCss = (scope: string): string => {
    // 범위(.scope)는 :where()로 감싸 우선순위에서 빼고, 태그 선택자만 남겨 우선순위를 (0,0,1)로 맞춥니다.
    // → Tailwind preflight의 `h1 { font-size: inherit }` 같은 리셋과 같은 우선순위이고, 이 스타일이 나중에 오므로 이깁니다.
    // → 사용자 클래스(0,1,0)나 인라인 스타일은 항상 이 기본값보다 우선합니다.
    const w = `:where(.${scope})`;
    return [
        `${w} h1{font-size:2em;font-weight:700;margin:.67em 0}`,
        `${w} h2{font-size:1.5em;font-weight:700;margin:.83em 0}`,
        `${w} h3{font-size:1.17em;font-weight:700;margin:1em 0}`,
        `${w} h4{font-size:1em;font-weight:700;margin:1.33em 0}`,
        `${w} h5{font-size:.83em;font-weight:700;margin:1.67em 0}`,
        `${w} h6{font-size:.67em;font-weight:700;margin:2.33em 0}`,
        `${w} p{margin:1em 0}`,
        `${w} :is(ul,ol){margin:1em 0;padding-left:2em}`,
        `${w} ul{list-style:disc outside}`,
        `${w} ol{list-style:decimal outside}`,
        `${w} :where(ul,ol) :is(ul,ol){margin:0}`,
        `${w} :where(ul) ul{list-style-type:circle}`,
        `${w} li{display:list-item}`,
        `${w} blockquote{margin:1em 2em}`,
        `${w} hr{border:0;border-top:1px solid #d1d5db;height:0;margin:1em 0}`,
        `${w} a{color:#2563eb;text-decoration:underline}`,
        `${w} :is(b,strong){font-weight:700}`,
        `${w} :is(i,em){font-style:italic}`,
        `${w} :is(code,kbd,samp,pre){font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.9em}`,
        `${w} pre{margin:1em 0;white-space:pre-wrap;overflow-wrap:anywhere}`,
        `${w} table{border-collapse:collapse;margin:1em 0}`,
        `${w} th{font-weight:700}`,
        `${w} :where(table[border]:not([border="0"])) :is(th,td){border:1px solid #9ca3af}`,
        `${w} img{max-width:100%;height:auto}`,
        `${w} :is(h1,h2,h3,h4,h5,h6,p,ul,ol,blockquote,pre,table,hr):where(:first-child){margin-top:0}`
    ].join('\n');
};

let scopeCounter = 0;

/** 렌더링 배율 (선명도) */
const RENDER_SCALE = 2;

/**
 * 한 번에 렌더링할 캔버스 크기 상한.
 * 브라우저마다 캔버스 최대 크기가 있고(Chrome 한 변 약 65,535px, iOS Safari 면적 16,777,216px),
 * 넘으면 에러 없이 빈 캔버스가 만들어집니다. 그래서 긴 문서는 여러 조각으로 나눠 렌더링합니다.
 */
const MAX_CANVAS_HEIGHT = 16384;
const MAX_CANVAS_AREA = 16777216 * 0.9;

/**
 * 캔버스의 cut 위치 근처에서 위로 올라가며 모든 픽셀이 같은 색(빈 줄)인 행을 찾아
 * 그 바로 아래 y를 반환합니다. 찾지 못하면 cut을 그대로 반환합니다 (글자 중간이 잘리지 않도록).
 */
const findBreakRow = (canvas: HTMLCanvasElement, cut: number, lookBack: number): number => {
    const ctx = canvas.getContext('2d');
    const top = Math.max(0, cut - lookBack);
    const rows = cut - top;
    if (!ctx || rows <= 0) {
        return cut;
    }

    let data: Uint8ClampedArray;
    try {
        data = ctx.getImageData(0, top, canvas.width, rows).data;
    } catch {
        // 캔버스를 읽을 수 없으면(교차 출처 이미지 등) 고정 높이로 자릅니다
        return cut;
    }

    const rowBytes = canvas.width * 4;
    for (let row = rows - 1; row >= 0; row--) {
        const offset = row * rowBytes;
        const r = data[offset], g = data[offset + 1], b = data[offset + 2];
        let blank = true;
        for (let x = 4; x < rowBytes; x += 4) {
            const o = offset + x;
            if (Math.abs(data[o] - r) > 8 || Math.abs(data[o + 1] - g) > 8 || Math.abs(data[o + 2] - b) > 8) {
                blank = false;
                break;
            }
        }
        if (blank) {
            return top + row + 1;
        }
    }
    return cut;
};

export const generatePdf = async ({
                                      content,
                                      fileName,
                                      autoDownload = true,
                                      style = {}
                                  }: PdfGeneratorOptions): Promise<Blob> => {
    const {
        fontSize = 12,
        lineHeight = 1.5,
        margin = 20,
        fontFamily = DEFAULT_FONT_FAMILY,
        textColor = '#000000',
        backgroundColor = '#ffffff',
        pageSize = 'a4',
        orientation = 'portrait',
        columns = 1,
        headerText,
        footerText,
        watermark,
        imageFormat = 'png',
        imageQuality = 0.92,
        fonts = [],
        defaultStyles = true,
        lineBreaks = 'auto'
    } = style;

    // 등록한 웹폰트를 먼저 불러옵니다
    await loadFonts(fonts);

    const pdf = new jsPDF({
        orientation,
        unit: 'pt',
        format: pageSize
    });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    // 화면 밖에 렌더링용 엘리먼트 생성 (1pt = 1px 기준으로 페이지 폭에 맞춤)
    const element = document.createElement('div');
    element.style.position = 'absolute';
    element.style.left = '-99999px';
    element.style.top = '0';
    element.style.boxSizing = 'border-box';
    element.style.width = `${pageWidth}px`;
    element.style.padding = `0 ${margin}px`;
    element.style.fontSize = `${fontSize}px`;
    element.style.lineHeight = String(lineHeight);
    element.style.fontFamily = fontFamily;
    element.style.color = textColor;
    element.style.backgroundColor = backgroundColor;
    element.style.wordBreak = 'keep-all';
    element.style.overflowWrap = 'break-word';

    const scope = `rhp-doc-${Date.now().toString(36)}-${(scopeCounter++).toString(36)}`;
    element.className = scope;

    let html = defaultStyles ? `<style>${documentCss(scope)}</style>` : '';

    if (headerText) {
        html += `<div style="text-align: center; margin-bottom: 20px; font-size: ${fontSize * 1.2}px; border-bottom: 1px solid #ccc; padding-bottom: 10px;">${escapeHtml(headerText)}</div>`;
    }

    const convertNewlines = lineBreaks === 'preserve' || (lineBreaks === 'auto' && !BLOCK_TAG.test(content));
    const body = convertNewlines ? content.replace(/\r?\n/g, '<br>') : content;
    html += columns === 2
        ? `<div style="column-count: 2; column-gap: 20px;">${body}</div>`
        : `<div>${body}</div>`;

    if (footerText) {
        html += `<div style="text-align: center; margin-top: 20px; font-size: ${fontSize * 0.8}px; border-top: 1px solid #ccc; padding-top: 10px;">${escapeHtml(footerText)}</div>`;
    }

    if (watermark) {
        html += `<div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%) rotate(-45deg); font-size: 60px; opacity: 0.1; pointer-events: none; white-space: nowrap; z-index: 1000;">${escapeHtml(watermark)}</div>`;
    }

    element.innerHTML = html;
    document.body.appendChild(element);

    try {
        // 페이지 CSS(@font-face, Google Fonts 등)로 선언된 폰트는 실제로 쓰일 때 다운로드되므로,
        // 엘리먼트를 붙인 뒤 모든 폰트 로딩이 끝날 때까지 기다렸다가 캡처합니다
        if (document.fonts?.ready) {
            await document.fonts.ready;
        }

        const totalHeight = Math.ceil(element.getBoundingClientRect().height); // CSS px
        const contentHeight = pageHeight - margin * 2; // 페이지 한 장에 들어갈 높이 (1pt = 1 CSS px)
        const slicePx = Math.max(1, Math.floor(contentHeight * RENDER_SCALE));
        const lookBackPx = Math.floor(slicePx * 0.2);

        // 조각 하나의 높이 (CSS px): 캔버스 한계 안에서 최대한 크게, 최소 한 페이지 이상
        const canvasWidthPx = Math.ceil(pageWidth * RENDER_SCALE);
        const chunkHeight = Math.max(
            Math.ceil(contentHeight) + 1,
            Math.floor(Math.min(MAX_CANVAS_HEIGHT, MAX_CANVAS_AREA / canvasWidthPx) / RENDER_SCALE)
        );

        const renderChunk = async (start: number) => {
            const height = Math.min(chunkHeight, totalHeight - start);
            const canvas = await html2canvas(element, {
                scale: RENDER_SCALE,
                logging: false,
                useCORS: true,
                backgroundColor,
                y: start,
                height,
                // html2canvas는 레이아웃을 복제 iframe에서 계산합니다. JS로 등록한 폰트는 iframe에 전달되지 않아
                // 글자 위치가 대체 폰트 기준으로 계산되고 간격이 어긋나므로, 복제 문서에도 같은 폰트를 등록합니다.
                onclone: fonts.length
                    ? async (clonedDoc: Document) => {
                        await Promise.all(fonts.map((font) => addFontToDocument(clonedDoc, font)));
                    }
                    : undefined
            });
            if (!canvas.width || !canvas.height) {
                throw new Error('Failed to create canvas (the browser memory limit may have been exceeded)');
            }
            return { canvas, start, end: start + height };
        };

        const sliceCanvas = document.createElement('canvas');
        const ctx = sliceCanvas.getContext('2d');
        if (!ctx) {
            throw new Error('Canvas 2D context is not available');
        }

        let chunk: Awaited<ReturnType<typeof renderChunk>> | null = null;
        let y = 0; // 다음 페이지가 시작될 위치 (CSS px)
        let pageIndex = 0;

        while (y < totalHeight - 0.5) {
            // 이번 페이지가 현재 조각을 넘어가면 그 위치부터 새 조각을 렌더링
            if (!chunk || (y + contentHeight > chunk.end && chunk.end < totalHeight)) {
                chunk = await renderChunk(Math.floor(y));
            }

            const { canvas } = chunk;
            const localTop = Math.min(canvas.height, Math.round((y - chunk.start) * RENDER_SCALE));
            const isLastPage = chunk.end >= totalHeight && canvas.height - localTop <= slicePx;
            const localCut = isLastPage
                ? canvas.height
                : findBreakRow(canvas, localTop + slicePx, Math.min(lookBackPx, slicePx - 1));
            const sh = localCut - localTop;

            if (sh > 0) {
                sliceCanvas.width = canvas.width;
                sliceCanvas.height = sh;
                ctx.fillStyle = backgroundColor;
                ctx.fillRect(0, 0, sliceCanvas.width, sh);
                ctx.drawImage(canvas, 0, localTop, canvas.width, sh, 0, 0, canvas.width, sh);

                if (pageIndex > 0) {
                    pdf.addPage(pageSize, orientation);
                }
                pageIndex++;

                if (backgroundColor.toLowerCase() !== '#ffffff') {
                    pdf.setFillColor(backgroundColor);
                    pdf.rect(0, 0, pageWidth, pageHeight, 'F');
                }

                const drawHeight = (sh / canvas.width) * pageWidth;
                if (imageFormat === 'png') {
                    pdf.addImage(sliceCanvas.toDataURL('image/png'), 'PNG', 0, margin, pageWidth, drawHeight, undefined, 'FAST');
                } else {
                    pdf.addImage(sliceCanvas.toDataURL('image/jpeg', imageQuality), 'JPEG', 0, margin, pageWidth, drawHeight);
                }
            }

            if (isLastPage) {
                break;
            }
            y = chunk.start + localCut / RENDER_SCALE;
        }

        if (autoDownload) {
            pdf.save(fileName);
        }
        return pdf.output('blob');
    } catch (error) {
        console.error('PDF generation failed:', error);
        throw error;
    } finally {
        if (element.parentNode) {
            element.parentNode.removeChild(element);
        }
    }
};
