// 维他星 · 直接双击 index.html（file:// 离线模式）验证
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, check, sleep } from './cdp-client.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PREVIEW = path.join(ROOT, 'preview');
const fileUrl = 'file:///' + path.join(ROOT, 'index.html').replace(/\\/g, '/');
const failures = [];
const browser = await launch({ width: 1440, height: 1000, url: fileUrl });
const ev = (x) => browser.evaluate(x);
const wait = (ms = 220) => sleep(ms);
const click = async (sel) => { const r = await ev(`(() => { const el=document.querySelector(${JSON.stringify(sel)}); if(!el) return 'missing'; el.click(); return 'ok'; })()`); if (r !== 'ok') throw new Error(`click ${sel} -> ${r}`); await wait(); };
try {
  console.log('\n=== file:// 离线打开 ===');
  await wait(450);
  check((await ev(`document.title`)).includes('首页'), '离线 file:// 首页加载成功', failures);
  check((await ev(`document.querySelector('h1')?.innerText`)).includes('营养小宇宙'), '离线首页标题正常', failures);
  check(await ev(`getComputedStyle(document.querySelector('.hero')).backgroundImage !== 'none' || getComputedStyle(document.body).backgroundColor === 'rgb(255, 248, 234)'`), '离线样式表加载正常（CSS 已应用）', failures);
  check(await ev(`document.querySelector('.brand img').naturalWidth > 0`), '离线 logo 图片加载正常', failures);
  check(await ev(`document.fonts.check('700 16px "Fredoka"')`), '本地 Fredoka 字体可用（无外网依赖）', failures);
  check(await ev(`location.protocol === 'file:'`), '当前确为 file:// 协议', failures);
  await click('.header__cta');
  await wait(300);
  check((await ev(`location.hash`)) === '#/assessment' && (await ev(`document.querySelector('h1')?.innerText`)).includes('先别猜'), '离线点击“开始自测”使用 hash 路由进入自测', failures);
  await click('[data-bind="assessment.consentChecked"]');
  await click('[data-action="assess-start"]');
  check(await ev(`!!document.querySelector('.wizard-card[data-step="1"]')`), '离线模式可进入自测第 1 步', failures);
  await ev(`location.hash = '#/vitamins/d'`); await wait(500);
  const vd = await ev(`({ hash: location.hash, h1: document.querySelector('.vit-hero h1')?.innerText, rows: document.querySelectorAll('.ref-table tbody tr').length, title: document.title })`);
  console.log('  离线详情：', vd);
  check(vd.h1 === '维生素 D' && vd.rows === 13, '离线 hash 路由可打开 /vitamins/d 详情', failures);
  await click('[data-action="toggle-bookmark"][data-type="vitamin"]');
  const saved = await ev(`JSON.parse(localStorage.getItem('vitaminStar.v1')).favorites.length`);
  check(saved === 1, '离线模式下 localStorage 收藏可保存', failures);
  await browser.shot(path.join(PREVIEW, '80-offline-file-mode.png'));
  await ev(`location.hash = '#/about#sources'`); await wait(600);
  check((await ev(`location.hash`)) === '#/about#sources' && (await ev(`document.querySelectorAll('#sources .source-card').length`)) >= 15, '离线模式嵌套 hash 页面（关于→来源）可打开', failures);
  await ev(`location.hash = '#/history?tab=privacy'`); await wait(450);
  check((await ev(`document.querySelector('h1')?.innerText`)) === '我的小背包', '离线模式带查询串的 hash 路由可打开', failures);
} catch (err) {
  console.error('File 模式异常：', err); failures.push(err.message);
} finally {
  console.log('\n浏览器控制台/异常：', browser.errors.length ? browser.errors : '无');
  if (browser.errors.length) failures.push(...browser.errors);
  await browser.close();
}
if (failures.length) { console.log('\n❌ FILE MODE FAIL：\n- ' + failures.join('\n- ')); process.exitCode = 1; }
else console.log('\n✅ FILE MODE ALL PASS');
