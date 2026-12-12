const code = document.querySelector('pre code');
const command = code.textContent;
const hint = document.querySelector('#hint');
const statusLine = document.querySelector('.copy span');
const tabs = document.querySelectorAll('[aria-pressed]');
const commands = [
  [command, hint.textContent],
  ['/plugin marketplace add yuyyuOfficial/agents-wrapped\n/plugin install agents-wrapped-zh@paper-almanac', '在 Claude Code 中逐条执行，再说「帮我做一份 AI 编程年鉴」。先看统计，再选时间和助手。'],
  [command + ' --demo --name 小满 --no-video', '用虚构记录生成中文故事，不扫描个人对话。去掉 --no-video 可尝试导出视频和图片。'],
];
tabs.forEach((tab, i) => tab.addEventListener('click', () => {
  tabs.forEach((el) => el.setAttribute('aria-pressed', String(el === tab)));
  [code.textContent, hint.textContent] = commands[i];
  statusLine.textContent = '';
}));
document.querySelector('#copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(code.textContent);
    statusLine.textContent = '已复制';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(code);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    statusLine.textContent = '已选中，请手动复制';
  }
});
