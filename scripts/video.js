// Replay the actual deck at fixed presentation timestamps, independent of
// wall-clock rendering cost, screen size and the viewer's playback speed.
(() => {
  const button = $('#downloadVideo');
  const status = $('#videoStatus');
  const en = offline && movie.en;
  const label = button.textContent;
  const width = 1080, fps = 60;
  let height;
  const serializer = new XMLSerializer();
  const overlays = new WeakMap();
  function surface() {
    const el = document.createElement('canvas');
    el.width = width;
    el.height = height;
    return el.getContext('2d', { alpha: false });
  }
  async function overlay(frame) {
    const svg = frame.svg.cloneNode(true);
    // The WebGL canvas is not serializable. Composite it directly below
    // the transparent SVG, keeping compact scene transforms intact.
    svg.querySelector('rect[data-matte]')?.remove();
    if (frame.bg) {
      const bg = svg.querySelector('[data-part="background"]');
      const matte = bg.previousElementSibling;
      if (matte?.localName === 'rect' && matte.getAttribute('fill') === '#02040a') matte.remove();
      bg.remove();
    }
    svg.setAttribute('width', width);
    svg.setAttribute('height', height);
    const markup = serializer.serializeToString(svg);
    const cached = overlays.get(frame);
    if (cached?.markup === markup) return cached.image;
    const src = markup.replace('</svg>', () => '<style>' + frame.videoFonts + '</style></svg>');
    const image = new Image();
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src);
    await image.decode();
    overlays.set(frame, { markup, image });
    return image;
  }
  function transform(ctx, el) {
    const css = getComputedStyle(el);
    if (css.transform === 'none') return;
    const sx = width / el.clientWidth,
      sy = height / el.clientHeight;
    const [x, y] = css.transformOrigin.split(' ').map(parseFloat);
    const m = new DOMMatrix(css.transform);
    ctx.translate(x * sx, y * sy);
    ctx.transform(m.a, m.b, m.c, m.d, m.e * sx, m.f * sy);
    ctx.translate(-x * sx, -y * sy);
  }
  async function composite(screen, layer, s) {
    screen.fillStyle = s.choreo?.paper || '#090a12';
    screen.fillRect(0, 0, width, height);
    for (const frame of [s.left, s.right]) {
      if (!frame || frame.host.style.opacity === '0') continue;
      const fg = await overlay(frame);
      layer.fillStyle = frame.host.style.backgroundColor || s.choreo?.paper || '#02040a';
      layer.fillRect(0, 0, width, height);
      const bg = frame.host.scene?.domElement || frame.videoImage;
      if (bg) {
        layer.save();
        const m = frame.bg.getCTM();
        const root = frame.svg.getCTM();
        if (m && root) layer.transform(...matrixValues(root.inverse().multiply(m)));
        layer.globalAlpha = Number(frame.bg.style.opacity || 1);
        layer.drawImage(bg, 0, 0, width, Number(frame.bg.getAttribute('height')) || height);
        layer.restore();
      }
      layer.drawImage(fg, 0, 0, width, height);
      screen.save();
      screen.globalAlpha = Number(frame.host.style.opacity || 1);
      transform(screen, frame.host);
      screen.drawImage(layer.canvas, 0, 0);
      screen.restore();
    }
    if (s.fxCanvas) screen.drawImage(s.fxCanvas, 0, 0, width, height);
  }
  function matrixValues({ a, b, c, d, e, f }) {
    return [a, b, c, d, e, f];
  }
  async function encode(s, signal) {
    height = s.height;
    const config = {
      codec: 'avc1.42002a',
      width,
      height,
      framerate: fps,
      bitrate: 12000000,
      latencyMode: 'quality',
      avc: { format: 'avc' },
    };
    if (
      !window.VideoEncoder ||
      !window.VideoFrame ||
      !(await VideoEncoder.isConfigSupported(config)).supported
    )
      throw Error(
        en
          ? 'Open this player in desktop Chrome or Edge to export MP4.'
          : '当前浏览器不支持 MP4 编码，请用桌面版 Chrome 或 Edge 打开播放器。',
      );
    const screen = surface(),
      layer = surface();
    const target = new Mp4Muxer.ArrayBufferTarget();
    const mux = new Mp4Muxer.Muxer({
      target,
      video: { codec: 'avc', width, height, frameRate: fps },
      fastStart: 'in-memory',
    });
    let failure,
      written = 0;
    const encoder = new VideoEncoder({
      output(chunk, meta) {
        try {
          mux.addVideoChunk(chunk, meta);
          written++;
        } catch (err) {
          failure = err;
        }
      },
      error(err) {
        failure = err;
      },
    });
    const count = Math.ceil((s.plan.total * fps) / 1000);
    const us = (i) => Math.round((i * 1000000) / fps);
    try {
      encoder.configure(config);
      for (let i = 0; i < count; i++) {
        signal.throwIfAborted();
        if (failure) throw failure;
        if (s !== playback) throw new DOMException('Stopped', 'AbortError');
        s.time = (i * 1000) / fps;
        await showTime(s);
        await composite(screen, layer, s);
        const frame = new VideoFrame(screen.canvas, { timestamp: us(i), duration: us(i + 1) - us(i) });
        try {
          encoder.encode(frame, { keyFrame: i % (fps * 2) === 0 });
        } finally {
          frame.close();
        }
        if (i % 4 === 0 || encoder.encodeQueueSize > 6) {
          status.textContent =
            (en ? 'Exporting MP4 ' : '正在生成 MP4 ') + Math.floor((100 * i) / count) + '%';
          do {
            await new Promise((resolve) => setTimeout(resolve, 0));
          } while (encoder.encodeQueueSize > 6 && !failure && !signal.aborted);
        }
      }
      await encoder.flush();
      signal.throwIfAborted();
      if (failure) throw failure;
      if (written !== count) throw Error(en ? 'Incomplete video' : '视频帧不完整');
      mux.finalize();
      return new Blob([target.buffer], { type: 'video/mp4' });
    } finally {
      if (encoder.state !== 'closed') encoder.close();
    }
  }
  let job;
  button.onclick = async () => {
    if (job) {
      job.abort();
      return;
    }
    const s = playback;
    if (!s || s.loading) return;
    const resume = playing,
      time = s.time;
    if (resume) togglePlay();
    job = new AbortController();
    s.exporting = true;
    clearTimeout(s.preloadTimer);
    const controls = [
      ...document.querySelectorAll(
        '#timeline button,#timeline select,#timeline input,#transport button,#expand',
      ),
    ].filter((el) => el !== button && !el.disabled);
    controls.forEach((el) => (el.disabled = true));
    button.textContent = en ? 'Cancel' : '取消导出';
    status.textContent = en ? 'Preparing MP4…' : '正在准备 MP4…';
    try {
      const blob = await encode(s, job.signal);
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'Agent-Yearbook-' + sourceTheme() + '.mp4';
      link.textContent = en ? 'Save MP4 again' : '再次保存 MP4';
      status.replaceChildren(link);
      link.click();
      setTimeout(() => {
        URL.revokeObjectURL(link.href);
        link.remove();
      }, 300000);
    } catch (err) {
      status.textContent =
        err.name === 'AbortError'
          ? en
            ? 'Cancelled'
            : '已取消导出'
          : (en ? 'Export failed · ' : '导出失败 · ') + err.message;
    } finally {
      controls.forEach((el) => (el.disabled = false));
      button.textContent = label;
      job = null;
      s.exporting = false;
      if (s === playback) {
        s.time = time;
        s.last = null;
        showTime(s);
        if (resume) togglePlay();
      }
    }
  };
})();
