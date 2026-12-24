// Keep the subject and the action in the same clause. Labels, never text, travel in a pack.
const tasks = {
  version: [
    '提交与版本管理',
    'Version control',
    /(?:创建|整理|生成|做|新建).{0,12}(?:(?:git\s*)?提交(?!表|申请)|分支|pull request|\bPR\b)|(?:合并|切换|检出|删除).{0,10}分支|推送.{0,12}(?:仓库|github|分支|远程)|提交(?:到|一下|所有|本地|当前|这些|这次|代码|改动|更改)|\b(?:git (?:commit|push|merge)|(?:open|create|merge|push|commit) (?:a |the |these )?(?:changes|branch|pull request|pr))\b/i,
  ],
  advice: [
    '讨论方案与取舍',
    'Planning & tradeoffs',
    /(?:帮我|请|你|先|需要|^)(?:来)?(?:分析|评估|规划|审查)(?:一下|下|.{0,12}(?:方案|计划|可行性|风险|合理性|利弊|思路))|你(?:觉得|怎么看|有什么建议|认为|建议)|(?:给|提出).{0,8}(?:建议|改进方案)|有什么更好.{0,6}(?:办法|方法|方案)|\b(?:what do you (?:think|recommend)|evaluate the (?:plan|risks)|weigh the tradeoffs)\b/i,
  ],
  troubleshoot: [
    '排查故障',
    'Troubleshooting',
    /(?:排查|诊断|定位).{0,10}(?:故障|异常|出错|失败|报错|问题|错误|原因)|(?:检查|查|分析|看看).{0,8}(?:为什么|哪里出|怎么回事|失败原因)|(?:为什么|怎么).{0,15}(?:报错|失败|打不开|连不上|不显示|无法|不生效)|\b(?:troubleshoot|diagnose (?:the|this)|why (?:does|is).{0,40}(?:fail|broken|not working))\b/i,
  ],
  code: [
    '写代码与排错',
    'Coding & debugging',
    /(?:添加|修改|新增|开发|实现|修复|调整|适配|优化).{0,16}(?:功能|模块|插件|后端|前端|客户端|逻辑|SDK|API\b)|(?:编写|写|改|补|重构|修复|验证|检查|优化|实现|调试).{0,14}(?:代码|脚本|函数|接口|组件|程序|报错|漏洞|bug|单元测试)|排查.{0,8}(?:错误|报错|异常)|\b(?:debug|refactor|(?:write|review|fix|implement|check|optimize).{0,32}\b(?:code|scripts?|functions?|bugs?|unit tests?|components?))\b/i,
  ],
  design: [
    '设计与排版',
    'Visual design',
    /(?:界面|排版|配色|布局|按钮|字号|字体|图标|边距|样式|视觉|间距|\bUI\b).{0,12}(?:改成|调整|太大|太小|设计|换成|不对|优化|去掉|改为)|(?:美化|优化|调整|重做|重新设计|修改).{0,12}(?:页面|视觉|颜色|样式|按钮|字体|字号|间距|动效)|(?:画|设计|分析|改|调整|优化|生成|制作|做).{0,12}(?:界面|海报|布局|交互|原型|图标|配色|排版|网页|logo|\bUI\b)|\b(?:design|draw|revise|create|adjust|analyze|redesign).{0,32}\b(?:layout|ui|interface|icons?|posters?|logo|typography|mockups?)\b/i,
  ],
  writing: [
    '写作与润色',
    'Writing & editing',
    /润色|改写|扩写|续写|校对|(?:写|改|起草|拟|精简|整理).{0,12}(?:感谢信|文案|文章|邮件|标题|报告|段落|草稿|稿子|摘要|周报|提纲|简历)|\b(?:proofread|rewrite|polish|(?:draft|write|edit|revise|shorten).{0,24}\b(?:emails?|posts?|articles?|essays?|reports?|paragraphs?|copy|drafts?))\b/i,
  ],
  translate: [
    '翻译',
    'Translation',
    /翻译(?:成|为|一下|这|下)|(?:帮我|请|^)(?:把.{1,10})?翻译|译成|中译英|英译中|\btranslate\b/i,
  ],
  research: [
    '查资料与核对出处',
    'Research',
    /(?:^|帮我|请|你|再|去)(?:查一下|搜一下|调研一下|查一查|搜一搜|搜索一下)|(?:查|搜|找|检索|分析|读|核对|对比|整理|推荐).{0,14}(?:资料|来源|出处|论文|文献|数据源|原文|引用|证据|研究|官网|文档)|(?:上网|联网)(?:查|搜)|\b(?:cite|look up|research(?= (?:the|this|how|whether|a)\b)|(?:check|compare|find|search|read|review|summarize).{0,32}\b(?:papers?|sources?|references?|citations?|studies|literature|documentation))\b/i,
  ],
  data: [
    '分析数据与作图',
    'Data & charts',
    /(?:分析|处理|统计|清洗|可视化|整理|汇总|对比).{0,12}(?:数据(?!库)|表格|报表|样本|问卷|CSV|Excel)|(?:画|绘制|生成|做).{0,12}(?:图表|折线图|柱状图|散点图|饼图)|\b(?:plot|visuali[sz]e|(?:analy[sz]e|clean|summari[sz]e|create|draw).{0,24}\b(?:data|dataset|csv|charts?|spreadsheet))\b/i,
  ],
  ops: [
    '部署与运维',
    'Deployment',
    /(?:部署|上线|发布|配置|排查|连接|检查|诊断|访问|登录|查看|更新|优化|重启|迁移|检查|验证).{0,12}(?:环境|数据库|容器|服务器|服务|网站|生产|项目|网络|域名|版本)|(?:帮我|直接|请|^|再|进行)(?:重新)?(?:部署|上线)(?:到|一下|$)|(?:发布|部署)到|服务器.{0,8}(?:部署|上线|配置|运行|排查)|\b(?:deploy|redeploy|(?:restart|configure|migrate).{0,24}\b(?:server|database|service|dns))\b/i,
  ],
  learn: [
    '学习与解释',
    'Learning',
    /(?:解释|讲解|教我|举个例子|怎么理解|通俗地讲|什么是|为什么|怎么(?:做|用|操作|设置|安装|使用|打开|配置|获取|进入|查看|实现|处理|理解|选择|添加|解决)|如何|什么意思|是什么意思|想知道原理|原理是什么)|\b(?:explain|teach me|walk me through|how does .{1,40} work|what is)\b/i,
  ],
  media: [
    '生成图像与视频',
    'Images & video',
    /(?:画一|生成|制作|剪辑|修复|处理|修改|渲染).{0,12}(?:图片|照片|插画|动画|视频|图像|张图)|\b(?:generate|draw|edit|animate|render).{0,32}\b(?:images?|videos?|photos?|illustrations?|animations?)\b/i,
  ],
  organize: [
    '安排日程与行程',
    'Scheduling & travel',
    /(?:安排|制定|规划|整理|做).{0,10}(?:行程|旅行计划|日程|旅游攻略|行程表)|\b(?:plan|schedule|organize).{0,24}\b(?:trip|itinerary|meetings?|vacation)\b/i,
  ],
};
const manners = {
  thanks:
    /^(?:好(?:的|嘞)?|嗯|太好了|收到|明白了|ok|great|many|alright)?\s*(?:非常|真的|太|十分|特别|再次|真心|万分|超级)?(?:谢谢(?!大家|各位|他们|老师)|多谢|谢啦|谢了|谢咯|感谢(?:你|您|啦|了|帮忙|支持|$)|辛苦(?:你|您|了|啦|$)|thanks?\s+(?:you|u)\b|thanks\b(?!\s+to\b)|much appreciated\b|thx\b|tysm\b)(?!信|函|词|的意思|怎么说|两个字|这两个字)/i,
  please:
    /^(?:(?:那|再|还|先|就|也)?(?:麻烦(?:你|您|帮|了|啦|再|把)|劳驾|拜托|能否(?:请|帮|麻烦)|可否(?:请|帮|麻烦)|请(?!求|假|示|愿|帖|客|款|教信))|(?:please|could you|would you|would you mind)\b)|\bplease[.! ]*$/i,
  sorry: /^(?:不好意思|抱歉|对不起|sorry\b|my apologies\b|excuse me\b)/i,
};
const directions = {
  plan: ['先看方案', 'Plan first'],
  verify: ['验证结果', 'Verify results'],
  source: ['核对出处', 'Check sources'],
  compare: ['比较选项', 'Compare options'],
  shorter: ['精简回答', 'Keep it brief'],
  scope: ['限定改动范围', 'Limit changes'],
  autonomy: ['自主决定', 'Use your judgment'],
};
const limits =
  /(?:不要|不能|避免|不应|不允许|不需要).{0,7}(?:影响|修改|删除|破坏|变动|改动|动现有)|(?:不改|保留|保持).{0,8}(?:代码|文件|原有|现有|已有|不变|功能|数据)|(?:只|仅)(?:需要|允许|能|要|对|做|在|把|去){0,2}(?:修改|改动|调整|更新|改|处理)|只(?:能)?(?:修改|改|动|处理|调整)|(?:别|不要)(?:动|修改|改|碰)|保留.{0,10}(?:原|现有|不变)|不影响现有|\b(?:only (?:change|edit|touch)|leave .{1,30} untouched|do not (?:touch|change)|keep .{1,30} unchanged)\b/i;
