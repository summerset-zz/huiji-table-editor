# Huiji Table Editor

A TypeScript project compiled with Rollup.js to ES5-compatible JavaScript and CSS.

## Features

- TypeScript source code compiled to ES5-compatible JavaScript
- Single bundled JS file and CSS file output
- Rollup.js for efficient bundling
- Prettier for code formatting
- Source maps for debugging

## Getting Started

### Installation

```bash
npm install
```

### Development

Build in watch mode:
```bash
npm run dev
```

### Production Build

```bash
npm run build
```

### Code Formatting

Format all source files:
```bash
npm run format
```

Check formatting:
```bash
npm run format:check
```

### Clean Build Directory

```bash
npm run clean
```

## Project Structure

```
├── src/
│   ├── index.ts       # Main TypeScript entry point
│   └── styles.css     # Main stylesheet
├── dist/              # Build output (generated)
│   ├── bundle.js      # Compiled JavaScript bundle
│   └── styles.css     # Processed CSS
├── index.html         # Demo HTML file
├── rollup.config.js   # Rollup configuration
├── tsconfig.json      # TypeScript configuration
├── .prettierrc        # Prettier configuration
└── package.json       # Project dependencies and scripts
```

## Browser Compatibility

The compiled JavaScript is ES5-compatible and should work in:
- Internet Explorer 9+
- Chrome 5+
- Firefox 4+
- Safari 5+
- Opera 11.6+

## Usage

Include the compiled files in your HTML:

```html
<link rel="stylesheet" href="dist/styles.css">
<script src="dist/bundle.js"></script>
<script>
    new HuijiTableEditor('your-container-id');
</script>
```
