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
            `폰트를 불러오지 못했습니다: ${font.family} (${font.src}) - ${(error as Error)?.message ?? error}`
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

/**
 * 페이지를 나눌 y 좌표 목록을 계산합니다.
 * 글자 중간이 잘리지 않도록 각 페이지 끝 근처에서 위로 올라가며
 * 모든 픽셀이 같은 색(빈 줄)인 행을 찾아 그 위치에서 자릅니다.
 */
const findPageBreaks = (canvas: HTMLCanvasElement, sliceHeightPx: number): number[] => {
    const breaks = [0];
    const ctx = canvas.getContext('2d');
    const maxLookBack = Math.floor(sliceHeightPx * 0.2);

    let y = 0;
    while (canvas.height - y > sliceHeightPx) {
        let cut = y + sliceHeightPx;

        if (ctx && maxLookBack > 0) {
            const top = cut - maxLookBack;
            let data: Uint8ClampedArray;
            try {
                data = ctx.getImageData(0, top, canvas.width, maxLookBack).data;
            } catch {
                // 캔버스를 읽을 수 없으면(교차 출처 이미지 등) 고정 높이로 자릅니다
                breaks.push(cut);
                y = cut;
                continue;
            }
            const rowBytes = canvas.width * 4;

            for (let row = maxLookBack - 1; row >= 0; row--) {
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
                    cut = top + row + 1;
                    break;
                }
            }
        }

        breaks.push(cut);
        y = cut;
    }

    breaks.push(canvas.height);
    return breaks;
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
        fonts = []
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

    let html = '';

    if (headerText) {
        html += `<div style="text-align: center; margin-bottom: 20px; font-size: ${fontSize * 1.2}px; border-bottom: 1px solid #ccc; padding-bottom: 10px;">${escapeHtml(headerText)}</div>`;
    }

    const body = content.replace(/\n/g, '<br>');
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

        const canvas = await html2canvas(element, {
            scale: 2,
            logging: false,
            useCORS: true,
            backgroundColor,
            // html2canvas는 레이아웃을 복제 iframe에서 계산합니다. JS로 등록한 폰트는 iframe에 전달되지 않아
            // 글자 위치가 대체 폰트 기준으로 계산되고 간격이 어긋나므로, 복제 문서에도 같은 폰트를 등록합니다.
            onclone: fonts.length
                ? async (clonedDoc: Document) => {
                    await Promise.all(fonts.map((font) => addFontToDocument(clonedDoc, font)));
                }
                : undefined
        });

        // 페이지마다 위/아래 여백을 두고 캔버스를 잘라서 여러 페이지에 배치
        const contentHeightPt = pageHeight - margin * 2;
        const pxPerPt = canvas.width / pageWidth;
        const sliceHeightPx = Math.max(1, Math.floor(contentHeightPt * pxPerPt));
        const breaks = findPageBreaks(canvas, sliceHeightPx);

        const sliceCanvas = document.createElement('canvas');
        sliceCanvas.width = canvas.width;
        const ctx = sliceCanvas.getContext('2d');
        if (!ctx) {
            throw new Error('Canvas 2D context is not available');
        }

        for (let i = 0; i < breaks.length - 1; i++) {
            const sy = breaks[i];
            const sh = breaks[i + 1] - sy;
            if (sh <= 0) continue;

            sliceCanvas.height = sh;
            ctx.fillStyle = backgroundColor;
            ctx.fillRect(0, 0, sliceCanvas.width, sh);
            ctx.drawImage(canvas, 0, sy, canvas.width, sh, 0, 0, canvas.width, sh);

            if (i > 0) {
                pdf.addPage(pageSize, orientation);
            }

            if (backgroundColor.toLowerCase() !== '#ffffff') {
                pdf.setFillColor(backgroundColor);
                pdf.rect(0, 0, pageWidth, pageHeight, 'F');
            }

            if (imageFormat === 'png') {
                pdf.addImage(sliceCanvas.toDataURL('image/png'), 'PNG', 0, margin, pageWidth, sh / pxPerPt, undefined, 'FAST');
            } else {
                pdf.addImage(
                    sliceCanvas.toDataURL('image/jpeg', imageQuality),
                    'JPEG',
                    0,
                    margin,
                    pageWidth,
                    sh / pxPerPt
                );
            }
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
