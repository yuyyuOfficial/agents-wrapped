<div align="center">

<img src="docs/mark.svg" alt="" width="56">

# 纸上年鉴 · Agents Wrapped 中文版

把你和 Claude Code、Codex、Cursor 一起编程的日子，折成一本能翻、能听、能分享的年鉴。

**简体中文** · [English](README.en.md) · [下载离线示例](https://raw.githubusercontent.com/yuyyuOfficial/agents-wrapped/main/docs/demo.html) · [隐私说明](SECURITY.md) · [参与开发](CONTRIBUTING.md)

</div>

![纸上年鉴首页。纸页之间升起群山、朝阳和纸鹤。](docs/home-zh.webp)

## 先翻一翻

下面四张卡都来自「小满」的虚构数据。实际年鉴会根据你留下的记录选择章节。转动表盘，看看最常开工的时刻。撕开卡包，猜猜回你消息最多的模型。最后，拂过纸面，揭晓你的编程人格。

| 每一天的刻度 | 黄金时段 | 模型卡包 | 编程人格 |
|---|---|---|---|
| ![最忙的一周](docs/zh-year.webp) | ![晚九点](docs/zh-clock.webp) | ![最常用的模型](docs/zh-models.webp) | ![暮色探索者](docs/zh-you.webp) |

下载 [demo.html](docs/demo.html) 到本机，用浏览器打开即可。也可以安装 [Node.js](https://nodejs.org/zh-cn) 18.3 或更高版本，然后运行下面的命令。首次下载需要联网，示例使用虚构记录。

```bash
npx git+https://github.com/yuyyuOfficial/agents-wrapped.git --demo --name 小满 --no-video
```

## 安装和使用

三种方式任选一种。中文版的插件名是 `agents-wrapped-zh`，技能名沿用 `agents-wrapped`。

**Claude Code 插件**　在 Claude Code 中依次输入两条命令。

```text
/plugin marketplace add yuyyuOfficial/agents-wrapped
/plugin install agents-wrapped-zh@paper-almanac
```

**Codex、Cursor 等支持技能的工具**

```bash
npx skills add yuyyuOfficial/agents-wrapped
```

安装后可以说「帮我做一份 AI 编程年鉴」「看看最近 90 天我和 Codex 的协作记录」或「生成一张今年的编程人格卡」。如已安装上游同名技能，安装时注意选对来源。

**直接运行**　在终端里按方向键切换，空格勾选，回车确认。可选署名、音乐、时段、助手和保存目录。

```bash
npx git+https://github.com/yuyyuOfficial/agents-wrapped.git
```

如果 npx 下载缓慢、提示 SSH 权限不足，或希望以后离线运行，可以通过 HTTPS 克隆一次。已有源码时，直接在仓库根目录执行第三行即可，无须安装项目依赖。

```bash
git clone --depth 1 https://github.com/yuyyuOfficial/agents-wrapped.git
cd agents-wrapped
node skills/agents-wrapped/scripts/wrapped.mjs --demo --name 小满 --no-video
```

去掉示例参数即可进入向导。在仓库根目录用 `claude --plugin-dir .` 也能临时加载本地插件。

## 做一份自己的年鉴

可以先用 `--look` 查看各助手的消息数、活跃天数和日期范围。它默认会把每天的统计写进本地日记。再用 `--again` 从日记生成，省去第二次扫描。

```bash
npx git+https://github.com/yuyyuOfficial/agents-wrapped.git --look --year 2026
npx git+https://github.com/yuyyuOfficial/agents-wrapped.git --again --year 2026 --name 小满 --only "Codex,Claude Code"
```

| 想做什么 | 添加参数 |
|---|---|
| 改为英文 | `--lang en`，简体中文为默认值，可显式使用 `--lang zh-CN` |
| 按时间回顾 | `--year 2026`、`--month 2026-11`、`--days 90` 或 `--from 2026-03-01 --to 2026-05-31` |
| 筛选记录 | `--only "Codex,Cursor"` 或 `--skip Cursor`，仅回顾一个项目用 `--project ~/code/app`，项目模式会重新扫描 |
| 加入旧记录 | `--chat 导出.zip`、`--also 备份/.claude`、[自定义导入](skills/agents-wrapped/references/import-format.md) 或 `--git` |
| 调整呈现 | `--music calm` 选择舒缓音乐，`none` 静音，`--colours 7` 从 0 至 29 号配色中选择 |
| 留下纪念 | `--note 信.txt` 或 `--capsule "超过 5000 条消息 \| 少熬几个夜"`，最多三条猜想 |
| 和朋友比较 | `--duet 合奏码.txt`，可重复添加最多 8 人。合奏码含符合格式的署名、时段和汇总统计 |
| 控制导出 | `--out ./年鉴`、`--no-open`、`--no-video`、`--shapes`（额外导出横图与方图） |
| 控制留存 | `--no-diary` 不更新日记，`--no-auto-diary` 关闭自动更新。用 `--help` 查看详情 |

<details>
<summary>隐藏部分章节</summary>

例如使用 `--hide note,receipt,typos`。以下是可用标识，多个标识用英文逗号分隔。

```text
first count guess year words only1 only2 typos talk curious echo longest pictures
oops weather clock squares rest kinds crew models hands book receipt langs
helpers stop plan juggler cowrote peak travel seasons workplay yoy then age
bond you duet team capsule note next
```

隐藏只影响呈现。完整 HTML 中依然包含用于生成故事的数据，请优先分享导出的卡片、视频和图片。

</details>

## 你会得到什么

默认优先把作品放到桌面的 `Agents Wrapped 2026` 等目录，日记和统计保存在 `~/agents-wrapped`。未检测到桌面时作品也放在该目录。使用 `--out` 可统一指定目录。相同时段会覆盖同名文件，保留中英文两套时请使用不同目录。

- **互动故事**是独立 HTML 文件。打开后可以拖动图案，也可以点底部按钮或按方向键。按 M 切换声音。
- **图片和海报**包含竖屏卡片、各章配图和 A4 海报。个人主页还可用不含脚本的 SVG。
- **视频与音乐**由本机 Chrome、Edge、Brave 或 Chromium 尝试生成。支持的浏览器可导出 1080 × 1920 的 MP4。部分浏览器只能生成无声视频，WAV 音轨单独保存。
- **合奏码**可以用来比较两个人的作息。分享前请先检查署名。

![小满的 GitHub 个人卡片](docs/zh-profile.svg)

## 数据是怎样算出来的

支持 Claude Code、Codex、Cursor、Gemini CLI、GitHub Copilot、OpenCode、Cline、Roo Code、Kilo Code、Qwen Code、Factory Droid、Pi、Goose、Continue 和 Aider。部分 SQLite 来源需要 Node.js 22.5 以上或系统安装的 sqlite3。claude.ai 和 ChatGPT 需要手动提供导出文件。

汉字逐字计数，英文按词计数。问句、常用表达和工作类型根据固定规则估算，近义表达归入同一类。英文拼写错位只匹配预设词表。年轮和人格用于趣味回顾。用量小票根据可识别 Claude 模型的公开单价估算，实际费用以账单为准。

历史不全时，工具、模型和回复统计可能只覆盖部分时间。插件默认不修改 Claude Code 的保留设置。只有主动选择延长或传入 `--keep-sessions` 才会先备份设置，再把会话保留时间设为 400 天。

## 开发与许可

`npm test` 运行测试，`npm run site` 使用虚构数据离线重建中文演示。排版采用 Noto Serif CJK SC、Noto Sans CJK SC 的字形子集，西文搭配 Source Serif 4 与 Instrument Sans，字体许可见 [fonts](skills/agents-wrapped/assets/fonts)。

本项目基于 [LaXnZ/agents-wrapped](https://github.com/LaXnZ/agents-wrapped) 开发，保留原作者署名与 [MIT 许可](LICENSE)。中文版由 [yuyyuOfficial](https://github.com/yuyyuOfficial) 维护。
