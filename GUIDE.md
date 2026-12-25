# 给 Agent 的操作参考

[English guide](GUIDE.en.md) · 支持 `--lang zh` 和 `--lang en`，默认中文。

用户入口和交付方式见 [README](README.md)。本页供 Agent 与维护者查阅。所有命令由本机 Agent 执行。根目录的 [SKILL.md](SKILL.md) 说明何时询问用户。

## 运行环境

需要 Node.js 22.15 以上，推荐 Node 24。字体、WebAssembly 绘图和 ZIP 组件已随包提供。下载项目后无需 npm 安装，生成与浏览均可离线完成。

## Agent 入口

| 意图 | 内部调用示例 |
| --- | --- |
| 只说生成年度报告，当前是 Codex | `node agent.cjs --current codex` |
| 只统计 Codex | `node agent.cjs --sources codex` |
| 只有用户明确要求所有本机 Agent 时 | `node agent.cjs --all`，不含 CC Switch |
| 指定工具合为一份 | `node agent.cjs --sources codex,claude-code` |
| 指定工具分别生成 | `node agent.cjs --sources codex,claude-code --separate` |
| 本机和外部合并包 | `node agent.cjs --sources codex --include "/path/to/laptop.aar"` |
| 只合并现有文件 | `node agent.cjs --include "/path/to/one.aar" --include "/path/to/two.aar"` |
| 手动导出路径 | `node agent.cjs --source "copilot=/path/to/chat.json"` |

有明确合并范围后一次提交所有来源。仅指定合并包时不会追加本机数据。多次 --include 可以组合使用，--separate 将本地来源逐个生成、每个外部包单独生成。用户想要重新导出的合并包时，使用下文的 export 和 merge。只有导入包里已有的标签可用于合并后的习惯分析。

### 本机分析与 AI 授权

生成时默认在设备上分析，无需先选模式。明确只要本机分析用 `--text local`，不做文字分析用 `--text off`。导出时默认在来源电脑上识别任务和协作习惯，随每条发言保存固定类别 ID。明确不做分类时使用 `--text off`。需要跨设备统计词频时，在导出端另选 `--with-terms`，在汇总端用 `--details` 查看私版图表。

- 详细报告和授权解读使用 Node 内置 Intl.Segmenter 和补充词典，过滤常见代码、链接、停用词等。每条最多保留前 256 个有效词，按报告时区去重后统计。词频按出现次数，共现按同一条消息中同时出现计一次，考虑前 48 个高频词。展示至少命中 3 条发言的词和组合，按月绘制最高月归一化的分布。
- 季度为文档，TF 为该季度词频除以当季有效词数，IDF 为 ln((有效季度数+1)/(含词季度数+1))。至少两个有效季度，当季至少出现两次。四季都出现的词在四季都有数据时权重为零。
- 报告含 aiOffer 时用返回的问题确认一次。用户同意后，用 `node agent.cjs --allow-redacted-analysis "返回的 analysis 路径" --sources codex --lang zh`，对应原来源。脚本按原年份、时区、截止时间和来源重新读取，文件内容可能变化。仅合并包中没有文本，无法抽样。旧版 --allow-ai-deep 和 --allow-ai-summary 仍只返回原有聚合信息。命令行标志不代替用户授权。
- 脱敏脚本使用格式和上下文规则，跳过疑似凭据、敏感身份、部分注入指令和过长消息，清除代码并遮盖可识别的邮箱、域名、链接、路径、数字、姓名及项目名称。仅抽取本人发言中的短句。没有识别出敏感字段的片段可能保留原措辞，不保证完全匿名。结果只返回给当前宿主，宿主可能保留工具记录。
- 每月最多 10 个不同节选，每段对话每月最多 3 个，先覆盖不同任务和协作要求，再按高频词和用词多样性补足。对脱敏后文本重做分词、词频、共现和季度 TF-IDF，提供最多 100 个高频词、50 个词对、每季 30 个特色词及重复开头词组，同时附带活跃节奏、模型和 Token 用量。节选是抽样，不能推断全年比例。按 [SKILL.md](SKILL.md) 的创作提示用标准输入传递四个字段给 `node agent.cjs --attach-posters "analysis 路径" "ticket"`。印象页和交接信按主题定位。原版已有这两页时，其他页沿用首版 PNG。补页时会重新绘制整套以更新页码，新套图在 `ai/share`。凭据用完即失效。

