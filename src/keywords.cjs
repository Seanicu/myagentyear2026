// Public cards use only these concepts, never open vocabulary or literal excerpts.
// Share one ID across languages and count each concept at most once per message.
const concepts = {
  python: ['Python', 'Python', /\bpython\b/i],
  swift: ['Swift', 'Swift', /\bswift(?:ui)?\b/i],
  rust: ['Rust', 'Rust', /\brust\b/i],
  js: ['JavaScript', 'JavaScript', /\bjavascript\b/i],
  ts: ['TypeScript', 'TypeScript', /\btypescript\b/i],
  web: ['前端', 'Frontend', /前端|\bfront[ -]?end\b/i],
  backend: ['后端', 'Backend', /后端|\bback[ -]?end\b/i],
  algorithm: ['算法', 'Algorithms', /算法|\balgorithms?\b/i],
  prototype: ['原型', 'Prototypes', /原型|\bprototyp(?:e|ing)\b/i],
  api: ['接口', 'APIs', /接口|\bapis?\b/i],
  audio: ['音频', 'Audio', /音频|语音|\b(?:audio|speech)\b/i],
  video: ['视频', 'Video', /视频|剪辑|\bvideos?\b/i],
  game: ['游戏', 'Games', /游戏|\bgames?\b/i],
  music: ['音乐', 'Music', /音乐|作曲|\bmusic\b/i],
  photo: ['摄影', 'Photography', /摄影|拍照|\bphotography\b/i],
  story: ['故事', 'Stories', /故事|小说|\b(?:stor(?:y|ies)|novels?)\b/i],
  teach: ['教学', 'Teaching', /课程|教学|教案|\b(?:courses?|lessons?|teaching)\b/i],
  travel: ['旅行', 'Travel', /旅行|行程|\b(?:travel|itinerary)\b/i],
  report: ['报告', 'Reports', /报告|汇报|\breports?\b/i],
  slide: ['演示', 'Slides', /幻灯片|演示文稿|\b(?:ppt|slides?|presentations?)\b/i],
  summary: ['总结', 'Summaries', /总结|归纳|\b(?:summary|summarize)\b/i],
  code: ['代码', 'Code', /代码|编程|\b(?:code|coding)\b/i],
  debug: ['排错', 'Debugging', /调试|排错|报错|修复|\b(?:debug|bug|fix)\b/i],
  db: ['数据库', 'Databases', /数据库|\b(?:database|sql|postgresql)\b/i],
  test: ['测试', 'Testing', /测试|\btest(?:s|ing)?\b/i],
  design: ['设计', 'Design', /设计|\bdesign\b/i],
  ui: ['界面', 'Interfaces', /界面|交互|\b(?:ui|ux|interface)\b/i],
  color: ['配色', 'Color', /配色|色彩|\b(?:colou?r|palette)\b/i],
  type: ['排版', 'Typography', /排版|布局|\b(?:layout|typography)\b/i],
  image: ['图像', 'Images', /图像|图片|图标|海报|\b(?:image|icon|poster)s?\b/i],
  motion: ['动画', 'Animation', /动画|动效|\b(?:motion|animation)\b/i],
  copy: ['文案', 'Writing', /文案|写作|文章|草稿|\b(?:copywriting|draft|writing)\b/i],
  translate: ['翻译', 'Translation', /翻译|\btranslat(?:e|ion)\b/i],
  research: ['研究', 'Research', /研究|论文|文献|\b(?:research|papers?)\b/i],
  cite: ['出处', 'Sources', /出处|来源|引用|\b(?:citations?|sources?)\b/i],
  chart: ['图表', 'Charts', /可视化|表格|图表|\b(?:chart|spreadsheet|visualization)s?\b/i],
  data: ['数据', 'Data', /数据(?!库)|统计|\b(?:data|dataset|statistics)\b/i],
  ops: ['部署', 'Deployment', /部署|上线|服务器|\b(?:deploy|server|deployment)\b/i],
  auto: ['自动化', 'Automation', /自动化|工作流|\b(?:automation|workflow)\b/i],
  model: ['模型', 'Models', /模型|\b(?:models?|llms?)\b/i],
  why: ['原理', 'How it works', /为什么|原理|\bwhy\b/i],
  plan: ['方案', 'Planning', /方案|计划|规划|\bplans?\b/i],
  check: ['验证', 'Verification', /验证|核对|\b(?:verify|check)\b/i],
  edit: ['修改', 'Revision', /修改|调整|改写|润色|优化|\b(?:revise|adjust|improve|edit|rewrite)\b/i],
  compare: ['比较', 'Comparison', /比较|对比|\bcompare\b/i],
  analyze: ['分析', 'Analysis', /分析|梳理|\banaly[sz](?:e|is)\b/i],
};
function keywords(text) {
  const clean = require('./core.cjs')
    .clean(text)
    .replace(/https?:\/\/\S+|\S+@\S+|`[^`]*`/g, ' ');
  return Object.keys(concepts).filter((id) => concepts[id][2].test(clean));
}
module.exports = { concepts, keywords };
