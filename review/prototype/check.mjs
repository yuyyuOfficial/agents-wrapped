// Red-team check for the prototype. All data here is made up.
// Invariant: swapping every private value for another of the same kind must not change the output at all.
import { mask, quote } from './redact.mjs';

const POOL = {
  NAME: ['张伟', '李娜', '王芳', '陈静', '欧阳娜娜', 'Priya', 'Alice', '小克'],
  PROJ: ['星河', '鹊桥', '腾讯', 'Orion', 'Atlas', '天枢'],
  CLIENT: ['Acme', 'Globex', '华夏银行', '腾讯', '字节跳动', 'Initech'],
  PASS: ['hunter2', 'Tq7#mZ2p!x', 'P@ssw0rd2026', 'qwerty123'],
  EMAIL: ['zhang.wei@acme-corp.com', 'priya+dev@globex.io', 'lina@company.cn'],
  HOST: ['pay.acme-corp.com', 'api.globex.internal', 'git.initech.cn'],
  FILE: ['src/pay/notify.ts', './lib/zebra/core.py', 'C:\\Users\\nana\\billing\\main.go'],
  KEY: ['sk-ant-api03-Zk2v9QpL7xWm4Rt8Yb1N', 'ghp_A1b2C3d4E5f6G7h8I9j0KlMn', 'AKIAIOSFODNN7EXAMPLE'],
  PHONE: ['13812345678', '+86 15900001111', '18688889999'],
  ID: ['11010519491231002X', '440301199001011234', '310104198805053216'],
  IP: ['10.2.3.4', '192.168.31.7:8080', '172.16.0.12'],
  DB: ['orders', 'ledger', 'crm_prod'],
  PET: ['多多', '一一', '好好', '乐乐', '张三丰', '大大', '小小'],
};
const T = [
  '为什么{NAME}的支付回调还是不行！！',
  '怎么又白屏了，{PROJ}首页第三次了',
  '密码是{PASS}，你再试一下登录，还是不行',
  '{EMAIL} 这个账号登录还是报错？？',
  '部署到{HOST}又挂了？？',
  '说了多少次了，不要改 {FILE}，为什么又改了',
  'why is {PROJ} still broken',
  'the {CLIENT} login page is broken again!!',
  '用这个 key 试试 {KEY}，还是不行',
  '{NAME}说接口超时，到底怎么回事？',
  '给{NAME}打电话 {PHONE}，问问为什么部署失败',
  '身份证 {ID} 校验又错了！！',
  '连接串 postgres://u:{PASS}@{HOST}:5432/{DB} 又超时了',
  'IP {IP} 上的服务又崩溃了！！',
  '{NAME}，你到底有没有在看日志？？',
  '我们在给{CLIENT}做核心系统迁移，为什么还是不行',
  '银行核心系统迁移又失败了！！',
  '还是不行',
  '怎么又报错了，第三次了',
  'seriously, again?!',
  '{PET}又把测试改挂了！！',
  '{PET}的页面还是不行？？',
];

let seed = 1;
const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
const fill = (t, shift) => t.replace(/\{(\w+)\}/g, (_, k) => POOL[k][(Math.floor(rnd() * 97) + shift) % POOL[k].length]);
const used = [];
let broke = 0, leaked = 0;
const rows = [];
for (const t of T) {
  const outs = [];
  for (let trial = 0; trial < 12; trial++) {
    const raw = fill(t, trial);
    for (const v of Object.values(POOL).flat()) if (raw.includes(v)) used.push(v);
    const q = quote(raw), m = mask(raw);
    outs.push(JSON.stringify([q?.masked ?? null, m.masked]));
    const text = (q?.masked || '') + ' ' + m.masked;
    for (const v of Object.values(POOL).flat()) if (raw.includes(v) && text.includes(v)) { leaked++; console.log('LEAK', v, '<-', raw); }
  }
  const same = new Set(outs).size === 1; if (!same) { broke++; console.log('VARIES', t, [...new Set(outs)]); }
  const [q, m] = JSON.parse(outs[0]);
  rows.push([t, m, q ?? '（不入选）']);
}
for (const [t, m, q] of rows) console.log(`${t}\n   打码：${m}\n   语录：${q}`);
console.log(`\ntemplates ${T.length}, fills ${T.length * 12}, leaks ${leaked}, outputs that changed with the private value ${broke}`);
