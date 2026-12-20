/* 维他星 · 本地演示后台（所有更改只保存在当前浏览器） */
(function (root) {
  'use strict';
  const VS = root.VS, D = VS.D, E = VS.E, store = VS.store, U = VS.U;
  const { esc, attr, icon: ic } = U;
  const S = VS.S, ui = VS.ui, P = VS.pages, A = VS.actions, F = VS.forms;
  const { safeColor } = VS;
  const ADMIN_TABS = [
    { id: 'overview', label: '概览', icon: 'home' }, { id: 'vitamins', label: '维生素资料', icon: 'book' },
    { id: 'articles', label: '文章与纠错', icon: 'file' }, { id: 'foods', label: '食物数据库', icon: 'apple' },
    { id: 'questions', label: '自测题目', icon: 'clipboard' }, { id: 'rules', label: '风险规则', icon: 'settings' },
    { id: 'feedback', label: '用户反馈', icon: 'message' },
  ];
  const COLLECTION_LABELS = { vitamins: '维生素资料', articles: '文章', foods: '食物数据库', symptoms: '自测题目', riskRules: '风险规则', feedbacks: '用户反馈' };
  const FEEDBACK_STATUS = { new: '新反馈', in_progress: '处理中', resolved: '已处理' };
  const today = E.todayISO();
  const lines = (arr) => (arr || []).join('\n');
  const parseLines = (v) => String(v || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const num = (v, d = 0) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
  function safeUrl(u) { const s = String(u || '').trim(); return /^https?:\/\//i.test(s) ? s : ''; }
  function logDate(ts) { return E.formatDateTime(ts); }
  function sourcesToLines(sources) {
    return (sources || []).map((s) => { const obj = typeof s === 'string' ? D.SOURCES[s] : s; return obj ? `${obj.label}|${obj.url || ''}` : ''; }).filter(Boolean).join('\n');
  }
  function parseSources(text) {
    return parseLines(text).map((line) => { const [label, ...rest] = line.split('|'); const url = safeUrl(rest.join('|').trim()); return { label: label.trim(), url }; }).filter((s) => s.label);
  }
  function parseTriples(text) {
    return parseLines(text).map((l) => { const parts = l.split('|').map((x) => x.trim()); return { name: parts[0] || '', emoji: parts[1] || '🍽️', tip: parts.slice(2).join('|') || '' }; }).filter((x) => x.name);
  }
  function parsePairs(text, secondName) {
    return parseLines(text).map((l) => { const parts = l.split('|').map((x) => x.trim()); return { [secondName]: parts[0] || '', [secondName === 'desc' ? 'desc' : secondName === 'url' ? 'url' : 'desc']: parts.slice(1).join('|') || '' }; }).filter((x) => x[secondName]);
  }
  function parseSignPairs(text) { return parseLines(text).map((l) => { const parts = l.split('|').map((x) => x.trim()); return { label: parts[0] || '', desc: parts.slice(1).join('|') || '' }; }).filter((x) => x.label); }
  function parseCheckPairs(text) { return parseLines(text).map((l) => { const parts = l.split('|').map((x) => x.trim()); return { name: parts[0] || '', desc: parts.slice(1).join('|') || '' }; }).filter((x) => x.name); }

  function setTab(tab) { if (ADMIN_TABS.some((t) => t.id === tab)) ui.admin.tab = tab; }
  function fieldsHtml(fields) { return fields.map((f) => `<div class="form-row ${f.wide ? 'form-row--wide' : ''}"><label class="field-label" for="${attr(f.id)}">${esc(f.label)}${f.optional ? ' <span class="optional">选填</span>' : ''}</label>${f.input || ''}${f.hint ? `<small class="field-hint">${esc(f.hint)}</small>` : ''}</div>`).join(''); }
  const textInput = (id, value, opts = {}) => `<input class="input" id="${attr(id)}" name="${attr(opts.name || id)}" type="${opts.type || 'text'}" value="${attr(value)}" ${opts.attrs || ''}>`;
  const textArea = (id, value, rows = 3, attrs = '') => `<textarea class="input textarea" id="${attr(id)}" name="${attr(id)}" rows="${rows}" ${attrs}>${esc(value)}</textarea>`;

  // ---------- 打开编辑器 ----------
  function openVitaminEditor(id) {
    const v = S().content.vitamins.find((x) => x.id === id);
    if (!v) { VS.toast('找不到这份维生素资料。', 'warn'); return; }
    const ec = safeColor(v.color || '#FF8B5C'), soft = safeColor(v.soft || '#FFF0E5', '#FFF0E5');
    const body = `<form class="admin-form" id="vitamin-form" data-form="vitamin-edit" data-id="${attr(v.id)}">
      <div class="admin-form__section-title">基本信息</div>
      <div class="form-grid form-grid--3">${fieldsHtml([
        { id: 'v-name', label: '名称', input: textInput('v-name', v.name, { attrs: 'required maxlength="40"' }) },
        { id: 'v-code', label: '字母代号', input: textInput('v-code', v.code, { attrs: 'required maxlength="8"' }) },
        { id: 'v-emoji', label: '食物 emoji', input: textInput('v-emoji', v.emoji || '🥕', { attrs: 'maxlength="12"' }) },
      ])}</div>
      <div class="form-grid form-grid--3">${fieldsHtml([
        { id: 'v-alias', label: '别名', input: textInput('v-alias', v.alias || '', { attrs: 'maxlength="80"' }) },
        { id: 'v-category', label: '分类', input: `<select class="input" id="v-category" name="v-category"><option value="fat" ${v.category === 'fat' ? 'selected' : ''}>脂溶性维生素</option><option value="water" ${v.category === 'water' ? 'selected' : ''}>水溶性维生素</option></select>` },
        { id: 'v-group', label: '分类展示名称', input: textInput('v-group', v.groupLabel || '') },
      ])}</div>
      <div class="form-grid form-grid--3">${fieldsHtml([
        { id: 'v-tagline', label: '一句话定位', input: textInput('v-tagline', v.tagline || '', { attrs: 'maxlength="80"' }) },
        { id: 'v-color', label: '主题色', input: `<input class="input input--color" id="v-color" name="v-color" type="color" value="${attr(ec)}">` },
        { id: 'v-soft', label: '浅底色', input: `<input class="input input--color" id="v-soft" name="v-soft" type="color" value="${attr(soft)}">` },
      ])}</div>
      <div class="form-grid form-grid--2">${fieldsHtml([
        { id: 'v-status', label: '公开状态', input: `<select class="input" id="v-status" name="v-status"><option value="published" ${(v.status || 'published') === 'published' ? 'selected' : ''}>已发布（公开展示）</option><option value="withdrawn" ${v.status === 'withdrawn' ? 'selected' : ''}>已撤回（暂不公开）</option></select>`, hint: '撤回后，前台列表不再显示，直接打开链接也会看到撤回提示。' },
        { id: 'v-special', label: '特殊人群提醒（显示在“高风险人群”下方）', input: textArea('v-special', v.special || '', 3) },
      ])}</div>
      <div class="admin-form__section-title">科普内容</div>
      ${fieldsHtml([{ id: 'v-functions', label: '主要作用（每行一条）', input: textArea('v-functions', lines(v.functions), 4) }])}
      ${fieldsHtml([{ id: 'v-signs', label: '可能缺乏的表现（每行：标题｜说明）', input: textArea('v-signs', (v.signs || []).map((s) => `${s.label}|${s.desc}`).join('\n'), 6), hint: '务必保留“可能、并不特异”的表述，不能把症状写成确诊依据。' }])}
      ${fieldsHtml([{ id: 'v-risk', label: '高风险人群（每行一条）', input: textArea('v-risk', lines(v.highRisk), 5) }])}
      ${fieldsHtml([{ id: 'v-foods', label: '天然食物来源（每行：名称｜图标｜小贴士）', input: textArea('v-foods', (v.foods || []).map((f) => `${f.name}|${f.emoji || '🍽️'}|${f.tip || ''}`).join('\n'), 6) }])}
      <div class="form-grid form-grid--2">${fieldsHtml([
        { id: 'v-ex-title', label: '过量风险标题', input: textInput('v-ex-title', v.excess && v.excess.title || '') },
        { id: 'v-ex-level', label: '过量风险级别', input: `<select class="input" id="v-ex-level" name="v-ex-level"><option value="high" ${v.excess && v.excess.level === 'high' ? 'selected' : ''}>高（脂溶性等，重点提醒）</option><option value="moderate" ${v.excess && v.excess.level === 'moderate' ? 'selected' : ''}>中（需注意）</option><option value="low" ${v.excess && v.excess.level === 'low' ? 'selected' : ''}>低（仍不建议乱补）</option></select>` },
      ])}</div>
      ${fieldsHtml([{ id: 'v-ex-points', label: '过量风险要点（每行一条）', input: textArea('v-ex-points', lines(v.excess && v.excess.points), 5) }])}
      ${fieldsHtml([{ id: 'v-ex-note', label: '过量风险提示语', input: textArea('v-ex-note', v.excess && v.excess.note || '', 2) }])}
      ${fieldsHtml([{ id: 'v-checks', label: '相关检查（每行：检查名｜说明）', input: textArea('v-checks', (v.checks || []).map((c) => `${c.name}|${c.desc}`).join('\n'), 4) }])}
      ${fieldsHtml([{ id: 'v-note', label: '正文温馨提示（显示在参考摄入量下方）', input: textArea('v-note', v.note || '', 3) }])}
      ${fieldsHtml([{ id: 'v-sources', label: '参考来源（每行：来源名称｜链接）', input: textArea('v-sources', sourcesToLines(v.sources), 5), hint: '只能填写 http/https 链接；不要编造来源。' }])}
      <p class="fine-print">${ic('lock', 14)} 参考摄入量数值表（RNI/AI/UL）来自固定的 DRIs 2023 数据，不能在后台随意改动，以免误改安全阈值。审核状态与更新日期由系统记录。</p>
    </form>`;
    VS.openModal({
      title: `编辑 · ${v.name}`, eyebrow: '维生素资料', iconName: 'book', iconTone: 'tone-orange', size: 'xl', body,
      footer: `<button type="button" class="btn btn--ghost" data-modal-close>取消</button><button type="submit" form="vitamin-form" class="btn btn--primary">${ic('check', 17)} 保存维生素资料</button>`,
    });
  }
  F['vitamin-edit'] = (form) => {
    const id = form.dataset.id; const old = S().content.vitamins.find((v) => v.id === id); if (!old) return;
    const fd = new FormData(form);
    const g = (k) => String(fd.get(k) || '').trim();
    if (!g('v-name')) { VS.toast('请填写维生素名称。', 'warn'); return; }
    const item = {
      ...old, name: g('v-name'), code: g('v-code') || old.code, alias: g('v-alias'), category: g('v-category') === 'fat' ? 'fat' : 'water',
      groupLabel: g('v-group') || (g('v-category') === 'fat' ? '脂溶性维生素' : '水溶性维生素'), emoji: g('v-emoji') || '🥕', tagline: g('v-tagline'),
      color: safeColor(g('v-color'), old.color), soft: safeColor(g('v-soft'), old.soft), status: g('v-status') === 'withdrawn' ? 'withdrawn' : 'published',
      functions: parseLines(fd.get('v-functions')), signs: parseSignPairs(fd.get('v-signs')), highRisk: parseLines(fd.get('v-risk')),
      foods: parseTriples(fd.get('v-foods')), excess: { level: ['high', 'moderate', 'low'].includes(g('v-ex-level')) ? g('v-ex-level') : 'moderate', title: g('v-ex-title'), points: parseLines(fd.get('v-ex-points')), note: g('v-ex-note') },
      checks: parseCheckPairs(fd.get('v-checks')), special: g('v-special'), note: g('v-note'), sources: parseSources(fd.get('v-sources')), updatedAt: today,
    };
    store.upsertContent('vitamins', item, '保存维生素资料'); VS.closeModal(); VS.refreshCurrent(); VS.toast(`${item.name} 已保存${item.status === 'withdrawn' ? '并撤回公开内容' : '并发布'}。`);
  };

  function openArticleEditor(id) {
    const isNew = !id;
    const a = isNew ? { id: '', title: '', category: '营养科普', emoji: '📖', summary: '', color: '#FFE7D9', soft: '#FFF4EC', readMinutes: 4, status: 'draft', sources: ['dri'], body: '', updatedAt: today } : S().content.articles.find((x) => x.id === id);
    if (!a) { VS.toast('找不到这篇文章。', 'warn'); return; }
    const body = `<form class="admin-form" id="article-form" data-form="article-edit" data-id="${attr(a.id)}">
      <div class="form-grid form-grid--3">${fieldsHtml([
        { id: 'a-title', label: '标题', input: textInput('a-title', a.title, { attrs: 'required maxlength="100"' }), wide: true },
      ])}</div>
      <div class="form-grid form-grid--4">${fieldsHtml([
        { id: 'a-category', label: '分类', input: textInput('a-category', a.category || '营养科普', { attrs: 'maxlength="30"' }) },
        { id: 'a-emoji', label: '封面 emoji', input: textInput('a-emoji', a.emoji || '📖', { attrs: 'maxlength="12"' }) },
        { id: 'a-minutes', label: '阅读分钟数', input: `<input class="input" id="a-minutes" name="a-minutes" type="number" min="1" max="60" value="${attr(a.readMinutes || 4)}">` },
        { id: 'a-status', label: '发布状态', input: `<select class="input" id="a-status" name="a-status"><option value="published" ${a.status === 'published' ? 'selected' : ''}>发布</option><option value="draft" ${a.status === 'draft' ? 'selected' : ''}>草稿（不公开）</option><option value="withdrawn" ${a.status === 'withdrawn' ? 'selected' : ''}>已撤回（不公开）</option></select>` },
      ])}</div>
      <div class="form-grid form-grid--3">${fieldsHtml([
        { id: 'a-color', label: '封面主色', input: `<input class="input input--color" id="a-color" name="a-color" type="color" value="${attr(safeColor(a.color, '#FFE7D9'))}">` },
        { id: 'a-soft', label: '封面浅底色', input: `<input class="input input--color" id="a-soft" name="a-soft" type="color" value="${attr(safeColor(a.soft, '#FFF4EC'))}">` },
        { id: 'a-read', label: '当前状态说明', input: `<div class="static-pill">${ic('clock', 15)} 更新日期：${esc(a.updatedAt || today)}</div>` },
      ])}</div>
      ${fieldsHtml([{ id: 'a-summary', label: '摘要（列表页和标题下显示）', input: textArea('a-summary', a.summary || '', 3, 'required maxlength="240"') }])}
      ${fieldsHtml([{ id: 'a-sources', label: '参考来源（每行：来源名称｜链接）', input: textArea('a-sources', sourcesToLines(a.sources), 3), hint: '请只引用可核实的权威资料，不要编造来源。' }])}
      ${fieldsHtml([{ id: 'a-body', label: '正文', input: textArea('a-body', a.body || '', 18, 'required'), hint: '简易排版：空行分段；以 ## 开头为小标题；以 - 开头为无序列表；以 1. 开头为有序列表；以 > 开头为提醒框；**文字** 可加粗。不要粘贴 HTML。' }])}
      <p class="fine-print">${ic('shield', 14)} 涉及补剂、儿童、孕期或急症的内容，请保持“不诊断、不推荐剂量/品牌、紧急情况立即就医”的边界。</p>
    </form>`;
    VS.openModal({
      title: isNew ? '写一篇新的营养小报' : `编辑文章 · ${a.title}`, eyebrow: '文章与纠错', iconName: 'file', iconTone: 'tone-green', size: 'xl', body,
      footer: `<button type="button" class="btn btn--ghost" data-modal-close>取消</button><button type="submit" form="article-form" class="btn btn--primary">${ic('check', 17)} ${isNew ? '保存文章' : '保存修改'}</button>`,
    });
  }
  F['article-edit'] = (form) => {
    const id = form.dataset.id; const old = id ? S().content.articles.find((a) => a.id === id) : null; if (id && !old) return;
    const fd = new FormData(form); const g = (k) => String(fd.get(k) || '').trim();
    if (!g('a-title') || !g('a-body')) { VS.toast('标题和正文不能为空。', 'warn'); return; }
    const status = ['published', 'draft', 'withdrawn'].includes(g('a-status')) ? g('a-status') : 'draft';
    const item = {
      ...(old || {}), id: id || 'art_' + Date.now().toString(36), title: g('a-title'), category: g('a-category') || '营养科普', emoji: g('a-emoji') || '📖',
      summary: g('a-summary'), readMinutes: Math.max(1, Math.min(60, num(g('a-minutes'), 4))), color: safeColor(g('a-color'), '#FFE7D9'), soft: safeColor(g('a-soft'), '#FFF4EC'),
      status, updatedAt: today, sources: parseSources(fd.get('a-sources')), body: String(fd.get('a-body') || ''), correctionNote: old ? old.correctionNote || '' : '', correctionAt: old ? old.correctionAt || '' : '',
    };
    store.upsertContent('articles', item, old ? '保存文章' : '新建文章'); VS.closeModal(); VS.refreshCurrent(); VS.toast(`文章已保存（状态：${status === 'published' ? '已发布' : status === 'draft' ? '草稿' : '已撤回'}）。`);
  };
  A['admin-new-article'] = () => openArticleEditor(null);
  A['admin-edit-article'] = (el) => openArticleEditor(el.dataset.id);
  A['admin-correction'] = (el) => {
    const a = S().content.articles.find((x) => x.id === el.dataset.id); if (!a) return;
    VS.openModal({
      title: '发布更正说明', eyebrow: a.title, iconName: 'flag', iconTone: 'tone-orange', size: 'md',
      body: `<form id="correction-form" class="admin-form" data-form="correction-edit" data-id="${attr(a.id)}"><div class="form-row"><label class="field-label" for="correction-note">更正说明（会显示在文章顶部）</label><textarea class="input textarea" id="correction-note" name="correction-note" rows="5" maxlength="400" placeholder="例如：更正了维生素D成人 UL 的数值表述，并补充了儿童按年龄分层的信息。">${esc(a.correctionNote || '')}</textarea><small class="field-hint">如需撤下整篇文章，请使用文章列表里的“撤回”。留空保存可清除当前更正说明。</small></div></form>`,
      footer: `<button type="button" class="btn btn--ghost" data-modal-close>取消</button><button type="submit" form="correction-form" class="btn btn--primary">${ic('check', 17)} 发布更正说明</button>`,
    });
  };
  F['correction-edit'] = (form) => {
    const note = String(new FormData(form).get('correction-note') || '').trim();
    store.addCorrection(form.dataset.id, note); VS.closeModal(); VS.refreshCurrent(); VS.toast(note ? '更正说明已发布在文章顶部。' : '已清除这篇的更正说明。');
  };

  function openFoodEditor(id) {
    const isNew = !id;
    const f = isNew ? { id: '', name: '', emoji: '🍽️', category: 'veg', servingLabel: '', grams: 100, groupAmounts: {}, vitamins: {}, active: true, note: '' } : S().content.foods.find((x) => x.id === id);
    if (!f) { VS.toast('找不到这个食物。', 'warn'); return; }
    const catOpts = D.FOOD_CATEGORIES.map((c) => `<option value="${c.id}" ${f.category === c.id ? 'selected' : ''}>${c.emoji} ${c.label}</option>`).join('');
    const groupFields = [['veg', '蔬菜（g）'], ['fruit', '水果（g）'], ['dairy', '奶类（mL 当量）'], ['wholeGrain', '全谷物（g 生重当量）'], ['egg', '蛋类（g）'], ['fish', '鱼虾（g）'], ['soyNut', '大豆坚果（g 当量）']].map(([k, label]) => `<label class="nutrient-field"><span>${label}</span><input type="number" step="any" min="0" name="group_${k}" value="${attr((f.groupAmounts || {})[k] || 0)}"></label>`).join('');
    const vitFields = VS.E.VITAMIN_ORDER.map((vid) => { const v = S().content.vitamins.find((x) => x.id === vid); const unit = D.REF[vid] ? D.REF[vid].unit : ''; return `<label class="nutrient-field"><span>${esc(v ? v.name : VS.E.VITAMIN_UNIT_LABELS[vid])} <small>${esc(unit)}</small></span><input type="number" step="any" min="0" name="vit_${vid}" value="${attr((f.vitamins || {})[vid] || 0)}"></label>`; }).join('');
    const body = `<form class="admin-form" id="food-form" data-form="food-edit" data-id="${attr(f.id)}">
      <div class="form-grid form-grid--4">${fieldsHtml([
        { id: 'f-name', label: '食物名称', input: textInput('f-name', f.name, { attrs: 'required maxlength="40"' }) },
        { id: 'f-emoji', label: 'emoji', input: textInput('f-emoji', f.emoji || '🍽️', { attrs: 'maxlength="12"' }) },
        { id: 'f-cat', label: '食物类别', input: `<select class="input" id="f-cat" name="f-cat">${catOpts}</select>` },
        { id: 'f-active', label: '上架状态', input: `<select class="input" id="f-active" name="f-active"><option value="1" ${f.active !== false ? 'selected' : ''}>上架（可选）</option><option value="0" ${f.active === false ? 'selected' : ''}>下架（不显示）</option></select>` },
      ])}</div>
      <div class="form-grid form-grid--2">${fieldsHtml([
        { id: 'f-serving', label: '一份的日常描述', input: textInput('f-serving', f.servingLabel || '', { attrs: 'required maxlength="50" placeholder="例如：1 个（约50g）"' }) },
        { id: 'f-grams', label: '一份克数（估算）', input: `<input class="input" id="f-grams" name="f-grams" type="number" step="any" min="0" value="${attr(f.grams || 0)}">` },
      ])}</div>
      <div class="admin-form__section-title">食物类别目标折算 <small>只填有贡献的项，其余为 0</small></div>
      <div class="nutrient-input-grid">${groupFields}</div>
      <div class="admin-form__section-title">每份维生素含量估算 <small>示意值，不是实验室数据</small></div>
      <div class="nutrient-input-grid nutrient-input-grid--vits">${vitFields}</div>
      ${fieldsHtml([{ id: 'f-note', label: '食物小贴士', input: textArea('f-note', f.note || '', 2, 'maxlength="160"') }])}
      <p class="fine-print">${ic('info', 14)} 修改只影响之后新添加的记录；已有饮食记录保存的是添加当时的数据快照。</p>
    </form>`;
    VS.openModal({
      title: isNew ? '新增食物' : `编辑食物 · ${f.name}`, eyebrow: '食物数据库', iconName: 'apple', iconTone: 'tone-green', size: 'xl', body,
      footer: `<button type="button" class="btn btn--ghost" data-modal-close>取消</button><button type="submit" form="food-form" class="btn btn--primary">${ic('check', 17)} 保存食物</button>`,
    });
  }
  F['food-edit'] = (form) => {
    const fd = new FormData(form); const id = form.dataset.id; const old = id ? S().content.foods.find((f) => f.id === id) : null;
    const name = String(fd.get('f-name') || '').trim(); const servingLabel = String(fd.get('f-serving') || '').trim();
    if (!name || !servingLabel) { VS.toast('食物名称和一份描述不能为空。', 'warn'); return; }
    const groupAmounts = {}; ['veg', 'fruit', 'dairy', 'wholeGrain', 'egg', 'fish', 'soyNut'].forEach((k) => { const v = Number(fd.get('group_' + k)); if (v > 0) groupAmounts[k] = E.round(v, 2); });
    const vitamins = {}; VS.E.VITAMIN_ORDER.forEach((vid) => { const v = Number(fd.get('vit_' + vid)); if (v > 0) vitamins[vid] = E.round(v, 4); });
    const item = {
      ...(old || {}), id: id || 'food_' + Date.now().toString(36), name, emoji: String(fd.get('f-emoji') || '🍽️').trim() || '🍽️', category: String(fd.get('f-cat') || 'veg'),
      servingLabel, grams: Math.max(0, num(fd.get('f-grams'), 0)), groupAmounts, vitamins, active: String(fd.get('f-active')) === '1', note: String(fd.get('f-note') || '').trim(),
    };
    store.upsertContent('foods', item, old ? '保存食物' : '新增食物'); VS.closeModal(); VS.refreshCurrent(); VS.toast(`「${name}」已保存到食物数据库。`);
  };
  A['admin-new-food'] = () => openFoodEditor(null);
  A['admin-edit-food'] = (el) => openFoodEditor(el.dataset.id);
  A['admin-delete-food'] = (el) => {
    const f = S().content.foods.find((x) => x.id === el.dataset.id); if (!f) return;
    VS.confirmModal({ title: '删除这个食物条目？', message: `「${esc(f.name)}」会从可选食物里删除（下架也可以达到同样效果）。已有饮食记录不受影响。`, confirmLabel: '删除食物', tone: 'danger', iconName: 'trash', onConfirm: () => { store.removeContent('foods', f.id); VS.refreshCurrent(); VS.toast('食物条目已删除。'); } });
  };

  function weightsFieldsHtml(selected) {
    const map = selected || {};
    return VS.E.VITAMIN_ORDER.map((vid) => { const v = S().content.vitamins.find((x) => x.id === vid); return `<label class="nutrient-field"><span>${esc(v ? v.name : VS.E.VITAMIN_UNIT_LABELS[vid])}</span><input type="number" step="0.1" min="0" max="5" name="w_${vid}" value="${attr(map[vid] || 0)}"></label>`; }).join('');
  }
  function openQuestionEditor(id) {
    const isNew = !id;
    const q = isNew ? { id: '', label: '', icon: '💭', hint: '', otherCauses: '', vitamins: {}, active: true } : S().content.symptoms.find((x) => x.id === id);
    if (!q) { VS.toast('找不到这个题目。', 'warn'); return; }
    const body = `<form class="admin-form" id="question-form" data-form="question-edit" data-id="${attr(q.id)}">
      <div class="form-grid form-grid--4">${fieldsHtml([
        { id: 'q-label', label: '选项文字', input: textInput('q-label', q.label || '', { attrs: 'required maxlength="40"' }) },
        { id: 'q-icon', label: 'emoji 图标', input: textInput('q-icon', q.icon || '💭', { attrs: 'maxlength="12"' }) },
        { id: 'q-active', label: '是否启用', input: `<select class="input" id="q-active" name="q-active"><option value="1" ${q.active !== false ? 'selected' : ''}>启用（出现在自测中）</option><option value="0" ${q.active === false ? 'selected' : ''}>停用（不显示）</option></select>` },
      ])}</div>
      ${fieldsHtml([{ id: 'q-hint', label: '给填写者的一句解释', input: textInput('q-hint', q.hint || '', { attrs: 'maxlength="120"' }) }])}
      ${fieldsHtml([{ id: 'q-other', label: '其他可能原因（会在自测结果与摘要中提示）', input: textArea('q-other', q.otherCauses || '', 3) }])}
      <div class="admin-form__section-title">相关维生素与权重 <small>权重 0–5，只用于排列科普方向，不是概率；全为 0 也可以</small></div>
      <div class="nutrient-input-grid nutrient-input-grid--vits">${weightsFieldsHtml(q.vitamins)}</div>
      <p class="fine-print">${ic('shield', 14)} 自测结果不会输出“你缺某某”，也不会显示权重数字。请保持选项文字客观，不写“确诊”“治疗”等承诺。</p>
    </form>`;
    VS.openModal({
      title: isNew ? '新增自测题目' : '编辑自测题目', eyebrow: '自测题目 · 身体信号', iconName: 'clipboard', iconTone: 'tone-orange', size: 'lg', body,
      footer: `<button type="button" class="btn btn--ghost" data-modal-close>取消</button><button type="submit" form="question-form" class="btn btn--primary">${ic('check', 17)} 保存题目</button>`,
    });
  }
  F['question-edit'] = (form) => {
    const fd = new FormData(form); const id = form.dataset.id; const old = id ? S().content.symptoms.find((x) => x.id === id) : null;
    const label = String(fd.get('q-label') || '').trim(); if (!label) { VS.toast('选项文字不能为空。', 'warn'); return; }
    const vitamins = {}; VS.E.VITAMIN_ORDER.forEach((vid) => { const w = Math.max(0, Math.min(5, Number(fd.get('w_' + vid)) || 0)); if (w > 0) vitamins[vid] = E.round(w, 2); });
    const item = { ...(old || {}), id: id || 'q_' + Date.now().toString(36), label, icon: String(fd.get('q-icon') || '💭').trim() || '💭', hint: String(fd.get('q-hint') || '').trim(), otherCauses: String(fd.get('q-other') || '').trim(), vitamins, active: String(fd.get('q-active')) === '1' };
    store.upsertContent('symptoms', item, old ? '保存自测题目' : '新增自测题目'); VS.closeModal(); VS.refreshCurrent(); VS.toast('自测题目已保存。');
  };
  A['admin-new-question'] = () => openQuestionEditor(null);
  A['admin-edit-question'] = (el) => openQuestionEditor(el.dataset.id);
  A['admin-delete-question'] = (el) => {
    const q = S().content.symptoms.find((x) => x.id === el.dataset.id); if (!q) return;
    VS.confirmModal({ title: '删除这个自测题目？', message: `「${esc(q.label)}」将不再出现在风险自测中；已有的历史评估保留当时的记录。`, confirmLabel: '删除题目', tone: 'danger', iconName: 'trash', onConfirm: () => { store.removeContent('symptoms', q.id); VS.refreshCurrent(); VS.toast('自测题目已删除。'); } });
  };

  function ruleTriggerOptions(current) {
    const groups = ['diet', 'sun', 'conditions', 'meds', 'stage'];
    let html = '';
    for (const key of groups) {
      let options = [];
      if (key === 'stage') options = D.STAGE_OPTIONS.filter((s) => s.id !== 'none').map((s) => ({ id: s.id, label: s.label }));
      else { const g = D.FACTOR_GROUPS.find((x) => x.key === key); options = g ? g.options : []; }
      const groupLabel = { diet: '饮食模式', sun: '日晒情况', conditions: '基础疾病', meds: '长期用药', stage: '孕哺状态' }[key];
      html += `<optgroup label="${groupLabel}">${options.map((o) => { const val = `${key}|${o.id}`; return `<option value="${attr(val)}" ${current.factor === key && current.value === o.id ? 'selected' : ''}>${esc(groupLabel)} · ${esc(o.label)}</option>`; }).join('')}</optgroup>`;
    }
    return html;
  }
  function openRuleEditor(id) {
    const isNew = !id;
    const r = isNew ? { id: '', factor: 'diet', value: 'vegan', active: true, vitamins: { b12: 2 }, reason: '' } : S().content.riskRules.find((x) => x.id === id);
    if (!r) { VS.toast('找不到这条规则。', 'warn'); return; }
    const body = `<form class="admin-form" id="rule-form" data-form="rule-edit" data-id="${attr(r.id)}">
      <div class="form-grid form-grid--2">${fieldsHtml([
        { id: 'r-trigger', label: '当用户选中这个线索时', input: `<select class="input" id="r-trigger" name="r-trigger" required>${ruleTriggerOptions(r)}</select>` },
        { id: 'r-active', label: '是否启用', input: `<select class="input" id="r-active" name="r-active"><option value="1" ${r.active !== false ? 'selected' : ''}>启用</option><option value="0" ${r.active === false ? 'selected' : ''}>停用</option></select>` },
      ])}</div>
      ${fieldsHtml([{ id: 'r-reason', label: '给用户的科普解释', input: textArea('r-reason', r.reason || '', 4, 'required maxlength="240"'), hint: '请用“可能、值得关注、建议评估”等措辞，不要写“你缺某某”或补剂剂量。' }])}
      <div class="admin-form__section-title">关联的维生素方向与权重 <small>权重 0–5，只用于排序；不是诊断概率，也不会显示给用户</small></div>
      <div class="nutrient-input-grid nutrient-input-grid--vits">${weightsFieldsHtml(r.vitamins)}</div>
      <p class="fine-print">${ic('lock', 14)} 紧急就医（立即急诊）与“建议尽快就医”的判定为系统级安全底线，后台不能编辑或关闭。此页只管理科普方向规则。</p>
    </form>`;
    VS.openModal({
      title: isNew ? '新增风险规则' : '编辑风险规则', eyebrow: '科普方向规则（非诊断）', iconName: 'settings', iconTone: 'tone-blue', size: 'lg', body,
      footer: `<button type="button" class="btn btn--ghost" data-modal-close>取消</button><button type="submit" form="rule-form" class="btn btn--primary">${ic('check', 17)} 保存规则</button>`,
    });
  }
  F['rule-edit'] = (form) => {
    const fd = new FormData(form); const id = form.dataset.id; const old = id ? S().content.riskRules.find((x) => x.id === id) : null;
    const trigger = String(fd.get('r-trigger') || ''); const [factor, ...valParts] = trigger.split('|'); const value = valParts.join('|');
    if (!factor || !value) { VS.toast('请选择规则的触发条件。', 'warn'); return; }
    const reason = String(fd.get('r-reason') || '').trim(); if (!reason) { VS.toast('请填写给用户的科普解释。', 'warn'); return; }
    const vitamins = {}; VS.E.VITAMIN_ORDER.forEach((vid) => { const w = Math.max(0, Math.min(5, Number(fd.get('w_' + vid)) || 0)); if (w > 0) vitamins[vid] = E.round(w, 2); });
    const item = { ...(old || {}), id: id || 'rule_' + Date.now().toString(36), factor, value, active: String(fd.get('r-active')) === '1', vitamins, reason };
    store.upsertContent('riskRules', item, old ? '保存风险规则' : '新增风险规则'); VS.closeModal(); VS.refreshCurrent(); VS.toast('风险规则已保存。');
  };
  A['admin-new-rule'] = () => openRuleEditor(null);
  A['admin-edit-rule'] = (el) => openRuleEditor(el.dataset.id);
  A['admin-delete-rule'] = (el) => {
    const r = S().content.riskRules.find((x) => x.id === el.dataset.id); if (!r) return;
    VS.confirmModal({ title: '删除这条风险规则？', message: '删除后，匹配到这个线索的用户将不再收到这条科普方向提示。紧急就医规则不受影响。', confirmLabel: '删除规则', tone: 'danger', iconName: 'trash', onConfirm: () => { store.removeContent('riskRules', r.id); VS.refreshCurrent(); VS.toast('风险规则已删除。'); } });
  };

  // ---------- 切换状态 / 删除 ----------
  A['admin-toggle-status'] = (el) => {
    const col = el.dataset.collection, id = el.dataset.id; if (!['vitamins', 'articles'].includes(col)) return;
    const item = S().content[col].find((x) => x.id === id); if (!item) return;
    const cur = item.status || 'published'; const next = cur === 'published' ? 'withdrawn' : 'published';
    store.setContentStatus(col, id, next); VS.refreshCurrent();
    VS.toast(next === 'published' ? '已重新发布，前台可以看到更新后的内容。' : '已撤回，前台不再公开展示。');
  };
  A['admin-toggle-active'] = (el) => {
    const map = { symptoms: 'symptoms', rules: 'riskRules', foods: 'foods' }; const col = map[el.dataset.kind]; if (!col) return;
    const item = S().content[col].find((x) => x.id === el.dataset.id); if (!item) return;
    const item2 = { ...item }; if (col === 'foods') item2.active = item.active === false; else item2.active = item.active === false;
    store.upsertContent(col, item2, item2.active ? '启用' : '停用'); VS.refreshCurrent(); VS.toast(item2.active ? '已启用。' : '已停用，前台不再出现。');
  };
  A['admin-delete-article'] = (el) => {
    const a = S().content.articles.find((x) => x.id === el.dataset.id); if (!a) return;
    VS.confirmModal({ title: '彻底删除这篇文章？', message: `「${esc(a.title)}」会从本机内容库中移除，不能恢复（可用“删除全部本机数据”恢复初始演示内容）。如果只是暂时不想公开，建议用“撤回”。`, confirmLabel: '彻底删除', tone: 'danger', iconName: 'trash', onConfirm: () => { store.removeContent('articles', a.id); VS.refreshCurrent(); VS.toast('文章已删除。'); } });
  };
  A['admin-feedback-filter'] = (el) => { ui.admin.feedbackFilter = el.dataset.filter || 'all'; VS.refreshCurrent(); };
  A['admin-feedback-delete'] = (el) => {
    VS.confirmModal({ title: '删除这条反馈？', message: '反馈内容和回复会被移除，不能恢复。', confirmLabel: '删除反馈', tone: 'danger', iconName: 'trash', onConfirm: () => { store.removeFeedback(el.dataset.id); VS.refreshCurrent(); VS.toast('反馈已删除。'); } });
  };
  F['feedback-update'] = (form) => {
    const id = form.dataset.id; const fd = new FormData(form);
    const status = ['new', 'in_progress', 'resolved'].includes(String(fd.get('status'))) ? String(fd.get('status')) : 'new';
    store.updateFeedback(id, { status, reply: String(fd.get('reply') || '').trim().slice(0, 600) });
    VS.refreshCurrent(); VS.toast('反馈处理状态和回复已保存到本机。');
  };
  A['admin-enter'] = () => { ui.admin.entered = true; try { sessionStorage.setItem('vitaminStar.adminEntered', '1'); } catch { /* ignore */ } setTab('overview'); VS.refreshCurrent(); window.scrollTo(0, 0); };
  A['admin-tab'] = (el) => { setTab(el.dataset.tab); VS.refreshCurrent(); window.scrollTo(0, 0); };
  A['admin-exit'] = () => { ui.admin.entered = false; try { sessionStorage.removeItem('vitaminStar.adminEntered'); } catch { /* ignore */ } VS.go('/'); };
  A['admin-reset-content'] = () => {
    if (typeof store.resetContent !== 'function') return;
    VS.confirmModal({ title: '恢复初始演示内容？', message: '你在本机对维生素资料、文章、食物库、自测题目和风险规则做的修改会被恢复为初始版本。健康记录、反馈和提醒不受影响。', confirmLabel: '恢复初始内容', tone: 'danger', iconName: 'reset', onConfirm: () => { store.resetContent(); VS.refreshCurrent(); VS.toast('演示内容已恢复为初始版本。'); } });
  };

  // ---------- 渲染各 Tab ----------
  function badgeStatus(status) {
    if (status === 'published' || status === undefined) return '<span class="status-pill status-pill--on">已发布</span>';
    if (status === 'draft') return '<span class="status-pill status-pill--draft">草稿</span>';
    return '<span class="status-pill status-pill--off">已撤回</span>';
  }
  function overviewTab() {
    const c = S().content, st = S();
    const activeFoods = c.foods.filter((f) => f.active !== false).length;
    const activeQs = c.symptoms.filter((q) => q.active !== false).length;
    const activeRules = c.riskRules.filter((r) => r.active !== false).length;
    const newFb = st.feedbacks.filter((f) => f.status === 'new').length;
    const stats = [
      { label: '维生素资料', value: c.vitamins.filter((v) => (v.status || 'published') === 'published').length + ' / ' + c.vitamins.length, sub: '已发布 / 全部', icon: 'book', tone: 'orange', tab: 'vitamins' },
      { label: '科普文章', value: c.articles.filter((a) => (a.status || 'published') === 'published').length + ' / ' + c.articles.length, sub: '已发布 / 全部', icon: 'file', tone: 'green', tab: 'articles' },
      { label: '可选食物', value: activeFoods + ' / ' + c.foods.length, sub: '上架 / 全部', icon: 'apple', tone: 'blue', tab: 'foods' },
      { label: '自测题目', value: activeQs + ' / ' + c.symptoms.length, sub: '启用 / 全部', icon: 'clipboard', tone: 'purple', tab: 'questions' },
      { label: '风险规则', value: activeRules + ' / ' + c.riskRules.length, sub: '启用 / 全部（仅科普方向）', icon: 'settings', tone: 'orange', tab: 'rules' },
      { label: '待处理反馈', value: String(newFb), sub: `共 ${st.feedbacks.length} 条本机反馈`, icon: 'message', tone: 'red', tab: 'feedback' },
    ];
    const audit = st.auditLog.length ? st.auditLog.slice(0, 8).map((l) => `<li><span class="audit-dot"></span><div><strong>${esc(l.action)} · ${esc(l.label || '')}</strong><small>${esc(COLLECTION_LABELS[l.collection] || l.collection)} · ${esc(logDate(l.at))}</small></div></li>`).join('') : '<li class="audit-empty">还没有操作记录。编辑任意内容后，这里会显示最近的改动。</li>';
    return `<div class="admin-section-head"><div><span class="eyebrow eyebrow--orange">本地演示后台</span><h2>今天的小工坊，一切正常</h2><p>这里的内容和修改只保存在当前浏览器本机，不会上传，也不会同步给其他用户。正式版应登录后由服务端进行权限控制与审计。</p></div><button type="button" class="btn btn--soft btn--small" data-action="admin-reset-content">${ic('reset', 15)} 恢复初始演示内容</button></div>
      <div class="admin-stats-grid">${stats.map((s) => `<button type="button" class="admin-stat admin-stat--${s.tone}" data-action="admin-tab" data-tab="${s.tab}"><span class="admin-stat__icon">${ic(s.icon, 23)}</span><div><small>${s.label}</small><strong>${s.value}</strong><span>${s.sub}</span></div><i>${ic('arrowUpRight', 17)}</i></button>`).join('')}</div>
      <div class="admin-overview-grid">
        <div class="admin-panel"><div class="admin-panel__head"><h3>${ic('clock', 18)} 最近改动</h3><span>最近 30 条保存在本机</span></div><ul class="audit-list">${audit}</ul></div>
        <div class="admin-panel"><div class="admin-panel__head"><h3>${ic('shield', 18)} 安全与审核状态</h3></div><div class="admin-safety-list"><p><strong>内容审核状态</strong><span>${esc(D.META.reviewStatus)}</span></p><p><strong>资料更新日期</strong><span>${esc(D.META.updatedAt)}</span></p><p><strong>紧急就医规则</strong><span class="status-pill status-pill--locked">${ic('lock', 13)} 系统锁定，后台不可关闭</span></p><p><strong>参考值表</strong><span>DRIs 2023 固定数值，后台不可随意修改</span></p><p><strong>不提供</strong><span>补剂品牌、剂量、购买链接或 AI 诊断</span></p></div><div class="callout callout--warm">${ic('info', 18)}<p>上线前必须完成：注册营养师/临床医生复核、真实登录与角色权限、服务端审计、HTTPS 与隐私影响评估。</p></div></div>
      </div>
      <div class="admin-quick-links"><button type="button" class="btn btn--primary" data-action="admin-tab" data-tab="articles">${ic('edit', 16)} 写一篇文章</button><button type="button" class="btn btn--soft" data-action="admin-tab" data-tab="foods">${ic('apple', 16)} 维护食物库</button><button type="button" class="btn btn--soft" data-action="admin-tab" data-tab="feedback">${ic('message', 16)} 查看用户反馈</button></div>`;
  }
  function vitaminsTab() {
    const list = S().content.vitamins;
    return `<div class="admin-section-head"><div><span class="eyebrow eyebrow--orange">维生素资料</span><h2>11 份维生素图鉴</h2><p>可修改科普文字、食物来源、过量风险和引用来源；参考摄入量数值表为固定数据。保存后会立即更新前台图鉴。</p></div></div>
      <div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>条目</th><th>分类</th><th>状态</th><th>更新时间</th><th>操作</th></tr></thead><tbody>${list.map((v) => `<tr><td><div class="admin-item-cell"><span class="admin-item-emoji" style="--soft:${safeColor(v.soft, '#FFF3E7')}">${esc(v.emoji || '🥕')}</span><div><strong>${esc(v.name)}</strong><small>${esc(v.alias || '')}</small></div></div></td><td>${esc(v.groupLabel || (v.category === 'fat' ? '脂溶性' : '水溶性'))}</td><td>${badgeStatus(v.status)}</td><td>${esc(v.updatedAt || D.META.updatedAt)}</td><td><div class="admin-row-actions"><button type="button" class="btn btn--soft btn--tiny" data-action="admin-edit-vitamin" data-id="${attr(v.id)}">${ic('edit', 14)} 编辑</button><button type="button" class="btn btn--ghost btn--tiny" data-action="admin-toggle-status" data-collection="vitamins" data-id="${attr(v.id)}">${ic((v.status || 'published') === 'published' ? 'eye' : 'reset', 14)} ${(v.status || 'published') === 'published' ? '撤回' : '重新发布'}</button></div></td></tr>`).join('')}</tbody></table></div>
      <p class="admin-table-note">${ic('info', 15)} 需要新增维生素条目？第一版固定 11 种，对应 DRIs 参考值；如需扩展，请先在正式版的数据模型中补齐每个年龄组的参考值和来源。</p>`;
  }
  A['admin-edit-vitamin'] = (el) => openVitaminEditor(el.dataset.id);
  function articlesTab() {
    const list = S().content.articles;
    return `<div class="admin-section-head"><div><span class="eyebrow eyebrow--orange">文章与纠错</span><h2>营养小报内容库</h2><p>支持新建、编辑、草稿、发布、撤回、发布更正说明和删除。草稿与已撤回的文章不会在前台公开展示。</p></div><button type="button" class="btn btn--primary" data-action="admin-new-article">${ic('plus', 17)} 新建文章</button></div>
      <div class="admin-table-wrap"><table class="admin-table admin-table--articles"><thead><tr><th>文章</th><th>分类</th><th>状态</th><th>更新 / 更正</th><th>操作</th></tr></thead><tbody>${list.map((a) => `<tr><td><div class="admin-item-cell"><span class="admin-item-emoji" style="--soft:${safeColor(a.soft, '#FFF4EC')}">${esc(a.emoji || '📖')}</span><div><strong>${esc(a.title)}</strong><small>${esc(a.summary || '')}</small></div></div></td><td>${esc(a.category || '营养科普')}</td><td>${badgeStatus(a.status)}${a.correctionNote ? '<span class="status-pill status-pill--correct">有更正说明</span>' : ''}</td><td>${esc(a.updatedAt || D.META.updatedAt)}${a.correctionAt ? `<small class="table-sub">更正：${esc(a.correctionAt)}</small>` : ''}</td><td><div class="admin-row-actions"><button type="button" class="btn btn--soft btn--tiny" data-action="admin-edit-article" data-id="${attr(a.id)}">${ic('edit', 14)} 编辑</button><button type="button" class="btn btn--ghost btn--tiny" data-action="admin-correction" data-id="${attr(a.id)}">${ic('flag', 14)} 更正</button><button type="button" class="btn btn--ghost btn--tiny" data-action="admin-toggle-status" data-collection="articles" data-id="${attr(a.id)}">${ic((a.status || 'published') === 'published' ? 'eye' : 'reset', 14)} ${(a.status || 'published') === 'published' ? '撤回' : '发布'}</button><button type="button" class="btn btn--ghost btn--tiny btn--danger-text" data-action="admin-delete-article" data-id="${attr(a.id)}">${ic('trash', 14)} 删除</button></div></td></tr>`).join('')}</tbody></table></div>`;
  }
  function foodsTab() {
    const list = S().content.foods;
    const catMap = new Map(D.FOOD_CATEGORIES.map((c) => [c.id, c]));
    return `<div class="admin-section-head"><div><span class="eyebrow eyebrow--orange">食物数据库</span><h2>饮食估算的“食材小仓库”</h2><p>共 ${list.length} 个条目，${list.filter((f) => f.active !== false).length} 个上架。这里维护的是示意性每份估算值，不是实验室营养成分表。</p></div><button type="button" class="btn btn--primary" data-action="admin-new-food">${ic('plus', 17)} 新增食物</button></div>
      <div class="admin-table-wrap"><table class="admin-table admin-table--foods"><thead><tr><th>食物</th><th>类别</th><th>一份描述</th><th>上架</th><th>操作</th></tr></thead><tbody>${list.map((f) => { const cat = catMap.get(f.category); return `<tr><td><strong>${esc(f.emoji || '🍽️')} ${esc(f.name)}</strong></td><td>${esc(cat ? cat.label : f.category)}</td><td>${esc(f.servingLabel || '')} <small class="table-sub">约 ${esc(f.grams || 0)} g</small></td><td><span class="status-pill ${f.active === false ? 'status-pill--off' : 'status-pill--on'}">${f.active === false ? '已下架' : '已上架'}</span></td><td><div class="admin-row-actions"><button type="button" class="btn btn--soft btn--tiny" data-action="admin-edit-food" data-id="${attr(f.id)}">${ic('edit', 14)} 编辑</button><button type="button" class="btn btn--ghost btn--tiny" data-action="admin-toggle-active" data-kind="foods" data-id="${attr(f.id)}">${f.active === false ? '上架' : '下架'}</button><button type="button" class="btn btn--ghost btn--tiny btn--danger-text" data-action="admin-delete-food" data-id="${attr(f.id)}">${ic('trash', 14)} 删除</button></div></td></tr>`; }).join('')}</tbody></table></div>`;
  }
  function questionsTab() {
    const list = S().content.symptoms;
    return `<div class="admin-section-head"><div><span class="eyebrow eyebrow--orange">自测题目</span><h2>身体信号选项</h2><p>这里维护风险自测第 1 步的选项、其他可能原因以及对应的科普方向权重。停用的题目不再显示；删除已有题目不影响历史评估。</p></div><button type="button" class="btn btn--primary" data-action="admin-new-question">${ic('plus', 17)} 新增题目</button></div>
      <div class="admin-lock-note">${ic('lock', 16)} <span><strong>系统锁定项：</strong>“立即急诊”的 6 个红色警示和“建议尽快就医”的 5 个提示是安全底线，不在后台开放编辑或删除。</span></div>
      <div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>题目</th><th>其他可能原因</th><th>科普方向</th><th>状态</th><th>操作</th></tr></thead><tbody>${list.map((q) => `<tr><td><strong>${esc(q.icon || '💭')} ${esc(q.label)}</strong><small class="table-sub">${esc(q.hint || '')}</small></td><td class="admin-table__truncate">${esc(q.otherCauses || '—')}</td><td><div class="admin-dir-tags">${Object.keys(q.vitamins || {}).map((id) => { const v = S().content.vitamins.find((x) => x.id === id); return `<span>${esc(v ? v.name : id)} ${esc(q.vitamins[id])}</span>`; }).join('') || '<span class="muted">无</span>'}</div></td><td><span class="status-pill ${q.active === false ? 'status-pill--off' : 'status-pill--on'}">${q.active === false ? '已停用' : '已启用'}</span></td><td><div class="admin-row-actions"><button type="button" class="btn btn--soft btn--tiny" data-action="admin-edit-question" data-id="${attr(q.id)}">${ic('edit', 14)} 编辑</button><button type="button" class="btn btn--ghost btn--tiny" data-action="admin-toggle-active" data-kind="symptoms" data-id="${attr(q.id)}">${q.active === false ? '启用' : '停用'}</button><button type="button" class="btn btn--ghost btn--tiny btn--danger-text" data-action="admin-delete-question" data-id="${attr(q.id)}">${ic('trash', 14)} 删除</button></div></td></tr>`).join('')}</tbody></table></div>`;
  }
  function rulesTab() {
    const list = S().content.riskRules;
    const factorLabel = { diet: '饮食', sun: '日晒', conditions: '疾病', meds: '用药', stage: '孕哺' };
    return `<div class="admin-section-head"><div><span class="eyebrow eyebrow--orange">风险规则</span><h2>科普方向匹配规则</h2><p>共 ${list.length} 条，${list.filter((r) => r.active !== false).length} 条启用。规则只影响“值得关注的方向”及排序，不是诊断，也不向用户显示权重。</p></div><button type="button" class="btn btn--primary" data-action="admin-new-rule">${ic('plus', 17)} 新增规则</button></div>
      <div class="admin-lock-note">${ic('lock', 16)} <span><strong>安全底线由代码固定：</strong>胸痛、呼吸困难、晕厥、严重出血、突然视力下降、肢体无力/言语不清、抽搐等会直接触发“请立即就医”，不受本页规则是否启用影响。</span></div>
      <div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>触发线索</th><th>科普方向（权重）</th><th>解释</th><th>状态</th><th>操作</th></tr></thead><tbody>${list.map((r) => `<tr><td><span class="rule-factor">${esc(factorLabel[r.factor] || r.factor)}</span><strong>${esc(E.optionLabel(r.factor, r.value))}</strong></td><td><div class="admin-dir-tags">${Object.keys(r.vitamins || {}).map((id) => { const v = S().content.vitamins.find((x) => x.id === id); return `<span>${esc(v ? v.name : id)} ${esc(r.vitamins[id])}</span>`; }).join('') || '<span class="muted">无</span>'}</div></td><td class="admin-table__truncate">${esc(r.reason || '')}</td><td><span class="status-pill ${r.active === false ? 'status-pill--off' : 'status-pill--on'}">${r.active === false ? '已停用' : '已启用'}</span></td><td><div class="admin-row-actions"><button type="button" class="btn btn--soft btn--tiny" data-action="admin-edit-rule" data-id="${attr(r.id)}">${ic('edit', 14)} 编辑</button><button type="button" class="btn btn--ghost btn--tiny" data-action="admin-toggle-active" data-kind="rules" data-id="${attr(r.id)}">${r.active === false ? '启用' : '停用'}</button><button type="button" class="btn btn--ghost btn--tiny btn--danger-text" data-action="admin-delete-rule" data-id="${attr(r.id)}">${ic('trash', 14)} 删除</button></div></td></tr>`).join('')}</tbody></table></div>`;
  }
  function feedbackTab() {
    const all = S().feedbacks;
    const filter = ['all', 'new', 'in_progress', 'resolved'].includes(ui.admin.feedbackFilter) ? ui.admin.feedbackFilter : 'all';
    const counts = { all: all.length, new: all.filter((f) => f.status === 'new').length, in_progress: all.filter((f) => f.status === 'in_progress').length, resolved: all.filter((f) => f.status === 'resolved').length };
    const filters = [['all', '全部'], ['new', '新反馈'], ['in_progress', '处理中'], ['resolved', '已处理']].map(([id, label]) => `<button type="button" class="filter-chip ${filter === id ? 'is-active' : ''}" data-action="admin-feedback-filter" data-filter="${id}">${label} <b>${counts[id]}</b></button>`).join('');
    const list = filter === 'all' ? all : all.filter((f) => f.status === filter);
    const cards = list.length ? list.map((f) => `<article class="admin-fb-card"><div class="admin-fb-card__head"><div><span class="fb-type">${esc(f.type || '使用建议')}</span>${f.topic ? `<span class="fb-topic">${esc(f.topic)}</span>` : ''}<span class="status-pill status-pill--${f.status === 'resolved' ? 'on' : f.status === 'in_progress' ? 'draft' : 'new'}">${esc(FEEDBACK_STATUS[f.status] || '新反馈')}</span></div><button type="button" class="icon-btn icon-btn--danger" data-action="admin-feedback-delete" data-id="${attr(f.id)}" title="删除反馈" aria-label="删除反馈">${ic('trash', 17)}</button></div><p class="admin-fb-card__message">${U.nl2br(f.message)}</p><p class="admin-fb-card__meta">${ic('clock', 13)} ${esc(logDate(f.createdAt))}${f.contact ? ` · 联系方式：${esc(f.contact)}` : ' · 未留联系方式'}</p><form class="admin-fb-form" data-form="feedback-update" data-id="${attr(f.id)}"><div class="form-row form-row--inline"><label class="field-label" for="fb-status-${attr(f.id)}">处理状态</label><select class="input input--small" id="fb-status-${attr(f.id)}" name="status"><option value="new" ${f.status === 'new' ? 'selected' : ''}>新反馈</option><option value="in_progress" ${f.status === 'in_progress' ? 'selected' : ''}>处理中</option><option value="resolved" ${f.status === 'resolved' ? 'selected' : ''}>已处理</option></select></div><div class="form-row"><label class="field-label" for="fb-reply-${attr(f.id)}">管理员备注 / 回复（仅保存在本机，不会发送给用户）</label><textarea class="input textarea" id="fb-reply-${attr(f.id)}" name="reply" rows="2" maxlength="600" placeholder="记录核对来源、处理结果或回复内容。">${esc(f.reply || '')}</textarea></div><div class="admin-fb-form__foot"><span class="local-tag">${ic('lock', 12)} 本地演示反馈，未真实发送回复</span><button type="submit" class="btn btn--soft btn--small">保存处理</button></div></form></article>`).join('') : `<div class="empty-state empty-state--small"><div class="empty-state__art">📮</div><h3>${all.length ? '这个状态下没有反馈' : '还没有用户反馈'}</h3><p>${all.length ? '换个筛选条件看看。' : '可以到前台“意见反馈与内容纠错”提交一条，管理员就能在这里看到并处理。'}</p>${VS.link('/feedback', `去提交一条演示反馈 ${ic('arrowRight', 15)}`, 'btn btn--soft btn--small')}</div>`;
    return `<div class="admin-section-head"><div><span class="eyebrow eyebrow--orange">用户反馈与内容纠错</span><h2>反馈处理台</h2><p>你在这里看到的是当前浏览器本机的反馈，其他设备/用户看不到。修改状态和回复只会保存在本机。</p></div><div class="filter-chips">${filters}</div></div><div class="admin-fb-list">${cards}</div>`;
  }

  // ---------- 管理后台入口与外壳 ----------
  P.admin = (ctx) => {
    if (!ui.admin.entered) {
      try { if (sessionStorage.getItem('vitaminStar.adminEntered') === '1') ui.admin.entered = true; } catch { /* ignore */ }
    }
    if (ui._adminSeenToken !== ctx.token) {
      ui._adminSeenToken = ctx.token;
      const tab = ctx.query.get('tab'); if (tab) setTab(tab);
    }
    if (!ui.admin.entered) {
      const html = `<div class="page admin-page"><section class="admin-gate"><div class="container"><div class="admin-gate__card"><div class="admin-gate__art" aria-hidden="true"><span>🛠️</span><i>🌱</i><b>✦</b></div><span class="eyebrow eyebrow--orange">管理后台 · 本地演示</span><h1>欢迎来到管理小工坊</h1><p>这里是“维他星”第一版的管理员演示入口。你可以编辑维生素资料、发布/撤回科普文章、维护食物数据库、调整自测题目和科普方向规则，以及处理用户反馈。</p><div class="admin-gate__notice">${ic('info', 20)}<div><strong>这是本地演示后台，不是正式的后台安全系统。</strong><p>所有修改只保存在当前浏览器本机（localStorage），不会同步给其他用户；刷新后仍在这里，换设备就看不到。正式版必须接入登录、角色权限、服务端存储与审计。</p></div></div><ul class="gate-list"><li>${ic('check', 16)} 所有内容可撤回；文章支持发布更正说明</li><li>${ic('check', 16)} 紧急就医规则与参考值表为系统固定，后台不可关闭或误改</li><li>${ic('check', 16)} 恢复初始演示内容不会删除你的健康记录</li></ul><div class="admin-gate__actions"><button type="button" class="btn btn--primary btn--lg" data-action="admin-enter">${ic('settings', 18)} 进入演示后台</button>${VS.link('/', `返回前台 ${ic('arrowRight', 16)}`, 'btn btn--ghost')}</div></div></div></section></div>`;
      return { title: '管理后台（演示）', html };
    }
    const c = S().content;
    const counts = { vitamins: c.vitamins.length, articles: c.articles.length, foods: c.foods.length, questions: c.symptoms.length, rules: c.riskRules.length, feedback: S().feedbacks.filter((f) => f.status === 'new').length };
    const sidebar = ADMIN_TABS.map((t) => `<button type="button" class="admin-nav-item ${ui.admin.tab === t.id ? 'is-active' : ''}" data-action="admin-tab" data-tab="${t.id}">${ic(t.icon, 18)}<span>${t.label}</span>${counts[t.id] !== undefined ? `<b>${counts[t.id]}</b>` : ''}</button>`).join('');
    let content = '';
    if (ui.admin.tab === 'vitamins') content = vitaminsTab();
    else if (ui.admin.tab === 'articles') content = articlesTab();
    else if (ui.admin.tab === 'foods') content = foodsTab();
    else if (ui.admin.tab === 'questions') content = questionsTab();
    else if (ui.admin.tab === 'rules') content = rulesTab();
    else if (ui.admin.tab === 'feedback') content = feedbackTab();
    else content = overviewTab();
    const html = `<div class="page admin-page admin-page--app">
      <div class="admin-demo-banner"><div class="container">${ic('info', 16)} <span><strong>本地演示后台：</strong>更改只保存在当前浏览器，不会同步给其他用户，也不是正式的后台安全系统。</span><button type="button" class="text-link" data-action="admin-exit">返回前台 ${ic('arrowRight', 13)}</button></div></div>
      <div class="container admin-app-layout">
        <aside class="admin-sidebar"><div class="admin-sidebar__brand"><img src="assets/img/logo.svg" width="40" height="40" alt=""><div><strong>管理小工坊</strong><small>维他星 · 原型 v${esc(D.META.version)}</small></div></div><nav class="admin-nav" aria-label="后台功能">${sidebar}</nav><div class="admin-sidebar__foot"><div class="admin-local-chip">${ic('lock', 13)} 本机演示</div><p>内容仅用于科普，不能替代专业诊疗。</p><button type="button" class="text-link" data-action="admin-exit">${ic('arrowLeft', 14)} 返回前台</button></div></aside>
        <div class="admin-main"><div class="admin-mobile-tabs">${ADMIN_TABS.map((t) => `<button type="button" class="${ui.admin.tab === t.id ? 'is-active' : ''}" data-action="admin-tab" data-tab="${t.id}">${ic(t.icon, 16)} ${t.label}</button>`).join('')}</div>${content}</div>
      </div>
    </div>`;
    return { title: '管理后台（演示）', html };
  };
})(window);
