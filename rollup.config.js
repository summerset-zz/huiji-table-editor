import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import typescript from '@rollup/plugin-typescript';
import terser from '@rollup/plugin-terser';
import postcss from 'rollup-plugin-postcss';
import del from 'rollup-plugin-delete';
import analyzer from 'rollup-plugin-analyzer';
import fs from 'fs';

export default {
    input: 'src/index.ts',
    external: ['axios', 'handsontable'], // Don't bundle axios or handsontable - use global versions
    output: {
        file: 'dist/huijiTableEditor.js',
        format: 'iife',
        name: 'HuijiTableEditor',
        sourcemap: false,
        globals: {
            axios: 'axios', // Map external module to global variable
            handsontable: 'Handsontable' // Map to global Handsontable
        }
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
        analyzer({
            summaryOnly: true,
            limit: 20,
            writeTo: (analysisString) => {
                console.log(analysisString);
                // Optionally write to file
                fs.writeFileSync('bundle-analysis.txt', analysisString);
            }
        }),
    ],
};
