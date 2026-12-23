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

生成时默认在设备上分析，无需先选模式。明确只要本机分析用 `--text local`，不做文字分析用 `--text off`。导出默认不增加语言标签，显式选择 local 可携带固定类别 ID。自由词表与季度词频不进入合并包，跨设备报告只能对本次有原文的本机部分重新分词。

- 使用 Node 内置 Intl.Segmenter 和补充词典，过滤常见代码、链接、停用词等。每条最多保留前 256 个有效词，按报告时区去重后统计。词频按出现次数，共现按同一条消息中同时出现计一次，考虑前 48 个高频词。展示至少命中 3 条发言的词和组合，按月绘制最高月归一化的分布。
- 季度为文档，TF 为该季度词频除以当季有效词数，IDF 为 ln((有效季度数+1)/(含词季度数+1))。至少两个有效季度，当季至少出现两次。四季都出现的词在四季都有数据时权重为零。
- 报告含 aiOffer 时必须说明发言节选和开放关键词的风险并取得明确同意。用 `node agent.cjs --allow-redacted-analysis "私版 index.html 路径" --sources codex --lang zh`，对应原来源。脚本按原年份、时区、截止时间和来源重新读取，文件内容可能变化。仅合并包中没有文本，无法抽样。旧版 --allow-ai-deep 和 --allow-ai-summary 仍只返回原有聚合信息。命令行标志不代替用户授权。
- 脱敏脚本使用格式和上下文规则，跳过疑似凭据、敏感身份、部分注入指令和过长消息，清除代码并遮盖可识别的邮箱、域名、链接、路径、数字、姓名及项目名称。仅抽取本人发言中的短句。没有识别出敏感字段的片段可能保留原措辞，不保证完全匿名。结果只返回给当前宿主，宿主可能保留工具记录。
- 每月最多 10 个不同节选，每段对话每月最多 3 个，按高频词和用词多样性排序。对脱敏后文本重做分词、词频、共现和季度 TF-IDF，提供最多 100 个高频词、50 个词对、每季 30 个特色词及重复开头词组，同时附带活跃节奏、模型和 Token 用量。节选是抽样，不能推断全年比例。写回方法见 SKILL.md。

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

主目录下的 `Agent-Annual-Reports` 每次会新增一份结果。CLI 返回各文件位置。可加 `--out` 指定一个新目录。默认主题 paper，备选 mint，默认不署个人名字。每张海报均为 1080 × 1440 PNG。

| 文件 | 用途 |
| --- | --- |
| `private/index.html` | 在浏览器打开，查看六项共同指标、月度分布、估算时间、模型覆盖、习惯、账单与来源缺口。不要外发 |
| `private/summary.json` | 私人结构化统计，含日历和对账数据 |
| `share/index.html` | 独立离线画廊。支持滑动、方向键、总览、下载。可在预览后单独分享 |
| `share/01.png` 等、`share/posters.zip` | 单张或整组图片，发出前先核对。只有用量记录而没有本人发言时提供三页简版 |
| `merged.aar` | 仅合并时生成，可供下次重绘。仅限个人使用 |

本地生成默认分析语言习惯。程序仍须在本机解析发言，排除工具回包、计算长度和识别重复。程序识别七类中英文表达，满足三个不同会话和三个不同日期的门槛后才用于习惯文案。不同习惯可以重叠。样本量足够时，比较同一工具首尾各 30 天的表达变化。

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
{"kind":"usage","id":"r1","session":"s1","time":"2026-06-01T12:00:30+08:00","tokens":314,"model":"gpt-5.4"}
```

## 多设备

各机分别运行 export，把自己的 .aar 文件带到同一台电脑，再执行 merge。不需要登录或上传。

```sh
node src/cli.cjs export --sources codex --text local --out laptop.aar
node src/cli.cjs export --sources codex,claude-code --text local --out desktop.aar
node src/cli.cjs merge laptop.aar desktop.aar --tz Asia/Shanghai --out combined
node src/cli.cjs render --input combined/merged.aar --theme mint --name 阿澈
```

每次导出作为一个来源包。含时间、来源、代号、行为标签、模型族与用量，不含聊天原文、原始账号、路径或手填账单。为支持跨时区，在 UTC 年份前后各保留一天的边界记录，报告按选定时区重新筛选。导出和重绘请使用同一 --year。包默认只压缩，不匿名。跨设备建议在用户自己控制的终端通过环境变量 AAR_PASSWORD 设置至少 12 位口令，并给 export 追加 --encrypt。导入加密包同样需本机设置此变量，合并时设置变量会自动加密输出。口令丢失无法恢复。避免在聊天、命令行参数或代码仓库留下口令。

同一工具和事件 ID 去重，使用天然 ID 或来源特定的稳定摘要。重合日取并集，冲突的发言时间或长度、冲突的用量值单列排除。没有稳定身份的重放、更换账号、跨工具同步或重新导出时改写时间的记录无法保证准确去重。各包是用户选择的设备视角，程序不会收集硬件标识。

## 怎样读数字

- 活跃日按至少一次本人发言计算。连续日按自然日计算，不推断缺失日期。私版的首次发言时段按每个活跃日第一条消息统计，海报的高峰小时统计所有发言。互动时间仅为发言后窗口的并集。
- 客户端和模型按发言轮数统计。模型按保守的已知模型族归类，用对应的首个有模型记录的主回复或 Codex 的 turn_context。低于 80% 能识别或领先数量不足时展示客户端，只有一个客户端时展示单日对话纪录。配置、别名和实际推理路由未必相同。
- Codex 按[累计值差分](https://github.com/openai/symphony/blob/main/elixir/docs/token_accounting.md)，有增量时首条取增量。Claude 类用量的新增输入、输出、缓存读写分开后相加。用量不等于支付金额，跨模型 Token 也不能直接量化工作效率。
- 月份图分别按最高月缩放，点击月份看发言和用量。输入与输出须能与本次增量对齐，缓存和推理仅在有明细的输入、输出中计算。旧包或其他工具缺少字段时保留总量。
- 跨午夜指同一对话相邻发言相隔不超过 30 分钟且本地日期变化。深夜按 23 点至次日 5 点计算。没有发言记录的用量日可能包含后台任务或跨日回复。
- 可选 `--billing /path/bill.json` 以本人核对后的人民币金额填写，例如 `{"year":2026,"currency":"CNY","subscription":1680,"api":480}`。默认只在私版显示，加 `--share-paid` 才会出现在海报。CC Switch 已有美元估价只在私版对账时列出。

## 开发与打包

`npm test` 使用临时合成夹具，覆盖解析、去重、隐私、时间边界、加密往返及 PNG/HTML 输出。`npm run bundle` 在 dist 生成可解压的 Skill ZIP 和 SHA-256 校验文件，含项目代码、字体和依赖锁，不含 node_modules、运行时或本机报告。

绘图使用原生 SVG 模板和随包附带的 resvg-wasm。第三方组件见 [NOTICE](assets/runtime/NOTICE.md)。默认无需 Python、浏览器或字体安装。已附的 PosterSC、PosterDisplay 是用 FontTools 从 Fontsource 的 Noto Sans SC（@fontsource-variable/noto-sans-sc 5.3.2）和 Archivo Black（@fontsource/archivo-black 5.3.1）生成并重命名的静态字体，授权见 assets 下两份 OFL 文件。维护者可在安装 fonttools、brotli 及上述两个字体包后用 `python scripts/fonts.py /path/to/node_modules` 重建。少见字和 emoji 可能没有字形。