const delegate =
  /你(?:自己|自行|来)?(?:决定|判断|看着办)|自行(?:处理|决定|完成)|(?:不用|不必|无需|不要再).{0,6}(?:问我|确认)|\b(?:you decide|use your (?:own )?judg[e]?ment|no need to ask|up to you)\b/i;

function partsOf(raw) {
  return (
    raw
      .slice(0, 32768)
      .normalize('NFKC')
      // Keep isolated technical names in requests such as “别用 `any`”.
      // Do not lift plain text out of code blocks.
      .replace(/(?<!\x60)\x60(any|todo|api|import)\x60(?!\x60)/gi, ' $1 ')
      .replace(
        /(?:^|\n)(?:以下是|下面是)?(?:示例|模板|原文|引用|参考文本|example|template|quoted text):[ \t]*\n[\s\S]*?(?=\n[ \t]*\r?\n|$)/gi,
        ' ',
      )
      .replace(/(^|\s)'[^'\n]+'(?=\s|[.,!?]|$)/g, ' ')
      .replace(
        /(?:\x60{3}|~~~)[\s\S]*?(?:\x60{3}|~~~|$)|\x60[^\x60\n]*\x60|<[\w-]+[^>]*>[\s\S]*?<\/[\w-]+>/g,
        ' ',
      )
      .replace(
        /^[ \t]*(?:>|# |\/\/|(?:const|import|def|function|class|export|return) |[{$]|(?:system|assistant|user|example|示例|模板|附录|参考文本|示例输入|格式示例|prompt|instructions|原文|例句|引用|用户说)\s*:).*$/gim,
        ' ',
      )
      .replace(
        /(?:https?:\/\/|www\.)[^\s,。!]+|\S{1,128}@\S+|“[^”\n]*”|「[^」\n]*」|"[^"\n]*"|‘[^’\n]*’/g,
        ' ',
      )
      .replace(/(?:^|\n)\s*[-*•]\s+/g, '\n')
      .split(
        /[，,。！？!?;；\n]+|\.\s+|(?:但是|(?<!编译|构建|打包)不过|但(?=请|要|需要|可以)|而是)|\b(?:but|instead)\b/i,
      )
      .map((t) => t.trim())
      .filter(Boolean)
  );
}
function positive(t) {
  return !/(?:不用|不必|无需|不需要|不要|别再|别去|别给|别做|别改|跳过|禁止|暂不|先不(?!仅)|不改|不动|不做|不执行|不想|不准|勿|不能|不许|^别(?!的)|请别|不允许|不可以)|\b(?:don't|don’t|do not|no need|never|without|skip|avoid|not to|cannot|can't)\b/i.test(
    t,
  );
}
// Direct manipulation and visual feedback often omit the verb "design".
const visualEdit = /(?:按钮|卡片|弹窗|面板|导航栏|侧栏|标题|图标|文字|控件|输入框|页面|配色|背景|元素|行距|边距|字号|留白|间距|圆角|阴影|动效|字体).{0,16}(?:移到|放到|挪到|放在|下移|上移|对齐|居中|换行|缩小|放大|加粗|调大|调小|太挤|太宽|太窄|太乱|重叠|遮挡|溢出|不协调|不统一|不平衡|不自然)|(?:移除|去掉|新增|添加|隐藏|放大|缩小|加大|减小|统一|优化|修改|调整|重做|设计|重新排|改一下).{0,16}(?:卡片|弹窗|导航栏|按钮|控件|间距|行距|边距|圆角|留白|字号|字体|配色|排版|图标|动效|交互|视觉层级)|\b(?:move|resize|align|center|restyle|remove|add|change|increase|reduce)\b.{0,32}\b(?:buttons?|cards?|modals?|icons?|spacing|padding|margins?|font size|headings?|sidebar)\b/i;
function signals(raw, habits, paper = false) {
  const parts = Array.isArray(raw) ? raw : partsOf(raw),
    tags = new Set(),
    uses = new Set(),
    courtesy = new Set(),
    controls = new Set();
  let han = 0,
    latin = 0;
  for (const t of parts) {
    if (
      /^(?:例如|比如说|(?:他|她|他们)说|(?:他|她|用户|同事|客户)(?:让|说|要求)|(?:the user|he|she) (?:said|asked))|^(?:我已经|我刚才|之前已|已经|刚刚|I (?:already |just )?(?:ran|tried|wrote|checked|fixed)\b)/i.test(
        t,
      )
    )
      continue;
    han += (t.match(/\p{Script=Han}/gu) || []).length;
    latin += (t.match(/[a-z]+/gi) || []).length;
    if (
      !/(?:怎么说|怎么写|这个词|这句话|的英文|怎么翻译|是什么意思|一词|\b(?:means?|in (?:english|chinese))\b)/i.test(
        t,
      )
    )
      for (const [id, re] of Object.entries(manners)) if (re.test(t)) courtesy.add(id);
    if (limits.test(t)) controls.add('scope');
    if (
      delegate.test(t) &&
      (positive(t) || /(?:不用|不必|无需|不要再).{0,6}(?:问我|确认)|no need to ask/i.test(t))
    )
      controls.add('autonomy');
    if (
      /先(?:不|别|暂时不)(?:要|用|着急|急着|直接)?(?:改|动|写|实现|做|执行|操作|开发)|不要直接(?:改|操作)|等我(?:确认|同意|批准).{0,5}再/.test(
        t,
      )
    )
      tags.add('plan');
    if (/^(?:请|帮我|麻烦你)?(?:翻译|译成)|^(?:please )?translate\b/i.test(t)) {
      uses.add('translate');
      continue;
    }
    if (!positive(t)) {
      if (/先别动手/.test(t)) tags.add('plan');
      continue;
    }
    if (
      /^(?:请问|你觉得)?(?:我应该|我该|我怎么|怎么才能|如何)|^(?:how (?:can|do|should) I|teach me how to)\b/i.test(
        t,
      )
    ) {
      uses.add('learn');
      continue;
    }
    if (!paper && visualEdit.test(t)) uses.add('design');
    const diagnostic = tasks.troubleshoot[2].test(t);
    for (const [id, [, , re]] of Object.entries(tasks)) {
      if (diagnostic && id === 'learn') continue;
      if (re.test(t)) uses.add(id);
    }
    if (/(?:翻译|译成|\btranslate\b)/i.test(t)) continue;
    for (const [id, [, re]] of Object.entries(habits)) if (re.test(t)) tags.add(id);
  }
  for (const id of tags) if (Object.hasOwn(directions, id)) controls.add(id);
  return {
    tags: Object.keys(habits).filter((k) => tags.has(k)),
    signals: {
      uses: [...uses].sort(),
      courtesy: [...courtesy].sort(),
      controls: [...controls].sort(),
      lang: han > latin ? 'zh' : latin ? 'en' : han ? 'zh' : 'other',
    },
  };
}
module.exports = { tasks, manners, directions, partsOf, positive, signals };
