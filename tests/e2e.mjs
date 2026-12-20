// 维他星 · 关键流程端到端回归（本机 Edge Headless，真实点击 DOM；临时浏览器配置，不污染用户数据）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, check, sleep } from './cdp-client.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PREVIEW = path.join(ROOT, 'preview');
const DOWNLOADS = path.join(PREVIEW, 'downloads');
const base = 'http://127.0.0.1:4173';
const failures = [];
const browser = await launch({ width: 1440, height: 1000, url: `${base}/` });
fs.mkdirSync(DOWNLOADS, { recursive: true });
for (const f of fs.readdirSync(DOWNLOADS)) { try { fs.unlinkSync(path.join(DOWNLOADS, f)); } catch { /* ignore */ } }
try { await browser.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: DOWNLOADS }); } catch { await browser.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DOWNLOADS, eventsEnabled: true }); }

const ev = (x) => browser.evaluate(x);
const wait = (ms = 180) => sleep(ms);
const click = async (sel) => {
  const r = await ev(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return 'missing'; el.click(); return 'ok'; })()`);
  if (r !== 'ok') throw new Error(`click(${sel}) -> ${r}`);
  await wait(160);
};
const clickAction = async (action, extra = '') => click(`[data-action="${action}"]${extra}`);
const setValue = async (sel, value) => ev(`(() => {
  const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return 'missing';
  const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
  setter.call(el, ${JSON.stringify(value)});
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  return 'ok';
})()`);
await wait(140);
const text = (sel = 'body') => ev(`document.querySelector(${JSON.stringify(sel)})?.innerText || ''`);
const waitFor = async (expr, timeout = 5000) => {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await ev(`!!(${expr})`)) return true;
    await sleep(100);
  }
  return false;
};
const waitDownload = async (contains, timeout = 5000) => {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const files = fs.readdirSync(DOWNLOADS).filter((x) => !x.endsWith('.crdownload'));
    const hit = files.find((f) => f.includes(contains));
    if (hit) { try { const stat = fs.statSync(path.join(DOWNLOADS, hit)); if (stat.size > 0) return hit; } catch { /* ignore */ } }
    await sleep(150);
  }
  return null;
};
const ls = async (key = 'vitaminStar.v1') => ev(`JSON.parse(localStorage.getItem(${JSON.stringify(key)}) || 'null')`);
const shot = (name, fullPage = false) => browser.shot(path.join(PREVIEW, name), { fullPage });

try {
  // =========================================================================
  console.log('\n=== A. 首页、导航与图鉴 ===');
  await ev(`localStorage.clear()`); await browser.reload();
  await wait(500);
  check((await ev(`document.querySelector('h1')?.innerText`)).includes('营养小宇宙'), '首页主标题正确', failures);
  check((await ev(`document.querySelectorAll('.signal-card').length`)) === 8, '首页 8 个常见信号入口', failures);
  check((await text()).includes('内容仅供科普，不能替代专业诊疗'), '首页显示科普免责声明', failures);
  check(await ev(`!!document.querySelector('.emergency-ribbon')`), '全站顶部显示紧急就医提醒', failures);
  await click('.header__cta');
  await wait(300);
  check((await ev(`location.pathname`)) === '/assessment', '点击“开始自测”进入 /assessment', failures);
  await shot('10-assessment-intro.png');
  await browser.navigate(`${base}/vitamins`);
  await click('[data-action="vitamin-filter"][data-filter="fat"]');
  check((await ev(`document.querySelectorAll('.vit-card:not(.is-hidden)').length`)) === 4, '脂溶性筛选显示 4 种', failures);
  await click('[data-action="vitamin-filter"][data-filter="all"]');
  await setValue('#vitamin-search', '叶酸');
  await wait(150);
  const searchNames = await ev(`Array.from(document.querySelectorAll('.vit-card:not(.is-hidden) h3')).map(x=>x.innerText)`);
  check(searchNames.length === 1 && searchNames[0].includes('叶酸'), '搜索“叶酸”命中叶酸卡片', failures);
  await setValue('#vitamin-search', '不存在xyz');
  await wait(150);
  check(await ev(`!document.querySelector('#vitamin-empty').hidden`), '搜索无结果时显示空状态', failures);
  await setValue('#vitamin-search', ''); await wait(150);
  await browser.navigate(`${base}/vitamins/d`);
  const vdText = await text();
  check(vdText.includes('25-羟维生素D'), '维生素D详情介绍 25(OH)D 检查', failures);
  check(vdText.includes('2000 IU') && vdText.includes('过量'), '维生素D详情清楚说明 UL 与过量风险', failures);
  check(vdText.includes('更新于') && vdText.includes('内容依据与审核说明'), '详情显示更新时间与审核来源', failures);
  check((await ev(`document.querySelectorAll('.ref-table tbody tr').length`)) === 13, '维D参考值表包含 13 个年龄组', failures);
  await click('[data-action="toggle-bookmark"][data-type="vitamin"]');
  check((await text('.vit-hero__actions')).includes('已收藏'), '维D收藏成功', failures);
  await shot('11-vitamin-d-top.png');

  // =========================================================================
  console.log('\n=== B. 风险自测（建议评估路径）与隐私同意 ===');
  await browser.navigate(`${base}/assessment`);
  check(await ev(`document.querySelector('[data-action="assess-start"]').disabled`), '未勾选同意前“开始”按钮禁用', failures);
  await click('[data-bind="assessment.consentChecked"]');
  await clickAction('assess-start');
  check(await ev(`!!document.querySelector('.wizard-card[data-step="1"]')`), '同意后进入第 1 步', failures);
  await shot('12-assessment-step1.png');
  await click('input[data-group="assessment.symptoms"][value="fatigue"]');
  await click('input[data-group="assessment.symptoms"][value="numbness"]');
  await click('input[data-group="assessment.symptoms"][value="bleeding_gums"]');
  check(await ev(`document.querySelectorAll('input[data-group="assessment.symptoms"]:checked').length`) === 3, '勾选 3 个身体信号', failures);
  await clickAction('assess-next');
  check(await ev(`!!document.querySelector('.wizard-card[data-step="2"]')`), '进入第 2 步', failures);
  await clickAction('assess-next');
  check(await ev(`!!document.querySelector('.form-error') && !!document.querySelector('.wizard-card[data-step="2"]')`), '未填年龄/性别时不能进入下一步并显示校验提示', failures);
  await setValue('#assess-age', '32');
  await click('input[data-bind="assessment.sex"][value="female"]');
  await clickAction('assess-next');
  check(await ev(`!!document.querySelector('.wizard-card[data-step="3"]')`), '进入第 3 步', failures);
  await click('input[data-group="assessment.diet"][value="low_veg_fruit"]');
  await click('input[data-group="assessment.diet"][value="low_wholegrain"]');
  await click('input[data-bind="assessment.sun"][value="rare"]');
  await clickAction('assess-next');
  check(await ev(`!!document.querySelector('.wizard-card[data-step="4"]')`), '进入第 4 步', failures);
  await shot('13-assessment-step4.png');
  await clickAction('assess-next');
  check(await waitFor(`location.pathname === '/result' && !!document.querySelector('.result-page')`), '提交后进入 /result', failures);
  await wait(350);
  const result1 = await ev(`(() => { const r = VS.store.getAssessment(); return { level:r.level, title:r.title, dirs:r.directions.map(d=>d.name), pageText:document.body.innerText, body:document.body.innerText.length, id:r.id }; })()`);
  console.log('  结果：', result1.title, result1.dirs.join('、'));
  check(result1.level === 'evaluation', '示例线索生成“建议评估”', failures);
  check(result1.dirs.length > 0 && result1.dirs.length <= 4, '输出 1–4 个可能相关的科普方向', failures);
  check(!/你缺(维生素|维)[A-Za-z0-9]/.test(result1.pageText), '结果页不出现“你缺某某维生素”的诊断式结论', failures);
  check(result1.pageText.includes('结果 ≠ 确诊') && result1.pageText.includes('没有概率含义'), '结果页明确标注不等于确诊、无概率含义', failures);
  check(!/每次\s*\d+\s*(mg|μg|IU|粒|片)/.test(result1.pageText), '结果页不提供补剂剂量', failures);
  check(result1.pageText.includes('不要') && (result1.pageText.includes('补剂') || result1.pageText.includes('自行购买')), '结果页提醒不要自行买补剂', failures);
  check((await ev(`document.querySelectorAll('.question-item, .visit-summary').length`)) === 0, '结果页不混入检查页区块', failures);
  await shot('14-result-evaluation.png', true);
  const storedAfter1 = await ls();
  check(storedAfter1.assessments.length === 1 && storedAfter1.consent?.granted === true, '评估与同意记录保存在本机 localStorage', failures);
  const consentTime = storedAfter1.consent.grantedAt;

  // 摘要生成与下载
  const summaryText = await ev(`VS.buildSummaryText(VS.store.getAssessment())`);
  check(summaryText.includes('就诊沟通摘要') && summaryText.includes('不是诊断') && summaryText.includes('维他星'), '就诊摘要生成成功', failures);
  check(summaryText.includes('维生素 B12') || summaryText.includes('维生素B12') || summaryText.includes('叶酸'), '摘要包含本次关注方向', failures);
  check(!/你缺/.test(summaryText), '摘要不写确诊式结论', failures);
  await click('[data-action="export-summary"]');
  const txtFile = await waitDownload('就诊沟通摘要');
  check(!!txtFile, '点击导出摘要下载 TXT 文件', failures);
  if (txtFile) { const t = fs.readFileSync(path.join(DOWNLOADS, txtFile), 'utf8'); check(t.includes('维他星') && t.includes('不是诊断'), '导出的摘要内容正确', failures); }

  // =========================================================================
  console.log('\n=== C. 红色警报与尽快就医分支 ===');
  await browser.navigate(`${base}/assessment?restart=1`);
  await click('[data-bind="assessment.consentChecked"]');
  await clickAction('assess-start');
  await click('input[data-group="assessment.redFlags"][value="chest"]');
  check(await ev(`!!document.querySelector('.urgent-inline')`), '勾选胸痛后页面立即显示急诊提示', failures);
  const nextLabel = await text('[data-action="assess-next"]');
  check(nextLabel.includes('紧急'), '选择紧急信号后下一步按钮改为紧急处理', failures);
  await clickAction('assess-next');
  await waitFor(`location.pathname === '/result' && !!document.querySelector('.result-page--emergency')`);
  await wait(350);
  const em = await ev(`(() => { const r=VS.store.getAssessment(); return {level:r.level, dirs:r.directions.length, title:document.querySelector('.result-hero h1')?.innerText, body:document.body.innerText, tel:!!document.querySelector('.result-hero a[href="tel:120"]')}; })()`);
  console.log('  紧急分支：', em.title, '| directions:', em.dirs);
  check(em.level === 'emergency' && em.title === '请立即就医', '紧急信号直接生成“请立即就医”', failures);
  check(em.dirs === 0, '紧急结果不显示维生素方向，避免分散急救注意力', failures);
  check(em.tel, '紧急结果提供 tel:120 链接', failures);
  check(!em.body.includes('可能相关的维生素'), '紧急结果不出现“可能相关的维生素”板块', failures);
  check(em.body.includes('不要等待') || em.body.includes('不要等待自测'), '紧急结果明确要求不要等待', failures);
  await shot('15-result-emergency.png', true);
  // 紧急问卷只完成第 1 步
  const emRec = (await ls()).assessments[0];
  check(emRec.level === 'emergency' && emRec.answers.age === null, '紧急分支允许跳过其余步骤并已保存到本机', failures);

  await browser.navigate(`${base}/assessment?restart=1`);
  await click('[data-bind="assessment.consentChecked"]');
  await clickAction('assess-start');
  await clickAction('assess-next'); // 无症状
  await setValue('#assess-age', '70'); await click('input[data-bind="assessment.sex"][value="male"]'); await clickAction('assess-next');
  await click('input[data-bind="assessment.sun"][value="rare"]'); await clickAction('assess-next');
  await click('input[data-group="assessment.urgentFlags"][value="weight_loss"]');
  await clickAction('assess-next');
  await waitFor(`location.pathname === '/result' && document.querySelector('.result-hero--urgent')`);
  await wait(300);
  const urgent = await ev(`(() => { const r=VS.store.getAssessment(); return {level:r.level, body:document.body.innerText}; })()`);
  check(urgent.level === 'urgent' && urgent.body.includes('建议尽快就医'), '体重明显下降（非急诊）生成“建议尽快就医”', failures);
  check(urgent.body.includes('24 小时') || urgent.body.includes('24小时'), '尽快就医给出时间窗与加重时急诊提示', failures);
  check((await ls()).assessments[0].answers.age === 70, '高龄与日晒等背景正确进入评估', failures);

  // =========================================================================
  console.log('\n=== D. 饮食评估、食物选择、一周模式、餐单与购物清单 ===');
  await browser.navigate(`${base}/diet`);
  await wait(300);
  check((await text('h1')).includes('好吃的'), '饮食页加载', failures);
  check(await ev(`!!document.querySelector('.plate-empty')`), '初始餐盘为空状态', failures);
  await clickAction('open-food-picker');
  check(await ev(`!!document.querySelector('.food-picker')`), '已同意用户可直接打开食物选择弹窗', failures);
  await shot('20-food-picker.png');
  await setValue('#food-search', '鸡蛋');
  const eggNames = await ev(`Array.from(document.querySelectorAll('.picker-food strong')).map(x=>x.innerText)`);
  check(eggNames.length === 1 && eggNames[0] === '鸡蛋', '食物搜索“鸡蛋”准确命中', failures);
  await click('.picker-food[data-food-id="egg"]');
  await click('.picker-food[data-food-id="egg"]');
  check((await text('#food-picker-count')).includes('2 样'), '弹窗中连续添加 2 份鸡蛋，计数更新', failures);
  await click('.modal__foot [data-modal-close]');
  check((await ev(`document.querySelectorAll('.food-log-item').length`)) === 2, '关闭弹窗后餐盘显示 2 条鸡蛋记录', failures);
  await clickAction('diet-demo');
  check(await ev(`!!document.querySelector('#modal-root .modal')`), '已有记录时使用示例餐盘会弹出替换确认', failures);
  await click('[data-confirm-yes]');
  await wait(250);
  check((await ev(`document.querySelectorAll('.food-log-item').length`)) === 8, '确认后替换为 8 样示例食物', failures);
  const dayState = await ev(`(() => ({ minis: document.querySelectorAll('.nutrient-mini').length, groups: document.querySelectorAll('.group-check').length, title: document.querySelector('#summary-title')?.innerText, body: document.querySelector('.diet-summary-card')?.innerText }))()`);
  check(dayState.minis === 11, '饮食估算显示全部 11 种维生素覆盖', failures);
  check(dayState.groups === 7, '食物类别检查显示 7 类', failures);
  check(/偏低|可能|优先/.test(dayState.body), '饮食摘要给出可理解的注意方向', failures);
  check(dayState.body.includes('粗略估算') || dayState.body.includes('估算'), '明确标注为粗略估算', failures);
  await shot('21-diet-day.png', true);

  await clickAction('diet-mode', '[data-mode="week"]');
  check((await ev(`document.querySelectorAll('.week-day').length`)) === 7, '切换“记一周”出现 7 天条', failures);
  check((await text('#summary-title')).includes('这一周'), '摘要切换为一周估算', failures);
  const weekDayBefore = await ev(`document.querySelector('.week-day.is-active')?.dataset.date`);
  await clickAction('diet-week-prev');
  const weekDayAfter = await ev(`document.querySelector('.week-day.is-active')?.dataset.date`);
  check(weekDayBefore && weekDayAfter && weekDayBefore !== weekDayAfter, '可切换到上一周', failures);
  await clickAction('diet-week-next');
  // 给周一加一个食物，测试日均与周条（空的一天没有快速添加，使用食物选择弹窗）
  await clickAction('open-food-picker');
  await setValue('#food-search', '纯牛奶');
  await click('.picker-food[data-food-id="milk"]');
  await click('.modal__foot [data-modal-close]');
  await click('.week-day[data-action="diet-pick-day"]:nth-child(2)'); // 周二
  await clickAction('open-food-picker');
  await setValue('#food-search', '橙子');
  await click('.picker-food[data-food-id="orange"]');
  await click('.modal__foot [data-modal-close]');
  check((await ev(`document.querySelectorAll('.food-log-item').length`)) === 1, '切到周二后添加橙子，餐盘随之切换', failures);
  await clickAction('diet-mode', '[data-mode="day"]');
  check((await text('#summary-title')).includes('这一天'), '切回“记一天”显示单日摘要', failures);
  await clickAction('diet-day-prev');
  await clickAction('diet-day-next');
  check((await ev(`document.querySelector('.week-day')`)) === null, '单日模式日期导航正常', failures);
  await shot('22-diet-week.png', true);

  // 购物清单
  await ev(`document.querySelector('#shopping-list').scrollIntoView()`);
  await wait(250);
  const firstShop = await ev(`document.querySelector('.shop-item input[data-shopping]')?.dataset.shopping`);
  check(!!firstShop, '购物清单有可勾选条目', failures);
  if (firstShop) {
    await click(`input[data-shopping="${firstShop}"]`);
    const shopKey = await ev(`JSON.parse(localStorage.getItem('vitaminStar.shopping.v1') || '{}')[${JSON.stringify(firstShop)}]`);
    check(shopKey === true, '购物勾选写入本机偏好', failures);
    await browser.reload(); await wait(250);
    check(await ev(`document.querySelector('input[data-shopping="${firstShop}"]').checked`), '刷新后购物勾选仍保留', failures);
  }
  await clickAction('download-shopping');
  const shopFile = await waitDownload('购物清单');
  check(!!shopFile, '购物清单可下载为 TXT', failures);
  if (shopFile) { const st = fs.readFileSync(path.join(DOWNLOADS, shopFile), 'utf8'); check(st.includes('一周购物清单') && st.includes('西兰花'), '下载的购物清单含分组与条目', failures); }

  // =========================================================================
  console.log('\n=== E. 检查与就医、就诊摘要、档案 ===');
  await browser.navigate(`${base}/checks`);
  const checkText = await text();
  check(checkText.includes('血常规') && checkText.includes('铁蛋白') && checkText.includes('维生素 B12') && checkText.includes('25-羟维生素D'), '常见检查介绍覆盖要求项目', failures);
  check(checkText.includes('全科医学科') && checkText.includes('临床营养科') && checkText.includes('儿科'), '提供全科/内科/营养科/儿科等挂号建议', failures);
  const qCount = await ev(`document.querySelectorAll('.question-item').length`);
  check(qCount >= 5, '生成就诊问题清单（不少于 5 个问题）', failures);
  check(await ev(`!!document.querySelector('#visit-summary .visit-summary__grid')`), '已根据最近评估生成就诊摘要', failures);
  await click('.question-item input[data-question-check="q0"]');
  check(await ev(`JSON.parse(localStorage.getItem('vitaminStar.questions.v1') || '{}').q0 === true`), '问题清单勾选保存在本机', failures);
  await shot('30-checks.png', true);
  await ev(`window.__printCalled = false; window.print = () => { window.__printCalled = true; };`);
  await click('[data-action="print-summary"]');
  await wait(250);
  check(await ev(`window.__printCalled === true`), '打印摘要调用浏览器打印', failures);
  check(await ev(`!!document.getElementById('print-summary-root') && document.body.classList.contains('printing-summary')`), '打印摘要使用独立可打印副本，仅打印摘要', failures);
  await sleep(1300);
  check(await ev(`!document.getElementById('print-summary-root') && !document.body.classList.contains('printing-summary')`), '打印后清理临时节点与状态', failures);
  await clickAction('download-questions');
  const qFile = await waitDownload('就诊问题清单');
  check(!!qFile, '问题清单可下载为 TXT', failures);

  await browser.navigate(`${base}/history`);
  check((await ev(`document.querySelectorAll('.history-card').length`)) >= 3, '我的记录显示本机 3 条评估历史', failures);
  check((await ls()).consent.grantedAt === consentTime, '刷新后同意记录仍在（未被意外覆盖）', failures);
  await shot('31-history-assessments.png');
  await clickAction('history-tab', '[data-tab="diet"]');
  check((await text('#history-body')).includes('继续记录'), '饮食记录 tab 显示已记录日期', failures);
  await clickAction('history-tab', '[data-tab="diary"]');
  await setValue('#diary-sun', '25');
  await click('input[data-group="diary.symptoms"][value="fatigue"]');
  await setValue('#diary-note', '今天午饭后散步了 25 分钟，晚上有点累。');
  await click('[data-form="diary-save"] button[type="submit"]');
  await wait(300);
  const wb = (await ls()).wellbeingLogs;
  const wbDate = Object.keys(wb)[0];
  check(!!wbDate && wb[wbDate].sunMinutes === 25 && wb[wbDate].symptoms.includes('fatigue'), '日晒与症状日记保存到本机', failures);
  check((await text('.diary-recent')).includes('25 分钟'), '日记列表显示日晒时长与症状', failures);
  await shot('32-history-diary.png', true);
  await clickAction('history-tab', '[data-tab="reminders"]');
  await setValue('#rem-title', '复查 25-羟维生素D');
  await setValue('#rem-date', '2026-12-28');
  await setValue('#rem-time', '09:30');
  await setValue('#rem-note', '带上本次评估摘要和正在吃的补剂包装。');
  await click('[data-form="reminder-add"] button[type="submit"]');
  await wait(250);
  check((await ev(`document.querySelectorAll('.reminder-item').length`)) === 1, '复查提醒添加成功', failures);
  await clickAction('reminder-ics');
  const icsFile = await waitDownload('复查提醒');
  check(!!icsFile, '复查提醒可下载 .ics 日历文件', failures);
  if (icsFile) { const ics = fs.readFileSync(path.join(DOWNLOADS, icsFile), 'utf8'); check(ics.includes('BEGIN:VEVENT') && ics.includes('20261228T093000'), 'ICS 含正确的提醒日期时间', failures); }
  await shot('33-history-reminders.png');
  await clickAction('history-tab', '[data-tab="favorites"]');
  check((await text('#history-body')).includes('维生素 D'), '收藏 tab 显示已收藏的维生素D图鉴', failures);
  await clickAction('history-tab', '[data-tab="privacy"]');
  check((await text('#history-body')).includes('尚未同意') === false && (await text('#history-body')).includes('你已同意'), '隐私 tab 显示当前同意状态', failures);
  await clickAction('export-data');
  const jsonFile = await waitDownload('我的健康数据');
  check(!!jsonFile, '可导出全部本机健康记录 JSON', failures);
  if (jsonFile) { const data = JSON.parse(fs.readFileSync(path.join(DOWNLOADS, jsonFile), 'utf8')); check(data.assessments.length >= 3 && data.wellbeingLogs && data.consent, '导出 JSON 包含评估、日记、同意记录', failures); }
  await shot('34-history-privacy.png', true);

  // =========================================================================
  console.log('\n=== F. 营养小报、反馈、关于与政策 ===');
  await browser.navigate(`${base}/articles`);
  const artCount = await ev(`document.querySelectorAll('.article-card').length`);
  check(artCount === 6, '营养小报列出 6 篇文章', failures);
  await shot('40-articles.png', true);
  await click('.article-card h2 a');
  await wait(250);
  check((await ev(`document.querySelectorAll('.article-content h2').length`)) >= 3, '文章正文富文本小标题渲染正常', failures);
  check((await text('.article-content')).includes('结果不等于确诊') || (await text()).includes('结果 ≠ 确诊') || (await text()).includes('不能替代专业诊疗'), '文章含安全提醒', failures);
  check((await text('.article-aside')).includes('审核状态'), '文章显示审核状态与来源', failures);
  await click('[data-action="toggle-bookmark"][data-type="article"]');
  check((await ls()).favorites.some((f) => f.type === 'article'), '收藏文章写入本机', failures);
  await shot('41-article-detail.png', true);
  await browser.navigate(`${base}/feedback`);
  await setValue('#fb-topic', '维生素D文章');
  await setValue('#fb-message', '文章很实用，希望再增加一张常见食物维D含量的小图。');
  await setValue('#fb-contact', 'reader@example.test');
  await click('[data-bind="feedback.agree"]');
  await click('[data-form="feedback-submit"] button[type="submit"]');
  await wait(250);
  check((await text()).includes('谢谢你的认真'), '反馈提交成功并显示确认', failures);
  check((await ls()).feedbacks.length === 1, '反馈保存在本机演示后台', failures);
  await browser.navigate(`${base}/about`);
  check((await text()).includes('四条明确的边界') && (await text()).includes('内容依据'), '关于页含定位、边界和来源', failures);
  check(await ev(`document.querySelectorAll('#sources .source-card').length`) >= 15, '关于页来源列表完整', failures);
  await browser.navigate(`${base}/disclaimer`);
  check((await text()).includes('科普不能替代诊疗') && (await text()).includes('紧急情况'), '免责声明页加载并包含关键内容', failures);
  await browser.navigate(`${base}/privacy`);
  check((await text()).includes('本地运行的静态原型') && (await text()).includes('导出') && (await text()).includes('删除'), '隐私政策页说明本地存储、导出与删除', failures);
  await shot('42-privacy.png');

  // =========================================================================
  console.log('\n=== G. 管理后台：编辑、撤回/发布、纠错、食物库、题目、规则、反馈 ===');
  await browser.navigate(`${base}/admin`);
  check((await text()).includes('欢迎来到管理小工坊'), '管理后台入口页', failures);
  await clickAction('admin-enter');
  check((await text()).includes('本地演示后台') && (await text()).includes('安全与审核状态'), '进入后台概览', failures);
  await shot('50-admin-overview.png', true);
  await clickAction('admin-tab', '[data-tab="vitamins"]');
  check((await ev(`document.querySelectorAll('.admin-table tbody tr').length`)) === 11, '后台维生素列表 11 条', failures);
  await click('[data-action="admin-edit-vitamin"][data-id="d"]');
  await wait(200);
  check(await ev(`!!document.querySelector('#vitamin-form')`), '打开维生素D编辑弹窗', failures);
  await shot('51-admin-vitamin-edit.png');
  await setValue('#v-tagline', '钙的好搭档，阳光小助手（后台已更新）');
  await click('button[type="submit"][form="vitamin-form"]');
  await wait(250);
  const editedVD = (await ls()).content.vitamins.find((v) => v.id === 'd');
  check(editedVD.tagline.includes('后台已更新'), '后台保存维生素D文案并写入本机', failures);
  await browser.navigate(`${base}/vitamins/d`);
  check((await text('.vit-hero__tagline')).includes('后台已更新'), '前台立即显示后台修改的文案', failures);
  await browser.navigate(`${base}/admin?tab=vitamins`);
  await click('[data-action="admin-toggle-status"][data-collection="vitamins"][data-id="d"]');
  await wait(200);
  await browser.navigate(`${base}/vitamins/d`);
  check((await text()).includes('这份图鉴暂时撤回了'), '撤回后详情页不再展示旧内容', failures);
  await browser.navigate(`${base}/vitamins`);
  check((await ev(`document.querySelectorAll('.vit-card').length`)) === 10, '撤回后图鉴列表不再显示被撤回条目', failures);
  await browser.navigate(`${base}/admin?tab=vitamins`);
  await click('[data-action="admin-toggle-status"][data-collection="vitamins"][data-id="d"]');
  await wait(200);
  await browser.navigate(`${base}/vitamins/d`);
  check((await text('.vit-hero h1')).includes('维生素 D'), '重新发布后详情页恢复', failures);

  await browser.navigate(`${base}/admin?tab=articles`);
  await click('[data-action="admin-edit-article"][data-id="vitamin-d"]');
  await setValue('#a-title', '维生素D：晒太阳和吃饭，哪个更靠谱？（已修订）');
  await click('button[type="submit"][form="article-form"]');
  await wait(250);
  await browser.navigate(`${base}/articles/vitamin-d`);
  check((await text('.article-head h1')).includes('已修订'), '编辑文章后前台标题更新', failures);
  await browser.navigate(`${base}/admin?tab=articles`);
  await click('[data-action="admin-correction"][data-id="vitamin-d"]');
  await setValue('#correction-note', '更正说明：更新了维生素D参考摄入量的表述，并补充儿童按年龄分层的 UL。');
  await click('button[type="submit"][form="correction-form"]');
  await wait(250);
  await browser.navigate(`${base}/articles/vitamin-d`);
  check((await text('.correction-box')).includes('更正说明') && (await text('.correction-box')).includes('儿童按年龄分层'), '发布更正说明后文章顶部显示更正框', failures);
  await browser.navigate(`${base}/admin?tab=articles`);
  await click('[data-action="admin-toggle-status"][data-collection="articles"][data-id="vitamin-d"]');
  await wait(200);
  await browser.navigate(`${base}/articles`);
  check((await ev(`document.querySelectorAll('.article-card').length`)) === 5, '撤回文章后前台列表移除该文章', failures);
  await browser.navigate(`${base}/admin?tab=articles`);
  await click('[data-action="admin-toggle-status"][data-collection="articles"][data-id="vitamin-d"]');
  await wait(200);
  // 新建文章草稿，确认不公开，再发布
  await clickAction('admin-new-article');
  await setValue('#a-title', '编辑中的测试小报'); await setValue('#a-summary', '这是一篇用于验证草稿和发布流程的本地测试文章。'); await setValue('#a-body', '## 小标题\n\n这是一段测试正文，用来确认后台新建文章能够正确保存与展示。');
  await ev(`document.querySelector('#a-status').value='draft'`);
  await click('button[type="submit"][form="article-form"]');
  await wait(250);
  const draftId = (await ls()).content.articles.find((a) => a.title === '编辑中的测试小报')?.id;
  check(!!draftId, '后台可新建文章并保存为草稿', failures);
  await browser.navigate(`${base}/articles`);
  check(!(await text()).includes('编辑中的测试小报'), '草稿不会出现在前台文章列表', failures);

  // 食物库：新增 + 前台可选
  await browser.navigate(`${base}/admin?tab=foods`);
  await clickAction('admin-new-food');
  await setValue('#f-name', '测试奇异果'); await setValue('#f-emoji', '🥝'); await setValue('#f-cat', 'fruit'); await setValue('#f-serving', '1 个测试份'); await setValue('#f-grams', '100');
  await ev(`document.querySelector('#food-form [name="group_fruit"]').value='100'; document.querySelector('#food-form [name="vit_c"]').value='80';`);
  await click('button[type="submit"][form="food-form"]');
  await wait(250);
  check((await ls()).content.foods.some((f) => f.name === '测试奇异果'), '后台可新增食物条目', failures);
  await browser.navigate(`${base}/diet`);
  await clickAction('open-food-picker');
  await setValue('#food-search', '测试奇异果');
  check((await ev(`document.querySelectorAll('.picker-food').length`)) === 1, '新增食物出现在前台食物选择弹窗', failures);
  await click('.modal__foot [data-modal-close]');
  // 下架新增食物，避免其出现在最终演示食物库
  await browser.navigate(`${base}/admin?tab=foods`);
  const clickedNewFoodDelete = await ev(`(() => { const row = Array.from(document.querySelectorAll('.admin-table tbody tr')).find(r => r.innerText.includes('测试奇异果')); if (!row) return 'row-missing'; row.querySelector('[data-action="admin-delete-food"]').click(); return 'ok'; })()`);
  if (clickedNewFoodDelete !== 'ok') throw new Error('找不到测试奇异果所在行');
  await wait(150);
  await click('[data-confirm-yes]'); await wait(200);
  check(!(await ls()).content.foods.some((f) => f.name === '测试奇异果'), '后台可删除测试食物条目', failures);

  // 自测题目：停用/启用与编辑
  await browser.navigate(`${base}/admin?tab=questions`);
  const qBefore = (await ls()).content.symptoms.length;
  await click('[data-action="admin-edit-question"][data-id="hair_loss"]');
  await setValue('#q-hint', '洗头、梳头时明显增多（后台已更新提示）。');
  await click('button[type="submit"][form="question-form"]');
  await wait(250);
  check((await ls()).content.symptoms.find((q) => q.id === 'hair_loss').hint.includes('后台已更新'), '后台可编辑自测题目', failures);
  await browser.navigate(`${base}/assessment`);
  await click('[data-bind="assessment.consentChecked"]'); await clickAction('assess-start');
  check((await text('.signal-option-grid')).includes('后台已更新提示'), '自测页面读取更新后的题目', failures);
  await browser.navigate(`${base}/admin?tab=questions`);
  await click('[data-action="admin-toggle-active"][data-kind="symptoms"][data-id="hair_loss"]'); await wait(200);
  await browser.navigate(`${base}/assessment`);
  await click('[data-bind="assessment.consentChecked"]'); await clickAction('assess-start');
  check(!(await text('.signal-option-grid')).includes('掉发比平时多'), '停用题目后不再出现在自测中', failures);
  await browser.navigate(`${base}/admin?tab=questions`);
  await click('[data-action="admin-toggle-active"][data-kind="symptoms"][data-id="hair_loss"]'); await wait(200);
  // 规则：编辑并停用/启用
  await browser.navigate(`${base}/admin?tab=rules`);
  check((await ev(`document.querySelectorAll('.admin-table tbody tr').length`)) >= 20, '后台列出风险规则', failures);
  await click('[data-action="admin-edit-rule"][data-id="r_vegan"]');
  await setValue('#r-reason', '严格素食且没有可靠维B12来源时，维B12是最需要认真讨论的方向（后台已更新）。');
  await click('button[type="submit"][form="rule-form"]'); await wait(250);
  check((await ls()).content.riskRules.find((r) => r.id === 'r_vegan').reason.includes('后台已更新'), '后台可编辑风险规则', failures);
  await click('[data-action="admin-toggle-active"][data-kind="rules"][data-id="r_vegan"]'); await wait(200);
  check((await ls()).content.riskRules.find((r) => r.id === 'r_vegan').active === false, '后台可停用风险规则', failures);
  await click('[data-action="admin-toggle-active"][data-kind="rules"][data-id="r_vegan"]'); await wait(200);
  // 反馈
  await browser.navigate(`${base}/admin?tab=feedback`);
  check((await text()).includes('文章很实用'), '后台显示前台提交的反馈内容', failures);
  await ev(`document.querySelector('.admin-fb-form select[name="status"]').value='in_progress'; document.querySelector('.admin-fb-form textarea[name="reply"]').value='已记录，感谢反馈，后续会补充食物图。';`);
  await click('.admin-fb-form button[type="submit"]'); await wait(250);
  const fb = (await ls()).feedbacks[0];
  check(fb.status === 'in_progress' && fb.reply.includes('感谢反馈'), '后台可更新反馈处理状态和回复', failures);
  await shot('52-admin-feedback.png');
  // 恢复初始内容（验证重置入口）
  await browser.navigate(`${base}/admin`);
  await clickAction('admin-tab', '[data-tab="overview"]');
  await clickAction('admin-reset-content');
  await wait(150); await click('[data-confirm-yes]'); await wait(250);
  const afterReset = await ls();
  check(afterReset.content.articles.length === 6 && afterReset.content.vitamins.length === 11 && afterReset.content.foods.length === 35, '恢复初始演示内容生效', failures);
  check(afterReset.assessments.length >= 3 && afterReset.feedbacks.length === 1, '恢复内容不会误删健康记录与反馈', failures);
  await browser.navigate(`${base}/about#sources`);
  await wait(500);
  const scrolled = await ev(`window.scrollY > 1000 && document.getElementById('sources').getBoundingClientRect().top < 350`);
  check(scrolled, '带 #sources 的链接可直接滚到来源区块', failures);

  // =========================================================================
  console.log('\n=== H. 删除与撤回同意 ===');
  await browser.navigate(`${base}/history?tab=privacy`);
  await clickAction('withdraw-consent'); await wait(150);
  await click('[data-confirm-yes]'); await wait(300);
  const cleared = await ls();
  check(cleared.consent === null && cleared.assessments.length === 0 && Object.keys(cleared.dietLogs).length === 0 && Object.keys(cleared.wellbeingLogs).length === 0 && cleared.reminders.length === 0 && cleared.favorites.length === 0 && cleared.feedbacks.length === 0, '撤回同意并删除健康数据生效', failures);
  check(cleared.content.articles.length === 6 && cleared.content.food?.length !== 0, '撤回健康同意不会删掉管理员内容', failures);
  await browser.navigate(`${base}/history?tab=privacy`);
  await clickAction('reset-all'); await wait(200);
  check(await ev(`!!document.querySelector('#reset-confirm-input')`), '删除全部数据前要求输入确认词', failures);
  await setValue('#reset-confirm-input', '删错');
  await click('[data-action="reset-all-confirm"]'); await wait(150);
  check((await ls()).consent === null && !!(await ev(`document.querySelector('#reset-confirm-input')`)), '确认词不正确时不会删除并保留弹窗', failures);
  await setValue('#reset-confirm-input', '删除');
  await click('[data-action="reset-all-confirm"]'); await wait(1000);
  check(await ev(`location.pathname === '/history' && !!document.querySelector('.history-page')`), '确认删除后页面正常重载', failures);
} catch (err) {
  console.error('\nE2E 脚本异常：', err);
  failures.push('E2E 脚本异常：' + err.message);
  try { await shot('99-e2e-failure.png'); console.log('当前路径：', await ev(`location.pathname + location.search`)); console.log('页面文本：', (await text()).slice(0, 900)); } catch { /* ignore */ }
} finally {
  console.log('\n浏览器控制台/异常：', browser.errors.length ? browser.errors : '无');
  if (browser.errors.length) failures.push(...browser.errors);
  await browser.close();
}
if (failures.length) { console.log(`\n❌ FAIL ${failures.length} 项：\n- ` + failures.join('\n- ')); process.exitCode = 1; }
else console.log('\n✅ E2E ALL PASS');
