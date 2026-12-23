// Build anonymous, recurring request patterns rather than redacting strings
// in place. No text supplied by a user or read from a summary is copied out.
const { terms } = require('./vocabulary.cjs');
const { dictionaries, brief } = require('./language.cjs');
const { check, readJSON } = require('./core.cjs');
const fs = require('node:fs');
const path = require('node:path');
const subjects = new Set(('数据库 可视化 机器学习 人工智能 大模型 数据集 工作流 自动化 用户体验 服务器 微服务 前端 后端 交互设计 单元测试 时间线 关键词 数据分析 响应式 图标 算法 排版 配色 图表 部署 调试 重构 原型 文案 海报 界面 布局 测试 代码 论文 引用 文献 网络 数据 文章 图像 图片 模型 视频 动画 游戏 科研 翻译 写作 python swift sql rust docker postgresql javascript typescript react').split(' '));
const actions = Object.values(dictionaries.verbs).map(([label])=>label);
const question = '本机版已生成。是否允许当前 Agent 根据脱敏后的常见请求、动作组合、话题占比和季度变化做 AI 深度分析？这些信息可能由云端处理，仍可能透露兴趣和工作习惯。不会提供原话、自由词表、姓名、项目名或具体日期。拒绝不影响本机版。';

function evidence(users, local) {
  const rows = users.filter(e => e.analyzed && e[terms] && e.words);
  if (rows.length < 20) return;
  const patterns = new Map(), seasonal = Array.from({length:4},()=>new Map());
  function hit(map, key, session) {
    if (!map.has(key)) map.set(key, { messages:0, sessions:new Set() });
    const item = map.get(key);
    item.messages++;
    item.sessions.add(session);
  }
  for (const e of rows) {
    const q = Math.floor((Number(local(e.at).day.slice(5,7))-1)/3);
    const objects = [...new Set(e[terms].filter(w=>subjects.has(w)))].slice(0,6);
    for (const word of objects) hit(seasonal[q],word,e.session);
    for (const id of e.words.verbs.slice(0,2)) {
      const action = dictionaries.verbs[id][0];
      if (objects.length) hit(patterns,[action,...objects.slice(0,3).sort()].join('|'),e.session);
    }
  }
  const recurring = map => [...map].filter(([,v])=>v.messages>=5 && v.sessions.size>=3)
    .sort((a,b)=>b[1].messages-a[1].messages).slice(0,6).map(([k])=>k);
  return { patterns:recurring(patterns), quarters:seasonal.map(recurring) };
}
function profile(s) {
  const out = brief(s);
  const d = s.recurring;
  if (!out || !d) return null;
  const patterns = [];
  for (const pattern of d.patterns.slice(0,6)) {
    const [action,...items] = pattern.split('|');
    if (actions.includes(action) && items.length && items.length<=3 && items.every(w=>subjects.has(w)))
      patterns.push(action+' · '+items.join('、'));
  }
  const quarters = {};
  for (let i=0;i<4;i++) {
    const items = d.quarters[i].filter(w=>subjects.has(w)).slice(0,6);
    if (items.length) quarters['第'+(i+1)+'季度'] = items;
  }
  if (!patterns.length && !Object.keys(quarters).length) return null;
  return {...out, 常见请求概括:patterns, 各季常见概念:quarters};
}
function disclose(report) {
  check(path.basename(report)==='index.html' && path.basename(path.dirname(report))==='private' &&
    fs.lstatSync(report).isFile(), '请选择本机生成的私版。');
  const html = fs.readFileSync(report,'utf8');
  const marker = html.match(/<!--annual-reading-([a-f0-9]{32})-->/);
  check(marker,'该报告没有足够的素材，或已完成解读。');
  const s = readJSON(path.join(path.dirname(report),'summary.json'));
  const result = profile(s);
  check(result,'无可用的脱敏素材。');
  return {status:'ready',ticket:marker[1],profile:result};
}
module.exports = { evidence, profile, question, disclose };
