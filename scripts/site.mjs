// Build the Chinese site offline from made-up days. No personal data is read.
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { demoDays } from '../skills/agents-wrapped/scripts/demo.mjs';
import { tell } from '../skills/agents-wrapped/scripts/story.mjs';
import { page } from '../skills/agents-wrapped/scripts/page.mjs';
import { card } from '../skills/agents-wrapped/scripts/card.mjs';

const doc = (name) => new URL('../docs/' + name, import.meta.url);
const year = 2026;
const story = tell(demoDays(year), {
  lang: 'zh-CN', from: new Date(year, 0, 1), to: new Date(year, 11, 31),
  name: '小满', label: String(year),
});
story.hide = [];
story.capsule = { year: year - 1, guesses: ['我会用 3 个助手', '超过 5,000 条消息', '少熬几个夜'] };
story.before = [{ year: year - 1, prompts: 1204, days: 88, agent: 'Cursor', kind: 'fix' }];
writeFileSync(doc('demo.html'), page(story));
writeFileSync(doc('zh-profile.svg'), card(story));
for (const f of ['zh-serif.woff2', 'zh-sans.woff2', 'OFL-NotoCJK.txt', 'OFL-InstrumentSans.txt']) {
  copyFileSync(new URL('../skills/agents-wrapped/assets/fonts/' + f, import.meta.url), doc('fonts/' + f));
}
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)));
const index = readFileSync(doc('index.html'), 'utf8');
writeFileSync(doc('index.html'), index.replace(/"softwareVersion": "[^"]*"/, `"softwareVersion": "${version}"`));
