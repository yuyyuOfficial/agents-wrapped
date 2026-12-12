import { readFileSync } from 'node:fs';

const read = (name) => JSON.parse(readFileSync(new URL('../assets/' + name, import.meta.url), 'utf8'));
const chinese = read('zh-CN.json');
const cli = read('cli-zh-CN.json');

// Shared by Node and the offline page. Keys contain only the fixed parts of a
// literal. Values are interpolated once, as text, and never interpreted as keys.
export function translator(catalog) {
  return function tr(parts, ...values) {
    if (typeof parts === 'string') return Object.hasOwn(catalog, parts) ? catalog[parts] : parts;
    const pattern = catalog[parts.join('{}')];
    if (pattern) return pattern.replace(/\{(\d+)\}/g, (_, index) => values[index - 1]);
    return parts.reduce((text, part, i) => text + values[i - 1] + part);
  };
}

export const translate = (lang) => translator(lang === 'zh-CN' ? chinese : {});
export const commandText = (lang) => translator(lang === 'zh-CN' ? { ...chinese, ...cli } : {});
export const browserText = (lang) => {
  const zh = lang === 'zh-CN';
  const data = JSON.stringify(zh ? chinese : {}).replace(/</g, '\\u003c');
  return `const zh = ${zh}, tr = (${translator})(${data});`;
};

export function period(s) {
  if (s.lang !== 'zh-CN') return s.label;
  if (s.label === 'Project') return '项目回顾';
  if (/^\d{4}$/.test(s.label)) return s.label;
  if (/days$/.test(s.label)) return s.label.replace('Last ', '最近 ').replace('days', '天');
  return s.from.slice(0, 4) + '年' + Number(s.from.slice(5, 7)) + '月';
}
