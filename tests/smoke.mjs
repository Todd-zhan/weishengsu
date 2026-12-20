import { launch, check, sleep } from './cdp-client.mjs';

const base = 'http://127.0.0.1:4173';
const outDir = new URL('../preview/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const failures = [];
const browser = await launch({ width: 1440, height: 1000, url: `${base}/` });
try {
  console.log('\n[1] 首页加载');
  const info = await browser.evaluate(`(() => ({ title: document.title, h1: document.querySelector('h1')?.innerText, nav: document.querySelectorAll('.desktop-nav a').length, cards: document.querySelectorAll('.signal-card').length, vitCards: document.querySelectorAll('.family-card').length, bodyW: document.body.scrollWidth, winW: innerWidth, buttons: [...document.querySelectorAll('a.btn')].slice(0,4).map(a=>a.innerText.trim()) }))()`);
  console.log(info);
  check(info.title.includes('首页'), 'title 已更新', failures);
  check(info.nav === 7, '主导航 7 项', failures);
  check(info.cards === 8, '首页 8 个常见信号入口', failures);
  check(info.bodyW <= info.winW + 1, '桌面端无横向溢出', failures);
  await browser.shot(`${outDir}/01-home-desktop.png`);
  await browser.shot(`${outDir}/01-home-full.png`, { fullPage: true });

  console.log('\n[2] 打开维生素图鉴 / 详情');
  await browser.navigate(`${base}/vitamins`);
  const v = await browser.evaluate(`({ title: document.title, n: document.querySelectorAll('.vit-card').length, h1: document.querySelector('h1')?.innerText })`);
  console.log(v);
  check(v.n === 11, '图鉴显示 11 张维生素卡片', failures);
  await browser.shot(`${outDir}/02-vitamins.png`);
  await browser.evaluate(`document.querySelector('.vit-card__link').click()`);
  await sleep(500);
  const d = await browser.evaluate(`({ title: document.title, path: location.pathname, h1: document.querySelector('h1')?.innerText, rows: document.querySelectorAll('.ref-table tbody tr').length, errs: document.body.innerText.includes('页面开了个小差') })`);
  console.log(d);
  check(d.path === '/vitamins/a', '点击卡片进入 /vitamins/a', failures);
  check(d.rows === 13, '维生素详情有 13 个年龄组参考值', failures);
  check(!d.errs, '维生素详情无渲染错误', failures);
  await browser.shot(`${outDir}/03-vitamin-a.png`, { fullPage: true });
} finally {
  console.log('\n浏览器错误：', browser.errors.length ? browser.errors : '无');
  await browser.close();
}
if (browser.errors.length) failures.push('browser errors');
if (failures.length) { console.log('\nFAILED:', failures); process.exitCode = 1; } else console.log('\nSmoke PASS');