### 海报选择与统计口径

统计时总会计算新版内容。只有明确生成详情时才把它写入私版 summary.json。yearbook 提供年度指标，posterPlan 按稳定 id 给出入选页、文案、顺序和动态总数。三套主题按同一份清单绘制，最多 16 页。缺少数据的主题自动省略，文件名、页码、画廊与 ZIP 同步更新。

- Codex 过滤工具状态、自动化心跳与插件清单，识别 IDE、文件引用、浏览器和代码批注的正文边界。选项回复只取答案，语音委托只取本次输入。旧包没有原文，无法去掉此前计入的附文，重新从原记录生成可得到新口径。含图片的 Codex 用户消息单行最多读取 64 × 1024² 个 UTF-16 码元，其他行仍限制为 8 × 1024² 个 UTF-16 码元。
- 年历突出本人消息最多的日期。最长对话按跨越的本地自然日、活跃日、消息数依次决定。typing 按消息的 Unicode 码点计，含粘贴内容，四档为 1–10、11–100、101–299、300 以上。冻结的 paper 模板仍使用原来的 10、50、200 分界。
- 深空光谱和薄荷的各项指标独立取样，合并后只累计实际记录，缺失字段不计入相应比例的分母，不按样本外推总量。卡通撞色保留旧版规则。
- 模型优先按本人消息，消息均无模型归属时整页按可识别的 Token 用量排名。深空光谱和薄荷模板展示年度前四名，其余已识别模型合并为“其他”，占比按当月已识别记录计算。Gemini 仅在记录保留可辨认的版本时细分，缺失版本不推测。仅在已识别记录中排名。月度已识别记录少于 10 条或并列时不指定主力，不跨空月统计更替。
- 用法统计以带有分类信息的完整会话为单位，同一类别在同一会话内只计一次，一个会话可以有多个类别。规则可能漏判，未携带标签的合并包不能补算。
- 工具只使用 Codex、Claude Code、OpenCode、Gemini CLI 支持格式中有 ID 的调用，按来源和调用 ID 去重。合并包只带固定类别和散列标识等统计字段。工具返回不重复计数，不拆解命令内容。脚本、等待、进程交互和协调也算调用，不能据此推断内部命令数或任务完成数。没有调用明细时只采用明确的子 Agent 用量。
- 本机按分句识别任务、要求与礼貌用语。任务和要求需至少两段对话，前后两种要求需在同一对话的相邻两条本人消息中出现且相隔不超过一天，并至少出现于三段对话。标签可以重叠，不能相加得总对话数。礼貌变化比较同一客户端可分析消息首尾各 30 天，跨度至少 90 个自然日，每段可分析消息至少 20 条，中文占比相差不超过 30 个百分点。两个窗口合计至少 8 条命中，变化至少 5 个百分点且达到合并比例标准误的 1.96 倍，才讲变化。这是编辑筛选条件，同一对话内的发言有关联，不据此宣称统计显著。旧包缺少 signals 时按未知处理。
- 前后变化不明显或没有可比时间窗时，看年度可分析消息。至少 30 条可分析消息即可单列。深空光谱固定回复「不客气。」，下方展示全年可分析消息中含礼貌用语的比例。其他模板按占比选择回复。礼貌用语占比至少 20% 写经常客气，至多 5% 写直奔主题，且道谢占比至多 1% 才开「不客气」的玩笑。工具调用次数只在工作量页展示。其余展示最常用的礼貌表达。以上均为可调整的产品阈值。只有观察过才可以报告零次。
- 派别刻度依次为跨日会话比例、20 字符内消息比例、20 点至次日 6 点前消息比例、已识别模型中主力所占比例。至少 20 条消息、三条有效刻度。跨日轴至少 5 段对话，模型轴至少 16 条已识别消息。
- 新版可读取旧包。带工具事件的包需使用支持工具事件的版本打开。默认包携带固定标签，不含发言原文或自由词表。旧包缺少标签时，需从原机器重新导出。

