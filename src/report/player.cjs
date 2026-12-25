const fs = require('node:fs');
const path = require('node:path');
const { titles, scenes } = require('./deck.cjs');

function player(ids, cards, opts, faces) {
  const read = (name) => fs.readFileSync(path.join(__dirname, '../../scripts', name), 'utf8');
  const theme = opts.theme || 'cosmos';
  const en = opts.lang === 'en';
  const labels = titles(ids, en, theme);
  const movie = { ids, theme, en, names: Object.fromEntries(ids.map((id, i) => [id, labels[i]])), cards };
  if (theme === 'cosmos') movie.scenes = ids.map((id) => scenes[id][0]);
  const { videoFonts, videoScript } = require('./video.cjs');
  movie.videoFonts = cards.map(videoFonts);
  const fields = {
    download: en ? 'Download video' : '下载视频',
    video: videoScript(),
    scenes: theme === 'cosmos' ? require('./scenes.cjs').sceneScript() : '',
    locale: en ? 'en' : 'zh-CN',
    title: en ? 'My Agent Year' : '我的 Agent 年度报告',
    prev: en ? 'Previous' : '上一页',
    next: en ? 'Next' : '下一页',
    seek: en ? 'Seek' : '播放进度',
    speed: en ? 'Speed' : '播放倍速',
    full: en ? 'Fullscreen' : '全屏',
    fonts: faces.names
      .map(
        (name, i) =>
          '@font-face{font-family:' +
          name +
          ';src:url(data:font/ttf;base64,' +
          faces.buffers[i].toString('base64') +
          ')}',
      )
      .join('\n'),
    engine: [
      'motion.js',
      ...(theme === 'cosmos'
        ? ['cosmos-design.js', 'cosmos-motion.js', 'cosmos-fx.js']
        : theme === 'proof'
          ? ['proof-motion.js']
          : []),
    ]
      .map(read)
      .join('\n'),
    player: read('player.js'),
    // Embed only rendered artwork. Never interpolate report text into executable markup.
    movie: JSON.stringify(movie).replaceAll('<', '\\u003c'),
  };
  return read('theater.html').replace(/{{(\w+)}}/g, (_, key) => fields[key]);
}
module.exports = { player };
