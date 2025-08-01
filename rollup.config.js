import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import typescript from '@rollup/plugin-typescript';
import terser from '@rollup/plugin-terser';
import postcss from 'rollup-plugin-postcss';
import del from 'rollup-plugin-delete';
import analyzer from 'rollup-plugin-analyzer';
import replace from '@rollup/plugin-replace';
import fs from 'fs';

// Generate build timestamp in YYMMDD-HHMMSS format
const now = new Date();
const year = String(now.getFullYear()).slice(-2);
const month = String(now.getMonth() + 1).padStart(2, '0');
const day = String(now.getDate()).padStart(2, '0');
const hours = String(now.getHours()).padStart(2, '0');
const minutes = String(now.getMinutes()).padStart(2, '0');
const seconds = String(now.getSeconds()).padStart(2, '0');
const buildTime = `${year}${month}${day}-${hours}${minutes}${seconds}`;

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
        replace({
            __BUILD_TIME__: JSON.stringify(buildTime),
            preventAssignment: true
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
