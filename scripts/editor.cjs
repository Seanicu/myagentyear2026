const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { createHash, randomUUID } = require('node:crypto');
const { preview } = require('./editor-preview.cjs');
const file = require.resolve('../src/report/presets.json');
const schema = require(file);
const version = (bytes) => createHash('sha256').update(bytes).digest('hex');
const vars = (s) => (s.match(/\{\w+\}/g) || []).sort().join(',');
function validate(value, ref = schema, key = '') {
  if (typeof ref === 'string') {
    if (
      typeof value !== 'string' ||
      value.length > 240 ||
      (ref && !value.trim()) ||
      /[\x00-\x1f\uFFFE\uFFFF]/u.test(value) ||
      !value.isWellFormed()
    )
      throw Error(key + ' 请填写 1–240 字的单行文字');
    if (vars(value) !== vars(ref) || /[{}]/.test(value.replace(/\{\w+\}/g, '')))
      throw Error(key + ' 请保留变量 ' + vars(ref));
    return;
  }
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(ref) !== Array.isArray(value) ||
    Object.keys(value).length !== Object.keys(ref).length
  )
    throw Error('预设结构不匹配');
  for (const k of Object.keys(ref)) validate(value[k], ref[k], key ? key + '.' + k : k);
}

function editor(target = file) {
  return http.createServer(async (req, res) => {
    const send = (status, data) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(data));
    };
    const host = '127.0.0.1:' + req.socket.localPort;
    if (req.headers.host !== host) return send(403, { error: '仅限本机访问' });
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'",
    );
    const url = req.url.split('?', 1)[0];
    try {
      if (req.method === 'GET') {
        if (url === '/favicon.ico') {
          res.writeHead(204);
          return res.end();
        }
        if (url === '/data') {
          const bytes = fs.readFileSync(target);
          return send(200, { presets: JSON.parse(bytes), version: version(bytes) });
        }
        if (url === '/') {
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          return res.end(fs.readFileSync(path.join(__dirname, 'editor.html')));
        }
        if (/^\/(Poster(SC|Light|Display|Grotesk|Mono)\.ttf|optics\/([1-9]|1[0-6])\.jpg)$/.test(url)) {
          res.setHeader('Content-Type', url.endsWith('ttf') ? 'font/ttf' : 'image/jpeg');
          res.setHeader('Cache-Control', 'private,max-age=3600');
          return res.end(fs.readFileSync(path.join(__dirname, '../assets', url)));
        }
      }
      if (req.method !== 'POST' || !['/save', '/preview'].includes(url)) return send(404, {});
      if (req.headers.origin !== 'http://' + host || req.headers['content-type'] !== 'application/json')
        return send(403, { error: '请从本机编辑页操作' });
      let body = '';
      req.setEncoding('utf8');
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 500000) return send(413, { error: '文件过大' });
      }
      const input = JSON.parse(body);
      validate(input.presets);
      if (url === '/preview') return send(200, preview(input));
      if (input.version !== version(fs.readFileSync(target)))
        return send(409, { error: '文件已在别处更新，请先复制改动，再刷新页面。' });
      const bytes = JSON.stringify(input.presets, null, 2) + '\n';
      const tmp = target + '.' + randomUUID() + '.tmp';
      try {
        fs.writeFileSync(tmp, bytes, { flag: 'wx' });
        fs.renameSync(tmp, target);
      } finally {
        if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
      }
      send(200, { version: version(bytes) });
    } catch (err) {
      send(400, { error: err.message });
    }
  });
}
if (require.main === module) {
  const server = editor();
  server.listen(Number(process.env.EDITOR_PORT || 4316), '127.0.0.1', () =>
    console.log('http://127.0.0.1:' + server.address().port + '/'),
  );
}
module.exports = { editor, validate };
