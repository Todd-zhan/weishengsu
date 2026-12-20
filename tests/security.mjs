// 维他星 · 输出转义、链接协议白名单与"无第三方请求"检查
import { launch, check, sleep } from './cdp-client.mjs';
const base = 'http://127.0.0.1:4173';
const failures = [];
const browser = await launch({ width: 1280, height: 900, url: `${base}/admin` });
const ev = (x) => browser.evaluate(x);
const wait = (ms = 200) => sleep(ms);
try {
  await wait(300);
  await ev(`document.querySelector('[data-action="admin-enter"]').click()`); await wait(250);
  // 模拟被污染的本地内容：HTML 标签、事件属性、危险链接
  await ev(`(() => {
    const s = VS.store.getState();
    const a = s.content.articles[0];
    VS.store.upsertContent('articles', { ...a, title: '<img src=x onerror="window.__xss=1">测试标题', body: '## <script>window.__xss=2<\\/script>\\n\\n正文 <img src=x onerror="window.__xss=3"> **加粗测试**', sources: [{ label: '危险链接测试', url: 'javascript:window.__xss=4' }] }, '安全测试');
    VS.store.addFeedback({ type: '<b>测试</b>', topic: '<svg onload=window.__xss=5>', message: '反馈内容 <img src=x onerror="window.__xss=6">', contact: '<script>window.__xss=7<\\/script>' });
    return true;
  })()`);
  const aid = await ev(`VS.store.getState().content.articles[0].id`);
  await browser.navigate(`${base}/articles/${aid}`); await wait(350);
  const r = await ev(`(() => ({
    xss: window.__xss,
    injectedImgs: document.querySelectorAll('.article-content img, .article-content script, .article-head img, .article-head script').length,
    titleText: document.querySelector('.article-head h1')?.innerText,
    bodyText: document.querySelector('.article-content')?.innerText,
    dangerHrefs: [...document.querySelectorAll('.article-aside a')].map(a => a.getAttribute('href')).filter(h => h && h.startsWith('javascript:')),
    sourceLinkCount: document.querySelectorAll('.article-aside .source-list a').length,
  }))()`);
  console.log('  污染内容渲染结果：', { xss: r.xss, injectedImgs: r.injectedImgs, dangerHrefs: r.dangerHrefs, sourceLinkCount: r.sourceLinkCount });
  check(r.xss === undefined, '注入的脚本/事件处理器没有被执行', failures);
  check(r.injectedImgs === 0, '标题/正文中的 HTML 标签没有变成可执行 DOM', failures);
  check(r.titleText.includes('<img') && r.bodyText.includes('<img') && r.bodyText.includes('<script>'), '危险文本以纯文本安全显示', failures);
  check(r.dangerHrefs.length === 0, 'javascript: 来源链接被白名单替换，不生成危险 href', failures);

  await browser.navigate(`${base}/admin?tab=feedback`); await wait(350);
  const fb = await ev(`(() => ({ xss: window.__xss, imgs: document.querySelectorAll('.admin-fb-card img, .admin-fb-card script, .admin-fb-card svg[onload]').length, text: document.querySelector('.admin-fb-card__message')?.innerText }))()`);
  check(fb.xss === undefined && fb.imgs === 0, '后台渲染反馈时同样转义 HTML（无 XSS）', failures);
  check((fb.text || '').includes('<img'), '反馈原文以纯文本显示给管理员', failures);

  // 对外请求检查：从干净的本地存储载入首页/图鉴/自测/饮食/检查/文章，只应访问 127.0.0.1:4173
  await ev(`localStorage.clear()`);
  const reqs = new Set();
  const rawReqs = new Set();
  browser.on('Network.requestWillBeSent', (p) => { rawReqs.add(p.request.url); try { reqs.add(new URL(p.request.url).origin); } catch { /* ignore */ } });
  for (const p of ['/', '/vitamins', '/vitamins/d', '/assessment', '/diet', '/checks', '/history', '/articles', '/about', '/privacy']) {
    await browser.navigate(`${base}${p}`, 350);
  }
  const origins = [...reqs].filter((o) => o.startsWith('http'));
  const nonHttp = [...rawReqs].filter((u) => !/^https?:/i.test(u));
  console.log('  非 http(s) 请求样例（本地 data/blob 等）：', nonHttp.slice(0, 4));
  check(origins.length === 1 && origins[0] === base && nonHttp.every((u) => /^(data|blob):/i.test(u)), `浏览全部主要页面只访问本站，无第三方请求（http origins: ${origins.join(', ')}）`, failures);
} catch (err) {
  console.error('安全测试异常：', err); failures.push(err.message);
} finally {
  console.log('\n浏览器控制台/异常：', browser.errors.length ? browser.errors : '无');
  if (browser.errors.length) failures.push(...browser.errors);
  await browser.close();
}
if (failures.length) { console.log('\n❌ SECURITY FAIL：\n- ' + failures.join('\n- ')); process.exitCode = 1; }
else console.log('\n✅ SECURITY ALL PASS');
