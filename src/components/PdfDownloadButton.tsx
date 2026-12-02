import React, { useState } from 'react';
import { generatePdf, PdfGeneratorOptions } from '../utils/pdfGenerator';

export interface PdfDownloadButtonProps {
    /** 버튼에 표시될 텍스트 */
    text?: string;
    /** 다운로드될 PDF 파일명 */
    fileName?: string;
    /** PDF에 들어갈 내용 (HTML 문자열) */
    content: string;
    /** PDF 스타일 옵션 */
    style?: PdfGeneratorOptions['style'];
    /** 버튼 스타일 변형 */
    variant?: 'primary' | 'secondary' | 'outline' | 'gradient';
    /** 버튼 크기 */
    size?: 'sm' | 'md' | 'lg';
    /** 로딩 상태 */
    isLoading?: boolean;
    /** 비활성화 상태 */
    disabled?: boolean;
    /** 커스텀 클래스 */
    className?: string;
    /** 버튼에 적용할 추가 인라인 스타일 */
    buttonStyle?: React.CSSProperties;
    /** 다운로드 시작 시 콜백 */
    onDownloadStart?: () => void;
    /** 다운로드 완료 후 콜백 */
    onDownloadComplete?: () => void;
    /** 에러 발생 시 콜백 */
    onError?: (error: Error) => void;
}

const SPIN_KEYFRAMES = '@keyframes react-html-pdf-spin{to{transform:rotate(360deg)}}';

const baseStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    fontWeight: 500,
    border: '2px solid transparent',
    cursor: 'pointer',
    transition: 'background-color 0.2s, box-shadow 0.2s, opacity 0.2s',
    boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
    fontFamily: 'inherit',
    lineHeight: 1
};

const variantStyles: Record<NonNullable<PdfDownloadButtonProps['variant']>, { normal: React.CSSProperties; hover: React.CSSProperties }> = {
    primary: {
        normal: { backgroundColor: '#2563eb', color: '#ffffff' },
        hover: { backgroundColor: '#1d4ed8', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }
    },
    secondary: {
        normal: { backgroundColor: '#f1f5f9', color: '#0f172a' },
        hover: { backgroundColor: '#e2e8f0' }
    },
    outline: {
        normal: { backgroundColor: 'transparent', color: '#2563eb', borderColor: '#2563eb' },
        hover: { backgroundColor: '#eff6ff' }
    },
    gradient: {
        normal: { backgroundImage: 'linear-gradient(to right, #2563eb, #4f46e5)', color: '#ffffff' },
        hover: { backgroundImage: 'linear-gradient(to right, #1d4ed8, #4338ca)', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }
    }
};

const sizeStyles: Record<NonNullable<PdfDownloadButtonProps['size']>, React.CSSProperties> = {
    sm: { height: 32, padding: '0 12px', fontSize: 14, gap: 6 },
    md: { height: 40, padding: '0 16px', fontSize: 16, gap: 8 },
    lg: { height: 48, padding: '0 24px', fontSize: 18, gap: 10 }
};

const iconSize = { sm: 16, md: 20, lg: 24 };

const PdfDownloadButton: React.FC<PdfDownloadButtonProps> = ({
                                                                 text = 'Download PDF',
                                                                 fileName = 'document.pdf',
                                                                 content,
                                                                 style = {},
                                                                 variant = 'primary',
                                                                 size = 'md',
                                                                 isLoading: externalLoading,
                                                                 disabled = false,
                                                                 className,
                                                                 buttonStyle,
                                                                 onDownloadStart,
                                                                 onDownloadComplete,
                                                                 onError
                                                             }) => {
    const [internalLoading, setInternalLoading] = useState(false);
    const [hovered, setHovered] = useState(false);
    const isLoading = externalLoading || internalLoading;
    const isDisabled = disabled || isLoading;

    const handleClick = async () => {
        if (isDisabled) return;

        try {
            setInternalLoading(true);
            onDownloadStart?.();

            await generatePdf({
                content,
                fileName,
                style
            });

            onDownloadComplete?.();
        } catch (error) {
            onError?.(error instanceof Error ? error : new Error(String(error)));
        } finally {
            setInternalLoading(false);
        }
    };

    const variantStyle = variantStyles[variant] ?? variantStyles.primary;
    const computedStyle: React.CSSProperties = {
        ...baseStyle,
        ...(sizeStyles[size] ?? sizeStyles.md),
        ...variantStyle.normal,
        ...(hovered && !isDisabled ? variantStyle.hover : {}),
        ...(isDisabled ? { opacity: 0.5, cursor: 'not-allowed' } : {}),
        ...buttonStyle
    };
    const icon = iconSize[size] ?? iconSize.md;

    return (
        <button
            type="button"
            onClick={handleClick}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            disabled={isDisabled}
            aria-busy={isLoading || undefined}
            className={className}
            style={computedStyle}
        >
            {isLoading ? (
                <>
                    <style>{SPIN_KEYFRAMES}</style>
                    <svg
                        width={icon}
                        height={icon}
                        style={{ animation: 'react-html-pdf-spin 1s linear infinite' }}
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                    >
                        <circle opacity={0.25} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path opacity={0.75} fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                </>
            ) : (
                <svg
                    width={icon}
                    height={icon}
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    aria-hidden="true"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                </svg>
            )}
            {text}
        </button>
    );
};

export default PdfDownloadButton;
