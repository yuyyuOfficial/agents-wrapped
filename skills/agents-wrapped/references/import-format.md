# 导入其他编程助手

[English](import-format.en.md)

如果 `--look` 没有找到某款助手，可以在本机把历史转换成 UTF-8 的 JSONL 文件，每行一条记录。传入 `--look --import <文件>` 检查统计，再运行 `--again` 生成。

| 字段 | 必填 | 内容 |
|---|---|---|
| time | 是 | ISO 时间或以秒、毫秒计的 Unix 时间戳 |
| role | 是 | 用户输入填 user，助手回复填 assistant |
| agent | 是 | 展示名，最多 24 个字符。请使用可公开的名称 |
| text | 否 | 要计数的文字，原文不会写入年鉴 |
| session | 否 | 同一会话的标识 |
| model | 否 | 模型标识，如 gpt-5.3-codex |
| tools | 否 | 工具名数组 |
| images | 否 | 图片数量 |
| input_tokens、output_tokens | 否 | 输入和输出 token 数 |
| id | 否 | 回复的唯一标识，用于去重 |

```jsonl
{"time":"2026-03-02T19:20:00Z","role":"user","agent":"示例助手","session":"a1","text":"请修复登录页的报错"}
{"time":"2026-03-02T19:20:40Z","role":"assistant","agent":"示例助手","session":"a1","id":"r1","model":"gpt-5.3-codex","tools":["read_file","edit_file"],"text":"已修复。"}
```

转换前先查文档。只检查记录的键名和类型，避免打印字段值。以只读方式打开文件，SQLite 使用 immutable 模式。请排除系统消息、工具输出和自动摘要。临时 JSONL 含有原文，请妥善保管，核对后清理。完整故事至少需要 5 条用户消息。
