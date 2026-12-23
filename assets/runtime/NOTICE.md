# Bundled runtime components

The offline renderer ships unmodified files from the releases pinned in package-lock.json.

- resvg.cjs and resvg.wasm come from index.js and index_bg.wasm of [@resvg/resvg-wasm 2.6.2](https://www.npmjs.com/package/@resvg/resvg-wasm/v/2.6.2). [Source code](https://github.com/yisibl/resvg-js/tree/v2.6.2) is available under the Mozilla Public License 2.0, included in resvg-MPL-2.0.txt.
- fflate.cjs is lib/browser.cjs from [fflate 0.8.4](https://www.npmjs.com/package/fflate/v/0.8.4). Its MIT license is included in fflate-MIT.txt.

The program loads these files locally. Package installation is only needed by maintainers to verify or refresh these copies.
