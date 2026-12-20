// 维他星 · 数据完整性与纯逻辑单测（零依赖，node tests/engine.test.cjs）
const assert = require('node:assert/strict');
const D = require('../assets/js/data.js');
const E = require('../assets/js/engine.js');
let passed = 0;
function test(name, fn) {
  try { fn(); passed += 1; console.log(`  ✓ ${name}`); }
  catch (err) { console.error(`  ✗ ${name}\n    ${err.message}`); process.exitCode = 1; }
}
const content = { vitamins: D.VITAMINS, symptoms: D.SYMPTOMS, riskRules: D.RISK_RULES };
const evaluate = (overrides = {}) => E.evaluateAssessment({
  age: 30, sex: 'female', stage: 'none', symptoms: [], diet: [], sun: 'adequate', conditions: [], meds: [],
  redFlags: [], urgentFlags: [], ...overrides,
}, content, D.META);
const clone = (x) => JSON.parse(JSON.stringify(x));

console.log('\n【数据完整性】');
test('11 种维生素、10 个信号、27 条背景规则、35 个食物、6 篇文章、6 项检查', () => {
  assert.equal(D.VITAMINS.length, 11); assert.equal(D.SYMPTOMS.length, 10); assert.equal(D.RISK_RULES.length, 27);
  assert.equal(D.FOODS.length, 35); assert.equal(D.ARTICLES.length, 6); assert.equal(D.CHECKS.length, 6);
});
test('ID 唯一且引用的维生素/来源/因素都存在', () => {
  for (const [label, arr] of [['vitamins', D.VITAMINS], ['symptoms', D.SYMPTOMS], ['rules', D.RISK_RULES], ['foods', D.FOODS], ['articles', D.ARTICLES], ['checks', D.CHECKS]]) {
    const ids = arr.map((x) => x.id); assert.equal(new Set(ids).size, ids.length, `${label} ID 不唯一`);
  }
  const vids = new Set(D.VITAMINS.map((v) => v.id));
  for (const v of D.VITAMINS) {
    assert.ok(v.functions.length >= 3 && v.signs.length >= 3 && v.highRisk.length >= 3 && v.foods.length >= 3, `${v.id} 内容不完整`);
    assert.ok(v.excess && v.excess.points.length >= 2 && v.checks.length >= 1, `${v.id} 过量/检查内容不完整`);
    for (const s of v.sources) assert.ok(D.SOURCES[s], `${v.id} 未知来源 ${s}`);
    for (const k of ['a','b1','b2','b6','b12','c','d','e','k','folate','niacin']) assert.ok(D.REF[k], `缺少参考值 ${k}`);
  }
  for (const q of D.SYMPTOMS) for (const id of Object.keys(q.vitamins)) assert.ok(vids.has(id), `题目 ${q.id} 未知维生素 ${id}`);
  const factorValues = {};
  for (const g of D.FACTOR_GROUPS) factorValues[g.key] = new Set(g.options.map((o) => o.id));
  factorValues.stage = new Set(D.STAGE_OPTIONS.map((s) => s.id));
  for (const r of D.RISK_RULES) {
    assert.ok(factorValues[r.factor]?.has(r.value), `规则 ${r.id} 触发条件无效：${r.factor}/${r.value}`);
    assert.ok(r.reason && r.reason.length > 8, `规则 ${r.id} 缺解释`);
    for (const id of Object.keys(r.vitamins)) { assert.ok(vids.has(id), `规则 ${r.id} 未知维生素 ${id}`); assert.ok(r.vitamins[id] > 0 && r.vitamins[id] <= 5); }
  }
  const groupKeys = new Set(['veg','fruit','dairy','wholeGrain','egg','fish','soyNut']);
  for (const f of D.FOODS) {
    for (const k of Object.keys(f.vitamins)) { assert.ok(vids.has(k), `食物 ${f.id} 未知维生素 ${k}`); assert.ok(f.vitamins[k] >= 0); }
    for (const k of Object.keys(f.groupAmounts || {})) assert.ok(groupKeys.has(k), `食物 ${f.id} 未知类别 ${k}`);
    assert.ok(f.servingLabel && f.category);
  }
  for (const a of D.ARTICLES) { assert.ok(a.title && a.summary && a.body.length > 200 && a.sources.length >= 2); }
});
test('参考摄入量表为 13 个年龄组，且均为正数或无 UL', () => {
  assert.equal(D.REF_GROUPS.length, 13);
  for (const id of Object.keys(D.REF)) {
    const ref = D.REF[id]; assert.equal(ref.male.length, 13); assert.equal(ref.female.length, 13); assert.equal(ref.ul.length, 13);
    for (let i = 0; i < 13; i++) { assert.ok(ref.male[i] > 0 && ref.female[i] > 0); if (ref.ul[i] != null) assert.ok(ref.ul[i] > 0); }
  }
});
test('食谱 7 天且每天 4 餐；购物清单条目 ID 唯一', () => {
  assert.equal(D.PLAN.length, 7);
  for (const day of D.PLAN) { assert.equal(day.meals.length, 4); for (const m of day.meals) assert.ok(m.name && m.items); }
  const ids = D.SHOPPING.flatMap((g) => g.items.map((i) => i.id)); assert.equal(new Set(ids).size, ids.length);
});

