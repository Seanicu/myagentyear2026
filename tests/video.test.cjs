const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { videoFonts, videoScript } = require('../src/report/video.cjs');

test('portable MP4 runtime registers a download handler and reports missing WebCodecs', async () => {
  const button = { textContent: '下载视频' };
  const status = {};
  const playback = { time: 30000 };
  const context = {
    window: {}, document: { querySelectorAll: () => [] },
    $: selector => selector === '#downloadVideo' ? button : status,
    offline: true, movie: { en: false }, playback, playing: false,
    XMLSerializer: class {}, AbortController, clearTimeout, showTime() {},
  };
  vm.runInNewContext(videoScript(), context);
  assert.equal(typeof button.onclick, 'function');
  await button.onclick();
  assert.match(status.textContent, /Chrome/);
  assert.equal(button.textContent, '下载视频');
  assert.equal(playback.exporting, false);
  assert.equal(playback.time, 30000);
});

test('video overlays embed only the fonts referenced by the animated page', () => {
  const css = videoFonts('<svg><text font-family="PosterLight">年度报告 2026</text></svg>');
  assert.match(css, /PosterLight;src:url\(data:font\/ttf;base64,/);
  assert.doesNotMatch(css, /PosterSC|PosterMono/);
  assert.ok(css.length < 50000);
});

test('MP4 export requests H.264 level 4.2 at 60 fps for the full portrait frame', async () => {
  let config;
  const button = { textContent: '下载视频' };
  const VideoEncoder = { isConfigSupported: async value => {
    config = value;
    return { supported: false };
  } };
  vm.runInNewContext(videoScript(), {
    window: { VideoEncoder, VideoFrame: class {} }, VideoEncoder,
    document: { querySelectorAll: () => [] }, $: () => button,
    offline: true, movie: { en: false }, playback: { time: 0, height: 1680 }, playing: false,
    XMLSerializer: class {}, AbortController, clearTimeout, showTime() {},
  });
  await button.onclick();
  assert.equal(config.codec, 'avc1.42002a');
  assert.deepEqual([config.width, config.height, config.framerate], [1080, 1680, 60]);
});
