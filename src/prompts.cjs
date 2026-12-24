// The phrases card uses all 20 intents from the second chart in https://meta.appinn.net/t/topic/76544/1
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
    /(?:用|换成|改用)中文(?:来)?(?:回答|回复|说|解释)|(?:请|说)中文(?=$|吧|谢谢|回答|回复|来|讲|解释)|(?:answer|reply|respond) in chinese/i,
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
  scopeOnly: [
    '就改这里，别的别动',
    'Only change this part',
    /(?:只|就|仅)(?:需要|允许|要|能|想|可以)?(?:你|帮我)?(?:改|动|调整|修改|改动|修改一下|修复)(?:一下)?(?:这里|这儿|这块|这一|这部|这段|这处|这行|这个|这页|这项|当前|上面|下面)|(?:其他|其它|别的|剩下的)(?:部分|地方|代码|文件|内容)?(?:都|一律)?(?:别动|不要动|别改|不要改|不动|不改|保持不变|保留原样)|\bchange nothing else\b|\bonly (?:edit|modify|change|touch|fix) (?:this|that|the selected)\b|\b(?:leave|keep) (?:everything else|the rest) (?:alone|unchanged|intact)\b/i,
  ],
  noAny: [
    '别用 any 啊大哥',
    'Don’t use any as a type',
    /(?:不要|别|禁止|不能|杜绝|避免|不准|不许|不允许|去掉|不用|移除).{0,9}\bany\b|\bany\b.{0,6}(?:换成|改成|去掉|别用)|\b(?:do not|don't|never|avoid|stop) (?:us(?:e|ing) )?(?:the )?(?:type )?any(?: as a type| type|[.:]|$)|\bno explicit any\b/i,
  ],
  runFirst: [
    '能先跑起来再说吗',
    'Get it running first',
    /(?:先|优先|首先).{0,12}(?:跑起来|跑通|跑得起来|能跑|运行起来|跑得通|启动起来|启动成功|运行成功)|(?:跑通|跑起来|能跑).{0,5}再说|(?:get|make) (?:it|this|the \w+) (?:to )?run(?:ning)? first|first.{0,18}(?:get|make).{0,20}run/i,
  ],
  compile: [
    '你这代码编译不过',
    'This code won’t compile',
    /(?:编译|构建|打包)(?:都|也|根本|直接|就|还是|仍然|没法|无法|一直){0,3}(?:不过|过不去|失败|报错|不通过|不成功|不了|没过|不行)|(?:无法|不能|没法|没能|没有通过|通不过|过不了).{0,5}编译|(?:won't|cannot|can't|doesn't|does not|fails? to) (?:even )?(?:compile|build)|(?:compilation|build) (?:fails|failed|error)/i,
  ],
  example: [
    '照着给你的例子写',
    'Follow my example',
    /(?:照着|参照|参考|按(?:照)?|模仿|仿照|沿用|跟着).{0,15}(?:例子|示例|样例|范例|范本|样板|模板|示范|demo)|(?:例子|示例|样例).{0,8}(?:照着|仿着|为准)|\b(?:follow|use|match|copy|like|based on) (?:the |my |this |that )?(?:provided |given )?(?:example|sample|template)\b/i,
  ],
  naming: [
    '别改我的命名规范',
    'Keep the naming convention',
    /(?:别|不要|不能|不准|不许|禁止|请勿|不要再).{0,10}(?:改|动|换|修改|更改|变动).{0,8}(?:命名|变量名|函数名|类名|字段名)|(?:保持|遵循|沿用|保留|按|遵守).{0,10}命名(?:规则|规范|方式|习惯|风格|约定)|(?:别|不要|不能|禁止).{0,8}(?:命名|变量名|函数名).{0,6}(?:改|动|换)|(?:命名|变量名|函数名).{0,6}(?:别动|不变|别改|不要动|不要改)|(?:keep|respect|follow|preserve|don't change).{0,20}naming|don't rename (?:the |my )?(?:variables|functions)/i,
  ],
  wrongFeature: [
    '这不是我要的功能',
    'Not the feature I asked for',
    /(?:这|那|该|你做的|你写的|你实现的)?.{0,3}(?:不是|并非).{0,8}(?:我要|想要|我需要|我说|我要求|我让).{0,8}(?:功能|效果|需求|实现|东西)|(?:功能|需求|效果).{0,10}(?:不是我要的|做错了|理解错了|不符合需求)|not (?:the (?:feature|functionality)|what) (?:that )?i (?:asked for|wanted|requested)/i,
  ],
  coreOnly: [
    '只给核心逻辑就行',
    'Just the core logic',
    /(?:只|就|仅).{0,8}(?:核心|关键|主要|最小).{0,5}(?:逻辑|代码|实现|算法)|(?:核心逻辑|关键代码).{0,3}(?:就够|就行|即可)|(?:only|just).{0,15}(?:core|essential|main) (?:logic|implementation|code)/i,
  ],
  inventedLib: [
    '别再 import 你编的库',
    'Stop importing made-up libraries',
    /(?:编造|杜撰|瞎编|虚构|编的|不存在|捏造|臆造).{0,5}(?:库|包|模块|依赖)|(?:库|包|依赖|模块).{0,6}(?:不存在|是你编的|是编的|是编造的|查无此|是虚构的)|(?:made[- ]up|fabricated|imaginary|non[- ]?existent|fake|invented) (?:libraries|library|packages?|modules?)|(?:libraries|library|packages?|modules?) (?:doesn't exist|you made up)/i,
  ],
  memory: [
    '能不能有点记忆力',
    'Did you forget again?',
    /(?:能不能|能否|能|长|有|没有|没|怎么|一点).{0,5}(?:记忆力|记性)|(?:刚才|刚刚|前面|之前|上次|又|怎么|刚说|才说).{0,12}(?:就忘|又忘|忘记|忘了|不记得|记不住)|(?:你|怎么)(?:又|还|是不是|都|怎么|这么快){0,3}(?:忘了|忘记了|记不住|不记得)|(?:did you|you|you've|have you) (?:already )?(?:forget|forgot|forgotten) (?:again|what|that|the)|(?:can't|don't) you remember/i,
  ],
};

// Match the intention within one clause, keeping both a cue and its object.
// Denial is part of some jokes (no TODOs, no new dependencies), so only
// suppress it for categories that ask for something in the affirmative.
const variants = {
  runnable:
    /(?:整份|完整).{0,6}(?:能跑|可运行|能执行).{0,4}(?:源码|代码|脚本|程序)|(?:给|写|提供|要|生成|输出|发|返回).{0,12}(?:完整|全部|全套|整份|全量).{0,9}(?:代码|源码|脚本|程序)|(?:能|可|可以).{0,5}(?:直接|拷贝|复制|粘贴|拿来|独立).{0,6}(?:跑|执行|运行|用).{0,8}(?:代码|程序|脚本)|(?:整份|完整)(?:的)?(?:代码|脚本).{0,10}(?:跑|运行|执行)|(?:full|complete|runnable|working|copy.paste.ready) (?:executable |runnable |working |source )?(?:code|script|program)\b/i,
  replyZh:
    /(?:用|说|改成|切到|切回|换成|换回|切换到|切换回|坚持|全程|直接|要求|请|以)(?:简体|繁体)?(?:中文|汉语|普通话)(?:$|吧|就好|就行|即可|谢谢|可以吗|.{0,6}(?:回答|回复|答复|答|讲|说|沟通|交流|写|解释|描述|解答|作答|输出|跟我|和我))|^(?:以后|接下来|之后|麻烦|请|后面|这次|全程|直接|都|全部|只要)*(?:简体|繁体)?(?:中文|汉语)(?:吧|即可|就行|就好|谢谢|回答|回复|说|讲|解释|输出|答复|来一遍|再说一遍|再来一次|可以吗|呢|行吗|$)|(?:回复|回答|答复|输出|交流|沟通|解释).{0,8}(?:换成|用|为|改成)(?:简体|繁体)?中文|(?:speak|answer|explain|respond|write|reply|talk|switch|say).{0,22}(?:in|to) (?:simplified |traditional )?(?:chinese|mandarin)\b|^(?:simplified )?chinese(?: please)?$/i,
  reuse:
    /(?:复用|沿用|继续用|继续使用|用回|用原|直接用|用现成|使用现有).{0,14}(?:接口|api|endpoint)|(?:有|已有|原来|现有|现成|之前).{0,6}(?:接口|api).{0,6}(?:复用|沿用|接着用|继续用|用起来|直接用)|(?:reuse|stick (?:with|to)|keep using|use) (?:the )?(?:current|original|existing|same|old) (?:api|interface|endpoint)/i,
  todos:
    /(?:不要|别|禁止|不许|不能|不留|去掉|清掉|移除|删掉|不想看|杜绝|不要有|不准).{0,18}(?:todo|待办占位|占位符|占位代码)|todo.{0,8}(?:删掉|去掉|不要留|别留|清掉)|(?:remove|avoid|without|no more|don't leave).{0,16}(?:todos?\b|placeholders?)/i,
  dependency:
    /(?:禁止|不准|不能|不允许|无需|避免|不想|不添加|不引入|不要|别|不需要).{0,9}(?:依赖|三方包|第三方库|额外的包)|(?:怎么|为什么|又).{0,10}(?:装|安装|多了|拉进|加了).{0,8}(?:包|库|依赖)|(?:avoid|without|don't|stop|no).{0,22}(?:new|extra|additional|another|external|third.party) (?:libraries|packages?|dependencies|dependency)/i,
  repeat:
    /(?:上次|之前|刚才|前面|又|已经).{0,9}(?:犯|改过|修过|出现过|说过|提过|一样|同样|也是这个|也是这类|就有这个).{0,8}(?:问题|错误|错|bug)|(?:同样|一样|相同|相同的|同一个).{0,6}(?:错|问题|bug).{0,8}(?:又|再次|还在|犯了)|(?:老毛病|老问题)又|you (?:keep|kept) making the same mistake/i,
  optimize:
    /(?:禁止|不要|别|不需要|无需|不用|不许|不要再).{0,13}(?:优化|过度设计|自作主张|擅自重构)|(?:避免|停止)过度优化|(?:stop|no|don't|avoid).{0,10}(?:unnecessary|unrequested|extra|premature) optimi[sz]/i,
  missingApi:
    /(?:接口|api|端点).{0,12}(?:编出来的|瞎编|编造|杜撰|虚构|没这|压根没有|找不到|哪来的)|(?:编造|虚构|瞎编|杜撰|捏造|没有|根本没|不存在的).{0,8}(?:api|接口|端点)|(?:made.up|fake|imaginary|nonexistent) (?:endpoint|api)/i,
  error:
    /(?:还在|还是|仍旧|依旧|仍然|依然|又|照样|照旧|一直|仍|到底还|依然会).{0,8}(?:报(?:同样的|这个|一样的)?错|报异常|出错|出问题|有错|报了错|抛异常|报error|出bug|报红|抛出异常)|(?:错误|报错|异常).{0,5}(?:还在|依旧|仍在|没解决|没好|还是有)|still.{0,18}(?:errors?|throwing|failing|broken)/i,
  comments:
    /(?:注释|代码|实现).{0,9}(?:注释|代码|实现).{0,8}(?:不一样|不同步|没对上|不吻合|不相符|不对应|不搭|不一致|相反|脱节)|(?:代码|实现).{0,8}(?:和|与).{0,4}注释.{0,4}(?:对不上|不符)|comments?.{0,24}(?:out of sync|wrong|inconsistent|different|mismatch)/i,
};
const rules=Object.entries(prompts);
const affirmative = new Set(['runnable', 'replyZh', 'reuse', 'runFirst', 'example', 'coreOnly', 'scopeOnly']);
function normalize(part) {
  return part
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/\s+/g, ' ')
    .replace(/([\u3400-\u9fff]) +(?=[\u3400-\u9fff])/g, '$1')
    .replace(/(?:能不能|可不可以|能否|可以不可以)(?=.{0,8}(?:用|请|先|给|回答|复用|写|运行|跑|只|改))/g, '')
    .replace(/(?:可否|麻烦你|请你|拜托你|劳烦你)/g, '请')
    .replace(/(?:中问|中文儿)(?=回[答复])/g, '中文')
    .replace(/(?:中文|汉语)(?:回荅|回达)/g, '中文回答');
}
function promptIds(clauses) {
  const found = new Set();
  for (const raw of clauses) {
    const t = normalize(raw);
    if (
      /(?:^(?:请|帮我|把|请把|帮我把)?(?:翻译|翻成|举例|举个例子)|这个梗|这句话|提示词|这几个字|这句台词|模仿这句|原文是|这句怎么说|是什么意思|translate\b|the phrase\b|for example\b)/i.test(
        t,
      )
    )
      continue;
    const negated =
      /(?:不用|不必|无需|不需要|不要|别(?!的)|禁止|不准|不许|不能|不想|勿|不允许|不可以|不希望|不再用|不使用|不复用|不按|不只|不应该)|\b(?:don't|do not|no need|never|without|skip|avoid|not to|cannot|can't)\b/i.test(
        t,
      );
    for (const [id, [, , rule]] of rules) {
      if (
        found.has(id) ||
        (affirmative.has(id) && negated && !(id === 'scopeOnly' && /(?:其他|其它|别的|剩下的)/.test(t)))
      )
        continue;
      if (
        id === 'replyZh' &&
        /(?:中文|汉语)(?:文档|注释|版|翻译|名|文件|变量|标题|字符|字段|输入法|教程|资料|分词|问题|用户|内容|本地化)|中文怎么|中文是什么意思|(?:回答|回复)(?:这个)?中文问题|(?:中文|汉语).{0,4}(?:说法|的意思)/i.test(
          t,
        )
      )
        continue;
      if (
        id === 'error' &&
        /(?:不再|没有|没再|没|不会|不|未)(?:再|有|继续)?(?:报错|出错|异常)|(?:报错|出错|异常).{0,4}(?:解决了|修复了|消失了)|如果|假如|万一|unless|no longer|not getting|still no|no errors?/i.test(
          t,
        )
      )
        continue;
      if (id === 'noAny' && /(?:any\s+(?!as a type\b|type\b)[a-z]+|不要用任何)/i.test(t)) continue;
      if (
        id === 'missingApi' &&
        /(?:没有|不存在).{0,9}(?:问题|异常|错误|风险|报错)|(?:如果|假如|是否|假设|一旦).{0,15}(?:接口|api)|(?:没有|没).{0,5}(?:调用|用到|使用|访问|实现|修改|改动|测试)(?:这个)?(?:接口|api)/.test(
          t,
        )
      )
        continue;
      if (
        id === 'dependency' &&
        /(?:不要|不用|无需|不许|避免).{0,5}(?:卸载|删除|移除|更新|升级|改动|修改|清理|检查|管理|依赖于)|(?:别|不要)依赖(?:你|它|这个|本地|外部|网络|之前)/.test(
          t,
        )
      )
        continue;
      if (
        id === 'todos' &&
        /(?:不(?:用|要)|别).{0,6}(?:删除|清理|去掉|移除|修改|处理|改动).{0,6}todo/.test(t)
      )
        continue;
      if (id === 'memory' && /(?:别忘|不要忘|不用记|不需要记|有记忆力的|记忆力测试|提高记忆力)/.test(t))
        continue;
      if (
        id === 'scopeOnly' &&
        /(?:不只|不能只|不可以只|不要只|别只|不要光|不光|不要仅|不应只|不只是|不止)/.test(t)
      )
        continue;
      if (id === 'compile' && /(?:如果|假如|万一|假设|whether|in case|\bif\b)/.test(t)) continue;
      if (rule.test(t) || variants[id]?.test(t)) found.add(id);
    }
  }
  return Object.keys(prompts).filter((id) => found.has(id));
}
module.exports = { prompts, promptIds };
