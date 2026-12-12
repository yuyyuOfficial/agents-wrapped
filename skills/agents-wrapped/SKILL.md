---
name: agents-wrapped
description: 纸上年鉴。用户想看 AI 编程年度总结、Claude Code 年报、Codex 使用统计、Cursor 协作回顾、编程人格、月报、分享卡或 agents wrapped 时使用。Build an offline interactive year in review, pictures and a video from local coding agent history. Defaults to Simplified Chinese and supports English.
argument-hint: "[--year 2026] [--name 小满] [--lang zh-CN|en]"
---

# 纸上年鉴

用本机脚本汇总日常编程记录。以下 SKILL 指本文件所在目录。先用 `node --version` 检查 Node.js 18.3 或更高版本。默认简体中文，需要英文时传 `--lang en`。未指定署名时可以留空。

## 查看统计

只用脚本处理历史，不自行打开原始会话、导出包或 history.jsonl。如果只想看样例，直接运行 `--demo --no-video`，无需扫描个人对话。

```bash
node "SKILL/scripts/wrapped.mjs" --look
```

带上用户已指定的年份或时间范围、数据来源和输出目录。展示简短统计表、缺失时段与可用助手。按用户意愿确认署名、排除项或补充来源。若用户已经要求直接生成，无需重复询问。

## 生成年鉴

```bash
node "SKILL/scripts/wrapped.mjs" --again --name "小满" --only "Codex,Claude Code"
```

按实际需求替换或删除示例参数。保持前后时间范围和 `--out` 一致。添加来源后先重新运行 `--look`。`--project` 或不使用日记时直接扫描并生成，去掉 `--again`。试排可用 `--no-video`，最终导出给浏览器留出几分钟。用户希望加入信件时，仅依据统计写几句具体、克制的话，保存为纯文本并用 `--note` 加入。

告知实际生成的文件位置。互动页面可以拉开蝴蝶结、滑动图案或使用底部按钮，按 M 切换声音。建议分享前先检查配图、视频和合奏码里的署名与数据。完整 HTML 可能含来信、时间胶囊和隐藏章节的统计。

## 补充数据与隐私

- 需要旧记录时，可通过 `--chat` 加入用户提供的 claude.ai 或 ChatGPT 导出，用 `--also` 加入其他设备的 .claude 目录。其他助手见 [导入格式](references/import-format.md)。用户同意后才使用 `--git` 统计 Claude 署名提交。
- 默认日记存放在 ~/agents-wrapped。用 `--no-diary` 跳过写入，`--no-auto-diary` 关闭插件自动更新。自动更新须由用户主动启用。
- 历史不全时说明覆盖范围。只有用户明确要求延长 Claude Code 会话保留期时，才使用 `--keep-sessions`。脚本会先备份设置，再将 cleanupPeriodDays 改成 400 天。
- SQLite 来源可能需要 sqlite3 或 Node.js 22.5 以上。视频依赖本机 Chromium 系浏览器，可通过 CHROME_PATH 指定。若导出失败，交付已生成的页面并说明缺少的文件和原因。
- 运行 `node "SKILL/scripts/wrapped.mjs" --help` 查询所有参数。
