// 维他星 · 移动端（390×844）布局与关键页面回归
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, check, sleep } from './cdp-client.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PREVIEW = path.join(path.resolve(__dirname, '..'), 'preview');
const base = 'http://127.0.0.1:4173';
const failures = [];
const browser = await launch({ width: 390, height: 844, mobile: true, url: `${base}/` });
const ev = (x) => browser.evaluate(x);
const wait = (ms = 180) => sleep(ms);
const click = async (sel) => { const r = await ev(`(() => { const el=document.querySelector(${JSON.stringify(sel)}); if(!el) return 'missing'; el.click(); return 'ok'; })()`); if (r !== 'ok') throw new Error(`click ${sel} -> ${r}`); await wait(); };
const setValue = async (sel, value) => ev(`(() => { const el=document.querySelector(${JSON.stringify(sel)}); if(!el) return 'missing'; const proto=el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto,'value').set.call(el,${JSON.stringify(value)}); el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); return 'ok'; })()`);
const text = (sel = 'body') => ev(`document.querySelector(${JSON.stringify(sel)})?.innerText || ''`);
const shot = (name, fullPage = false) => browser.shot(path.join(PREVIEW, name), { fullPage: !!fullPage });
const overflow = async (label) => {
  // 真实验证：布局视口没有被内容撑宽（clientWidth 不超过设备宽度），并且页面无法横向滚动。
  // 说明：Chromium 移动端模拟下 innerWidth/scrollWidth 可能包含 2px 非覆盖式滚动条，故以 clientWidth + scrollX 实测为准。
  const d = await ev(`(() => { window.scrollTo(80, 0); const sx = window.scrollX; window.scrollTo(0, 0); return { cw: document.documentElement.clientWidth, iw: window.innerWidth, ow: window.outerWidth, sx }; })()`);
  check(d.cw <= 391 && d.sx === 0, `${label} 无横向溢出（布局宽 ${d.cw} / 设备 ${d.ow} / 横向滚动 ${d.sx}px）`, failures);
};

