import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import typescript from '@rollup/plugin-typescript';
import terser from '@rollup/plugin-terser';
import postcss from 'rollup-plugin-postcss';
import del from 'rollup-plugin-delete';

export default {
    input: 'src/index.ts',
    output: {
        file: 'dist/huijiTableEditor.js',
        format: 'iife',
        name: 'HuijiTableEditor',
        sourcemap: false,
    },
    plugins: [
        del({
            targets: 'dist/*',
            verbose: true
        }),
        resolve({
            browser: true,
        }),
        commonjs(),
        typescript({
            tsconfig: './tsconfig.json',
            sourceMap: false,
        }),
        postcss({
            extract: 'huijiTableEditor.css',
            minimize: false,
            sourceMap: false,
        }),
        terser({
            compress: {
                drop_console: false,
            },
            format: {
                comments: false,
            },
        }),
    ],
};