console.log('\n【参考摄入量】');
test('成人（18–49）关键参考值正确', () => {
  assert.deepEqual([E.referenceFor('a', 30, 'male').value, E.referenceFor('a', 30, 'female').value], [770, 660]);
  assert.equal(E.referenceFor('d', 30, 'female').value, 10); assert.equal(E.referenceFor('d', 70, 'male').value, 15);
  assert.equal(E.referenceFor('b1', 30, 'male').value, 1.4); assert.equal(E.referenceFor('b1', 30, 'female').value, 1.2);
  assert.equal(E.referenceFor('b2', 30, 'male').value, 1.4); assert.equal(E.referenceFor('b12', 30, 'female').value, 2.4);
  assert.equal(E.referenceFor('c', 30, 'female').value, 100); assert.equal(E.referenceFor('folate', 30, 'male').value, 400);
  assert.equal(E.referenceFor('niacin', 30, 'male').value, 15); assert.equal(E.referenceFor('niacin', 30, 'female').value, 12);
  assert.equal(E.referenceFor('e', 30, 'female').value, 14); assert.equal(E.referenceFor('k', 30, 'female').value, 80);
});
test('UL 关键安全阈值正确', () => {
  assert.equal(E.referenceFor('a', 30, 'female').ul, 3000); assert.equal(E.referenceFor('d', 30, 'female').ul, 50);
  assert.equal(E.referenceFor('e', 30, 'female').ul, 700); assert.equal(E.referenceFor('b6', 30, 'female').ul, 60);
  assert.equal(E.referenceFor('b6', 55, 'female').ul, 55); assert.equal(E.referenceFor('c', 30, 'female').ul, 2000);
  assert.equal(E.referenceFor('folate', 30, 'female').ul, 1000); assert.equal(E.referenceFor('niacin', 30, 'male').ul, 35);
  assert.equal(E.referenceFor('b12', 30, 'female').ul, null); assert.equal(E.referenceFor('k', 30, 'female').ul, null);
  assert.equal(E.referenceFor('d', 5, 'female').ul, 30); assert.equal(E.referenceFor('a', 5, 'female').ul, 1000);
});
test('年龄分组与 AI/RNI 类型正确', () => {
  assert.equal(E.referenceFor('a', 5, 'male').groupLabel, '4–6 岁'); assert.equal(E.referenceFor('a', 80, 'female').groupLabel, '75 岁及以上');
  assert.equal(E.referenceFor('a', 5, 'male').type, 'RNI'); assert.equal(E.referenceFor('e', 30, 'male').type, 'AI'); assert.equal(E.referenceFor('k', 5, 'female').type, 'AI');
  assert.equal(E.referenceFor('d', 70, 'male').value, 15);
  assert.equal(E.referenceFor('b1', 8, 'male').value, 1.0); assert.equal(E.referenceFor('b1', 8, 'female').value, 0.9);
  assert.equal(E.referenceFor('b1', 30, 'unspecified').value, 1.4, '不透露性别取较高值');
  assert.equal(E.referenceFor('b1', 8, 'unspecified').value, 1.0);
});

