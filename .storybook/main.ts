import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  // react-html-pdf 스토리만 노출 (Example/* 등 Storybook 기본 예제는 데모에서 제외)
  stories: [
    "../stories/Pdf*.stories.@(js|jsx|mjs|ts|tsx)"
  ],
  addons: [
    "@storybook/addon-links",
    "@storybook/addon-essentials",
    "@storybook/addon-onboarding",
    "@storybook/addon-interactions",
  ],
  framework: {
    name: "@storybook/react-vite",
    options: {},
  },
  docs: {
    autodocs: true,
  },
  core: {
    builder: "@storybook/builder-vite",
  },
  viteFinal: async (config) => {
    return {
      ...config,
      resolve: {
        ...config.resolve,
        alias: {
          ...config.resolve?.alias,
          '@': '/src'
        }
      }
    };
  }
};

export default config;