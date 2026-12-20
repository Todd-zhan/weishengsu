/* 维他星 · 检查与就医、我的记录（评估 / 饮食 / 日晒与症状 / 提醒 / 收藏 / 隐私） */
(function (root) {
  'use strict';
  const VS = root.VS, D = VS.D, E = VS.E, store = VS.store, U = VS.U;
  const { esc, attr, icon: ic, vitAvatar } = U;
  const S = VS.S, ui = VS.ui, P = VS.pages, A = VS.actions, F = VS.forms;
  const { safeColor } = VS;
  const today = E.todayISO();
  const ENERGY_LABELS = { 1: '非常疲惫', 2: '有点累', 3: '一般', 4: '还不错', 5: '很有精神' };
  const HISTORY_TABS = [
    { id: 'assessments', label: '评估历史', icon: 'clipboard' }, { id: 'diet', label: '饮食记录', icon: 'apple' },
    { id: 'diary', label: '日晒与症状', icon: 'sun' }, { id: 'reminders', label: '复查提醒', icon: 'clock' },
    { id: 'favorites', label: '我的收藏', icon: 'bookmark' }, { id: 'privacy', label: '隐私与数据', icon: 'lock' },
  ];
  function latestResult() {
    if (ui.lastResult) { const stored = store.getAssessment(ui.lastResult.id); if (stored) return stored; }
    return store.getAssessment();
  }
  function dietDays() { return Object.keys(S().dietLogs).filter((d) => Array.isArray(S().dietLogs[d]) && S().dietLogs[d].length).sort().reverse(); }

  // ================= 检查与就医 =================
  P.checks = () => {
    const r = latestResult();
    const questions = VS.buildQuestions(r);
    const flagsHtml = D.RED_FLAGS.map((f) => `<li><span class="red-dot"></span><div><strong>${esc(f.label)}</strong><small>${esc(f.hint)}</small></div></li>`).join('');
    const deptCards = D.HOSPITAL_GUIDE.map((d) => `<article class="dept-card"><span class="dept-card__emoji">${esc(d.icon)}</span><div class="dept-card__body"><small>什么时候去</small><h3>${esc(d.department)}</h3><p class="dept-card__situation">${esc(d.situation)}</p><p class="dept-card__note">${esc(d.note)}</p></div></article>`).join('');
    const testCards = D.CHECKS.map((t) => `<article class="test-card"><div class="test-card__head"><span class="test-card__emoji">${esc(t.emoji)}</span><div><h3>${esc(t.name)}</h3><span class="pill pill--plain">${esc(t.sample)}</span></div></div><div class="test-card__row"><small>看什么</small><p>${esc(t.what)}</p></div><div class="test-card__note">${ic('info', 15)}<p>${esc(t.note)}</p></div></article>`).join('');
    const questionItems = questions.map((q, i) => { const key = 'q' + i; const on = !!ui.checkedQuestions[key]; return `<label class="question-item ${on ? 'is-checked' : ''}"><input type="checkbox" data-question-check="${key}" ${on ? 'checked' : ''}><span class="question-item__box">${on ? ic('check', 15) : ''}</span><span class="question-item__num">${String(i + 1).padStart(2, '0')}</span><span>${esc(q)}</span></label>`; }).join('');
    const summaryPreview = r ? `<div class="visit-summary__top"><div><span class="eyebrow eyebrow--orange">就诊沟通摘要 · 预览</span><h3>${esc(r.title)} <span class="result-badge result-badge--${esc(r.level)}">${esc(r.badge)}</span></h3><p>${esc(E.formatDateTime(r.generatedAt))} · 非诊断，仅用于和医生沟通</p></div>${VS.link('/result?id=' + encodeURIComponent(r.id), `查看完整结果 ${ic('arrowRight', 15)}`, 'btn btn--ghost btn--small')}</div>
      <div class="visit-summary__grid">
        <div><small>基本情况</small><p>${esc((r.answers.age === null || r.answers.age === undefined ? '年龄未填' : r.answers.age + ' 岁') + ' · ' + (r.answers.sex === 'female' ? '女' : r.answers.sex === 'male' ? '男' : '性别不透露') + ' · ' + (D.STAGE_OPTIONS.find((s) => s.id === r.answers.stage) || {}).label)}</p></div>
        <div><small>最近的身体信号</small><p>${esc((r.selectedSymptomLabels || []).join('、') || '未勾选特定信号')}</p></div>
        <div><small>值得讨论的方向</small><p>${esc((r.directions || []).map((d) => d.name).join('、') || '暂无具体维生素方向')}</p></div>
        <div><small>建议科室</small><p>${esc((r.departments && r.departments.list || []).join('、') || '全科医学科')}</p></div>
        <div class="visit-summary__wide"><small>需要医生/营养师关注的情况</small><p>${esc((r.professionalReasons || []).map((p) => p.label).join('；') || '无额外标记')}</p></div>
        ${r.answers.otherMeds ? `<div class="visit-summary__wide"><small>其他药物 / 保健品（自述）</small><p>${esc(r.answers.otherMeds)}</p></div>` : ''}
      </div>
      <div class="visit-summary__actions"><button type="button" class="btn btn--primary" data-action="print-summary">${ic('printer', 17)} 打印摘要</button><button type="button" class="btn btn--soft" data-action="export-summary" data-id="${attr(r.id)}">${ic('download', 17)} 导出摘要 .txt</button><span class="visit-summary__hint">${ic('info', 14)} 完整摘要还包含所有回答依据和下一步建议，导出文件会给医生更完整的信息。</span></div>` : `<div class="empty-state empty-state--small"><div class="empty-state__art">📋</div><h3>还没有可生成的评估摘要</h3><p>先完成一次风险自测，这里就会自动整理出一页“带给医生看”的摘要，可打印或导出。</p>${VS.link('/assessment', `去完成风险自测 ${ic('arrowRight', 16)}`, 'btn btn--primary')}</div>`;
    const html = `<div class="page checks-page">
      <section class="page-hero page-hero--checks"><div class="container page-hero__inner"><div class="page-hero__copy"><span class="kicker"><span class="kicker__dot"></span>检查与就医 · 把问题问清楚，比乱猜更安心</span><h1>什么时候该看医生？<br><strong>挂哪个科？查什么？</strong></h1><p>不是所有不舒服都需要抽血，也不是所有检查都要做全套。这一页帮你分清楚“现在立刻去急诊”“尽快预约门诊”和“可以常规评估”，再准备一份医生看得懂的摘要。</p><div class="page-hero__mini"><span>${ic('check', 15)} 急诊 / 尽快就医 / 常规评估</span><span>${ic('check', 15)} 常见检查小字典</span><span>${ic('check', 15)} 可打印的就诊摘要</span></div></div><div class="checks-art" aria-hidden="true"><div class="checks-art__card"><span class="checks-art__cross">＋</span><strong>就医小锦囊</strong><small>带症状 · 带用药 · 带问题</small></div><span class="checks-art__emoji checks-art__emoji--1">🩺</span><span class="checks-art__emoji checks-art__emoji--2">💊</span><span class="checks-art__emoji checks-art__emoji--3">📋</span></div></div></section>
      <div class="container checks-jump"><button type="button" class="anchor-pill" data-scroll="checks-emergency">${ic('alertTriangle', 15)}紧急信号</button><button type="button" class="anchor-pill" data-scroll="checks-triage">${ic('filter', 15)}该多快去？</button><button type="button" class="anchor-pill" data-scroll="checks-depts">${ic('stethoscope', 15)}挂哪个科</button><button type="button" class="anchor-pill" data-scroll="checks-tests">${ic('list', 15)}常见检查</button><button type="button" class="anchor-pill" data-scroll="checks-visit">${ic('heart', 15)}就诊准备</button><button type="button" class="anchor-pill" data-scroll="visit-summary">${ic('printer', 15)}打印摘要</button></div>
      <section class="section section--tight"><div class="container">
        <article class="emergency-panel" id="checks-emergency">
          <div class="emergency-panel__copy"><span class="emergency-panel__badge">${ic('alertTriangle', 17)} 立即急诊 · 不要等</span><h2>这些情况，请立即拨打 120<br>或前往最近急诊</h2><p>如果自己或身边的人出现以下任何一种情况，不要先做自测、不要先吃维生素、不要等明天。</p><div class="emergency-panel__cta"><a class="btn btn--danger btn--lg" href="tel:120">${ic('phone', 19)} 拨打 120</a><span>不要独自驾车；请身边的人陪同。</span></div></div>
          <ul class="red-flag-list red-flag-list--panel">${flagsHtml}</ul>
        </article>
      </div></section>
      <section class="section" id="checks-triage"><div class="container">
        <div class="section-head"><div><span class="eyebrow eyebrow--orange">先分清紧急程度</span><h2>我需要多快去看医生？</h2></div><p>拿不准时，宁可先咨询医生或去急诊分诊台，也不要在网上反复“自我确诊”。</p></div>
        <div class="triage-grid">
          <article class="triage-card triage-card--red"><span class="triage-card__icon">${ic('alertTriangle', 25)}</span><span class="triage-card__when">现在 · 立即</span><h3>立即急诊</h3><p>胸痛、呼吸困难；晕厥、意识模糊或叫不醒；严重或止不住的出血、呕血、大量黑便；突然视力下降；一侧肢体无力或口角歪斜、言语不清；抽搐。</p><div class="triage-card__action"><a href="tel:120" class="btn btn--danger btn--small">${ic('phone', 15)} 拨打 120</a></div></article>
          <article class="triage-card triage-card--amber"><span class="triage-card__icon">${ic('clock', 25)}</span><span class="triage-card__when">今天或 24 小时内</span><h3>建议尽快就医 <small>（非急诊）</small></h3><ul>${D.URGENT_FLAGS.map((f) => `<li>${esc(f.label)}</li>`).join('')}</ul><p class="triage-card__note">如有上述情况且同时出现紧急信号，请直接急诊。</p></article>
          <article class="triage-card triage-card--green"><span class="triage-card__icon">${ic('calendar', 25)}</span><span class="triage-card__when">近期预约门诊</span><h3>建议评估 / 常规门诊</h3><p>反复出现口腔溃疡、乏力、手脚麻木等小信号；饮食结构长期不合理；或属于孕哺期、婴幼儿、老年人、严格素食、慢性胃肠病、长期用药等需要专业评估的人群。</p><p class="triage-card__note">不着急并不等于不用管，把问题带给全科、儿科或营养科，通常比自行买补剂更稳妥。</p></article>
        </div>
      </div></section>
      <section class="section section--depts" id="checks-depts"><div class="container">
        <div class="section-head"><div><span class="eyebrow eyebrow--blue">下一站去哪里</span><h2>可以挂什么科？</h2></div><p>不确定时，全科医学科/普通内科是不错的起点；孩子优先儿科。医生会根据情况转诊。</p></div>
        <div class="dept-grid">${deptCards}</div>
      </div></section>
      <section class="section" id="checks-tests"><div class="container">
        <div class="section-head"><div><span class="eyebrow eyebrow--purple">检查不是“套餐”</span><h2>常见检查小字典</h2></div><p>是否需要检查、查哪些、何时复查，由医生根据你的症状、饮食、疾病和用药决定；不要自行要求“全套维生素筛查”。</p></div>
        <div class="cards-note">${ic('alertTriangle', 17)} <span><strong>检查前请注意：</strong>不要为了“测准”而自行停用医生开的药；如果正在吃维生素或保健品，带上包装告诉医生，而不是偷偷停掉或加量。</span></div>
        <div class="test-grid">${testCards}</div>
      </div></section>
      <section class="section section--visit" id="checks-visit"><div class="container">
        <div class="section-head"><div><span class="eyebrow eyebrow--green">看医生前，准备这几样</span><h2>让 10 分钟门诊更高效</h2></div><p>医生不怕你问题多，就怕你“说不清”。提前写下关键信息，能帮助医生更快抓住重点。</p></div>
        <div class="prepare-grid">
          <div class="prepare-card"><span>1</span><h3>症状时间线</h3><p>什么时候开始？越来越重还是时好时坏？有没有伴随的发热、体重变化、食欲或睡眠改变？</p></div>
          <div class="prepare-card"><span>2</span><h3>饮食与日晒</h3><p>最近 3 天吃了什么？蔬菜水果、奶、全谷、鱼蛋豆大概多少？户外日晒多不多？</p></div>
          <div class="prepare-card"><span>3</span><h3>药物与保健品清单</h3><p>把所有处方药、非处方药、中成药、复合维生素和“保健品”的包装或照片带上，不要只报一个模糊名字。</p></div>
          <div class="prepare-card"><span>4</span><h3>既往报告与问题</h3><p>带上最近的化验单、出院小结、生长曲线（孩子），以及你最想问的 3–5 个问题。</p></div>
        </div>
        <div class="visit-two-col">
          <div class="content-card"><div class="content-card__head"><span class="content-card__icon content-card__icon--orange">${ic('message', 23)}</span><div><span class="eyebrow eyebrow--orange">带着问题进诊室</span><h2>就诊问题清单</h2></div></div>${r ? `<p class="section-lead">这些问题根据你的最近一次评估自动补充，勾选 3–5 个最想问的，不必一次全问完。</p>` : `<div class="callout callout--warm">${ic('info', 18)}<p>你还没有完成评估，下面是通用问题清单。完成自测后，这里会结合你的关注方向生成更贴合的问题。</p></div>`}<div class="question-list">${questionItems}</div><div class="question-actions"><button type="button" class="btn btn--soft btn--small" data-action="download-questions">${ic('download', 16)} 下载问题清单 .txt</button><span>勾选状态只保存在本机。</span></div></div>
          <div class="content-card visit-summary" id="visit-summary"><div class="visit-summary__head"><span class="eyebrow eyebrow--green">带一页纸去看医生</span><h2>我的就诊摘要</h2></div>${summaryPreview}</div>
        </div>
      </div></section>
      <div class="container"><div class="callout callout--warm callout--inline">${ic('shield', 19)}<p><strong>再次提醒：</strong>本页的检查与挂号信息仅供科普，不构成诊疗建议或“体检套餐推荐”。如果症状让你害怕或越来越重，请直接就医，不要只靠网页判断。</p></div></div>
    </div>`;
    return { title: '检查与就医', html };
  };
  A['print-summary'] = () => {
    const original = document.getElementById('visit-summary');
    if (!original) { VS.toast('还没有可以打印的就诊摘要。', 'warn'); return; }
    if (window.VitaNative && window.VitaNative.isNative && window.VitaNative.isNative()) {
      const nativeClone = original.cloneNode(true);
      const nativeActions = nativeClone.querySelector('.visit-summary__actions');
      if (nativeActions) nativeActions.remove();
      window.VitaNative.printSummary(nativeClone.innerHTML);
      return;
    }
    const old = document.getElementById('print-summary-root');
    if (old) old.remove();
    const root = document.createElement('div');
    root.id = 'print-summary-root';
    const clone = original.cloneNode(true);
    const actions = clone.querySelector('.visit-summary__actions');
    if (actions) actions.remove();
    root.appendChild(clone);
    document.body.appendChild(root);
    document.body.classList.add('printing-summary');
    const cleanup = () => {
      document.body.classList.remove('printing-summary');
      const r = document.getElementById('print-summary-root');
      if (r) r.remove();
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(() => { try { window.print(); } finally { setTimeout(cleanup, 900); } }, 60);
  };
  A['download-questions'] = () => {
    const r = latestResult();
    const qs = VS.buildQuestions(r);
    const lines = ['维他星 · 就诊问题清单', '========================================', r ? `依据评估：${r.title}（${E.formatDateTime(r.generatedAt)}）` : '依据：通用问题清单（尚未完成风险自测）', '', '去看医生前，挑出最想问的 3–5 个问题：', ''];
    qs.forEach((q, i) => lines.push(`${ui.checkedQuestions['q' + i] ? '[x]' : '[ ]'} ${i + 1}. ${q}`));
    lines.push('', '带上：症状时间线、3 天饮食记录、全部药物/保健品包装或清单、既往检查报告。');
    lines.push('提醒：本清单只帮助沟通，不构成诊断或治疗建议。');
    U.downloadBlob(`维他星-就诊问题清单-${today.replace(/-/g, '')}.txt`, '\uFEFF' + lines.join('\n') + '\n');
    VS.toast('就诊问题清单已生成。');
  };

  // ================= 我的记录 =================
  function initDiaryDraft(date, force) {
    const iso = /^\d{4}-\d{2}-\d{2}$/.test(date || '') ? date : today;
    if (!force && ui.diary && ui.diary.date === iso) return;
    const log = S().wellbeingLogs[iso];
    ui.diary = {
      date: iso, sunMinutes: log ? String(log.sunMinutes ?? '') : '', energy: log ? String(log.energy ?? 3) : '3',
      symptoms: log && Array.isArray(log.symptoms) ? [...log.symptoms] : [], note: log ? log.note || '' : '',
    };
  }
  VS.loadDiaryDate = (date) => { initDiaryDraft(date, true); };

  function historyHeader() {
    const st = S();
    const counts = { assessments: st.assessments.length, diet: dietDays().length, diary: Object.keys(st.wellbeingLogs).length, reminders: st.reminders.filter((r) => !r.completed).length, favorites: st.favorites.length };
    const tabs = HISTORY_TABS.map((t) => `<button type="button" role="tab" aria-selected="${ui.historyTab === t.id}" class="history-tab ${ui.historyTab === t.id ? 'is-active' : ''}" data-action="history-tab" data-tab="${t.id}">${ic(t.icon, 18)}<span>${t.label}</span>${counts[t.id] !== undefined ? `<b>${counts[t.id]}</b>` : ''}</button>`).join('');
    return `<section class="history-head"><div class="container"><div class="history-head__top"><div><span class="kicker"><span class="kicker__dot"></span>我的记录 · 本机保存</span><h1>我的小背包</h1><p>这里装着你的评估、饮食、日晒、提醒和收藏。${store.hasConsent() ? '你已同意在本机保存健康信息。' : '你还没有同意保存健康信息；填写时会先征求同意。'}</p></div><div class="history-head__badges"><span class="privacy-chip">${ic('lock', 14)} 仅保存在这台设备</span>${VS.link('/diet', `${ic('plus', 15)} 记一笔饮食`, 'btn btn--soft btn--small')}</div></div><div class="history-tabs" role="tablist" aria-label="我的记录分类">${tabs}</div></div></section>`;
  }

  function assessmentsTab() {
    const items = S().assessments;
    if (!items.length) return `<div class="empty-state"><div class="empty-state__art">🧭</div><h3>还没有评估记录</h3><p>完成一次风险自测后，结果会自动保存在这里，方便复诊或对比变化。</p>${VS.link('/assessment', `去完成风险自测 ${ic('arrowRight', 16)}`, 'btn btn--primary')}</div>`;
    return `<div class="history-list">${items.map((r) => {
      const dirs = (r.directions || []).slice(0, 4);
      return `<article class="history-card history-card--${esc(r.level)}">
        <div class="history-card__head"><div class="history-card__when"><span class="result-badge result-badge--${esc(r.level)}">${esc(r.badge || r.title)}</span><span>${ic('calendar', 14)} ${esc(E.formatDateTime(r.generatedAt))}</span></div><div class="history-card__actions">${VS.link('/result?id=' + encodeURIComponent(r.id), `查看结果 ${ic('arrowRight', 15)}`, 'btn btn--soft btn--small')}<button type="button" class="icon-btn" data-action="export-summary" data-id="${attr(r.id)}" title="导出摘要 .txt" aria-label="导出摘要">${ic('download', 18)}</button><button type="button" class="icon-btn icon-btn--danger" data-action="delete-assessment" data-id="${attr(r.id)}" title="删除这条记录" aria-label="删除这条记录">${ic('trash', 18)}</button></div></div>
        <div class="history-card__body"><h3>${esc(r.title)}</h3><p>${esc(r.subtitle)}</p></div>
        ${dirs.length ? `<div class="history-card__directions"><small>可能相关的科普方向</small><div>${dirs.map((d) => `<span class="dir-chip" style="--accent:${safeColor(d.color)};--soft:${safeColor(d.soft, '#FFF3E7')}">${esc(d.emoji)} ${esc(d.name)}</span>`).join('')}</div></div>` : ''}
        <div class="history-card__meta"><span>${ic('eye', 14)} 信号：${esc((r.selectedSymptomLabels || []).join('、') || '未勾选')}</span>${(r.professionalReasons || []).length ? `<span>${ic('users', 14)} 需要关注：${esc(r.professionalReasons.map((p) => p.label).slice(0, 2).join('、'))}</span>` : ''}</div>
      </article>`;
    }).join('')}</div>`;
  }
  A['delete-assessment'] = (el) => {
    const id = el.dataset.id;
    VS.confirmModal({ title: '删除这条评估记录？', message: '删除后无法恢复；你仍然可以重新做一次自测。', confirmLabel: '删除记录', tone: 'danger', iconName: 'trash', onConfirm: () => { store.removeAssessment(id); if (ui.lastResult && ui.lastResult.id === id) ui.lastResult = null; VS.refreshCurrent(); VS.toast('这条评估记录已删除。'); } });
  };

  function dietTab() {
    const dates = dietDays();
    if (!dates.length) return `<div class="empty-state"><div class="empty-state__art">🍽️</div><h3>还没有饮食记录</h3><p>从今天的一餐开始，记下吃过的食物，看看你的营养小地图。</p>${VS.link('/diet', `去饮食探险 ${ic('arrowRight', 16)}`, 'btn btn--primary')}</div>`;
    const profile = S().profile;
    return `<div class="history-list history-list--diet">${dates.map((date) => {
      const entries = S().dietLogs[date] || [];
      const sum = E.evaluateDayDiet(S().dietLogs, date, profile.age, profile.sex);
      const low = sum.lowNutrients.slice(0, 4);
      return `<article class="history-card history-card--diet">
        <div class="history-card__head"><div class="history-card__when"><span class="result-badge result-badge--diet">${ic('apple', 13)} ${esc(E.formatCN(date, true))}</span><span>${entries.length} 样食物</span></div><div class="history-card__actions">${VS.link('/diet?date=' + date, `继续记录 ${ic('arrowRight', 15)}`, 'btn btn--soft btn--small')}<button type="button" class="icon-btn icon-btn--danger" data-action="delete-diet-day" data-date="${attr(date)}" title="删除这一天的饮食记录" aria-label="删除这一天的饮食记录">${ic('trash', 18)}</button></div></div>
        <div class="diet-history-foods">${entries.slice(0, 8).map((e) => `<span>${esc(e.emoji)} ${esc(e.name)}</span>`).join('')}${entries.length > 8 ? `<span>+${entries.length - 8}</span>` : ''}</div>
        ${sum.canEstimate ? `<div class="diet-history-summary"><small>按已记录食物粗估，偏低的维生素方向：</small><div>${low.length ? low.map((x) => `<span class="mini-flag">${esc(x.label)} ${fmtPctShort(x.pct)}</span>`).join('') : '<span class="mini-ok">已记录的覆盖不错</span>'}</div></div>` : `<p class="tiny-note">${esc(sum.notes[0] || '4 岁以下不做百分比粗估。')}</p>`}
        <div class="history-card__meta"><span>${ic('info', 14)} 只是已记录食物的估算，可能漏记；不代表体内营养水平。</span></div>
      </article>`;
    }).join('')}</div>`;
  }
  function fmtPctShort(p) { return p === null || p === undefined ? '—' : `${Math.round(p)}%`; }
  A['delete-diet-day'] = (el) => {
    const date = el.dataset.date;
    VS.confirmModal({ title: '删除这一天的饮食记录？', message: `${esc(E.formatCN(date, true))} 的全部食物记录会被移除，不能恢复。`, confirmLabel: '删除记录', tone: 'danger', iconName: 'trash', onConfirm: () => { store.clearDietDay(date); VS.refreshCurrent(); VS.toast('这一天的饮食记录已删除。'); } });
  };

  function diaryTab() {
    const d = ui.diary || { date: today, sunMinutes: '', energy: '3', symptoms: [], note: '' };
    const symptoms = S().content.symptoms.filter((s) => s.active !== false);
    const logs = S().wellbeingLogs;
    const existing = logs[d.date];
    const dates = Array.from({ length: 14 }, (_, i) => E.addDaysISO(today, i - 13));
    const bars = dates.map((iso) => {
      const l = logs[iso];
      const mins = l ? Number(l.sunMinutes) || 0 : 0;
      const h = l ? Math.max(4, Math.min(100, Math.round(mins / 60 * 100))) : 0;
      const symCount = l ? (l.symptoms || []).length : 0;
      const dt = E.parseISO(iso);
      return `<div class="diary-bar ${iso === d.date ? 'is-selected' : ''} ${l ? 'has-log' : ''}" title="${attr(E.formatCN(iso, true) + (l ? `：日晒 ${mins} 分钟，症状 ${symCount} 个` : '：未记录'))}">
        <div class="diary-bar__track">${l ? `<span style="height:${symCount ? Math.min(88, h) : h}%"></span>${symCount ? `<i style="bottom:${Math.min(88, h)}%" title="记录了 ${symCount} 个症状"></i>` : ''}` : ''}</div>
        <small>${dt ? dt.getDate() : ''}</small>
      </div>`;
    }).join('');
    const recent = Object.values(logs).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12);
    const recentHtml = recent.length ? recent.map((l) => `<div class="diary-entry ${l.date === d.date ? 'is-selected' : ''}"><div class="diary-entry__head"><strong>${esc(E.formatCN(l.date, true))}</strong><div><button type="button" class="icon-btn" data-action="diary-edit" data-date="${attr(l.date)}" title="编辑这一天" aria-label="编辑 ${attr(l.date)} 的日记">${ic('edit', 16)}</button><button type="button" class="icon-btn icon-btn--danger" data-action="diary-delete" data-date="${attr(l.date)}" title="删除这一天" aria-label="删除 ${attr(l.date)} 的日记">${ic('trash', 16)}</button></div></div><div class="diary-entry__tags"><span>${ic('sun', 13)} ${esc(l.sunMinutes ?? 0)} 分钟</span><span>${esc(ENERGY_LABELS[l.energy] || '未记录精力')}</span>${(l.symptoms || []).slice(0, 3).map((id) => { const s = symptoms.find((x) => x.id === id); return `<span class="diary-sym">${esc(s ? s.label : id)}</span>`; }).join('')}${(l.symptoms || []).length > 3 ? `<span>+${l.symptoms.length - 3}</span>` : ''}</div>${l.note ? `<p>${esc(l.note)}</p>` : ''}</div>`).join('') : `<div class="empty-state empty-state--small"><div class="empty-state__art">☀️</div><h3>还没有日晒和症状日记</h3><p>从今天开始，记下日晒时长和身体感受，变化会慢慢看得见。</p></div>`;
    return `<div class="diary-layout">
      <form class="content-card diary-form" data-form="diary-save" novalidate>
        <div class="content-card__head"><span class="content-card__icon content-card__icon--orange">${ic('sun', 23)}</span><div><span class="eyebrow eyebrow--orange">今天的小记录</span><h2>日晒与症状日记</h2></div></div>
        <div class="diary-form__grid">
          <div class="form-row"><label class="field-label" for="diary-date">记录日期</label><input class="input" id="diary-date" type="date" data-bind="diary.date" value="${attr(d.date)}"></div>
          <div class="form-row"><label class="field-label" for="diary-sun">户外日晒时长（分钟）</label><div class="input-affix"><input class="input" id="diary-sun" type="number" inputmode="numeric" min="0" max="600" step="1" data-bind="diary.sunMinutes" value="${attr(d.sunMinutes)}" placeholder="例如 20"><span>分钟</span></div><small class="field-hint">皮肤直接接触阳光的时间；隔着玻璃不算。没有户外日晒可填 0。</small></div>
          <div class="form-row"><label class="field-label" for="diary-energy">今天的精力</label><select class="input" id="diary-energy" data-bind="diary.energy">${[5, 4, 3, 2, 1].map((n) => `<option value="${n}" ${String(d.energy) === String(n) ? 'selected' : ''}>${ENERGY_LABELS[n]}</option>`).join('')}</select></div>
        </div>
        <fieldset class="fieldset"><legend class="field-label">今天有没有这些身体小信号？<span class="optional">可多选</span></legend><div class="diary-symptom-grid">${symptoms.map((s) => { const on = d.symptoms.includes(s.id); return `<label class="diary-sym-option ${on ? 'is-checked' : ''}"><input type="checkbox" data-group="diary.symptoms" value="${attr(s.id)}" ${on ? 'checked' : ''}><span>${esc(s.icon || '💭')}</span>${esc(s.label)}</label>`; }).join('')}</div></fieldset>
        <div class="form-row"><label class="field-label" for="diary-note">想补充点什么？<span class="optional">选填</span></label><textarea class="input textarea" id="diary-note" rows="3" maxlength="400" data-bind="diary.note" placeholder="例如：今天户外散步 20 分钟，晚上有点累。">${esc(d.note)}</textarea></div>
        <div class="diary-form__foot"><span>${existing ? '这一天已有记录，保存会更新。' : '保存后会出现在右侧的趋势和记录里。'}</span><button type="submit" class="btn btn--primary">${ic('check', 17)} ${existing ? '更新这一天' : '保存这一天'}</button></div>
      </form>
      <div class="diary-side">
        <div class="content-card diary-trend"><div class="content-card__head"><span class="content-card__icon content-card__icon--green">${ic('calendar', 23)}</span><div><span class="eyebrow eyebrow--green">最近 14 天</span><h2>日晒与症状变化</h2></div></div><div class="diary-bars">${bars}</div><div class="diary-legend"><span><i class="legend-bar"></i> 日晒分钟数（柱高）</span><span><i class="legend-dot"></i> 当天记录了症状</span></div><p class="tiny-note">${ic('info', 15)} 柱高最多显示 60 分钟；超过 60 分钟也只画到顶，具体数字可看记录。</p><div class="diary-recent"><h3>最近的记录</h3>${recentHtml}</div></div>
      </div>
    </div>`;
  }
  F['diary-save'] = () => {
    const d = ui.diary || {};
    const date = d.date || today;
    const sunRaw = String(d.sunMinutes === '' || d.sunMinutes === null || d.sunMinutes === undefined ? '' : d.sunMinutes).trim();
    if (sunRaw !== '' && (!/^\d+$/.test(sunRaw) || Number(sunRaw) < 0 || Number(sunRaw) > 600)) { VS.toast('日晒分钟数请填 0–600 之间的整数。', 'warn'); return; }
    const log = { date, sunMinutes: sunRaw === '' ? 0 : Number(sunRaw), energy: Number(d.energy) || 3, symptoms: [...(d.symptoms || [])], note: String(d.note || '').trim().slice(0, 400) };
    VS.ensureConsentThen(() => {
      store.saveWellbeing(log); initDiaryDraft(date, true); VS.refreshCurrent(); VS.toast('这天的日晒与症状日记已保存。');
    });
  };
  A['diary-edit'] = (el) => { initDiaryDraft(el.dataset.date, true); VS.refreshCurrent(); const el2 = document.getElementById('diary-date'); if (el2) el2.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  A['diary-delete'] = (el) => {
    const date = el.dataset.date;
    VS.confirmModal({ title: '删除这一天的日记？', message: `${esc(E.formatCN(date, true))} 的日晒与症状记录会被删除，饮食记录不受影响。`, confirmLabel: '删除日记', tone: 'danger', iconName: 'trash', onConfirm: () => { store.removeWellbeing(date); if (ui.diary && ui.diary.date === date) initDiaryDraft(date, true); VS.refreshCurrent(); VS.toast('这天的日记已删除。'); } });
  };

  function remindersTab() {
    const nativeReminders = !!(window.VitaNative && window.VitaNative.isNative && window.VitaNative.isNative());
    const list = [...S().reminders].sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
    const items = list.map((r) => {
      const overdue = !r.completed && r.date < today;
      const dueToday = !r.completed && r.date === today;
      return `<div class="reminder-item ${r.completed ? 'is-done' : ''} ${overdue ? 'is-overdue' : ''}">
        <button type="button" class="reminder-check" data-action="toggle-reminder" data-id="${attr(r.id)}" aria-pressed="${r.completed}" aria-label="${r.completed ? '标记为未完成' : '标记为已完成'}">${r.completed ? ic('check', 16) : ''}</button>
        <div class="reminder-item__body"><div class="reminder-item__title"><h3>${esc(r.title)}</h3>${r.completed ? '<span class="pill pill--green">已完成</span>' : overdue ? '<span class="pill pill--red">已过期</span>' : dueToday ? '<span class="pill pill--amber">今天到期</span>' : '<span class="pill pill--plain">待复查</span>'}</div><p class="reminder-item__when">${ic('calendar', 14)} ${esc(E.formatCN(r.date, true))}${r.time ? ' · ' + esc(r.time) : ''}</p>${r.note ? `<p class="reminder-item__note">${esc(r.note)}</p>` : ''}</div>
        <div class="reminder-item__actions"><button type="button" class="icon-btn" data-action="reminder-ics" data-id="${attr(r.id)}" title="下载 .ics 加入日历" aria-label="下载 ${attr(r.title)} 的日历文件">${ic('calendar', 18)}</button><button type="button" class="icon-btn icon-btn--danger" data-action="delete-reminder" data-id="${attr(r.id)}" title="删除提醒" aria-label="删除提醒">${ic('trash', 18)}</button></div>
      </div>`;
    }).join('');
    return `<div class="reminder-layout">
      <form class="content-card reminder-form" data-form="reminder-add" novalidate>
        <div class="content-card__head"><span class="content-card__icon content-card__icon--orange">${ic('clock', 23)}</span><div><span class="eyebrow eyebrow--orange">别忘了照顾自己</span><h2>添加复查提醒</h2></div></div>
        <div class="form-row"><label class="field-label" for="rem-title">提醒事项 <span class="required">必填</span></label><input class="input" id="rem-title" name="title" type="text" maxlength="80" placeholder="例如：复查 25-羟维生素D" required></div>
        <div class="form-row form-row--two"><div><label class="field-label" for="rem-date">日期 <span class="required">必填</span></label><input class="input" id="rem-date" name="date" type="date" min="${today}" required></div><div><label class="field-label" for="rem-time">时间 <span class="optional">选填</span></label><input class="input" id="rem-time" name="time" type="time"></div></div>
        <div class="form-row"><label class="field-label" for="rem-note">备注 <span class="optional">选填</span></label><textarea class="input textarea" id="rem-note" name="note" rows="3" maxlength="200" placeholder="例如：带上上次的化验单、正在吃的补剂包装；空腹抽血？提前问医院。"></textarea></div>
        <div class="callout callout--warm">${ic('info', 18)}<p>${nativeReminders ? '提醒保存在本机，并会使用<strong>系统本地通知</strong>在设定时间提醒你（无需服务器，也不上传健康数据）。首次添加时请允许通知权限；如果关闭了通知权限，打开 App 时仍会在页面顶部提示。' : '提醒只保存在本机，<strong>不会后台推送</strong>。打开本站时，到期提醒会在页面顶部提示；你也可以下载 .ics 文件加入手机/电脑日历。'}</p></div>
        <button type="submit" class="btn btn--primary btn--wide">${ic('plus', 17)} 添加提醒</button>
      </form>
      <div class="reminder-list-wrap"><div class="section-head section-head--compact"><div><span class="eyebrow eyebrow--green">我的复查计划</span><h2>${list.length ? `共 ${list.length} 条提醒` : '还没有提醒'}</h2></div></div>${list.length ? `<div class="reminder-list">${items}</div>` : `<div class="empty-state empty-state--small"><div class="empty-state__art">⏰</div><h3>设一个温柔的提醒吧</h3><p>医生建议多久后复查？把日期记在这里，${nativeReminders ? '到点 App 会在本机通知你。' : '到点打开本站就会看见。'}</p></div>`}<p class="tiny-note">${ic('info', 15)} 复查时间请以医生建议为准，不要自行频繁检测；提醒功能不能替代医疗随访。</p></div>
    </div>`;
  }
  F['reminder-add'] = (form) => {
    const fd = new FormData(form);
    const title = String(fd.get('title') || '').trim(), date = String(fd.get('date') || ''), time = String(fd.get('time') || ''), note = String(fd.get('note') || '').trim();
    if (!title) { VS.toast('请填写提醒事项。', 'warn'); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { VS.toast('请选择提醒日期。', 'warn'); return; }
    if (date < today) { VS.toast('提醒日期不能早于今天。', 'warn'); return; }
    VS.ensureConsentThen(() => {
      const reminder = store.addReminder({ title, date, time, note });
      const nativeApp = !!(window.VitaNative && window.VitaNative.isNative && window.VitaNative.isNative());
      if (nativeApp) window.VitaNative.scheduleReminder(reminder);
      VS.refreshCurrent();
      VS.toast(nativeApp ? '复查提醒已添加。' : '复查提醒已添加，仅保存在本机。');
    });
  };
  A['toggle-reminder'] = (el) => {
    const r = store.toggleReminder(el.dataset.id);
    if (r && window.VitaNative && window.VitaNative.isNative && window.VitaNative.isNative()) window.VitaNative.onReminderToggled(r);
    VS.refreshCurrent();
  };
  A['delete-reminder'] = (el) => {
    const r = S().reminders.find((x) => x.id === el.dataset.id); if (!r) return;
    VS.confirmModal({ title: '删除这条复查提醒？', message: `「${esc(r.title)}」将被删除，不能恢复。`, confirmLabel: '删除提醒', tone: 'danger', iconName: 'trash', onConfirm: () => { store.removeReminder(r.id); if (window.VitaNative && window.VitaNative.isNative && window.VitaNative.isNative()) window.VitaNative.cancelReminder(r); VS.refreshCurrent(); VS.toast('提醒已删除。'); } });
  };
  A['reminder-ics'] = (el) => {
    const r = S().reminders.find((x) => x.id === el.dataset.id); if (!r) { VS.toast('找不到这条提醒。', 'warn'); return; }
    const date = r.date.replace(/-/g, '');
    let lines;
    if (r.time) {
      const t = r.time.replace(':', '') + '00';
      lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//VitaminStar//Prototype//ZH', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', `UID:${r.id}@vitamin-star.local`, `DTSTAMP:${date}T000000Z`, `DTSTART:${date}T${t}`, `DTEND:${date}T${t}`, `SUMMARY:${icsEscape(r.title)}`, `DESCRIPTION:${icsEscape((r.note || '复查提醒') + '\\n提示：复查时间与项目请以医生建议为准。')}`, 'END:VEVENT', 'END:VCALENDAR'];
    } else {
      lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//VitaminStar//Prototype//ZH', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', `UID:${r.id}@vitamin-star.local`, `DTSTAMP:${date}T000000Z`, `DTSTART;VALUE=DATE:${date}`, `DTEND;VALUE=DATE:${E.addDaysISO(r.date, 1).replace(/-/g, '')}`, `SUMMARY:${icsEscape(r.title)}`, `DESCRIPTION:${icsEscape((r.note || '复查提醒') + '\\n提示：复查时间与项目请以医生建议为准。')}`, 'END:VEVENT', 'END:VCALENDAR'];
    }
    U.downloadBlob(`维他星-复查提醒-${r.date}.ics`, lines.join('\r\n') + '\r\n', 'text/calendar;charset=utf-8');
    VS.toast('日历文件已生成。');
  };
  function icsEscape(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;'); }

  function favoritesTab() {
    const favs = S().favorites;
    const cards = favs.map((f) => {
      if (f.type === 'vitamin') {
        const v = VS.getVitamin(f.id); if (!v) return '';
        return `<article class="fav-card"><div class="fav-card__art" style="--soft:${safeColor(v.soft, '#FFF3E7')}">${vitAvatar(v, 'md')}</div><div class="fav-card__body"><small>维生素图鉴</small><h3>${esc(v.name)}</h3><p>${esc(v.tagline)}</p><div class="fav-card__actions">${VS.link('/vitamins/' + v.id, `打开图鉴 ${ic('arrowRight', 14)}`, 'text-link text-link--strong')}<button type="button" class="text-link text-link--danger" data-action="remove-favorite" data-type="vitamin" data-id="${attr(v.id)}">取消收藏</button></div></div></article>`;
      }
      if (f.type === 'article') {
        const a = VS.getArticle(f.id); if (!a) return '';
        return `<article class="fav-card fav-card--article" style="--soft:${safeColor(a.soft, '#FFF4EC')}"><div class="fav-card__art fav-card__art--emoji">${esc(a.emoji || '📖')}</div><div class="fav-card__body"><small>${esc(a.category || '营养小报')}</small><h3>${esc(a.title)}</h3><p>${esc(a.summary)}</p><div class="fav-card__actions">${VS.link('/articles/' + a.id, `读一读 ${ic('arrowRight', 14)}`, 'text-link text-link--strong')}<button type="button" class="text-link text-link--danger" data-action="remove-favorite" data-type="article" data-id="${attr(a.id)}">取消收藏</button></div></div></article>`;
      }
      return '';
    }).filter(Boolean).join('');
    if (!cards) return `<div class="empty-state"><div class="empty-state__art">🔖</div><h3>还没有收藏</h3><p>在维生素图鉴或营养小报里点一下“收藏”，感兴趣的内容就会出现在这里。</p>${VS.link('/vitamins', `去逛维生素图鉴 ${ic('arrowRight', 16)}`, 'btn btn--primary')}</div>`;
    return `<div class="fav-grid">${cards}</div><p class="tiny-note">${ic('info', 15)} 被管理员撤回或删除的内容不会显示在这里，避免你打开到过时信息。</p>`;
  }
  A['remove-favorite'] = (el) => { if (store.isFavorite(el.dataset.type, el.dataset.id)) store.toggleFavorite(el.dataset.type, el.dataset.id); VS.refreshCurrent(); VS.toast('已取消收藏。'); };

  function privacyTab() {
    const st = S();
    const counts = { assessments: st.assessments.length, diet: dietDays().length, diary: Object.keys(st.wellbeingLogs).length, reminders: st.reminders.length, favorites: st.favorites.length, feedbacks: st.feedbacks.length };
    const consent = store.consentRecord();
    const consentHtml = store.hasConsent()
      ? `<div class="consent-status consent-status--on"><span class="consent-status__icon">${ic('shield', 25)}</span><div><strong>你已同意在本机保存健康信息</strong><p>同意时间：${esc(E.formatDateTime(consent.grantedAt))} · 政策版本：${esc(consent.version)}</p></div></div>`
      : `<div class="consent-status"><span class="consent-status__icon">${ic('lock', 25)}</span><div><strong>尚未同意保存健康信息</strong><p>你可以继续浏览全部科普内容；只有在保存自测、饮食、日记或提醒前，我们才会请你勾选同意。</p></div></div>`;
    return `<div class="privacy-layout">
      <div class="privacy-main">
        <div class="content-card">
          <div class="content-card__head"><span class="content-card__icon content-card__icon--green">${ic('shield', 23)}</span><div><span class="eyebrow eyebrow--green">我的数据，我做主</span><h2>保存在这台设备上的记录</h2></div></div>
          <p class="section-lead">这是本地静态原型：下面的记录只保存在当前浏览器的 localStorage，不会上传，也没有账号同步。清空浏览器站点数据或更换设备后，记录不会自动恢复。</p>
          <div class="data-count-grid">
            <div><strong>${counts.assessments}</strong><span>评估记录</span></div><div><strong>${counts.diet}</strong><span>饮食天数</span></div><div><strong>${counts.diary}</strong><span>日晒/症状日记</span></div><div><strong>${counts.reminders}</strong><span>复查提醒</span></div><div><strong>${counts.favorites}</strong><span>收藏</span></div><div><strong>${counts.feedbacks}</strong><span>本机反馈</span></div>
          </div>
          ${consentHtml}
          <div class="privacy-actions">
            <button type="button" class="btn btn--primary" data-action="export-data">${ic('download', 17)} 导出我的全部记录 .json</button>
            ${store.hasConsent() ? `<button type="button" class="btn btn--soft" data-action="withdraw-consent">撤回同意并删除健康数据</button>` : `<button type="button" class="btn btn--soft" data-action="clear-health">删除本机健康记录</button>`}
          </div>
          <div class="danger-zone"><div><strong>删除全部本机数据（更彻底）</strong><p>包括健康记录、本机同意记录，以及管理员在当前浏览器做的演示修改；页面会恢复到初始内容。</p></div><button type="button" class="btn btn--danger" data-action="reset-all">${ic('trash', 17)} 删除全部本机数据</button></div>
        </div>
        <div class="content-card">
          <div class="content-card__head"><span class="content-card__icon content-card__icon--blue">${ic('info', 23)}</span><div><span class="eyebrow eyebrow--blue">原型的安全边界</span><h2>请了解这些局限</h2></div></div>
          <ul class="bulb-list"><li><strong>没有真正登录：</strong>能使用这台设备的人可能看到这些记录。请避免在共享/公共设备上保存敏感健康信息。</li><li><strong>localStorage 未加密：</strong>它不是医疗级安全存储；正式版需要服务端权限控制、加密、审计与备份策略。</li><li><strong>管理员演示后台也在本机：</strong>它展示的是本地演示数据流，不是真实的后台安全模型，也没有多用户隔离。</li><li><strong>无网络传输：</strong>本站不加载第三方脚本、字体 CDN、数据统计或广告；断网也能使用。</li></ul>
          <div class="card-links">${VS.link('/privacy', `阅读完整《隐私政策》 ${ic('arrowRight', 15)}`, 'text-link text-link--strong')}${VS.link('/disclaimer', `阅读《免责声明》 ${ic('arrowRight', 15)}`, 'text-link text-link--strong')}</div>
        </div>
      </div>
      <aside class="privacy-side"><div class="aside-card aside-card--reminder"><span class="eyebrow eyebrow--orange">小提示</span><h2>删除前，先导出</h2><p>如果你之后可能还想找医生复查，可以先下载一份 JSON 备份或就诊摘要。删除操作不能撤销。</p><button type="button" class="btn btn--soft btn--wide" data-action="export-data">${ic('download', 16)} 导出备份</button></div><div class="aside-card aside-card--safety"><span class="eyebrow eyebrow--red">紧急情况</span><h2>不要等网页处理</h2><p>如有胸痛、呼吸困难、晕厥、严重出血、突然视力下降、肢体无力、言语不清或意识异常，请立即拨打 120 或前往急诊。</p><a class="btn btn--danger btn--wide" href="tel:120">${ic('phone', 16)} 拨打 120</a></div></aside>
    </div>`;
  }

  function clearHealthAndUi() {
    try { if (window.VitaNative && window.VitaNative.isNative && window.VitaNative.isNative()) window.VitaNative.cancelAllReminders(); } catch (err) { console.warn('cancel reminders:', err); }
    store.resetHealth();
    try { localStorage.removeItem('vitaminStar.shopping.v1'); localStorage.removeItem('vitaminStar.questions.v1'); } catch { /* ignore */ }
    ui.shoppingChecks = {}; ui.checkedQuestions = {};
    ui.assessment = null; ui.lastResult = null; ui.diary = null; ui.diet.profile = { age: 30, sex: 'unspecified' };
    ui.feedback = { type: '使用建议', topic: '', message: '', contact: '', agree: false }; ui.feedbackLast = null;
  }
  A['export-data'] = () => {
    const data = store.exportHealth();
    U.downloadBlob(`维他星-我的健康数据-${today.replace(/-/g, '')}.json`, JSON.stringify(data, null, 2), 'application/json;charset=utf-8');
    VS.toast('你的本机记录已导出。');
  };
  A['withdraw-consent'] = () => {
    VS.confirmModal({ title: '撤回同意并删除健康数据？', message: '<strong>同意记录、评估、饮食、日晒/症状日记、复查提醒、收藏和本机反馈</strong>都会被删除，无法恢复。管理员在本机的演示内容修改不会受影响。', confirmLabel: '撤回并全部删除', tone: 'danger', iconName: 'alertTriangle', onConfirm: () => { clearHealthAndUi(); VS.refreshCurrent(); VS.toast('已撤回同意并删除本机健康数据。'); } });
  };
  A['clear-health'] = () => {
    VS.confirmModal({ title: '删除本机健康记录？', message: '评估、饮食、日晒/症状日记、提醒、收藏和本机反馈会被删除，无法恢复；管理员演示内容修改不受影响。', confirmLabel: '删除健康记录', tone: 'danger', iconName: 'trash', onConfirm: () => { clearHealthAndUi(); VS.refreshCurrent(); VS.toast('本机健康记录已删除。'); } });
  };
  A['reset-all'] = () => {
    VS.openModal({
      title: '删除全部本机数据？', eyebrow: '最后确认 · 不可撤销', iconName: 'alertTriangle', iconTone: 'tone-danger', size: 'sm',
      body: `<div class="confirm-text"><p>这会删除：</p><ul class="tick-list tick-list--cross"><li>全部评估、饮食、日晒/症状日记、复查提醒和收藏</li><li>同意记录和你提交的本机反馈</li><li>管理员在本机对维生素资料、文章、食物库、题目和规则做的所有演示修改</li></ul><p>页面会恢复为初始内容。请输入 <strong>删除</strong> 两个字继续：</p><label class="sr-only" for="reset-confirm-input">输入删除以确认</label><input class="input" id="reset-confirm-input" type="text" maxlength="8" placeholder="请输入：删除" autocomplete="off"></div>`,
      footer: `<button type="button" class="btn btn--ghost" data-modal-close>取消</button><button type="button" class="btn btn--danger" data-action="reset-all-confirm">${ic('trash', 16)} 永久删除全部数据</button>`,
    });
    setTimeout(() => { const i = document.getElementById('reset-confirm-input'); if (i) i.focus(); }, 80);
  };
  A['reset-all-confirm'] = () => {
    const input = document.getElementById('reset-confirm-input');
    if (!input || input.value.trim() !== '删除') { VS.toast('请输入“删除”两个字以确认。', 'warn'); if (input) input.focus(); return; }
    store.resetAll();
    try { localStorage.removeItem('vitaminStar.shopping.v1'); localStorage.removeItem('vitaminStar.questions.v1'); } catch { /* ignore */ }
    try { sessionStorage.removeItem('vitaminStar.adminEntered'); } catch { /* ignore */ }
    VS.closeModal(true);
    location.reload();
  };

  P.history = (ctx) => {
    if (ui._historySeenToken !== ctx.token) {
      ui._historySeenToken = ctx.token;
      const tab = ctx.query.get('tab');
      if (HISTORY_TABS.some((t) => t.id === tab)) ui.historyTab = tab;
      if (ui.historyTab === 'diary') initDiaryDraft(today, false);
    }
    if (!HISTORY_TABS.some((t) => t.id === ui.historyTab)) ui.historyTab = 'assessments';
    if (ui.historyTab === 'diary' && !ui.diary) initDiaryDraft(today, false);
    let body = '';
    if (ui.historyTab === 'assessments') body = assessmentsTab();
    else if (ui.historyTab === 'diet') body = dietTab();
    else if (ui.historyTab === 'diary') body = diaryTab();
    else if (ui.historyTab === 'reminders') body = remindersTab();
    else if (ui.historyTab === 'favorites') body = favoritesTab();
    else body = privacyTab();
    const noConsentWarning = !store.hasConsent() && !['privacy', 'favorites'].includes(ui.historyTab) ? `<div class="callout callout--warm callout--inline">${ic('lock', 19)}<p><strong>还没有同意保存健康信息：</strong>现在只能查看已有记录；添加饮食、保存日记、提醒或开始自测时，会先请你勾选同意。</p></div>` : '';
    const html = `<div class="page history-page">${historyHeader()}<section class="section section--tight"><div class="container">${noConsentWarning}<div class="history-body" id="history-body" data-tab="${attr(ui.historyTab)}">${body}</div></div></section></div>`;
    return { title: '我的记录', html };
  };
  A['history-tab'] = (el) => {
    const tab = el.dataset.tab; if (!HISTORY_TABS.some((t) => t.id === tab)) return;
    ui.historyTab = tab;
    if (tab === 'diary') initDiaryDraft(today, false);
    VS.refreshCurrent(); window.scrollTo({ top: 0, behavior: 'smooth' });
  };
})(window);
