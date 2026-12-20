/* 维他星 · 纯逻辑引擎（风险评估、参考摄入量、饮食粗估）
 * 不读写 DOM / localStorage，便于单测。安全底线（紧急就医）在代码中固定，后台不可关闭。
 */
(function (root) {
  'use strict';

  const DATA = root.VITA_DATA || (typeof require === 'function' ? require('./data.js') : null);

  const VITAMIN_ORDER = ['a', 'b1', 'b2', 'b6', 'b12', 'c', 'd', 'e', 'k', 'folate', 'niacin'];
  const VITAMIN_UNIT_LABELS = {
    a: '维A', b1: '维B1', b2: '维B2', b6: '维B6', b12: '维B12', c: '维C', d: '维D', e: '维E', k: '维K', folate: '叶酸', niacin: '烟酸',
  };
  const SEX_LABELS = { male: '男', female: '女', unspecified: '不透露' };

  function pad(n) { return String(n).padStart(2, '0'); }
  function toISO(date) { return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`; }
  function parseISO(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0, 0);
  }
  function todayISO() { return toISO(new Date()); }
  function addDaysISO(iso, delta) {
    const d = parseISO(iso) || new Date();
    d.setDate(d.getDate() + delta);
    return toISO(d);
  }
  function weekStartISO(iso) {
    const d = parseISO(iso) || new Date();
    const weekday = d.getDay() === 0 ? 7 : d.getDay();
    d.setDate(d.getDate() - (weekday - 1));
    return toISO(d);
  }
  function weekDates(anchorISO) {
    const start = weekStartISO(anchorISO);
    return Array.from({ length: 7 }, (_, i) => addDaysISO(start, i));
  }
  function formatCN(iso, withWeekday) {
    const d = parseISO(iso);
    if (!d) return '';
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const base = `${d.getMonth() + 1} 月 ${d.getDate()} 日`;
    return withWeekday ? `${base} · ${weekdays[d.getDay()]}` : base;
  }
  function formatDateTime(ts) {
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return '';
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  function nowTimeLabel() {
    const d = new Date();
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }
  function uniq(arr) { return Array.from(new Set(arr)); }
  function round(n, digits = 1) {
    const p = Math.pow(10, digits);
    return Math.round((Number(n) || 0) * p) / p;
  }
  function clampAge(age) {
    if (age === null || age === undefined || age === '') return null;
    const n = Number(age);
    if (!Number.isFinite(n)) return null;
    return Math.max(0, Math.min(120, Math.round(n)));
  }

  // 返回 REF_GROUPS 的索引；成人/学龄儿童分组精确对应官方年龄分组。
  function groupIndexForAge(age) {
    const a = clampAge(age);
    if (a === null) return null;
    if (a < 1) return 0;       // 0–0.5 岁；未满 1 岁的精细分组不用于饮食粗估
    if (a < 4) return 2;       // 1–3 岁
    if (a <= 6) return 3;
    if (a <= 8) return 4;
    if (a <= 11) return 5;
    if (a <= 14) return 6;
    if (a <= 17) return 7;
    if (a <= 29) return 8;
    if (a <= 49) return 9;
    if (a <= 64) return 10;
    if (a <= 74) return 11;
    return 12;
  }

  function referenceFor(vitaminId, age, sex) {
    const ref = DATA.REF[vitaminId];
    const gi = groupIndexForAge(age);
    if (!ref || gi === null) return null;
    const s = sex === 'female' ? 'female' : sex === 'male' ? 'male' : 'unspecified';
    const male = ref.male[gi];
    const female = ref.female[gi];
    const value = s === 'male' ? male : s === 'female' ? female : Math.max(male, female);
    const type = gi < (ref.aiUntil || 0) ? 'AI' : 'RNI';
    const ul = ref.ul[gi];
    const group = DATA.REF_GROUPS[gi];
    return {
      value, male, female, ul, unit: ref.unit, ulUnit: ref.ulUnit, type,
      groupLabel: group ? group.label : '', groupIndex: gi,
      canEstimate: Number(age) >= 4,
    };
  }

  function optionLabel(factor, value) {
    if (factor === 'stage') {
      const s = DATA.STAGE_OPTIONS.find((x) => x.id === value);
      return s ? s.label : value;
    }
    if (factor === 'sun') {
      const g = DATA.FACTOR_GROUPS.find((x) => x.key === 'sun');
      const o = g && g.options.find((x) => x.id === value);
      return o ? o.label : value;
    }
    const g = DATA.FACTOR_GROUPS.find((x) => x.key === factor);
    const o = g && g.options.find((x) => x.id === value);
    return o ? o.label : value;
  }

  function normalizeAnswers(input) {
    const a = input && typeof input === 'object' ? input : {};
    const arr = (v) => Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
    return {
      age: clampAge(a.age),
      sex: ['male', 'female', 'unspecified'].includes(a.sex) ? a.sex : 'unspecified',
      stage: DATA.STAGE_OPTIONS.some((s) => s.id === a.stage) ? a.stage : 'none',
      symptoms: uniq(arr(a.symptoms)),
      diet: uniq(arr(a.diet)),
      sun: typeof a.sun === 'string' ? a.sun : '',
      conditions: uniq(arr(a.conditions)),
      meds: uniq(arr(a.meds)),
      redFlags: uniq(arr(a.redFlags)),
      urgentFlags: uniq(arr(a.urgentFlags)),
      otherConditions: String(a.otherConditions || '').slice(0, 300),
      otherMeds: String(a.otherMeds || '').slice(0, 300),
      notes: String(a.notes || '').slice(0, 500),
    };
  }

  function departmentPlan(answers, level, directions) {
    if (level === 'emergency') return { primary: '急诊科', list: ['急诊科（立即）'] };
    const depts = [];
    if (answers.age !== null && answers.age < 18) depts.push('儿科');
    if (answers.age !== null && answers.age >= 18) depts.push('全科医学科 / 普通内科');
    if (['preparing', 'pregnant', 'breastfeeding'].includes(answers.stage)) depts.push('妇产科 / 产科营养门诊');
    if (answers.conditions.includes('gi_malabsorption') || answers.conditions.includes('gi_surgery')) depts.push('消化内科 / 临床营养科');
    if (answers.conditions.includes('kidney_disease')) depts.push('肾内科');
    if (answers.conditions.includes('liver_disease')) depts.push('肝病科 / 消化内科');
    if (!depts.includes('临床营养科')) depts.push('临床营养科（饮食评估）');
    return { primary: depts[0], list: uniq(depts) };
  }

  function uniqueReasons(reasons) {
    const seen = new Set();
    const out = [];
    for (const r of reasons) {
      const key = `${r.kind}|${r.label}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(r);
    }
    return out;
  }

  function evaluateAssessment(input, content, meta) {
    const answers = normalizeAnswers(input);
    const c = content || {};
    const symptoms = Array.isArray(c.symptoms) ? c.symptoms : DATA.SYMPTOMS;
    const rules = Array.isArray(c.riskRules) ? c.riskRules : DATA.RISK_RULES;
    const vitamins = Array.isArray(c.vitamins) ? c.vitamins : DATA.VITAMINS;
    const vitMap = new Map(vitamins.map((v) => [v.id, v]));
    // 只接受当前内容库中真实存在的选项，避免被篡改/过期的 ID 影响结果或摘要。
    const optionIds = (key) => new Set(((DATA.FACTOR_GROUPS.find((g) => g.key === key) || {}).options || []).map((o) => o.id));
    answers.diet = answers.diet.filter((id) => optionIds('diet').has(id));
    answers.conditions = answers.conditions.filter((id) => optionIds('conditions').has(id));
    answers.meds = answers.meds.filter((id) => optionIds('meds').has(id));
    if (!optionIds('sun').has(answers.sun)) answers.sun = '';
    const activeSymptomIds = new Set(symptoms.filter((s) => s && s.active !== false).map((s) => s.id));
    answers.symptoms = answers.symptoms.filter((id) => activeSymptomIds.has(id));
    const redIds = new Set(DATA.RED_FLAGS.map((f) => f.id));
    const urgentIds = new Set(DATA.URGENT_FLAGS.map((f) => f.id));
    answers.redFlags = answers.redFlags.filter((id) => redIds.has(id));
    answers.urgentFlags = answers.urgentFlags.filter((id) => urgentIds.has(id));
    const scores = {};
    const reasonsByVit = {};
    VITAMIN_ORDER.forEach((id) => { scores[id] = 0; reasonsByVit[id] = []; });

    // 1) 症状权重（只用于科普方向排序）
    const selectedSymptoms = [];
    for (const id of answers.symptoms) {
      const sym = symptoms.find((s) => s.id === id && s.active !== false);
      if (!sym) continue;
      selectedSymptoms.push(sym);
      for (const [vid, w] of Object.entries(sym.vitamins || {})) {
        if (!(vid in scores)) continue;
        scores[vid] += Number(w) || 0;
        reasonsByVit[vid].push({
          kind: 'symptom', label: sym.label,
          detail: `与这个信号相关的营养方向之一。${sym.otherCauses ? '但也可能是：' + sym.otherCauses : ''}`,
        });
      }
    }

    // 2) 背景因素规则（后台可调；只影响科普方向与排序）
    const chosen = {
      diet: answers.diet, sun: answers.sun ? [answers.sun] : [], conditions: answers.conditions,
      meds: answers.meds, stage: answers.stage !== 'none' ? [answers.stage] : [],
    };
    const matchedRules = [];
    for (const rule of rules) {
      if (!rule || rule.active === false) continue;
      const picked = chosen[rule.factor] || [];
      if (!picked.includes(rule.value)) continue;
      matchedRules.push(rule);
      for (const [vid, w] of Object.entries(rule.vitamins || {})) {
        if (!(vid in scores)) continue;
        scores[vid] += Number(w) || 0;
        reasonsByVit[vid].push({ kind: 'factor', label: optionLabel(rule.factor, rule.value), detail: rule.reason || '生活方式或健康背景线索。' });
      }
    }

    const redFlagLabels = answers.redFlags.map((id) => {
      const r = DATA.RED_FLAGS.find((x) => x.id === id);
      return r ? r.label : null;
    }).filter(Boolean);
    const urgentFlagLabels = answers.urgentFlags.map((id) => {
      const r = DATA.URGENT_FLAGS.find((x) => x.id === id);
      return r ? r.label : null;
    }).filter(Boolean);
    const emergency = redFlagLabels.length > 0;
    const urgent = !emergency && urgentFlagLabels.length > 0;

    const professionalReasons = [];
    const addProfessional = (label, detail) => {
      if (!professionalReasons.some((x) => x.label === label)) professionalReasons.push({ label, detail });
    };
    if (answers.age !== null && answers.age < 1) {
      addProfessional('1 岁以下婴儿', '婴儿的营养、喂养和补充剂使用必须由儿科医生或营养师按实际月龄、体重和喂养方式评估，不要照搬成人建议。');
    } else if (answers.age !== null && answers.age < 18) {
      addProfessional('儿童 / 青少年', '营养参考值随年龄变化，如担心生长、挑食或症状，建议由儿科医生或营养师评估。');
    }
    if (answers.age !== null && answers.age >= 65) {
      addProfessional('65 岁及以上', '老年人的食欲、咀嚼、吸收和用药情况会影响营养状况，建议由医生或营养师综合评估。');
    }
    if (answers.stage === 'preparing') addProfessional('正在备孕', '请提前与医生讨论叶酸等营养准备，具体补充方案由医生决定。');
    if (answers.stage === 'pregnant') addProfessional('目前怀孕', '孕期所有补充剂（包括复合维生素）都应让产科医生或营养师核对，尤其不要自行补充高剂量维A。');
    if (answers.stage === 'breastfeeding') addProfessional('正在哺乳', '哺乳期营养需要增加，请在医生或营养师指导下安排膳食和必要的补充。');
    if (answers.diet.includes('vegan')) addProfessional('严格素食', '严格素食者需要特别关注维B12的可靠来源，建议与医生或营养师一起规划。');
    const conditionLabels = [];
    for (const id of answers.conditions) {
      const lab = optionLabel('conditions', id);
      conditionLabels.push(lab);
      const matched = matchedRules.find((r) => r.factor === 'conditions' && r.value === id);
      addProfessional('基础疾病：' + lab, matched ? matched.reason : '慢性疾病可能影响食欲、吸收或营养需要，就诊时请主动告知医生。');
    }
    const medLabels = [];
    for (const id of answers.meds) {
      const lab = optionLabel('meds', id);
      medLabels.push(lab);
      const matched = matchedRules.find((r) => r.factor === 'meds' && r.value === id);
      addProfessional('长期用药：' + lab, matched ? matched.reason : '请带上所有处方药、非处方药和保健品的包装，让医生或药师核对；不要自行停药。');
    }
    if (answers.otherConditions.trim()) addProfessional('其他基础疾病', '你填写了其他疾病情况，就诊时请主动告诉医生，由医生判断是否与营养相关。');
    if (answers.otherMeds.trim()) addProfessional('其他长期用药 / 保健品', '你填写了其他药物或保健品，请带上包装让医生或药师核对总剂量和相互作用。');
    if (answers.diet.includes('picky_limited') && answers.age !== null && answers.age < 18) {
      addProfessional('儿童食物种类非常有限', '如同时有体重/身高增长落后或喂养困难，应尽快看儿科或儿童营养门诊。');
    }

    const directions = emergency ? [] : VITAMIN_ORDER.map((id) => {
      const v = vitMap.get(id);
      if (!v) return null;
      return {
        id, code: v.code, name: v.name, emoji: v.emoji, color: v.color, soft: v.soft,
        score: round(scores[id], 2), reasons: uniqueReasons(reasonsByVit[id]),
      };
    }).filter((d) => d && d.score >= 0.8).sort((a, b) => b.score - a.score).slice(0, 4);

    let level;
    if (emergency) level = 'emergency';
    else if (urgent) level = 'urgent';
    else if (directions.length || professionalReasons.length) level = 'evaluation';
    else level = 'low';

    const copy = {
      emergency: {
        badge: '立即急诊', title: '请立即就医', icon: '🚨',
        subtitle: '你勾选了需要紧急处理的情况。不要等待自测结果，也不要先吃维生素。请立即拨打 120 或前往最近急诊，必要时让身边人陪同。',
      },
      urgent: {
        badge: '尽快就医', title: '建议尽快就医', icon: '🏥',
        subtitle: '目前没有勾选紧急信号，但有些情况不适合再拖。建议今天或 24 小时内预约相应门诊；如果症状加重或出现紧急信号，请立即拨打 120 或去急诊。',
      },
      evaluation: {
        badge: '建议评估', title: '建议评估', icon: '🔎',
        subtitle: '你的回答里有值得关注的营养线索。建议带着下面的方向和问题，找全科、儿科、营养科或相应专科评估。这不等于你“缺维生素”。',
      },
      low: {
        badge: '暂未发现明显信号', title: '暂未发现明显的高风险信号', icon: '🌱',
        subtitle: '这并不能排除维生素缺乏或其他疾病。继续保持多样化饮食和适量户外活动；如果症状持续、加重，或你仍然担心，请咨询医生。',
      },
    }[level];

    const nextSteps = {
      emergency: ['立即拨打 120 或前往最近急诊，不要自己开车', '请身边的人陪同，告诉医生症状开始的时间', '带上正在服用的药物、保健品包装或清单'],
      urgent: ['今天或 24 小时内预约相应门诊；若加重立即急诊', '记录症状开始时间、变化和已经尝试过的处理', '带上用药清单、既往检查报告和饮食记录'],
      evaluation: ['预约全科、儿科、营养科或相应专科，带上本摘要', '记录 3 天饮食、症状和日晒情况，复诊时给医生看', '不要自行购买或加量服用补剂；带上正在用的所有产品包装'],
      low: ['继续保持食物多样、规律进餐和适量户外活动', '如果症状持续、反复或发生变化，再咨询医生', '可以把本次结果保存下来，之后对比症状变化'],
    }[level];

    const otherCauses = uniq(selectedSymptoms.map((s) => s.otherCauses).filter(Boolean)).slice(0, 5);
    const depts = departmentPlan(answers, level, directions);
    const generatedAt = Date.now();

    return {
      id: 'a' + generatedAt + Math.floor(Math.random() * 1000),
      version: (meta && meta.version) || DATA.META.version,
      generatedAt,
      level, badge: copy.badge, title: copy.title, subtitle: copy.subtitle, icon: copy.icon,
      answers,
      selectedSymptomLabels: selectedSymptoms.map((s) => s.label),
      redFlagLabels: emergency ? redFlagLabels : [],
      urgentFlagLabels: urgent ? urgentFlagLabels : [],
      directions,
      professionalReasons,
      otherCauses,
      departments: depts,
      nextSteps,
      matchedRuleCount: matchedRules.length,
      disclaimer: '本结果由你填写的信息按规则匹配生成，只用于健康科普和就诊沟通准备，不是诊断，不提供补剂名称、剂量或品牌，也不能代替医生面诊和必要的检查。',
    };
  }

  // ============ 饮食粗略估算 ============

  function emptyNutrients() {
    const o = {};
    VITAMIN_ORDER.forEach((id) => { o[id] = 0; });
    return o;
  }

  function sumEntries(entries) {
    const totals = emptyNutrients();
    const groupTotals = { veg: 0, fruit: 0, dairy: 0, wholeGrain: 0, egg: 0, fish: 0, soyNut: 0 };
    const portionCount = { grain: 0, veg: 0, fruit: 0, dairyEgg: 0, meatFish: 0, legumeNut: 0 };
    for (const e of entries || []) {
      const n = e.vitamins || {};
      for (const id of VITAMIN_ORDER) totals[id] += Number(n[id]) || 0;
      const g = e.groupAmounts || {};
      for (const k of Object.keys(groupTotals)) groupTotals[k] += Number(g[k]) || 0;
      if (e.category && e.category in portionCount) portionCount[e.category] += 1;
    }
    return { totals, groupTotals, portionCount, entryCount: (entries || []).length };
  }

  function dietSummary({ logs, dates, age, sex, mode = 'day' }) {
    const ageNum = clampAge(age) === null ? 30 : clampAge(age);
    const datesArr = uniq(dates || []);
    const loggedDates = datesArr.filter((d) => Array.isArray(logs && logs[d]) && logs[d].length > 0);
    const daysLogged = loggedDates.length;
    const allEntries = [];
    for (const d of loggedDates) allEntries.push(...logs[d]);
    const totals = sumEntries(allEntries);
    const divisor = Math.max(daysLogged, 1);
    const avg = emptyNutrients();
    for (const id of VITAMIN_ORDER) avg[id] = totals.totals[id] / divisor;
    const avgGroups = {};
    for (const [k, v] of Object.entries(totals.groupTotals)) avgGroups[k] = round(v / divisor, 1);
    const refs = {};
    const coverage = [];
    for (const id of VITAMIN_ORDER) {
      const ref = referenceFor(id, ageNum, sex);
      refs[id] = ref;
      let pct = null;
      let status = 'unknown';
      if (ref && ref.canEstimate && daysLogged > 0) {
        pct = ref.value > 0 ? round(avg[id] / ref.value * 100, 0) : 0;
        status = pct < 80 ? 'low' : pct < 100 ? 'near' : 'ok';
      }
      coverage.push({ id, label: VITAMIN_UNIT_LABELS[id], value: round(avg[id], 2), ref: ref ? ref.value : null, refType: ref ? ref.type : '', unit: ref ? ref.unit : '', pct, status });
    }
    coverage.sort((a, b) => (a.pct === null ? 999 : a.pct) - (b.pct === null ? 999 : b.pct));
    const lowNutrients = coverage.filter((c) => c.status === 'low');

    const groupStatus = [];
    for (const target of DATA.DIET_TARGETS) {
      const unitAmount = totals.groupTotals[target.sourceKey] || 0;
      const avgAmount = avgGroups[target.sourceKey] || 0;
      let amount, status, statusText;
      if (mode === 'week' && target.weekly) {
        amount = unitAmount;
        if (daysLogged === 0) { status = 'noData'; statusText = '还没有记录'; }
        else if (unitAmount >= target.min) { status = unitAmount > target.max ? 'over' : 'ok'; statusText = `已记录 ${round(unitAmount, 0)} g`; }
        else if (daysLogged < 4) { status = 'partial'; statusText = `记录天数较少，先不下结论（已记录 ${round(unitAmount, 0)} g）`; }
        else { status = 'low'; statusText = `可能偏少（已记录 ${round(unitAmount, 0)} g）`; }
      } else if (target.weekly && mode !== 'week') {
        amount = unitAmount;
        status = 'notJudged';
        statusText = '按周看更合适；单日不判定';
      } else {
        amount = avgAmount;
        if (daysLogged === 0) { status = 'noData'; statusText = '还没有记录'; }
        else if (mode === 'week' && daysLogged < 4) {
          if (amount < target.min) { status = 'partial'; statusText = `记录天数较少，先不下结论（已记日均 ${round(amount, 0)}）`; }
          else { status = amount > target.max ? 'over' : 'ok'; statusText = `已记日均 ${round(amount, 0)}`; }
        } else if (amount < target.min) { status = 'low'; statusText = `可能没吃够（日均 ${round(amount, 0)}）`; }
        else if (target.max && amount > target.max) { status = 'over'; statusText = `超过参考上限（日均 ${round(amount, 0)}）`; }
        else { status = 'ok'; statusText = `已记日均 ${round(amount, 0)}`; }
      }
      groupStatus.push({
        key: target.key, label: target.label, emoji: target.emoji, min: target.min, max: target.max, unit: target.unit, tip: target.tip,
        amount: round(amount, 1), avgAmount, status, statusText, weekly: !!target.weekly,
      });
    }
    const gaps = groupStatus.filter((g) => g.status === 'low');
    const partialGroups = groupStatus.filter((g) => g.status === 'partial');
    const canEstimate = ageNum >= 4;
    const notes = [];
    if (!canEstimate) notes.push('4 岁以下婴幼儿的膳食和奶量需要个体化评估，本工具不做百分比粗估；请咨询儿科医生或营养师。');
    if (daysLogged === 0) notes.push('还没有食物记录。先加进今天吃过的食物，就能看到估算。');
    if (mode === 'week' && daysLogged > 0 && daysLogged < 4) notes.push(`目前只记录了 ${daysLogged} 天。建议至少记录 4 天（最好包含周末），再对“一周吃得够不够”下判断。`);
    if (mode === 'day' && daysLogged > 0) notes.push('只记录了一部分餐次时，估算会偏低；没记录的餐次不等于没吃。');
    if (mode === 'week' && daysLogged >= 4) notes.push(`已按 ${daysLogged} 个有记录的日子计算日均，没记录的日子没有当作“零摄入”。`);

    return {
      mode, dates: datesArr, loggedDates, daysLogged, entryCount: totals.entryCount,
      totals: totals.totals, avg, groups: avgGroups, coverage, lowNutrients, groupStatus, gaps, partialGroups, notes,
      canEstimate, age: ageNum, sex: sex || 'unspecified',
      generatedAt: Date.now(),
      disclaimer: '这只是根据你记录的食物份数做的粗略估算，不是膳食调查或实验室检测；食物品种、产地、烹调方式和份量估计都会影响结果，不能用来诊断缺乏或决定补剂剂量。',
    };
  }

  function evaluateDiet(logs, dates, age, sex, mode) {
    return dietSummary({ logs, dates, age, sex, mode });
  }

  function evaluateDayDiet(logs, date, age, sex) {
    return dietSummary({ logs, dates: [date], age, sex, mode: 'day' });
  }

  function evaluateWeekDiet(logs, anchorISO, age, sex) {
    return dietSummary({ logs, dates: weekDates(anchorISO), age, sex, mode: 'week' });
  }

  const api = {
    VITAMIN_ORDER, VITAMIN_UNIT_LABELS, SEX_LABELS,
    toISO, parseISO, todayISO, addDaysISO, weekStartISO, weekDates, formatCN, formatDateTime, nowTimeLabel,
    round, groupIndexForAge, referenceFor, optionLabel, normalizeAnswers, evaluateAssessment,
    sumEntries, dietSummary, evaluateDiet, evaluateDayDiet, evaluateWeekDiet, clone, uniq,
  };

  root.VitaEngine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
