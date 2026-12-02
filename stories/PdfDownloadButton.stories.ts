import type { Meta, StoryObj } from '@storybook/react';
import PdfDownloadButton from '../src/components/PdfDownloadButton';

const meta = {
    title: 'Components/PdfDownloadButton',
    component: PdfDownloadButton,
    parameters: {
        layout: 'centered',
        backgrounds: {
            default: 'light',
            values: [
                { name: 'light', value: '#ffffff' },
                { name: 'dark', value: '#1a1a1a' },
            ],
        },
    },
    tags: ['autodocs'],
    argTypes: {
        variant: {
            control: 'select',
            options: ['primary', 'secondary', 'outline', 'gradient'],
        },
        size: {
            control: 'select',
            options: ['sm', 'md', 'lg'],
        },
        style: {
            control: 'object'
        },
        isLoading: {
            control: 'boolean',
        },
        disabled: {
            control: 'boolean',
        },
        onDownloadComplete: { action: 'downloaded' },
        onDownloadStart: { action: 'download started' },
        onError: { action: 'error occurred' }
    },
} satisfies Meta<typeof PdfDownloadButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
    args: {
        text: 'Download PDF',
        fileName: 'example.pdf',
        content: '<h1>Hello!</h1><p>This is a react-html-pdf test document.</p>',
        variant: 'primary',
        size: 'md',
        style: {
            fontSize: 12,
            lineHeight: 1.5,
            margin: 20
        }
    },
};

export const StyleOptions: Story = {
    args: {
        text: 'Generate PDF',
        fileName: 'styled-document.pdf',
        content: 'A PDF document with style options applied.',
        variant: 'primary',
        size: 'md',
        style: {
            fontSize: 14,
            lineHeight: 1.8,
            margin: 30,
            textColor: '#333333',
            backgroundColor: '#f5f5f5',
            headerText: 'Document title',
            footerText: 'Page footer',
            watermark: 'CONFIDENTIAL',
            columns: 2
        }
    }
};

export const BusinessTemplate: Story = {
    args: {
        text: 'Business report',
        fileName: 'business-doc.pdf',
        content: `
            Company logo

            Business report

            Date: December 2, 2026

            1. Summary
            2. Details
            3. Conclusion
        `,
        variant: 'gradient',
        style: {
            fontSize: 12,
            headerText: 'Business report',
            footerText: '© 2026 Company Name',
            orientation: 'portrait',
            pageSize: 'a4'
        }
    }
};

export const Korean: Story = {
    name: 'Korean (한국어)',
    args: {
        text: 'PDF 다운로드',
        fileName: 'korean.pdf',
        content: `
            업무 보고서

            작성일: 2026년 12월 2일

            대한민국은 민주공화국이다. 대한민국의 주권은 국민에게 있고, 모든 권력은 국민으로부터 나온다.
        `,
        variant: 'outline',
        style: {
            fontSize: 12,
            headerText: '업무 보고서',
            footerText: '© 2026 회사명'
        }
    }
};