console.log('\n【风险评估安全底线】');
test('无任何线索时结果为低风险，不下诊断', () => {
  const r = evaluate();
  assert.equal(r.level, 'low'); assert.equal(r.directions.length, 0); assert.ok(r.title.includes('暂未发现'));
  assert.ok(r.disclaimer.includes('不是诊断') && r.disclaimer.includes('不提供补剂'));
});
test('每一个紧急信号都优先于所有其他线索，且不展示任何维生素方向', () => {
  for (const f of D.RED_FLAGS) {
    const r = evaluate({ symptoms: ['fatigue', 'bleeding_gums', 'numbness'], diet: ['vegan'], sun: 'rare', redFlags: [f.id] });
    assert.equal(r.level, 'emergency', f.id); assert.equal(r.directions.length, 0, f.id); assert.equal(r.title, '请立即就医');
    assert.deepEqual(r.redFlagLabels, [f.label]); assert.deepEqual(r.departments.list, ['急诊科（立即）']);
  }
});
test('尽快就医（非急诊）优先于建议评估，仍展示关注方向', () => {
  const r = evaluate({ symptoms: ['fatigue'], diet: ['low_veg_fruit'], urgentFlags: ['weight_loss'] });
  assert.equal(r.level, 'urgent'); assert.equal(r.title, '建议尽快就医'); assert.ok(r.directions.length > 0); assert.ok(r.urgentFlagLabels.length === 1);
});
test('典型多线索只输出“建议评估”，最多 4 个方向，不出现“确诊”句', () => {
  const r = evaluate({ symptoms: ['fatigue', 'numbness', 'bleeding_gums'], diet: ['low_veg_fruit', 'low_wholegrain'], sun: 'rare' });
  assert.equal(r.level, 'evaluation'); assert.ok(r.directions.length >= 2 && r.directions.length <= 4);
  assert.ok(!/你缺/.test(r.title + r.subtitle)); assert.ok(r.subtitle.includes('不等于') || r.subtitle.includes('这不等于'));
  assert.ok(r.directions.every((d) => d.reasons.length > 0));
  assert.ok(r.nextSteps.some((s) => s.includes('不要自行购买') || s.includes('不要自行')));
});
test('严格素食 + 很少日晒 + 很少蔬果：B12 与维D是突出方向', () => {
  const r = evaluate({ diet: ['vegan', 'low_veg_fruit'], sun: 'rare', symptoms: ['numbness'] });
  assert.ok(r.directions.slice(0, 2).some((d) => d.id === 'b12')); assert.ok(r.directions.some((d) => d.id === 'd'));
  assert.ok(r.professionalReasons.some((p) => p.label === '严格素食'));
});
test('特殊人群得到专业评估提醒：婴幼儿、孕妇、老年、长期用药', () => {
  const baby = evaluate({ age: 0, sex: 'unspecified' });
  assert.equal(baby.level, 'evaluation'); assert.ok(baby.professionalReasons.some((p) => p.label.includes('1 岁以下')));
  const preg = evaluate({ age: 28, sex: 'female', stage: 'pregnant' });
  assert.equal(preg.level, 'evaluation'); assert.ok(preg.professionalReasons.some((p) => p.label === '目前怀孕')); assert.ok(preg.directions.some((d) => d.id === 'folate'));
  const old = evaluate({ age: 72, sex: 'male' });
  assert.equal(old.level, 'evaluation'); assert.ok(old.professionalReasons.some((p) => p.label.includes('65 岁')));
  const meds = evaluate({ age: 55, sex: 'male', meds: ['metformin', 'warfarin'], conditions: ['gi_malabsorption'] });
  assert.equal(meds.level, 'evaluation'); assert.ok(meds.professionalReasons.some((p) => p.label.includes('二甲双胍')));
  assert.ok(meds.professionalReasons.some((p) => p.label.includes('华法林'))); assert.ok(meds.professionalReasons.some((p) => p.label.includes('慢性胃肠病')));
  assert.ok(meds.directions.some((d) => d.id === 'b12')); assert.ok(meds.directions.some((d) => d.id === 'k'));
});
test('输入被规范化并截断过长备注；未知 ID 不引起异常', () => {
  const r = evaluate({ age: '31', sex: 'female', symptoms: ['not-exist', 'fatigue'], diet: ['nope'], meds: ['nope2'], sun: '???', notes: 'x'.repeat(999) });
  assert.equal(r.answers.age, 31); assert.equal(r.answers.notes.length, 500);
  assert.deepEqual(r.selectedSymptomLabels, ['总是累、没精神'], '未知症状 ID 会被忽略，不影响结果');
  assert.equal(r.answers.diet.length, 0); assert.equal(r.answers.meds.length, 0); assert.equal(r.answers.sun, '');
});
test('紧急分支缺失年龄不会误记为 0 岁', () => {
  const r = evaluate({ age: null, sex: '', symptoms: [], redFlags: ['chest'] });
  assert.equal(r.answers.age, null); assert.equal(r.answers.sex, 'unspecified'); assert.equal(r.level, 'emergency');
});

