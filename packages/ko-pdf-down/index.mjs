import { createElement } from 'react';
import { PdfDownloadButton as BaseButton } from 'react-html-pdf';

export { generatePdf, loadFonts } from 'react-html-pdf';

const DEFAULT_TEXT = 'PDF 다운로드';

/** react-html-pdf의 PdfDownloadButton과 같고, 버튼 기본 문구만 'PDF 다운로드'입니다. */
export function PdfDownloadButton(props) {
    return createElement(
        BaseButton,
        Object.assign({}, props, { text: props.text === undefined ? DEFAULT_TEXT : props.text })
    );
}

export default PdfDownloadButton;
