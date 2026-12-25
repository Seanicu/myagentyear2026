// One isolated headless process, no listening socket, no profile reuse or page navigation.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');
const { once } = require('node:events');

function browser() {
  if (process.env.AAR_RENDERER === 'svg') return;
  const paths =
    process.platform === 'darwin'
      ? ['Google Chrome', 'Chromium', 'Microsoft Edge'].map(
          (n) => '/Applications/' + n + '.app/Contents/MacOS/' + n,
        )
      : process.platform === 'win32'
        ? [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA]
            .filter(Boolean)
            .flatMap((p) =>
              ['Google/Chrome/Application/chrome.exe', 'Microsoft/Edge/Application/msedge.exe'].map((n) =>
                path.join(p, n),
              ),
            )
        : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  return paths.find((p) => fs.existsSync(p));
}

async function screenshot(executable, cards, fonts, fontNames) {
  const height = cards[0].includes('viewBox="0 0 1080 1680"') ? 1680 : 1440;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'yearbook-'));
  const child = spawn(
    executable,
    [
      '--headless',
      '--remote-debugging-pipe',
      '--user-data-dir=' + profile,
      '--disable-background-networking',
      '--disable-extensions',
      '--disable-sync',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-component-update',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--host-resolver-rules=MAP * ~NOTFOUND',
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] },
  );
  let buffered = '',
    id = 0,
    sessionId,
    closed = false;
  const pending = new Map();
  function abort() {
    closed = true;
    for (const p of pending.values()) p.reject(Error('Browser stopped'));
    pending.clear();
  }
  child.on('error', abort);
  child.on('exit', abort);
  if (!child.stdio[3] || !child.stdio[4]) {
    fs.rmSync(profile, { recursive: true, force: true });
    throw Error('Browser pipes unavailable');
  }
  child.stdio[3].on('error', abort);
  child.stdio[4].on('error', abort);
  child.stdio[4].setEncoding('utf8').on('data', (chunk) => {
    const messages = (buffered + chunk).split('\0');
    buffered = messages.pop();
    for (const line of messages) {
      const msg = JSON.parse(line);
      const p = pending.get(msg.id);
      if (!p) continue;
      pending.delete(msg.id);
      if (msg.error || msg.result?.exceptionDetails) p.reject(Error('Browser capture failed'));
      else p.resolve(msg.result);
    }
  });
  function send(method, params = {}) {
    if (closed) throw Error('Browser unavailable');
    return new Promise((resolve, reject) => {
      pending.set(++id, { resolve, reject });
      child.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0');
    });
  }
  const timeout = setTimeout(abort, 45000);
  try {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    sessionId = (await send('Target.attachToTarget', { targetId, flatten: true })).sessionId;
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1080,
      height,
      deviceScaleFactor: 1,
      mobile: false,
    });
    const { frameTree } = await send('Page.getFrameTree');
    const css = fonts
      .map(
        (buf, i) =>
          '@font-face{font-family:' +
          fontNames[i] +
          ';src:url(data:font/ttf;base64,' +
          buf.toString('base64') +
          ')}',
      )
      .join('');
    const html =
      '<!doctype html><meta charset=utf-8><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; font-src data:; img-src data:"><style>' +
      css +
      'body{margin:0;overflow:hidden}svg{display:block}</style><body></body>';
    await send('Page.setDocumentContent', { frameId: frameTree.frame.id, html });
    const images = [];
    for (const svg of cards) {
      await send('Runtime.evaluate', {
        expression:
          '(async()=>{document.body.innerHTML=' +
          JSON.stringify(svg) +
          ';document.body.offsetHeight;await document.fonts.ready;await Promise.all([...document.querySelectorAll("svg image")].map(e=>{const img=new Image();img.src=e.href.baseVal;return img.decode()}));await new Promise(requestAnimationFrame);return true})()',
        awaitPromise: true,
      });
      const { data } = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
      const bytes = Buffer.from(data, 'base64');
      if (bytes.readUInt32BE(16) !== 1080 || bytes.readUInt32BE(20) !== height)
        throw Error('Bad screenshot size');
      images.push(bytes);
    }
    return images;
  } finally {
    clearTimeout(timeout);
    if (!closed) child.stdio[3].write(JSON.stringify({ id: ++id, method: 'Browser.close' }) + '\0');
    if (child.pid && child.exitCode === null && !child.signalCode) {
      const kill = setTimeout(() => child.kill('SIGKILL'), 2000);
      await once(child, 'exit').catch(() => {});
      clearTimeout(kill);
    }
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3 });
  }
}
module.exports = { browser, screenshot };