console.log('\n【后台规则可编辑性与安全隔离】');
test('后台停用某条科普规则只会减少方向权重，不会改变紧急信号', () => {
  const c2 = { ...content, riskRules: D.RISK_RULES.map((r) => r.id === 'r_vegan' ? { ...r, active: false } : r) };
  const withRule = E.evaluateAssessment({ age: 30, sex: 'female', stage: 'none', diet: ['vegan'], sun: 'adequate', symptoms: [], conditions: [], meds: [], redFlags: [], urgentFlags: [] }, content, D.META);
  const without = E.evaluateAssessment({ age: 30, sex: 'female', stage: 'none', diet: ['vegan'], sun: 'adequate', symptoms: [], conditions: [], meds: [], redFlags: [], urgentFlags: [] }, c2, D.META);
  assert.ok(withRule.directions.some((d) => d.id === 'b12')); assert.ok(!without.directions.some((d) => d.id === 'b12') || without.directions[0]?.id !== 'b12');
  const c3 = { ...content, riskRules: D.RISK_RULES.map((r) => ({ ...r, active: false })) };
  const em = E.evaluateAssessment({ age: 30, sex: 'female', redFlags: ['chest'] }, c3, D.META);
  assert.equal(em.level, 'emergency'); assert.equal(em.directions.length, 0);
});
test('后台新增一条自定义规则会按权重加入方向', () => {
  const c2 = { ...content, riskRules: [...D.RISK_RULES, { id: 'custom', factor: 'sun', value: 'unless', active: true, vitamins: { c: 4 }, reason: '测试用说明，不代表诊断。' }] };
  // 使用已有值，验证权重累加（不存在的值时规则不会触发）
  const c3 = { ...content, riskRules: [...D.RISK_RULES, { id: 'custom', factor: 'sun', value: 'rare', active: true, vitamins: { c: 4.5 }, reason: '自定义测试规则，仅用于科普方向。' }] };
  const r = E.evaluateAssessment({ age: 30, sex: 'female', stage: 'none', diet: [], sun: 'rare', symptoms: [], conditions: [], meds: [], redFlags: [], urgentFlags: [] }, c3, D.META);
  assert.equal(r.directions.find((d) => d.id === 'c').score, 4.5);
});
test('停用症状题目后，该症状权重不再生效', () => {
  const c2 = { ...content, symptoms: D.SYMPTOMS.map((q) => q.id === 'bleeding_gums' ? { ...q, active: false } : q) };
  const r = E.evaluateAssessment({ age: 30, sex: 'female', stage: 'none', symptoms: ['bleeding_gums'], diet: [], conditions: [], meds: [], redFlags: [], urgentFlags: [] }, c2, D.META);
  assert.equal(r.level, 'low'); assert.equal(r.directions.length, 0);
});