## 维护与诊断

```sh
node src/cli.cjs demo
node src/cli.cjs detect
```

演示使用虚构数据。detect 只检查已知路径。下面三条命令任选一条，按需要调整来源。

```sh
node src/cli.cjs run --sources codex
node src/cli.cjs run --sources codex,claude-code,opencode --text local --quotes
node src/cli.cjs run --sources codex,cc-switch --year 2026 --tz Asia/Shanghai --theme mint --name 阿澈
```

主目录下的 `Agent-Annual-Reports` 每次会新增一份结果。CLI 返回各文件位置。可加 `--out` 指定一个新目录。默认主题为深空光谱 `--theme cosmos`，70s 胶印海报用 `--theme proof`，卡通撞色用 `--theme paper`，薄荷卡通用 `--theme mint`。默认不署个人名字。每张海报均为 1080 × 1440 PNG。

| 文件 | 用途 |
| --- | --- |
| `private/analysis-scope.json` | 仅提供 AI 选项时生成的本机凭据，保存主题顺序。同时保留重绘动画所需的统计和展示文案，不含聊天原文。不要分享 |
| `private/index.html` | 仅在请求 `--details`、原话候选或旧版 AI 统计短评时生成。在浏览器打开，查看六项共同指标、月度分布、估算时间、模型覆盖、习惯、账单与来源缺口。不要外发 |
| `private/summary.json` | 随可选私版生成的结构化统计，含日历和对账数据 |
| `share/player.html` | 默认交付的独立离线播放器（`player`）。打开即播，支持暂停、进度、切页、倍速和全屏 |
| `share/index.html` | 独立离线画廊。支持滑动、方向键、总览、下载。可在预览后单独分享 |
| `share/01.png` 等、`share/posters.zip` | 单张或整组图片，发出前先核对。只有用量记录时，按实际数据保留用量、月度模型或子 Agent 页 |
| `merged.aar` | 仅合并时生成，可供下次重绘。仅限个人使用 |

