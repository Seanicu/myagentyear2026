const fs = require('node:fs');
const path = require('node:path');
const runtime = path.resolve(__dirname, '../../assets/runtime');
const read = (file) => fs.readFileSync(path.join(runtime, file), 'utf8');

function videoScript() {
  return (
    '/* ' +
    read('mp4-muxer-MIT.txt') +
    ' */\n' +
    read('mp4-muxer.js') + ';' +
    '\n' +
    fs.readFileSync(path.resolve(__dirname, '../../scripts/video.js'), 'utf8')
  );
}

// SVG images cannot use document fonts. Embed only the glyphs needed on this
// page, including every digit used by animated counters, in the video overlay.
let wasm;
function subset(bytes, text) {
  wasm ??= new WebAssembly.Module(fs.readFileSync(path.join(runtime, 'harfbuzz-subset.wasm')));
  const hb = new WebAssembly.Instance(wasm).exports;
  hb._initialize();
  const ptr = hb.malloc(bytes.length);
  new Uint8Array(hb.memory.buffer, ptr, bytes.length).set(bytes);
  const blob = hb.hb_blob_create(ptr, bytes.length, 1, 0, 0);
  const face = hb.hb_face_create(blob, 0);
  const input = hb.hb_subset_input_create_or_fail();
  const set = hb.hb_subset_input_unicode_set(input);
  for (const ch of new Set(text)) hb.hb_set_add(set, ch.codePointAt(0));
  const result = hb.hb_subset_or_fail(face, input);
  if (!result) throw Error('Font subset failed');
  const out = hb.hb_face_reference_blob(result);
  const data = hb.hb_blob_get_data(out, 0);
  return Buffer.from(hb.memory.buffer, data, hb.hb_blob_get_length(out)).toString('base64');
}
function videoFonts(svg) {
  const text = '0123456789,.% -+&<>"\'' + svg.replace(/<[^>]*>/g, '');
  return ['PosterLight', 'PosterSC', 'PosterDisplay', 'PosterMono', 'PosterGrotesk']
    .filter((name) => svg.includes(name))
    .map((name) => {
      const bytes = fs.readFileSync(path.resolve(runtime, '..', name + '.ttf'));
      return '@font-face{font-family:' + name + ';src:url(data:font/ttf;base64,' + subset(bytes, text) + ')}';
    })
    .join('');
}
module.exports = { videoFonts, videoScript };
