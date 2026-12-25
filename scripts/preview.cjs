// Local design review of synthetic posters. Only serve the demo and its allowlisted assets.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { options } = require('../src/cli.cjs');
const { demo } = require('../src/demo.cjs');
const { merge } = require('../src/merge.cjs');
const { summarize } = require('../src/metrics.cjs');
const { story } = require('../src/report/story.cjs');
const { artwork } = require('../src/report/art.cjs');

const theme = process.env.PREVIEW_THEME || 'cosmos';
const opts = options(['demo', '--year', '2026', '--tz', 'Asia/Shanghai', '--theme', theme]);
const d = story(summarize(merge([demo(opts)]), opts), opts);
const { cards, titles } = artwork(d);
const fonts = ['PosterSC', 'PosterDisplay', 'PosterLight', 'PosterGrotesk', 'PosterMono'];
const files = new Map(fonts.map((name) => ['/' + name + '.ttf', 'font/ttf']));
const posters = cards
  .map((card, i) => {
    const n = i + 1;
    const match = card.match(/optics:(\d+)/);
    const scene = match && require('../src/report/deck.cjs').background(match[1]);
    if (scene) files.set('/optics/' + scene + '.jpg', 'image/jpeg');
    // Each SVG has its own gradient/pattern definitions in the single scrolling document.
    const svg = card
      .replace(/id="/g, 'id="p' + n + '-')
      .replaceAll('url(#', 'url(#p' + n + '-')
      .replace(scene ? 'optics:' + match[1] : '', scene ? '/optics/' + scene + '.jpg' : '');
    return `<section id="poster-${n}" aria-label="${n} / ${cards.length} · ${titles[i]}">${svg}</section>`;
  })
  .join('');
const page = `<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>我的 Agent 年度报告 · 海报预览（虚构数据）</title>
<style>
${fonts.map((name) => '@font-face{font-family:' + name + ';src:url(/' + name + '.ttf)}').join('')}
*{box-sizing:border-box}html{background:${theme === 'proof' ? '#e6e1d5' : '#11151e'};color:${theme === 'proof' ? '#181715' : '#e7ecfa'};scroll-snap-type:y proximity}
body{margin:0}section{min-height:100svh;scroll-snap-align:center;display:grid;place-items:center;padding:12px 0}
svg{width:min(calc((100svh - 24px)*${theme === 'cosmos' ? 9/14 : .75}),calc(100vw - 116px),1080px);height:auto;display:block;box-shadow:0 8px 38px #03040885}
nav{position:fixed;right:12px;top:50%;transform:translateY(-50%);display:grid;gap:2px}
a{display:grid;place-items:center;width:34px;height:clamp(23px,5vh,38px);color:#8694ae;font:14px PosterMono,monospace;text-decoration:none}
#overview{position:fixed;top:12px;left:12px;z-index:2;font:14px system-ui;color:#eaf5ff;background:#1a2438;border:1px solid #35405a;border-radius:8px;padding:8px 14px;cursor:pointer}
html.overview{scroll-snap-type:none}
.overview main{max-width:1200px;margin:auto;padding:64px 16px 24px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
.overview nav{display:none}
.overview section{display:block;min-height:0;padding:0;cursor:zoom-in}
.overview svg{width:100%}
.overview section:hover{outline:2px solid #a3e4fd}
@media(max-width:960px){.overview main{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:680px){.overview main{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding-inline:8px}}
a[aria-current=true],a:hover{color:#fff;background:#263147;border-radius:6px}
@media(max-width:580px){nav{display:none}svg{width:min(100vw,calc((100svh - 24px)*${theme === 'cosmos' ? 9/14 : .75}))}}
</style>
<button id="overview" aria-pressed="false">总览</button><main>${posters}</main><nav aria-label="海报导航">${titles.map((t, i) => `<a title="${t}" href="#poster-${i + 1}">${i + 1}</a>`).join('')}</nav>
<script>
const links=[...document.links],sections=[...document.querySelectorAll('section')];
let active=0;
const toggle=document.querySelector('#overview');
function overview(on){
 document.documentElement.classList.toggle('overview',on);
 toggle.setAttribute('aria-pressed',String(on));
 toggle.textContent=on?'逐页查看':'总览';
 if(on) window.scrollTo(0,0);
 else sections[active].scrollIntoView({block:'center'});
}
toggle.onclick=()=>overview(!document.documentElement.classList.contains('overview'));
sections.forEach((section,i)=>section.onclick=()=>{
 if(document.documentElement.classList.contains('overview')){active=i;overview(false)}
});
if(location.hash==='#overview')overview(true);
const observer=new IntersectionObserver(entries=>{for(const e of entries)if(!document.documentElement.classList.contains('overview')&&e.intersectionRatio>.51){
active=sections.indexOf(e.target);
links.forEach((a,i)=>a.setAttribute('aria-current',i===active));
}},{threshold:.51});
sections.forEach(s=>observer.observe(s));
document.addEventListener('keydown',e=>{
if(e.altKey||e.ctrlKey||e.metaKey||e.target.isContentEditable)return;
if(document.documentElement.classList.contains('overview')){
 if(e.key==='Escape')overview(false);
 return;
}
const step={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];
if(step){e.preventDefault();sections[active+step]?.scrollIntoView()}
});
</script></html>`;
const server = http.createServer((req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.url === '/') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.end(page);
  }
  if (!files.has(req.url)) {
    res.writeHead(404);
    return res.end();
  }
  res.setHeader('Content-Type', files.get(req.url));
  fs.createReadStream(path.join(__dirname, '../assets', req.url)).pipe(res);
});
server.listen(Number(process.env.PREVIEW_PORT || 0), '127.0.0.1', () =>
  console.log('http://127.0.0.1:' + server.address().port + '/'),
);
