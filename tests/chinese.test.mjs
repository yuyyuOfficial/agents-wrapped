import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { Script } from 'node:vm';
import { readPrompt, wordCount } from '../skills/agents-wrapped/scripts/text.mjs';
import { readCode } from '../skills/agents-wrapped/scripts/duet.mjs';
import { translate } from '../skills/agents-wrapped/scripts/locale.mjs';

test('中英混排按汉字和单词计数，只留下固定短语与类别', () => {
  assert.equal(wordCount('你好 Claude Code！'), 4);
  assert.equal(readPrompt('你好Claude Code！').words, 4);
  const p = readPrompt('请修复字体报错，还是不行。再试一次好吗？谢谢 ZEBrA');
  assert.equal(p.question, true);
  assert.equal(p.kind, 'fix');
  assert.deepEqual(p.phrases, { please: 1, 'not working': 1, 'try again': 1, 'thank you': 1 });
  assert.ok(!/zebra/i.test(JSON.stringify(p)));
  assert.equal(readPrompt('帮我设计中文字体和排版').kind, 'design');
  assert.equal(readPrompt('实现这个功能').kind, 'build');
  assert.equal(readPrompt('为什么没有变化').question, true);
  assert.equal(readPrompt('好的 ```修复报错```').kind, null);
});

test('插值按中文语序排列，名字内的占位符保持原样', () => {
  const tr = translate('zh-CN');
  assert.equal(tr`${5} times ${2025}`, '是 2025 年的 5 倍');
  assert.equal(tr`${'名字{2}'}’s ${2025}`, '名字{2}的 2025');
});

test('默认中文演示可离线使用，英文版本与合奏码保持兼容', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'paper-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const cli = fileURLToPath(new URL('../skills/agents-wrapped/scripts/wrapped.mjs', import.meta.url));
  const run = (...args) => execFileSync(process.execPath, [cli, '--demo', '--no-open', '--no-video', '--out', dir, '--year', '2025', '--name', '小满', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const read = (name) => readFileSync(join(dir, name), 'utf8');
  run();
  const html = read('agents-wrapped-2025-demo.html');
  assert.match(html, /<html lang="zh-CN">/);
  assert.match(html, /小满的 2025 \| 纸上年鉴/);
  assert.match(html, /connect-src 'none'/);
  assert.equal((html.match(/@font-face/g) || []).length, 4);
  for (const tag of ['script', 'style']) {
    const content = html.split('<' + tag + '>')[1].split('</' + tag + '>')[0];
    assert.ok(html.includes('sha256-' + createHash('sha256').update(content).digest('base64')));
    if (tag === 'script') new Script(content);
  }
  assert.match(read('agents-wrapped-card-2025-demo.svg'), /活跃天数/);
  const code = read('duet-code-2025-demo.txt');
  assert.match(readCode(code).persona, /^The /);
  run('--lang', 'en');
  assert.match(read('agents-wrapped-2025-demo.html'), /<html lang="en">/);
  assert.equal(read('duet-code-2025-demo.txt'), code);
  run('--month', '2025-03');
  assert.match(read('agents-wrapped-2025-03.html'), /2025年3月/);
  assert.throws(() => run('--lang', 'fr'));
});