try {
  console.log('\n=== 移动端首页与导航 ===');
  await wait(350);
  check((await ev(`getComputedStyle(document.querySelector('.mobile-dock')).display`)) === 'grid', '底部 Dock 在手机显示', failures);
  check((await ev(`getComputedStyle(document.querySelector('.desktop-nav')).display`)) === 'none', '桌面导航在手机隐藏', failures);
  check((await ev(`getComputedStyle(document.querySelector('.header__cta')).display`)) === 'none', '页头 CTA 在手机隐藏，避免拥挤', failures);
  await overflow('手机首页');
  await shot('60-mobile-home.png');
  await shot('60-mobile-home-full.png', { fullPage: true });
  await click('#menu-toggle');
  check(await ev(`document.querySelector('#mobile-menu').classList.contains('is-open')`), '汉堡按钮打开移动菜单', failures);
  await shot('61-mobile-menu.png');
  await click('#mobile-menu a[data-path="/assessment"]');
  await wait(300);
  check((await ev(`location.pathname`)) === '/assessment', '移动菜单链接可跳转到自测页', failures);
  await overflow('手机自测入口');
  await shot('62-mobile-assessment-intro.png', true);

  console.log('\n=== 移动端完成一次自测 ===');
  await click('[data-bind="assessment.consentChecked"]');
  await click('[data-action="assess-start"]');
  await overflow('手机自测第 1 步');
  await shot('62-mobile-assessment-step1.png');
  await click('input[data-group="assessment.symptoms"][value="fatigue"]');
  await click('input[data-group="assessment.symptoms"][value="cracks"]');
  await click('[data-action="assess-next"]');
  await setValue('#assess-age', '8'); await click('input[data-bind="assessment.sex"][value="female"]'); await click('[data-action="assess-next"]');
  await click('input[data-group="assessment.diet"][value="low_veg_fruit"]'); await click('input[data-bind="assessment.sun"][value="sometimes"]'); await click('[data-action="assess-next"]');
  await overflow('手机自测第 4 步');
  await shot('62-mobile-assessment-step4.png');
  await click('[data-action="assess-next"]');
  await sleep(450);
  check((await ev(`location.pathname`)) === '/result', '手机端完成自测并进入结果页', failures);
  await overflow('手机评估结果');
  await shot('66-mobile-result.png');
  await shot('66-mobile-result-full.png', { fullPage: true });
  const mobileResult = await ev(`(() => { const r=VS.store.getAssessment(); return {age:r.answers.age, level:r.level, dirs:r.directions.map(d=>d.name)}; })()`);
  check(mobileResult.age === 8 && ['evaluation', 'urgent', 'low'].includes(mobileResult.level), '儿童评估正确带入年龄并生成结果', failures);

  console.log('\n=== 移动端图鉴与详情 ===');
  await browser.navigate(`${base}/vitamins`);
  await overflow('手机维生素图鉴');
  await shot('63-mobile-vitamins.png');
  await browser.navigate(`${base}/vitamins/d`);
  await overflow('手机维生素D详情');
  await shot('64-mobile-vitamin-d-top.png');
  await shot('64-mobile-vitamin-d-full.png', { fullPage: true });
  await ev(`document.querySelector('[data-scroll="v-reference"]').click()`); await wait(350);
  check(await ev(`!!document.querySelector('.ref-table-wrap')`), '手机详情页有参考值表', failures);
  await shot('64-mobile-vitamin-d-ref.png');

  console.log('\n=== 移动端饮食与同意弹窗 ===');
  // 清除同意状态（保留页面数据），验证未同意用户添加食物前会被要求明确同意。
  await ev(`(() => { const s=JSON.parse(localStorage.getItem('vitaminStar.v1')); s.consent=null; localStorage.setItem('vitaminStar.v1',JSON.stringify(s)); })()`);
  await browser.navigate(`${base}/diet`);
  await overflow('手机饮食页（空）');
  await shot('65-mobile-diet-empty.png');
  await click('[data-action="open-food-picker"]');
  check(await ev(`!!document.querySelector('#quick-consent-btn')`), '手机端添加食物前先显示同意弹窗', failures);
  await shot('65-mobile-consent-modal.png');
  await click('#quick-consent-check');
  await click('#quick-consent-btn');
  await wait(250);
  check(await ev(`!!document.querySelector('.food-picker')`), '同意后打开食物选择弹窗', failures);
  await shot('65-mobile-food-picker.png');
  await click('.picker-food[data-food-id="egg"]');
  await click('.modal__foot [data-modal-close]');
  await wait(200);
  check((await ev(`document.querySelectorAll('.food-log-item').length`)) === 1, '手机端能添加食物', failures);
  await overflow('手机饮食页（有记录）');
  await shot('65-mobile-diet-day.png', true);
  await click('[data-action="diet-mode"][data-mode="week"]');
  await overflow('手机饮食页（一周）');
  await shot('65-mobile-diet-week.png');
  await ev(`document.querySelector('#weekly-plan').scrollIntoView()`); await wait(300);
  await shot('65-mobile-weekly-plan.png');

  console.log('\n=== 移动端检查、记录、小报、后台 ===');
  await browser.navigate(`${base}/checks`);
  await overflow('手机检查与就医');
  await shot('67-mobile-checks.png');
  await browser.navigate(`${base}/history?tab=diary`);
  await overflow('手机日晒与症状');
  await shot('68-mobile-diary.png', true);
  await browser.navigate(`${base}/articles`);
  await overflow('手机营养小报');
  await shot('69-mobile-articles.png');
  await browser.navigate(`${base}/admin`);
  await overflow('手机后台入口');
  await click('[data-action="admin-enter"]');
  await overflow('手机后台概览');
  await shot('70-mobile-admin-overview.png');
  await click('[data-action="admin-tab"][data-tab="vitamins"]');
  await overflow('手机后台维生素列表');
  await shot('70-mobile-admin-vitamins.png');
} catch (err) {
  console.error('\nMobile 脚本异常：', err);
  failures.push('Mobile 脚本异常：' + err.message);
  try { await shot('98-mobile-failure.png'); console.log('当前路径：', await ev(`location.pathname + location.search`)); } catch { /* ignore */ }
} finally {
  console.log('\n浏览器控制台/异常：', browser.errors.length ? browser.errors : '无');
  if (browser.errors.length) failures.push(...browser.errors);
  await browser.close();
}
if (failures.length) { console.log(`\n❌ MOBILE FAIL ${failures.length} 项：\n- ` + failures.join('\n- ')); process.exitCode = 1; }
else console.log('\n✅ MOBILE ALL PASS');
