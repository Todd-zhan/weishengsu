// 维他星 · GitHub Pages 项目子路径静态托管模拟测试
// 用零依赖 Node 静态服务器把项目挂载到 /vitamin-star/，不注入任何路由 meta / base；
// 验证页面自动回退到相对 base + hash 路由，资源、刷新与全部核心页面在子路径下正常。
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, check, sleep } from './cdp-client.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PORT = 4187;
const MOUNT = '/vitamin-star/';
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
};
const server = http.createServer((req, res) => {
  try {
    const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
    if (!url.pathname.startsWith(MOUNT)) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found outside project subpath'); }
    let rel = decodeURIComponent(url.pathname.slice(MOUNT.length));
    if (!rel || rel.endsWith('/')) rel += 'index.html';
    const file = path.resolve(ROOT, rel);
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(data);
    });
  } catch { res.writeHead(500); res.end('Server error'); }
});
await new Promise((resolve) => server.listen(PORT, '127.0.0.1', resolve));

const failures = [];
const origin = `http://127.0.0.1:${PORT}`;
const browser = await launch({ width: 1440, height: 1000, url: `${origin}${MOUNT}` });
const ev = (x) => browser.evaluate(x);
const wait = (ms = 220) => sleep(ms);
const click = async (sel) => { const r = await ev(`(() => { const el=document.querySelector(${JSON.stringify(sel)}); if(!el) return 'missing'; el.click(); return 'ok'; })()`); if (r !== 'ok') throw new Error(`click ${sel} -> ${r}`); await wait(); };
const requests = [];
browser.on('Network.requestWillBeSent', (p) => requests.push(p.request.url));

try {
  console.log('\n=== GitHub Pages 项目子路径模拟（/vitamin-star/） ===');
  await wait(450);
  const initial = await ev(`({ title: document.title, path: location.pathname, hash: location.hash, historyMode: VS.HISTORY_MODE, hashMode: VS.HASH_MODE, base: document.baseURI, css: getComputedStyle(document.body).backgroundColor, logo: document.querySelector('.brand img')?.naturalWidth, h1: document.querySelector('h1')?.innerText })`);
  console.log('  初始状态：', initial);
  check(initial.hashMode === true && initial.historyMode === false, '静态托管未注入 meta，自动启用 hash 路由', failures);
  check(initial.base === `${origin}${MOUNT}`, '相对 base 指向 /vitamin-star/，不会错误请求域名根 /assets', failures);
  check(initial.css === 'rgb(255, 248, 234)' && initial.logo > 0, '子路径下 CSS 与图片资源加载正常', failures);
  check(initial.h1.includes('营养小宇宙'), '子路径下首页正常渲染', failures);
  await browser.shot(path.join(ROOT, 'preview', '81-github-pages-subpath.png'));
  await click('.header__cta'); await wait(350);
  const afterNav = await ev(`({ path: location.pathname, hash: location.hash, h1: document.querySelector('h1')?.innerText })`);
  check(afterNav.path === '/vitamin-star/' && afterNav.hash === '#/assessment' && afterNav.h1.includes('先别猜'), '子路径下点击“开始自测”进入 #/assessment 且不离开项目路径', failures);
  await click('[data-bind="assessment.consentChecked"]'); await click('[data-action="assess-start"]');
  check(await ev(`!!document.querySelector('.wizard-card[data-step="1"]')`), '子路径下可以开始自测并进入第 1 步', failures);
  await browser.navigate(`${origin}${MOUNT}#/vitamins/d`, 700);
  const vd = await ev(`({ h1: document.querySelector('.vit-hero h1')?.innerText, rows: document.querySelectorAll('.ref-table tbody tr').length, hash: location.hash, path: location.pathname })`);
  check(vd.h1 === '维生素 D' && vd.rows === 13 && vd.hash === '#/vitamins/d' && vd.path === '/vitamin-star/', '带 hash 的详情 URL 直接打开/刷新正常（/vitamin-star/#/vitamins/d）', failures);
  await click('[data-action="toggle-bookmark"][data-type="vitamin"]');
  await browser.reload(700);
  const afterReload = await ev(`({ h1: document.querySelector('.vit-hero h1')?.innerText, fav: JSON.parse(localStorage.getItem('vitaminStar.v1')).favorites.length, base: document.baseURI })`);
  check(afterReload.h1 === '维生素 D' && afterReload.fav === 1, '刷新后 hash 路由、页面和本机收藏都保持', failures);
  for (const hashPath of ['#/diet', '#/checks', '#/history', '#/articles', '#/about']) {
    await ev(`location.hash = ${JSON.stringify(hashPath)}`); await wait(350);
    check(await ev(`!!document.querySelector('#main .page') && !document.body.innerText.includes('页面开了个小差')`), `子路径下 ${hashPath} 页面正常渲染`, failures);
  }
  await ev(`location.hash = '#/about#sources'`); await wait(600);
  check(await ev(`window.scrollY > 1000 && document.querySelectorAll('#sources .source-card').length >= 15`), '子路径下 /about#sources 可滚动到来源区块', failures);
  const bad = [...new Set(requests)].filter((u) => u.startsWith(origin) && !u.includes('/vitamin-star/'));
  check(bad.length === 0, `所有子路径请求都带 /vitamin-star/ 前缀（越界请求 ${bad.length} 个）`, failures);
  if (bad.length) console.log('  越界请求：', bad.slice(0, 8));
  const asset404 = browser.errors.filter((e) => /404|Failed to load resource/.test(e));
  check(asset404.length === 0, '子路径下无 404 或资源加载失败', failures);
} catch (err) {
  console.error('Pages 模拟测试异常：', err); failures.push(err.message);
} finally {
  console.log('\n浏览器控制台/异常：', browser.errors.length ? browser.errors : '无');
  if (browser.errors.length) failures.push(...browser.errors);
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
if (failures.length) { console.log('\n❌ PAGES SIM FAIL：\n- ' + failures.join('\n- ')); process.exitCode = 1; }
else console.log('\n✅ GITHUB PAGES SUBPATH ALL PASS');
