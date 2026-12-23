# Bundled runtime components

The offline renderer ships unmodified files from the releases pinned in package-lock.json.

- resvg.cjs and resvg.wasm come from index.js and index_bg.wasm of [@resvg/resvg-wasm 2.6.2](https://www.npmjs.com/package/@resvg/resvg-wasm/v/2.6.2). [Source code](https://github.com/yisibl/resvg-js/tree/v2.6.2) is available under the Mozilla Public License 2.0, included in resvg-MPL-2.0.txt.
- fflate.cjs is lib/browser.cjs from [fflate 0.8.4](https://www.npmjs.com/package/fflate/v/0.8.4). Its MIT license is included in fflate-MIT.txt.

The program loads these files locally. Package installation is only needed by maintainers to verify or refresh these copies.

## GitHub mark

[Octicons mark-github-16](https://github.com/primer/octicons/blob/main/icons/mark-github-16.svg), embedded as a path in the poster footer.

MIT License

Copyright (c) 2026 GitHub Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
