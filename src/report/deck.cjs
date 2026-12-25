// Scene numbers belong to the art assets, never to the order of exported files.
const scenes = {
  cover: [1, '序章', 'Opening'],
  days: [2, '见面的日子', 'Days together'],
  usage: [3, '年度用量', 'Usage'],
  models: [4, '模型迁徙史', 'Models by month'],
  work: [10, 'Agent 的工作量', 'Agent activity'],
  rhythm: [5, '发消息的时间', 'Message times'],
  typing: [11, '年度输入量', 'What you wrote'],
  thread: [12, '对话跨度', 'Thread span'],
  uses: [13, 'AI 用法', 'Ways to use AI'],
  direction: [14, '指挥 AI', 'Working with you'],
  phrases: [6, '高频表达', 'Favorite phrases'],
  courtesy: [15, '年度礼貌指数', 'Politeness'],
  style: [16, '你是哪一派', 'Your style'],
  impression: [7, '年度印象', 'Through your Agent’s eyes'],
  letter: [8, '写给下一任 Agent', 'To the next Agent'],
  closing: [9, '尾声', 'Until next time'],
};
const courtesyTitle = (en) => en ? 'A word from your Agent' : '你的 Agent 有句话想说';
const titles = (ids, en, theme) => ids.map((id) =>
  id === 'models' && theme === 'cosmos' ? (en ? 'Favorite model' : '最爱模型') :
  id === 'style' && theme === 'cosmos' ? (en ? 'Hidden achievements' : '年度隐藏成就') :
  id === 'courtesy' && theme !== 'paper' ? courtesyTitle(en) : scenes[id][en ? 2 : 1],
);
function entries(d, selection) {
  return d.plan
    .map((item, i) => ({ ...item, scene: scenes[item.id][0], number: i + 1, total: d.plan.length }))
    .filter((item) => !selection || selection.includes(item.id));
}
// Keep stable numeric scene IDs in SVGs, even for a shortened deck.
const { defaults } = require('../../scripts/cosmos-design.js');
const backgrounds = new Map(Object.entries(defaults).map(([id, v]) =>
  [scenes[id][0], id === 'cover' ? 'bloomFluxDawn' : v.visual]));
const background = (scene) => backgrounds.get(Number(scene)) || scene;
module.exports = { entries, scenes, titles, courtesyTitle, background };
