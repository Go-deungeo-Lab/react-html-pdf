'use strict';

Object.defineProperty(exports, '__esModule', { value: true });

var react = require('react');
var base = require('react-html-pdf');

var DEFAULT_TEXT = 'PDF 다운로드';

/** react-html-pdf의 PdfDownloadButton과 같고, 버튼 기본 문구만 'PDF 다운로드'입니다. */
function PdfDownloadButton(props) {
    return react.createElement(
        base.PdfDownloadButton,
        Object.assign({}, props, { text: props.text === undefined ? DEFAULT_TEXT : props.text })
    );
}

exports.PdfDownloadButton = PdfDownloadButton;
exports.default = PdfDownloadButton;
exports.generatePdf = base.generatePdf;
exports.loadFonts = base.loadFonts;
