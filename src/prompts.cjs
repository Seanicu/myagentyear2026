// Poster 6 uses entries 1–10 from the second chart in https://meta.appinn.net/t/topic/76544/1
// Cross-check: https://www.ananlin.com/fun/MJ4POlQeIgtXVH25s4lbF
// Keep the source order for ties. Only the local user's messages set the counts.
const prompts = {
  runnable: [
    '给我生成完整可运行的代码',
    'Give me complete runnable code',
    /完整.{0,5}(?:能跑|能运行|可运行|能直接用).{0,4}代码|可运行的完整代码|(?:full|complete) (?:working|runnable) code/i,
  ],
  replyZh: [
    '用中文回答',
    'Answer in Chinese',
    /(?:用|换成|改用)中文(?:来)?(?:回答|回复|说|解释)|(?:请|说)中文|(?:answer|reply|respond) in chinese/i,
  ],
  reuse: [
    '我说了要复用现有接口',
    'Reuse the existing API',
    /(?:复用|沿用|继续用).{0,4}(?:现有|已有|原有|原来的).{0,3}(?:接口|api)|reuse (?:the )?existing (?:api|interface)/i,
  ],
  todos: [
    '别又给我生成一堆 TODO',
    'No more TODOs',
    /(?:别|不要|不许|不准|禁止|不能).{0,12}todo|(?:no(?: more)?|don['’]t (?:add|leave)) (?:any )?todos?\b/i,
  ],
  dependency: [
    '为什么又引入新依赖',
    'Another new dependency?',
    /(?:为什么|怎么|又|别|不要).{0,6}(?:引入|加|引进|添加).{0,4}依赖|(?:another|why.{0,24}(?:add|introduce).{0,10}|no) (?:new )?dependenc(?:y|ies)/i,
  ],
  repeat: [
    '这个错误你上次就犯过',
    'You made that mistake before',
    /(?:错误|问题|错).{0,6}(?:上次|之前|已经).{0,4}(?:犯|出|遇到|出现)过|又犯.{0,5}(?:同样|一样|相同).{0,4}错|(?:made .{0,10}mistake (?:before|last time)|same (?:mistake|error) again)/i,
  ],
  optimize: [
    '别自作聪明优化',
    'Stop optimizing on your own',
    /(?:别|不要|不许|禁止).{0,8}(?:擅自|自作聪明|自行|乱|自动|随意).{0,3}优化|(?:stop|don['’]t|do not) optimi[sz](?:e|ing).{0,15}(?:on your own|without asking)/i,
  ],
  missingApi: [
    '这个 API 根本不存在',
    'That API doesn’t exist',
    /(?:api|接口).{0,6}(?:不存在|是你编的)|(?:不存在|没有)这个\s*(?:api|接口)|\bapi (?:does not|doesn['’]t) exist/i,
  ],
  error: [
    '还是报错',
    'Still getting errors',
    /(?:还是|依然|仍然|仍在|依旧).{0,4}报错|still (?:getting |seeing |throws? |getting an |the same )?(?:an )?errors?\b/i,
  ],
  comments: [
    '注释和代码对不上',
    'Comments don’t match the code',
    /(?:注释.{0,5}代码|代码.{0,5}注释).{0,6}(?:对不上|不一致|不匹配|不符)|comments? (?:don['’]t|do not|doesn['’]t) match (?:the )?code/i,
  ],
};
function promptIds(clauses) {
  return Object.keys(prompts).filter((id) =>
    clauses.some(
      (c) =>
        prompts[id][2].test(c) &&
        (!['runnable', 'replyZh', 'reuse'].includes(id) ||
          !/不用|不必|无需|不要|别|don['’]t|do not/i.test(c)),
    ),
  );
}
module.exports = { prompts, promptIds };
