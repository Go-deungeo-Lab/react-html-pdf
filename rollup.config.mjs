import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import typescript from '@rollup/plugin-typescript';
import terser from '@rollup/plugin-terser';
import peerDepsExternal from 'rollup-plugin-peer-deps-external';

export default {
    input: 'src/index.ts',
    output: [
        {
            file: 'dist/index.mjs',
            format: 'esm',
            sourcemap: true
        },
        {
            file: 'dist/index.cjs',
            format: 'cjs',
            exports: 'named',
            sourcemap: true
        }
    ],
    plugins: [
        peerDepsExternal(),
        resolve(),
        commonjs(),
        typescript({
            tsconfig: './tsconfig.build.json'
        }),
        terser()
    ],
    external: ['react', 'react-dom', 'react/jsx-runtime', 'jspdf', 'html2canvas-pro']
};
