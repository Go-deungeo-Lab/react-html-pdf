import type { FC } from 'react';
import type { PdfDownloadButtonProps } from 'react-html-pdf';

export { generatePdf, loadFonts } from 'react-html-pdf';
export type { PdfDownloadButtonProps, PdfGeneratorOptions, PdfFont } from 'react-html-pdf';

/** react-html-pdf의 PdfDownloadButton과 같고, 버튼 기본 문구만 'PDF 다운로드'입니다. */
export declare const PdfDownloadButton: FC<PdfDownloadButtonProps>;
export default PdfDownloadButton;