本地生成默认分析语言习惯。程序仍须在本机解析发言，排除工具回包、计算长度和识别重复。程序参照[原梗榜单](https://www.ananlin.com/fun/MJ4POlQeIgtXVH25s4lbF)识别 20 类中英文表达，结合近义说法、语序、限定词和否定语境匹配。每类每条消息最多计一次。旧合并包无法补识别当时未包含的表达。「编程语言」页按命中的消息条数统计，短语为趣味概括。没有匹配时改用高频动作或道谢统计，仍无可用数据则省略。习惯至少出现在三段对话和三个不同日期才用于个人评价。年度印象页按固定中英文概念被提到的消息数排序，同一条里的重复概念只记一次，最多五项。没有关键词时，可结合常见用法或初次见面的日期。关闭文字分析后只用统计特征。不同习惯可以重叠。样本量足够时，比较同一工具首尾各 30 天的表达变化。

再加 `--quotes` 会在私版生成候选图，使用经过简单筛选的 2–12 字中文短句，最多一张首句和三张重复短句。请在本机逐条核对并勾选保存。原话或敏感内容可能存在于这些私版图片中。未选中的句子、候选图以及自由模型别名均不会自动进入公开画廊。项目不含遥测、远程字体或模型调用。宿主自身可能使用云端模型，请避免将原始日志、私版或合并包输入聊天窗口。

## 选择来源

使用 `--sources` 加逗号分隔的工具名。自定义位置用 `--source "工具名=完整路径"`，同一工具的自定义位置可重复指定。只给会话目录或单个文件，不要选整个主目录。不会跟随目录中的符号链接。目录存在不保证有可用记录。

| 工具名 | 默认来源或手动导入 | 可用范围与缺口 |
| --- | --- | --- |
| codex | `$CODEX_HOME` 或 `~/.codex` 中的 sessions 和 archived_sessions | [原生 rollout](https://github.com/openai/codex/blob/main/codex-rs/rollout/src/lib.rs) JSONL、gzip、Zstandard。优先 user_message，旧日志回退到用户 input_text。子代理、exec、自动化、分叉和其他 Agent 角色会话只计用量，不计本人发言。分叉创建前的快照用于差分，时间缺失或重写时可能重复。优先排除 CODEX_THREAD_ID，也可用 --exclude-session 指定 ID |
| claude-code | `$CLAUDE_CONFIG_DIR/projects` 或 `~/.claude/projects` | [本地 JSONL](https://code.claude.com/docs/en/how-claude-code-works)，按消息 ID 去重，排除工具结果和侧链。已清理的会话无法找回 |
| opencode | XDG 数据目录中的 opencode/opencode.db，默认 `~/.local/share/opencode/opencode.db` | 只读 SQLite 主会话，或传入 [JSON 会话导出](https://opencode.ai/docs/cli/commands/)。旧版无总量时推理分项不额外叠加 |
| cc-switch | `~/.cc-switch/cc-switch.db` | [请求明细](https://github.com/farion1231/cc-switch/blob/main/docs/user-manual/zh/4-proxy/4.4-usage.md)的独立核对，只读 proxy_request_logs 成功记录。已归档的日汇总未计入。代理与日志导入渠道分开，均不加入原生用量 |
| copilot | 手动指定 [VS Code Chat 导出的 JSON](https://code.visualstudio.com/docs/agents/run/sessions/session-history) | 仅统计带时间戳的 requests，无法从单个导出推断全年 |
| gemini | `~/.gemini/tmp/*/chats/session-*.json` | Gemini CLI 的 messages 数组版 JSON，未覆盖其他存储版本 |
| qoder | `$QODER_CONFIG_DIR/projects` 或 `~/.qoder/projects` | [Claude 格式的 Qoder CLI 记录](https://github.com/hindsightai/hindsight/issues/5431)，不包含 IDE |
| deepseek | `$DSH_HOME/sessions` 或 `~/.dsh/sessions` | [DSH 事件日志](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/subsystems/persistence.md)，session.v4.jsonl 及[多帧 zstd](https://github.com/farion1231/cc-switch/issues/8769)，使用 user/message、assistant/message 和压缩摘要用量 |
| workbuddy | `~/.workbuddy/projects/<工作区>/<会话>.jsonl` | 实验支持。[公开格式参考](https://github.com/xiyanchenrayna/workbuddy-copilot/blob/main/docs/workbuddy-file-structure.md)。读取有 sessionId、id 和时间戳的 message/user 发言，优先提取 user_query，排除系统提醒。暂不读数据库、traces、积分、模型和工具用量 |
| antigravity | `~/.gemini/antigravity{,-cli,-ide}/brain` | [可读 transcript](https://github.com/akitaonrails/ai-memory/blob/main/docs/desktop/antigravity.md) 的 USER_INPUT 与已完成 PLANNER_RESPONSE，要求有效时间和 step_index。缺失时间或仅有原生二进制时无法统计 |
| other | 手动传入规范化 JSONL | 每行一个用户事件或用量事件，不需要导入助手原文 |

各适配器按示例格式和合成数据测试。不同客户端版本、私有分支和平台目录仍需用实际样本核对。Apple、Linux 和 Windows 路径不同时可用自定义路径。单个 JSON 导入上限 64 MiB，单份日志解压上限 1 GiB，单行限制 8 Mi 个字符，单个 Zstandard 帧上限 128 MiB。遇到损坏或不支持的记录会显示警告或停止。JSONL 原文流式读取，内存开销仍随事件数增加。

```sh
node src/cli.cjs run --source "copilot=/path/to/chat.json" --source "opencode=/path/to/session.json"
node src/cli.cjs run --source "other=/path/to/events.jsonl" --text local
```

other 文件示例。ID 在同一来源和事件类型内应全局稳定且唯一，时间使用带时区的 ISO 8601，或 Unix 秒、毫秒数值。相同操作不要同时用 other 和原生来源重复导入。

```jsonl
{"kind":"user","id":"u1","session":"s1","time":"2026-06-01T12:00:00+08:00","text":"先给我几个方案","model":"gpt-5.4"}
{"kind":"usage","id":"r1","session":"s1","time":"2026-06-01T12:00:30+08:00","tokens":314,"model":"gpt-5.4","parts":{"input":280,"output":34,"cached":100}}
```

## 多设备

想把 A 机器的 Codex、Antigravity 和 WorkBuddy 汇入 B 机器的 Codex 时，可以直接让两台机器上的 Agent 依次处理。需要词频分析时使用下例。

```sh
node agent.cjs --export --sources codex,antigravity,workbuddy --with-terms --out A.aar
# 私下拷贝到 B 机器后
node agent.cjs --sources codex --include A.aar --details
```

只说导出时，`node agent.cjs --export` 按已知目录发现来源，范围不明确时返回选择问题。只导出本机，不会自动查找其他包。也可在各机分别导出，最后执行 merge 保留汇总包。

- `--with-terms` 包含固定标签和每条发言经脱敏分词后排序的词表，保留重复次数，去掉原始顺序。脱敏会跳过高风险记录及超过 16000 字符的输入，截取处理后的前 220 个字符。单词、专名及同条发言的词语组合仍可能透露隐私，建议配合 `--encrypt`，不要公开。旧版阅读器可能忽略词表。
- 汇总时先去重，优先使用本机分词，重复包的词表不一致时放弃该条导入词表。按报告时区重算月度分布、共现和季度 TF-IDF。三条发言的展示门槛在汇总后应用。旧包缺少的词表无法补算。合并再导出会保留已有词表，`merge --text off` 会移除词表和语言标签。导入词表不用于生成 AI 发言节选。
- 返回的 reconciliation 和私版「来源核对」列出本机及各文件贡献。先算本机，再按文件顺序归属新增会话、发言和用量。重复条数涵盖各类事件，冲突按组排除。语言标签和分词覆盖按最终去重后的发言计。无新增用量记录不代表实际零消耗。

```sh
node src/cli.cjs export --sources codex --text local --out laptop.aar
node src/cli.cjs export --sources codex,claude-code --text local --out desktop.aar
node src/cli.cjs merge laptop.aar desktop.aar --tz Asia/Shanghai --out combined
node src/cli.cjs render --input combined/merged.aar --theme mint --name 阿澈
```

每次导出作为一个来源包。含时间、来源、代号、可选行为与概念标签、模型族、可识别的标准型号与用量，不含聊天原文、原始账号、路径或手填账单。为支持跨时区，在 UTC 年份前后各保留一天的边界记录，报告按选定时区重新筛选。导出和重绘请使用同一 --year。包默认只压缩，不匿名。跨设备建议在用户自己控制的终端通过环境变量 AAR_PASSWORD 设置至少 12 位口令，并给 export 追加 --encrypt。导入加密包同样需本机设置此变量，合并时设置变量会自动加密输出。口令丢失无法恢复。避免在聊天、命令行参数或代码仓库留下口令。

同一工具和事件 ID 去重，使用天然 ID 或来源特定的稳定摘要。重合日取并集，冲突的发言时间或长度、冲突的用量值单列排除。没有稳定身份的重放、更换账号、跨工具同步或重新导出时改写时间的记录无法保证准确去重。各包是用户选择的设备视角，程序不会收集硬件标识。

## 怎样读数字

- 活跃日按至少一次本人发言计算。连续日按自然日计算，不推断缺失日期。私版的首次发言时段按每个活跃日第一条消息统计，海报的星期和高峰小时分别统计所有发言，两者各自取峰值。热力图按月分行，列为日期，按当日消息数除以峰值后开平方分五档。暗点表示未读到发言，短横线是截止日期之后，空白是不存在的日期。互动时间仅为发言后窗口的并集。
- 客户端和模型按发言轮数统计。模型按保守的已知模型族归类，用对应的首个有模型记录的主回复或 Codex 的 turn_context。海报优先区分价目表中已识别的型号，其他按可识别的模型族统计。模型占比以已识别模型的发言为分母。并列时不指定唯一主力，消息和用量均无法归属时跳过模型海报。配置、别名和实际推理路由未必相同。
- Codex 按[累计值差分](https://github.com/openai/symphony/blob/main/elixir/docs/token_accounting.md)，有增量时首条取增量。Claude 类用量的新增输入、输出、缓存读写分开后相加。用量不等于支付金额，跨模型 Token 也不能直接量化工作效率。
- 月份图分别按最高月缩放，点击月份看发言和用量。输入与输出须能与本次增量对齐，缓存和推理仅在有明细的输入、输出中计算。旧包或其他工具缺少字段时保留总量。
- 跨午夜指同一对话相邻发言相隔不超过 30 分钟且本地日期变化。深夜按 23 点至次日 5 点计算。没有发言记录的用量日可能包含后台任务或跨日回复。
- 可选 `--billing /path/bill.json` 以本人核对后的人民币金额填写，例如 `{"year":2026,"currency":"CNY","subscription":1680,"api":480}`。默认只在额外请求的私版显示，加 `--share-paid` 才会出现在海报。CC Switch 已有美元估价只在私版对账时列出。

## 开发与打包

`npm test` 使用临时合成夹具，覆盖解析、去重、隐私、时间边界、加密往返及 PNG/HTML 输出。`npm run bundle` 在 dist 生成可解压的 Skill ZIP 和 SHA-256 校验文件，含项目代码、字体和依赖锁，不含 node_modules、运行时或本机报告。

绘图由前端代码生成 SVG，优先用本机 Chrome、Chromium 或 Edge 通过独立临时配置、管道和内嵌 HTML 截图。返回值 `renderer` 为 html。无可用浏览器时自动用随包的 resvg-wasm 渲染相同画面，返回 svg。维护者可用环境变量 `AAR_RENDERER=html` 或 `AAR_RENDERER=svg` 强制指定。第三方组件见 [NOTICE](assets/runtime/NOTICE.md)。默认无需 Python、浏览器或字体安装。
深空光谱的 16 幅底图由 [scripts/optics.cjs](scripts/optics.cjs) 调用 Three.js 和 WebGL 2 着色器，以 2160 × 2880 渲染。封面和年度印象页保留原始分辨率，其余底图降采样到 1080 × 1440，均随包保存在 `assets/optics`。导出时再根据用户数据绘制日历、刻度、图表、年份和文字。消息时间页的表盘从正上方的午夜开始顺时针排列 24 小时，整点处的外圈波高与该小时的消息总数成正比。重建底图需要支持浮点颜色缓冲的 Chrome 或 Chromium，维护者可在独立目录安装 `three@0.180.0`，从项目根目录运行 `NODE_PATH=/path/to/node_modules node scripts/optics.cjs 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16`。也可以只指定需要重绘的底图编号，见 [底图映射](src/report/deck.cjs)。生成个人报告不需要执行此步骤。

内置的五份静态字体由 FontTools 转换并重命名。深空光谱用 Noto Sans SC 350、Space Grotesk 500 和 IBM Plex Mono 400，卡通主题用 Noto Sans SC 700 和 Archivo Black。对应的 OFL 授权见 assets 目录。维护者安装 fonttools、brotli 和以下 Fontsource 包后，可用 `python scripts/fonts.py /path/to/node_modules` 重建。少见字和 emoji 可能没有字形。

- `@fontsource-variable/noto-sans-sc@5.3.2`
- `@fontsource-variable/space-grotesk@5.3.1`
- `@fontsource/ibm-plex-mono@5.3.2`
- `@fontsource/archivo-black@5.3.1`



## 费用与书本换算

2026-12-23 从 [LiteLLM 价目表](https://github.com/BerriAI/litellm/blob/main/model_prices_and_context_window.json) 提取标准文本价格。来源文件摘要和每百万 Token 美元单价在 [rates.cjs](src/rates.cjs)。维护者下载 JSON 后可运行 `node scripts/prices.cjs 文件路径` 更新。报告生成不访问价格服务。

只有能识别具体型号且输入输出之和等于总量时才估价。缓存读写从输入中扣除后按对应单价计算，缺少缓存明细按普通输入，写缓存按五分钟基础单价。推理包含在输出里。缺少适用价格时跳过该条，并标明可估价用量占比。按同一离线快照折算全年，不还原历史变价、长上下文阶梯、批处理、折扣、税费或工具调用费。实际支出与估价分列，币种分别为人民币和美元。

以 Project Gutenberg 的 UTF-8 文本为准，取 START 和 END 标记之间的内容，含章节标题。中文数汉字（Unicode Script=Han），英文计连续英文字母词，保留词内连字符和撇号。按语言选择篇幅不超过等值总量的最长一本，不足一本就用最短一本。

- [三国演义](https://www.gutenberg.org/ebooks/23950) 484,872 字、[西游记](https://www.gutenberg.org/ebooks/23962) 588,721 字、[红楼梦](https://www.gutenberg.org/ebooks/24264) 724,620 字。参考[中文计量示例](https://help.aliyun.com/zh/model-studio/billing-for-yi-large)，每 Token 粗算一字。
- [The Great Gatsby](https://www.gutenberg.org/ebooks/64317) 48,443 词、[Pride and Prejudice](https://www.gutenberg.org/ebooks/1342) 127,508 词、[Moby-Dick](https://www.gutenberg.org/ebooks/2701) 214,053 词。按 [OpenAI 英文估算法](https://help.openai.com/en/articles/4936856-understanding-and-counting-tokens)，每 Token 粗算 0.75 词。

深空光谱只用两档。中文从《红楼梦》起，达到 3.7 亿字后改用[《永乐大典》](https://www.dpm.org.cn/lemmas/241445.html)。英文从《白鲸》起，达到 4,400 万词后改用[《大英百科全书》2010 年印刷版](https://www.guinnessworldrecords.com/world-records/67347-largest-encyclopedia-english)。两部百科全书均以全套篇幅估算。

深空光谱的工具调用均值按记录到的工具调用总数（含重试）除以本人发出的消息数计算。对话跨度按首尾都计入的日历天数除以 365.25，超过 60 天时按北半球的春（3–5 月）、夏（6–8 月）、秋（9–11 月）、冬（12–2 月）描述。隐藏成就按本地活跃日分别计数，同一项每天至多计一次，隔周续聊按同一对话中本人相邻发言间隔至少 168 小时计算。

书本只用来类比全部记录的处理量，其中可能含重复上下文、缓存和后台会话。不同版本和分词器会改变结果。

## 本地文案编辑器

只有用户明确要求进入编辑器时，才运行 `npm run editor` 并提供终端打印的本机地址。默认打开深空光谱。点击「独立播放器」会在新窗口播放当前模板各页的默认方案，保留编辑窗口。编辑器用虚构数据实时渲染，地址保留当前模板和卡片。点击模板专属字段会切换到适用的模板。保留花括号里的变量，按 ⌘S 或 Ctrl+S 保存到 `src/report/presets.json`。