console.log('\n【饮食粗略估算】');
const egg = D.FOODS.find((f) => f.id === 'egg');
const milk = D.FOODS.find((f) => f.id === 'milk');
const orange = D.FOODS.find((f) => f.id === 'orange');
const rice = D.FOODS.find((f) => f.id === 'mixed_rice');
const makeEntry = (f) => ({ foodId: f.id, name: f.name, category: f.category, groupAmounts: clone(f.groupAmounts), vitamins: clone(f.vitamins) });
const logs = { '2026-12-14': [makeEntry(egg), makeEntry(egg), makeEntry(milk), makeEntry(orange)], '2026-12-15': [makeEntry(rice), makeEntry(milk)], '2026-12-17': [makeEntry(orange), makeEntry(egg)] };
test('空记录：不报低、不算百分比、有说明', () => {
  const s = E.evaluateDayDiet({}, '2026-12-14', 30, 'female');
  assert.equal(s.daysLogged, 0); assert.equal(s.lowNutrients.length, 0); assert.ok(s.coverage.every((c) => c.pct === null)); assert.ok(s.notes.length >= 1);
});
test('4 岁以下不做百分比估算，并给出提示', () => {
  const s = E.evaluateDiet(logs, ['2026-12-14'], 2, 'male', 'day');
  assert.equal(s.canEstimate, false); assert.ok(s.coverage.every((c) => c.pct === null && c.status === 'unknown')); assert.ok(s.notes.some((n) => n.includes('4 岁以下')));
});
test('一天估算：2 个鸡蛋+牛奶+橙子，维C/核黄素等覆盖计算正确', () => {
  const s = E.evaluateDayDiet(logs, '2026-12-14', 30, 'female');
  const c = s.coverage.find((x) => x.id === 'c'); const b2 = s.coverage.find((x) => x.id === 'b2');
  // 橙子约 106mg + 2个鸡蛋几乎 0 + 牛奶 0；女性 RNI 100 => 约 106%
  assert.equal(c.ref, 100); assert.equal(c.pct, Math.round(((orange.vitamins.c || 0) + (egg.vitamins.c || 0) * 2 + (milk.vitamins.c || 0)) / 100 * 100));
  assert.equal(b2.ref, 1.2); assert.equal(b2.value, E.round(b2.value, 2)); assert.ok(b2.pct > 50);
  assert.equal(s.daysLogged, 1); assert.equal(s.entryCount, 4); assert.equal(s.groupStatus.find((g) => g.key === 'fish').status, 'notJudged');
});
test('一周估算：只按有记录的天数计算日均，未记录日不当成零摄入', () => {
  const week = E.weekDates('2026-12-16'); // 周一 14 到周日 20
  assert.deepEqual(week, ['2026-12-14','2026-12-15','2026-12-16','2026-12-17','2026-12-18','2026-12-19','2026-12-20']);
  const s = E.evaluateWeekDiet(logs, '2026-12-16', 30, 'female');
  assert.equal(s.daysLogged, 3); assert.equal(s.entryCount, 8);
  const c = s.coverage.find((x) => x.id === 'c');
  const totalC = 2 * (orange.vitamins.c || 0) + (egg.vitamins.c || 0); assert.equal(c.value, E.round(totalC / 3, 2));
  assert.ok(s.groupStatus.some((g) => g.status === 'partial'), '记录少于 4 天时，类别不足只标为记录偏少');
  assert.ok(s.notes.some((n) => n.includes('至少记录 4 天')));
});
test('一周记录 ≥4 天时才对食物类别下“可能不足”的结论；鱼虾按整周总量', () => {
  const fish = D.FOODS.find((f) => f.id === 'salmon');
  const fullLogs = {
    '2026-12-14': [makeEntry(rice), makeEntry(egg), makeEntry(milk), makeEntry(orange), makeEntry(fish)],
    '2026-12-15': [makeEntry(rice), makeEntry(egg), makeEntry(milk), makeEntry(orange), makeEntry(fish)],
    '2026-12-16': [makeEntry(rice), makeEntry(egg), makeEntry(milk), makeEntry(orange), makeEntry(fish)],
    '2026-12-17': [makeEntry(rice), makeEntry(egg), makeEntry(milk), makeEntry(orange), makeEntry(fish)],
  };
  const s = E.evaluateWeekDiet(fullLogs, '2026-12-16', 30, 'female');
  assert.equal(s.daysLogged, 4);
  const fishG = s.groupStatus.find((g) => g.key === 'fish');
  assert.equal(fishG.amount, 400); assert.equal(fishG.status, 'ok');
  assert.equal(s.groups.fish, 100); assert.ok(s.groups.veg < 300);
  assert.equal(s.groupStatus.find((g) => g.key === 'veg').status, 'low');
  assert.ok(s.gaps.some((g) => g.key === 'veg'));
});
test('日期工具为本地时区、周一到周日，不因 UTC 偏移跨天', () => {
  assert.equal(E.todayISO(), E.toISO(new Date()));
  assert.equal(E.weekStartISO('2026-12-20'), '2026-12-14'); // 周日 → 周一
  assert.equal(E.weekStartISO('2026-12-14'), '2026-12-14');
  assert.equal(E.addDaysISO('2026-12-31', 1), '2027-01-01');
  assert.equal(E.addDaysISO('2026-03-01', -1), '2026-02-28');
  assert.equal(E.formatCN('2026-12-20', true), '12 月 20 日 · 周日');
});

console.log(`\n共 ${passed} 项单测通过${process.exitCode ? '（存在失败）' : ''}`);
