// Prototype only: fail-closed redaction for "frustration quotes".
// Idea: never try to find every secret. Keep only words on an allow-list; everything else becomes a mask.
// Detectors run first so masks can say what kind of thing was hidden.

const seg = new Intl.Segmenter('zh', { granularity: 'word' });

// L1: structure that is never the person's own words (extends text.mjs ownWords).
export function strip(t) {
  return t
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`\n]{1,200}`/g, ' 〔代码〕 ')
    .replace(/-----BEGIN [\s\S]*?-----END [^-]+-----/g, ' 〔密钥〕 ')
    .replace(/(?:[A-Za-z]:\\|\\\\)[^\s"'，。]+/g, ' 〔路径〕 ')
    .replace(/(?:^|\s)['"]?(?:~|\.{1,2})?\/[^\s'"，。]+/g, ' 〔路径〕 ')
    .replace(/[\w.-]+(?:[\\/][\w.-]+)+/g, ' 〔路径〕 '); // relative paths too: their depth must not show
}

// L2: typed detectors. Order matters: specific before generic.
const DETECT = [
  ['密钥', /\b(?:sk-(?:ant-|proj-)?[A-Za-z0-9_-]{12,}|ghp_[A-Za-z0-9]{16,}|github_pat_\w{16,}|xox[bpas]-[\w-]{10,}|AKIA[A-Z0-9]{16}|AIza[\w-]{30,}|glpat-[\w-]{16,}|hf_[A-Za-z0-9]{20,}|eyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]{8,})/g],
  ['链接', /\b(?:https?|wss?|ftp|postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/\S+/gi],
  ['邮箱', /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g],
  ['口令', /(?:密码|口令|密钥|token|password|passwd|pwd|secret|api[_ ]?key)\s*(?:是|为|[:：=])\s*[^\s，。,;；、！!？?]+/gi],
  ['身份证', /(?<![\dXx])[1-9]\d{16}[\dXx](?![\dXx])/g],
  ['手机号', /(?<!\d)(?:\+?86[- ]?)?1[3-9]\d{9}(?!\d)/g],
  ['卡号', /(?<!\d)\d{15,19}(?!\d)/g],
  ['IP', /\b\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?\b/g],
  ['域名', /\b[\w-]+(?:\.[\w-]+)*\.(?:com|cn|net|org|io|dev|app|ai|internal|local|corp|lan)\b/gi],
  ['长串', /\b(?=[A-Za-z0-9_-]*\d)(?=[A-Za-z0-9_-]*[A-Za-z])[A-Za-z0-9_-]{20,}\b/g],
];

// L3: allow-lists. A real build would ship curated lists (jieba filtered by part of speech, SCOWL without names).
const ZH_OK = new Set(`为什么 怎么 怎么回事 还是 不行 又 了 的 吗 呢 吧 啊 呀 嘛 就 都 也 在 有 没 没有 要 会 能 能不能 把 被 给 让 对 不对 错 好 好的 行 这 那 这个 那个 这次 这样 我 你 他 她 它 我们 你们 第 次 第三次 第二次 一 二 三 几 个 一下 一直 已经 到底 根本 完全 真的 再 先 才 刚 刚才 现在 今天 昨天 又是 还 是 不是 不 别 请 麻烦 谢谢 感谢 完美 太好了 可以 不能 无法 报错 错误 问题 修复 修 改 改成 加 删 删掉 跑 跑不起来 启动 编译 构建 部署 上线 发布 测试 页面 登录 按钮 接口 函数 文件 代码 数据 数据库 样式 布局 组件 前端 后端 服务 服务器 配置 版本 依赖 插件 支付 回调 请求 响应 超时 崩溃 卡住 卡 挂 挂了 白屏 乱码 空白 无语 离谱 崩溃了 搞 搞什么 什么 怎么又 说了 说过 多少 多少次 遍 一遍 改回去 回去 重来 重新 不要 不用 只要 只是 但是 可是 而且 然后 所以 因为 如果 结果 还有 另外 顺便 这里 那里 哪里 东西 事情 地方 时候 样子 意思 感觉 看看 看 看到 告诉 知道 明白 理解 记得 忘了 用 使用 一样 不一样 正常 有用 没用 生效 不生效 成功 失败 自己 我的 你的 他的 小 大 多 少 全 都是 中 里 上 下 后 前 时`.split(/\s+/));
const EN_OK = new Set(`why what how is it still not working broken again the a an this that it's its you your i i'm me my we our please fix fixed try again stop wait no yes ok okay why's doesn't didn't isn't don't can't won't same error errors bug bugs page button login build test tests deploy run running crash crashes crashed fail fails failed failing just now again seriously really actually wrong right undo revert back said told already times time one two three third second first more again what's thing things code file files work works worked do does did make made it's again whole every all any still never ever ok same why?! wtf omg come on dude man please! again! ugh hmm sigh`.split(/\s+/));

// Single characters that may stand alone. A run of single characters (how the segmenter splits a word it
// doesn't know, such as a name) is kept only if it can be read entirely as allowed words; otherwise the whole
// run is hidden, so a name never leaves a telltale character behind ("小■").
const FUNC = new Set([...'的了又吗呢吧啊呀嘛就都也在有没要会能把被给让对错好行这那我你他她它第次个一二三几再先才刚还是不别请修改加删跑卡挂看用多少全中里上下后前时']);
function cover(run) { // can this run of characters be read as allowed words only?
  const ok = Array(run.length + 1).fill(false); ok[0] = true;
  for (let i = 0; i < run.length; i++) if (ok[i]) for (let j = i + 1; j <= Math.min(run.length, i + 6); j++) {
    const w = run.slice(i, j); if ((j - i === 1 ? FUNC.has(w) : ZH_OK.has(w))) ok[j] = true;
  }
  return ok[run.length];
}
const tokenize = (s) => {
  const out = [];
  for (const x of seg.segment(s)) {
    const single = x.isWordLike && [...x.segment].length === 1 && /\p{Script=Han}/u.test(x.segment), last = out.at(-1);
    if (single && last?.run) last.text += x.segment; else out.push({ text: x.segment, word: x.isWordLike, run: single });
  }
  return out;
};

/** Returns { masked, masks, ratio, kinds } for one short message. Unknown words become ■ runs. */
export function mask(raw) {
  let t = strip(raw);
  const kinds = [];
  for (const [kind, re] of DETECT) t = t.replace(re, () => { kinds.push(kind); return ` 〔${kind}〕 `; });
  const parts = t.split(/(〔[^〕]+〕)/);
  const out = []; let words = 0, hidden = 0;
  for (const part of parts) {
    if (/^〔[^〕]+〕$/.test(part)) { out.push('■'); hidden++; words++; continue; }
    for (const { text, word, run } of tokenize(part)) {
      if (!word) { out.push(text); continue; }
      words++;
      const ok = run ? cover(text) : /\p{Script=Han}/u.test(text) ? ZH_OK.has(text) : EN_OK.has(text.toLowerCase());
      if (ok) out.push(text); else { out.push('■'); hidden++; }
    }
  }
  // Merge neighbouring masks (and the spaces or joiners between them) so the length or shape of a name never shows.
  const masked = out.join('').replace(/■(?:[\s/\\.:_@-]*■)+/g, '■').replace(/\s{2,}/g, ' ').trim();
  return { masked, masks: (masked.match(/■/g) || []).length, ratio: words ? hidden / words : 1, kinds };
}

// L4: only short, clearly frustrated, mostly-visible messages can ever become a quote.
const FRUSTRATED = /还是不行|怎么又|为什么|到底|第.{1,2}次|又.{0,3}(?:错|挂|崩|不行)|搞什么|离谱|无语|说了.{0,4}(?:多少|几)|[!！]{2,}|[?？]{2,}|\b(?:still|again|wtf|why|broken|seriously)\b/i;
export function quote(raw) {
  const clean = raw.trim();
  const short = /\p{Script=Han}/u.test(clean) ? [...clean].length <= 40 : clean.split(/\s+/).length <= 16;
  if (!short || !FRUSTRATED.test(clean)) return null;
  const m = mask(clean);
  if (m.masks > 2 || m.ratio > 0.34) return null; // too much hidden: drop it rather than show a riddle
  return m;
}
