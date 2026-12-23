const zlib = require('node:zlib');
// Node stops decoding at the first Zstandard frame. DSH appends one frame per batch.
// Walk RFC 8878 section 3.1 framing so incomplete tails never produce phantom rows.
function frameSize(b) {
  if (b.length < 5) return 0;
  if (b.readUInt32LE() !== 0xfd2fb528) throw Error('frame');
  const flags = b[4],
    single = !!(flags & 32);
  if (flags & 8) throw Error('reserved');
  let pos = 5 + (single ? 0 : 1) + [0, 1, 2, 4][flags & 3] + [single ? 1 : 0, 2, 4, 8][flags >>> 6];
  while (pos + 3 <= b.length) {
    const h = b.readUIntLE(pos, 3),
      type = (h >>> 1) & 3;
    if (type === 3) throw Error('block');
    pos += 3 + (type === 1 ? 1 : h >>> 3);
    if (h & 1) {
      if (flags & 4) pos += 4;
      return pos <= b.length ? pos : 0;
    }
  }
  return 0;
}
async function* frames(stream, ctx) {
  let pending = Buffer.alloc(0),
    retry = 0;
  function* drain() {
    while (pending.length) {
      const size = frameSize(pending);
      if (!size) break;
      yield zlib.zstdDecompressSync(pending.subarray(0, size), { maxOutputLength: 128 * 1024 ** 2 });
      pending = pending.subarray(size);
    }
    retry = pending.length * 2;
  }
  const buffers = [];
  let bytes = 0;
  for await (const chunk of stream) {
    buffers.push(chunk);
    bytes += chunk.length;
    if (bytes + pending.length > 128 * 1024 ** 2) {
      ctx.issue('limit');
      return;
    }
    if (bytes + pending.length < retry) continue;
    pending = Buffer.concat([pending, ...buffers]);
    buffers.length = 0;
    bytes = 0;
    yield* drain();
  }
  pending = Buffer.concat([pending, ...buffers]);
  yield* drain();
  if (pending.length) ctx.issue('invalid');
}
module.exports = { frames };
