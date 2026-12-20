/* 维他星 · 风险自测与评估结果页
 * 安全底线：紧急信号在引擎中硬编码优先；问卷不输出“你缺某维生素”，不提供补剂名称/剂量/品牌。
 */
(function (root) {
  'use strict';
  const VS = root.VS, D = VS.D, E = VS.E, store = VS.store, U = VS.U;
  const { esc, attr, icon: ic, vitAvatar } = U;
  const S = VS.S, ui = VS.ui, P = VS.pages, A = VS.actions;
  const { safeColor } = VS;

  const STEP_LABELS = [
    { n: 1, name: '身体信号', icon: 'eye' }, { n: 2, name: '关于你', icon: 'user' },
    { n: 3, name: '生活方式', icon: 'sun' }, { n: 4, name: '健康背景', icon: 'stethoscope' },
  ];

  function newAssessmentDraft() {
    return {
      _token: null, started: false, step: 1, consentChecked: false,
      age: '', sex: '', stage: 'none', symptoms: [], redFlags: [], urgentFlags: [],
      diet: [], sun: '', conditions: [], meds: [], otherConditions: '', otherMeds: '', notes: '', error: '', demo: false,
    };
  }
  function demoDraft() {
    return {
      ...newAssessmentDraft(), age: '32', sex: 'female', stage: 'none',
      symptoms: ['fatigue', 'bleeding_gums'], diet: ['low_veg_fruit', 'low_wholegrain'],
      sun: 'rare', conditions: [], meds: [], notes: '示例数据：最近加班多、蔬菜吃得少，刷牙偶尔牙龈出血。', demo: true,
    };
  }
  function ensureDraft(ctx) {
    if (!ui.assessment) ui.assessment = newAssessmentDraft();
    const draft = ui.assessment;
    if (draft._token !== ctx.token) {
      ui.assessment = newAssessmentDraft();
      const fresh = ui.assessment;
      fresh._token = ctx.token;
      const sym = ctx.query.get('symptom');
      if (sym && S().content.symptoms.some((s) => s.id === sym && s.active !== false)) fresh.symptoms = [sym];
      return fresh;
    }
    return draft;
  }
  function selectedLabels(ids, factorKey) {
    const g = D.FACTOR_GROUPS.find((x) => x.key === factorKey);
    return ids.map((id) => {
      if (factorKey === 'symptoms') { const s = S().content.symptoms.find((x) => x.id === id); return s ? s.label : id; }
      const o = g && g.options.find((x) => x.id === id);
      return o ? o.label : id;
    });
  }
  function stageLabel(id) { const s = D.STAGE_OPTIONS.find((x) => x.id === id); return s ? s.label : ''; }

  function asideSummary(draft) {
    const symptomNames = selectedLabels(draft.symptoms, 'symptoms');
    const dietNames = selectedLabels(draft.diet, 'diet');
    const condNames = selectedLabels(draft.conditions, 'conditions');
    const medNames = selectedLabels(draft.meds, 'meds');
    const sunOpt = (D.FACTOR_GROUPS.find((x) => x.key === 'sun').options.find((x) => x.id === draft.sun) || {}).label || '未选择';
    const rows = [
      { step: 1, label: '身体信号', value: draft.redFlags.length ? `已勾选 ${draft.redFlags.length} 项紧急信号` : (symptomNames.length ? symptomNames.join('、') : '暂未勾选（也可以没有）') },
      { step: 2, label: '关于你', value: draft.age !== '' || draft.sex ? `${draft.age || '—'} 岁 · ${draft.sex === 'male' ? '男' : draft.sex === 'female' ? '女' : '性别不透露'} · ${stageLabel(draft.stage)}` : '还没填写' },
      { step: 3, label: '生活方式', value: `${dietNames.length ? '饮食线索 ' + dietNames.length + ' 条' : '未选饮食线索'} · 日晒：${sunOpt}` },
      { step: 4, label: '健康背景', value: `${condNames.length ? '疾病 ' + condNames.length + ' 项' : '未选基础疾病'} · ${medNames.length ? '用药 ' + medNames.length + ' 项' : '未选长期用药'}` },
    ];
    return `<aside class="wizard-aside">
      <div class="aside-card aside-card--summary">
        <span class="eyebrow eyebrow--orange">已经选了什么</span>
        <h2>你的小调查进度</h2>
        <div class="summary-stack">${rows.map((r) => `<div class="summary-row ${draft.step === r.step ? 'is-current' : ''}"><span class="summary-row__num">${draft.step > r.step ? ic('check', 14) : r.step}</span><div><strong>${r.label}</strong><p>${esc(r.value)}</p></div></div>`).join('')}</div>
      </div>
      <div class="aside-card aside-card--safety">
        <span class="eyebrow eyebrow--red">请放心</span>
        <h2>我们不会做的事</h2>
        <div class="aside-fact"><span class="aside-fact__icon">${ic('shield', 18)}</span><p><strong>不给你“确诊”</strong><small>结果只列可能相关的科普方向。</small></p></div>
        <div class="aside-fact"><span class="aside-fact__icon">${ic('shield', 18)}</span><p><strong>不推荐补剂</strong><small>不会告诉你买什么、吃几粒。</small></p></div>
        <div class="aside-fact"><span class="aside-fact__icon">${ic('lock', 18)}</span><p><strong>只存在本机</strong><small>不会自动上传到服务器。</small></p></div>
      </div>
    </aside>`;
  }

  function renderIntro() {
    return `<div class="page assessment-page">
      <section class="assess-hero">
        <div class="container assess-hero__inner">
          <div class="assess-hero__copy">
            <span class="kicker"><span class="kicker__dot"></span>风险自测 · 不是考试，也没有“标准答案”</span>
            <h1>先别猜，<br>我们一起<strong>慢慢看一看</strong></h1>
            <p>用 2 分钟，把最近的身体信号、饮食、日晒、年龄和用药整理一下。你会得到一份<strong>非诊断性的关注方向</strong>和下一步建议。</p>
            <div class="trust-row"><span>${ic('check', 15)} 不抽血</span><span>${ic('check', 15)} 不注册</span><span>${ic('check', 15)} 不卖补剂</span></div>
          </div>
          <div class="assess-hero__art" aria-hidden="true">
            <div class="assess-board"><span class="assess-board__clip"></span><span class="assess-board__star">✦</span><div class="assess-board__row"><b>1</b><span>最近的小信号</span><i>✓</i></div><div class="assess-board__row"><b>2</b><span>饮食和日晒</span><i>✓</i></div><div class="assess-board__row"><b>3</b><span>健康背景</span><i></i></div><div class="assess-board__result">${ic('sparkles', 20)} 获得关注方向</div></div>
            <span class="assess-hero__emoji assess-hero__emoji--1">🩺</span><span class="assess-hero__emoji assess-hero__emoji--2">🌱</span><span class="assess-hero__emoji assess-hero__emoji--3">🔎</span>
          </div>
        </div>
      </section>
      <section class="section section--tight">
        <div class="container assess-intro-grid">
          <div class="consent-card">
            <span class="eyebrow eyebrow--green">填写前的小约定</span>
            <h2>开始前，先约好三件事</h2>
            <div class="promise-list">
              <div class="promise-item"><span class="promise-item__num">1</span><div><strong>健康信息要先经过你同意</strong><p>点击开始即表示你同意我们把你填写的内容保存在<strong>当前浏览器本机</strong>，用于生成结果和保存历史。不会上传，也不会用于广告。</p></div></div>
              <div class="promise-item"><span class="promise-item__num">2</span><div><strong>结果是“关注方向”，不是“确诊”</strong><p>我们不输出“你缺维生素 X”，不推荐补剂、剂量或品牌。是否缺乏，需要医生或营养师结合面诊和必要的检查判断。</p></div></div>
              <div class="promise-item"><span class="promise-item__num">3</span><div><strong>你随时可以带走或删除</strong><p>在「我的记录 → 隐私与数据」可以导出或删除全部评估、饮食、日记和提醒；“同意”也可以随时撤回。</p></div></div>
            </div>
            <label class="check-line check-line--consent"><input type="checkbox" data-bind="assessment.consentChecked" ${ui.assessment.consentChecked ? 'checked' : ''}><span>我已阅读并同意<a href="${attr(VS.url('/privacy'))}" data-link data-path="/privacy" class="text-link">《隐私政策》</a>，同意在本机保存我填写的健康信息。</span></label>
            <p class="consent-fine">${ic('info', 14)} 请由家长/监护人陪同，或在成人帮助下填写；请不要填写姓名、电话、身份证号等能直接识别身份的信息。${store.hasConsent() ? '<br>你之前已同意过，本次可以继续；点击开始会更新同意时间。' : ''}</p>
            <div class="consent-actions">
              <button type="button" class="btn btn--primary btn--lg btn--wide" data-action="assess-start" ${ui.assessment.consentChecked ? '' : 'disabled'}>${ui.assessment.demo ? '同意并开始示例' : '同意并开始'} ${ic('arrowRight', 18)}</button>
              <button type="button" class="btn btn--ghost" data-action="assess-demo">没想好怎么填？用示例体验</button>
            </div>
          </div>
          <div class="assess-intro-side">
            <div class="intro-step-card"><span class="intro-step-card__head">${ic('list', 19)} 接下来会发生什么</span>
              <ol class="intro-step-list"><li><b>01</b><div><strong>身体信号</strong><small>先排查紧急情况，再勾选最近的小信号。</small></div></li><li><b>02</b><div><strong>关于你</strong><small>年龄、性别、备孕/孕哺状态。</small></div></li><li><b>03</b><div><strong>生活方式</strong><small>饮食模式、日晒情况。</small></div></li><li><b>04</b><div><strong>健康背景</strong><small>基础疾病、长期用药、其他需要医生留意的情况。</small></div></li></ol>
            </div>
            <div class="callout callout--danger">${ic('alertTriangle', 20)}<p><strong>先看这里：</strong>如果现在有胸痛、呼吸困难、晕厥、严重出血、突然视力下降、肢体无力、言语不清或意识异常，<strong>不要填写问卷</strong>，请立即拨打 120 或前往急诊。</p><a class="btn btn--danger btn--small" href="tel:120">${ic('phone', 15)} 拨打 120</a></div>
            <p class="assess-intro-foot">${ic('shield', 15)} 本工具不提供 AI 诊断，所有方向均由固定规则匹配。</p>
          </div>
        </div>
      </section>
    </div>`;
  }

  function factorOptionsHtml(group, bindPath, selected, variant) {
    return group.options.map((o) => {
      const active = Array.isArray(selected) ? selected.includes(o.id) : selected === o.id;
      const type = group.type === 'single' ? 'radio' : 'checkbox';
      const control = group.type === 'single' ? `data-bind="${bindPath}" value="${attr(o.id)}"` : `data-group="${bindPath}" value="${attr(o.id)}"`;
      return `<label class="factor-option factor-option--${type} ${active ? 'is-checked' : ''} ${variant || ''}"><input type="${type}" ${type === 'radio' ? 'name="' + attr(bindPath) + '"' : ''} ${control} ${active ? 'checked' : ''}><span class="factor-option__check">${active ? ic('check', 14) : ''}</span><span class="factor-option__text"><strong>${esc(o.label)}</strong>${o.desc ? `<small>${esc(o.desc)}</small>` : ''}</span></label>`;
    }).join('');
  }

  function stepBody(draft) {
    const content = S().content;
    if (draft.step === 1) {
      const red = content.urgentFlags || D.RED_FLAGS;
      const symptoms = content.symptoms.filter((s) => s.active !== false);
      return `<div class="wizard-card" data-step="1" id="wizard-card">
        <div class="wizard-card__head"><span class="eyebrow eyebrow--red">第 1 步 · 身体信号</span><h2>最近，身体有没有这些小信号？</h2><p>不用一次选很多，只选最近真实存在、持续了一段时间的。</p></div>
        <div class="urgent-check">
          <div class="urgent-check__head"><span class="urgent-check__icon">${ic('alertTriangle', 22)}</span><div><h3>先确认：有没有需要立即就医的情况？</h3><p>如果都没有，直接跳过下面这一块。勾选任何一项，下一步会直接显示紧急处理建议。</p></div></div>
          <div class="red-check-grid">${D.RED_FLAGS.map((f) => { const on = draft.redFlags.includes(f.id); return `<label class="red-check ${on ? 'is-checked' : ''}"><input type="checkbox" data-group="assessment.redFlags" value="${attr(f.id)}" ${on ? 'checked' : ''}><span class="red-check__box">${on ? ic('check', 14) : ''}</span><span><strong>${esc(f.label)}</strong><small>${esc(f.hint)}</small></span></label>`; }).join('')}</div>
          ${draft.redFlags.length ? `<div class="callout callout--danger urgent-inline">${ic('phone', 19)}<p><strong>你已经勾选了紧急信号：</strong>请不要等待问卷填写完，立即拨打 120 或前往最近急诊。你可以点击下面的按钮查看紧急处理建议，但不要因此延迟求助。</p><a class="btn btn--danger btn--small" href="tel:120">${ic('phone', 15)} 拨打 120</a></div>` : ''}
        </div>
        <div class="or-divider"><span>如果没有上述紧急情况，再看看最近的小信号</span></div>
        <div class="signal-option-grid">${symptoms.map((s) => { const on = draft.symptoms.includes(s.id); return `<label class="signal-option ${on ? 'is-checked' : ''}"><input type="checkbox" data-group="assessment.symptoms" value="${attr(s.id)}" ${on ? 'checked' : ''}><span class="signal-option__emoji">${esc(s.icon || '💭')}</span><span class="signal-option__text"><strong>${esc(s.label)}</strong><small>${esc(s.hint || '')}</small></span><span class="signal-option__tick">${on ? ic('check', 15) : ''}</span></label>`; }).join('')}</div>
        ${draft.symptoms.length ? `<p class="selected-note">${ic('check', 15)} 已选择 ${draft.symptoms.length} 个信号：${esc(selectedLabels(draft.symptoms, 'symptoms').join('、'))}。它们只是线索，不等于缺乏。</p>` : `<p class="selected-note selected-note--muted">${ic('info', 15)} 最近没有明显不适也可以不选，直接下一步。</p>`}
      </div>`;
    }
    if (draft.step === 2) {
      return `<div class="wizard-card" data-step="2" id="wizard-card">
        <div class="wizard-card__head"><span class="eyebrow eyebrow--orange">第 2 步 · 关于你</span><h2>让建议更贴近你的情况</h2><p>年龄、生理性别和孕哺状态会影响参考摄入量；性别只用于参考值，可以选择“不透露”。</p></div>
        <div class="form-row form-row--age"><label class="field-label" for="assess-age">年龄（周岁） <span class="required">必填</span></label><div class="input-affix"><input id="assess-age" class="input input--large" type="number" inputmode="numeric" min="0" max="120" step="1" placeholder="例如 32" data-bind="assessment.age" value="${attr(draft.age)}" aria-describedby="age-hint"><span>岁</span></div><small class="field-hint" id="age-hint">未满 1 岁请填 0。婴幼儿请由家长/监护人陪同填写，并咨询儿科医生。</small></div>
        <fieldset class="fieldset"><legend class="field-label">生理性别（只用于选择参考值） <span class="required">必填</span></legend><div class="choice-row">${[['female', '女', '使用女性参考值'], ['male', '男', '使用男性参考值'], ['unspecified', '不透露', '取男女中较高的参考值']].map(([id, lab, desc]) => `<label class="choice-pill ${draft.sex === id ? 'is-checked' : ''}"><input type="radio" name="assess-sex" data-bind="assessment.sex" value="${id}" ${draft.sex === id ? 'checked' : ''}><span><strong>${lab}</strong><small>${desc}</small></span><i>${draft.sex === id ? ic('check', 14) : ''}</i></label>`).join('')}</div></fieldset>
        <fieldset class="fieldset"><legend class="field-label">备孕 / 怀孕 / 哺乳状态</legend><div class="stage-grid">${D.STAGE_OPTIONS.map((s) => `<label class="choice-pill choice-pill--stage ${draft.stage === s.id ? 'is-checked' : ''}"><input type="radio" name="assess-stage" data-bind="assessment.stage" value="${attr(s.id)}" ${draft.stage === s.id ? 'checked' : ''}><span><strong>${esc(s.label)}</strong></span><i>${draft.stage === s.id ? ic('check', 14) : ''}</i></label>`).join('')}</div></fieldset>
        <div class="safe-note">${ic('heart', 18)}<p>这些信息只用于本次科普方向匹配。备孕、孕期和哺乳期朋友<b>不会</b>收到补剂剂量建议，我们会建议你让医生或营养师做个体化评估。</p></div>
      </div>`;
    }
    if (draft.step === 3) {
      const dietG = D.FACTOR_GROUPS.find((g) => g.key === 'diet');
      const sunG = D.FACTOR_GROUPS.find((g) => g.key === 'sun');
      return `<div class="wizard-card" data-step="3" id="wizard-card">
        <div class="wizard-card__head"><span class="eyebrow eyebrow--green">第 3 步 · 生活方式</span><h2>平时怎么吃、怎么晒太阳？</h2><p>没有“坏答案”。如实选最接近的，才有助于发现真正值得关注的膳食缺口。</p></div>
        <fieldset class="fieldset"><legend class="field-label">${esc(dietG.legend)}</legend><p class="field-hint">${esc(dietG.hint)}</p><div class="factor-grid">${factorOptionsHtml(dietG, 'assessment.diet', draft.diet)}</div></fieldset>
        <fieldset class="fieldset"><legend class="field-label">${esc(sunG.legend)} <span class="required">必选</span></legend><p class="field-hint">${esc(sunG.hint)}</p><div class="factor-grid factor-grid--sun">${factorOptionsHtml(sunG, 'assessment.sun', draft.sun, 'factor-option--sun')}</div></fieldset>
        <div class="safe-note">${ic('sun', 18)}<p>维D和日晒有关，但“多晒”不是越多越好。户外活动要避免晒伤；小婴儿应避免阳光直射。检测和补充由医生决定。</p></div>
      </div>`;
    }
    const condG = D.FACTOR_GROUPS.find((g) => g.key === 'conditions');
    const medsG = D.FACTOR_GROUPS.find((g) => g.key === 'meds');
    return `<div class="wizard-card" data-step="4" id="wizard-card">
      <div class="wizard-card__head"><span class="eyebrow eyebrow--blue">第 4 步 · 健康背景</span><h2>还有哪些情况，应该让医生知道？</h2><p>基础疾病和长期用药会影响营养素的吸收、代谢或需要量。勾选只是为了提醒你“就诊时要说”，不是诊断。</p></div>
      <fieldset class="fieldset"><legend class="field-label">${esc(condG.legend)}</legend><p class="field-hint">${esc(condG.hint)}</p><div class="factor-grid">${factorOptionsHtml(condG, 'assessment.conditions', draft.conditions)}</div>
        <div class="form-row form-row--inline"><label class="field-label" for="assess-other-cond">其他疾病情况 <span class="optional">选填</span></label><input id="assess-other-cond" class="input" type="text" maxlength="300" data-bind="assessment.otherConditions" value="${attr(draft.otherConditions)}" placeholder="例如：甲状腺功能减退，正在复查"></div>
      </fieldset>
      <fieldset class="fieldset"><legend class="field-label">${esc(medsG.legend)}</legend><p class="field-hint">${esc(medsG.hint)}</p><div class="factor-grid">${factorOptionsHtml(medsG, 'assessment.meds', draft.meds)}</div>
        <div class="form-row form-row--inline"><label class="field-label" for="assess-other-meds">其他药物或保健品 <span class="optional">选填</span></label><input id="assess-other-meds" class="input" type="text" maxlength="300" data-bind="assessment.otherMeds" value="${attr(draft.otherMeds)}" placeholder="例如：复合维生素片、钙片、中药，写上名称和大概频次"></div>
      </fieldset>
      <fieldset class="fieldset urgent-check urgent-check--soft"><legend class="field-label">还有这些需要尽快看医生的情况吗？ <span class="optional">可多选</span></legend><p class="field-hint">不选＝没有。若有，我们会把结果标为“建议尽快就医（非急诊）”。</p><div class="urgent-option-list">${D.URGENT_FLAGS.map((f) => { const on = draft.urgentFlags.includes(f.id); return `<label class="check-line check-line--urgent ${on ? 'is-checked' : ''}"><input type="checkbox" data-group="assessment.urgentFlags" value="${attr(f.id)}" ${on ? 'checked' : ''}><span>${esc(f.label)}</span></label>`; }).join('')}</div></fieldset>
      <div class="form-row"><label class="field-label" for="assess-notes">还有什么想补充的？ <span class="optional">选填</span></label><textarea id="assess-notes" class="input textarea" rows="3" maxlength="500" data-bind="assessment.notes" placeholder="例如：症状持续了多久、最近是否节食或生病……请不要填写姓名、电话等身份信息。">${esc(draft.notes)}</textarea></div>
      <div class="submit-reminder">${ic('shield', 19)}<p><strong>点击“生成评估结果”即表示：</strong>你同意将本次填写保存在本机「我的记录」。结果不是诊断，不提供补剂推荐；你可随时在「我的记录」导出或删除。</p></div>
    </div>`;
  }

  P.assessment = (ctx) => {
    const draft = ensureDraft(ctx);
    if (!draft.started) {
      const oldDemo = ui.assessment.demo;
      if (!oldDemo && !ui.assessment.consentChecked) ui.assessment.consentChecked = false;
      return { title: '风险自测', html: renderIntro() };
    }
    const stepsTop = STEP_LABELS.map((s) => `<div class="wizard-step ${draft.step === s.n ? 'is-current' : draft.step > s.n ? 'is-done' : ''}"><span class="wizard-step__num">${draft.step > s.n ? ic('check', 14) : s.n}</span><span class="wizard-step__name">${s.name}</span></div>`).join('');
    const isLast = draft.step === 4;
    const isRed = draft.step === 1 && draft.redFlags.length > 0;
    const nextLabel = draft.step === 1 ? (isRed ? '查看紧急处理建议' : '下一步：关于你') : draft.step === 2 ? '下一步：生活方式' : draft.step === 3 ? '下一步：健康背景' : '生成我的评估结果';
    const footer = `<div class="wizard-foot">
      <div class="wizard-foot__left">${draft.step > 1 ? `<button type="button" class="btn btn--ghost" data-action="assess-prev">${ic('arrowLeft', 17)} 上一步</button>` : `<button type="button" class="btn btn--ghost" data-action="assess-restart">${ic('reset', 16)} 重新开始</button>`}</div>
      <div class="wizard-foot__right"><span class="wizard-foot__hint">${draft.step === 1 && isRed ? '将跳过剩余步骤，直接给出紧急建议' : '填写内容只保存在本机'}</span><button type="button" class="btn ${isRed ? 'btn--danger' : 'btn--primary'} btn--lg" data-action="assess-next">${esc(nextLabel)} ${ic(isRed ? 'phone' : isLast ? 'sparkles' : 'arrowRight', 18)}</button></div>
    </div>`;
    const html = `<div class="page assessment-page assessment-page--wizard">
      <section class="wizard-top"><div class="container">
        <div class="wizard-top__head"><div><span class="kicker"><span class="kicker__dot"></span>风险自测 · 第 ${draft.step} 步，共 4 步</span><h1>${draft.step === 1 ? '先听听身体的声音' : draft.step === 2 ? '再多了解你一点点' : draft.step === 3 ? '看看每天的生活习惯' : '最后，补充健康背景'}</h1></div><div class="wizard-top__side"><span class="privacy-chip">${ic('lock', 14)} 仅保存在本机</span><button type="button" class="text-link" data-action="assess-restart">退出并重新开始</button></div></div>
        <div class="wizard-steps" aria-label="填写进度">${stepsTop}</div>
        <div class="wizard-progress" role="progressbar" aria-label="自测进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${draft.step * 25}"><span style="width:${draft.step * 25}%"></span></div>
      </div></section>
      <section class="section section--tight"><div class="container wizard-layout">
        <div class="wizard-main">
          ${stepBody(draft)}
          ${draft.error ? `<div class="form-error form-error--box" role="alert">${ic('alert', 18)} ${esc(draft.error)}</div>` : ''}
          ${footer}
          <p class="wizard-disclaimer">${ic('shield', 15)} 内容仅供科普，不能替代专业诊疗。结果不等于确诊，不提供补剂名称、剂量或品牌。</p>
        </div>
        ${asideSummary(draft)}
      </div></section>
    </div>`;
    return { title: '风险自测', html };
  };

  function ageValue(v) {
    const s = String(v === null || v === undefined ? '' : v).trim();
    if (!/^\d+$/.test(s)) return null;
    const n = Number(s);
    return (Number.isInteger(n) && n >= 0 && n <= 120) ? n : null;
  }
  function validateStep(draft) {
    if (draft.step === 2) {
      if (ageValue(draft.age) === null) return '请填写 0–120 之间的整数年龄。';
      if (!['male', 'female', 'unspecified'].includes(draft.sex)) return '请选择生理性别，或选择“不透露”。';
      if (!D.STAGE_OPTIONS.some((s) => s.id === draft.stage)) draft.stage = 'none';
    }
    if (draft.step === 3) {
      if (!D.FACTOR_GROUPS.find((g) => g.key === 'sun').options.some((o) => o.id === draft.sun)) return '请选择一个最接近的日晒情况。';
    }
    return '';
  }
  function toAnswers(draft) {
    return {
      age: ageValue(draft.age), sex: draft.sex, stage: draft.stage,
      symptoms: draft.symptoms, diet: draft.diet, sun: draft.sun, conditions: draft.conditions, meds: draft.meds,
      redFlags: draft.redFlags, urgentFlags: draft.urgentFlags,
      otherConditions: draft.otherConditions, otherMeds: draft.otherMeds, notes: draft.notes,
    };
  }
  function finishAssessment(draft) {
    const result = E.evaluateAssessment(toAnswers(draft), S().content, D.META);
    const saved = store.addAssessment(result);
    const finalResult = saved.item || result;
    ui.lastResult = finalResult;
    ui.assessment = null;
    VS.go('/result?id=' + encodeURIComponent(finalResult.id));
  }

  A['assess-start'] = () => {
    const draft = ui.assessment;
    if (!draft) return;
    if (!draft.consentChecked) { VS.toast('请先勾选同意，才能开始自测。', 'warn'); return; }
    if (!store.hasConsent()) store.grantConsent();
    draft.started = true; draft.step = 1; draft.error = '';
    VS.refreshCurrent(); window.scrollTo(0, 0);
  };
  A['assess-demo'] = () => {
    const token = ui.routeToken;
    ui.assessment = { ...demoDraft(), _token: token };
    VS.refreshCurrent(); window.scrollTo(0, 0);
    VS.toast('示例已填入。勾选同意后开始体验；不勾选则不会保存。', 'info');
  };
  A['assess-restart'] = () => {
    VS.confirmModal({
      title: '重新开始填写？', message: '当前已填但还没提交的内容会清空。已经保存到本机的评估记录不受影响。', confirmLabel: '清空并重新开始', iconName: 'reset',
      onConfirm: () => {
        const token = ui.routeToken;
        ui.assessment = { ...newAssessmentDraft(), _token: token };
        VS.refreshCurrent(); window.scrollTo(0, 0);
      },
    });
  };
  A['assess-prev'] = () => {
    const draft = ui.assessment; if (!draft || draft.step <= 1) return;
    draft.step -= 1; draft.error = ''; VS.refreshCurrent(); window.scrollTo(0, 0);
  };
  A['assess-next'] = () => {
    const draft = ui.assessment; if (!draft) return;
    const err = validateStep(draft);
    if (err) { draft.error = err; VS.refreshCurrent(); VS.toast(err, 'warn'); window.scrollTo(0, 0); return; }
    draft.error = '';
    if (draft.step === 1 && draft.redFlags.length > 0) { finishAssessment(draft); return; }
    if (draft.step >= 4) { finishAssessment(draft); return; }
    draft.step += 1; VS.refreshCurrent(); window.scrollTo(0, 0);
  };
  A['assess-submit'] = () => {
    const draft = ui.assessment; if (!draft) return;
    const err = validateStep({ ...draft, step: 2 }) || validateStep({ ...draft, step: 3 });
    if (err) { draft.error = err; VS.refreshCurrent(); VS.toast(err, 'warn'); return; }
    if (!store.hasConsent()) { VS.toast('保存前需要先同意隐私说明。', 'warn'); return; }
    finishAssessment(draft);
  };

  // ================= 结果页 =================
  const LEVEL_NAMES = { emergency: '请立即就医', urgent: '建议尽快就医', evaluation: '建议评估', low: '暂未发现明显风险信号' };
  VS.LEVEL_NAMES = LEVEL_NAMES;

  function questionForVitamin(id) {
    return {
      a: '我的肝脏、胃肠吸收和孕哺情况是否影响维A？需要查血清视黄醇吗？',
      d: '我的日晒和饮食是否可能影响维D？需要查25-羟维生素D吗？什么时候复查？',
      b12: '是否需要同时检查血常规、维B12和叶酸？如果结果在临界值怎么办？',
      folate: '是否需要查叶酸、维B12和血常规？我现在的叶酸补充方案合适吗？',
      c: '我的牙龈出血是否需要先看牙医、查血常规或凝血？',
      b2: '我的口角炎/舌炎是否还需要排查缺铁、口腔感染或其他原因？',
      b6: '我需要评估长期用药与维B6的关系吗？是否要避免含维B6的复合补剂？',
      b1: '我的饮食或饮酒习惯是否影响维B1？神经或心脏症状需要哪些检查？',
      niacin: '我的皮肤、消化道或神经症状需要排查哪些原因？',
      e: '我的脂肪吸收情况是否需要评估？维E补充是否适合我？',
      k: '我的出血倾向和用药（如华法林）需要注意什么？需要查凝血功能吗？',
    }[id] || '';
  }
  VS.buildQuestions = (result) => {
    const qs = [
      '根据我的症状、饮食和用药情况，可能和哪些原因有关？需要做哪些检查？',
      '这些检查有什么意义和局限？什么时候能出结果，需要复查吗？',
      '我目前正在使用的药物/保健品会不会影响检查结果或营养素代谢？需要调整吗？',
      '在结果出来前，我能做哪些安全的饮食调整？是否需要补充任何维生素？',
    ];
    if (result) {
      for (const d of result.directions || []) {
        const q = questionForVitamin(d.id);
        if (q && !qs.includes(q)) qs.push(q);
      }
      if ((result.answers.conditions || []).length || (result.answers.meds || []).length) {
        qs.push('我的基础疾病和长期用药，需要怎样安排营养相关的复查和随访？');
      }
      if (!qs.some((q) => q.includes('真的需要检测'))) qs.push('根据我的情况，是否真的需要检测维生素？哪些项目可能没有必要？');
    } else {
      qs.push('根据我的情况，是否真的需要检测维生素？哪些项目可能没有必要？');
    }
    return Array.from(new Set(qs));
  };

  function summaryLineList(arr, empty = '未填写') {
    return arr && arr.length ? arr.join('；') : empty;
  }
  VS.buildSummaryText = (r) => {
    const a = r.answers || {};
    const sexText = a.sex === 'male' ? '男' : a.sex === 'female' ? '女' : '不透露';
    const stageText = stageLabel(a.stage || 'none') || '未填写';
    const factorLabels = (key, ids) => {
      const g = D.FACTOR_GROUPS.find((x) => x.key === key);
      return (ids || []).map((id) => { const o = g && g.options.find((x) => x.id === id); return o ? o.label : id; });
    };
    const lines = [];
    lines.push('维他星 · 就诊沟通摘要（非诊断）');
    lines.push('========================================');
    lines.push(`生成时间：${E.formatDateTime(r.generatedAt)}`);
    lines.push(`评估提示：${r.title}（${r.badge}）`);
    lines.push(r.subtitle);
    lines.push('');
    lines.push('【基本信息】');
    lines.push(`年龄：${a.age === null || a.age === undefined ? '未填写' : a.age + ' 周岁'}；生理性别：${sexText}；备孕/孕哺状态：${stageText}`);
    lines.push(`最近的身体信号：${summaryLineList(r.selectedSymptomLabels, '未勾选特定信号')}`);
    if ((r.redFlagLabels || []).length) lines.push(`紧急信号：${r.redFlagLabels.join('；')}`);
    if ((r.urgentFlagLabels || []).length) lines.push(`需要尽快就医的情况：${r.urgentFlagLabels.join('；')}`);
    lines.push('');
    lines.push('【生活方式与健康背景】');
    lines.push(`饮食模式：${summaryLineList(factorLabels('diet', a.diet), '未选特殊饮食线索')}`);
    const sunOpt = D.FACTOR_GROUPS.find((x) => x.key === 'sun').options.find((x) => x.id === a.sun);
    lines.push(`日晒情况：${sunOpt ? sunOpt.label : '未填写'}`);
    lines.push(`基础疾病：${summaryLineList(factorLabels('conditions', a.conditions), '未选')}${a.otherConditions ? '；其他：' + a.otherConditions : ''}`);
    lines.push(`长期用药/保健品：${summaryLineList(factorLabels('meds', a.meds), '未选')}${a.otherMeds ? '；其他：' + a.otherMeds : ''}`);
    if (a.notes) lines.push(`补充说明：${a.notes}`);
    lines.push('');
    lines.push('【值得与医生/营养师讨论的科普方向】');
    if ((r.directions || []).length) {
      lines.push('（以下只代表可能相关的科普方向，不是诊断，也不是缺乏概率；排序用于阅读优先级。）');
      r.directions.forEach((d, i) => {
        lines.push(`${i + 1}. ${d.name}（${d.code}）`);
        (d.reasons || []).forEach((reason) => lines.push(`   - [${reason.kind === 'symptom' ? '你选的信号' : '背景线索'}] ${reason.label}：${reason.detail}`));
      });
    } else {
      lines.push('暂无匹配到的具体维生素方向。');
    }
    lines.push('');
    lines.push('【需要专业人员一起关注的情况】');
    if ((r.professionalReasons || []).length) r.professionalReasons.forEach((p) => lines.push(`- ${p.label}：${p.detail}`));
    else lines.push('本次未标记额外的高风险背景。');
    if ((r.otherCauses || []).length) {
      lines.push('');
      lines.push('【也要一起考虑的其他可能原因】');
      r.otherCauses.forEach((x) => lines.push('- ' + x));
    }
    lines.push('');
    lines.push('【建议就诊科室】');
    lines.push((r.departments && r.departments.list || []).join('、') || '全科医学科');
    lines.push('');
    lines.push('【下一步】');
    (r.nextSteps || []).forEach((s, i) => lines.push(`${i + 1}. ${s}`));
    lines.push('');
    lines.push('【就诊时可以问的问题】');
    VS.buildQuestions(r).forEach((q, i) => lines.push(`${i + 1}. ${q}`));
    lines.push('');
    lines.push('【重要说明】');
    lines.push(r.disclaimer || '本结果不是诊断，不提供补剂名称、剂量或品牌，不能代替医生面诊和必要的检查。');
    lines.push('如出现胸痛、呼吸困难、晕厥、严重出血、突然视力下降、肢体无力、言语不清、意识异常，请立即拨打 120 或前往急诊。');
    return lines.join('\n');
  };

  A['export-summary'] = (el) => {
    const id = el.dataset.id;
    const r = id ? store.getAssessment(id) : (ui.lastResult && store.getAssessment(ui.lastResult.id)) || store.getAssessment();
    if (!r) { VS.toast('还没有可以导出的评估结果，请先完成一次自测。', 'warn'); return; }
    const date = E.todayISO().replace(/-/g, '');
    U.downloadBlob(`维他星-就诊沟通摘要-${date}.txt`, '\uFEFF' + VS.buildSummaryText(r) + '\n', 'text/plain;charset=utf-8');
    VS.toast('摘要已导出为 TXT 文件。');
  };

  function directionCard(d, i) {
    const rows = (d.reasons || []).map((r) => `<li><span class="reason-tag reason-tag--${r.kind}">${r.kind === 'symptom' ? '你选的信号' : '背景线索'}</span><div><strong>${esc(r.label)}</strong><p>${esc(r.detail)}</p></div></li>`).join('');
    return `<article class="direction-card" style="--accent:${safeColor(d.color)};--soft:${safeColor(d.soft, '#FFF3E7')}">
      <div class="direction-card__top">
        <span class="direction-card__rank">${String(i + 1).padStart(2, '0')}</span>
        ${vitAvatar(d, 'md')}
        <div class="direction-card__title"><small>可能相关的科普方向</small><h3>${esc(d.name)}</h3></div>
        ${VS.link('/vitamins/' + d.id, `查看图鉴 ${ic('arrowRight', 15)}`, 'direction-card__link')}
      </div>
      <ul class="reason-list">${rows}</ul>
    </article>`;
  }

  function prettyTime(ts) { return E.formatDateTime(ts); }

  P.result = (ctx) => {
    const wanted = ctx.query.get('id');
    let r = null;
    if (wanted) r = store.getAssessment(wanted);
    else r = ui.lastResult && store.getAssessment(ui.lastResult.id) ? ui.lastResult : store.getAssessment();
    if (!r) {
      const html = `<div class="page"><section class="section"><div class="container"><div class="empty-state empty-state--large"><div class="empty-state__art">🧭</div><span class="eyebrow eyebrow--orange">评估结果</span><h1>${wanted ? '找不到这次评估记录' : '还没有评估结果'}</h1><p>${wanted ? '这条记录可能已经被删除，或者是在另一台设备/浏览器里生成的。' : '先花 2 分钟完成风险自测，结果会显示在这里，并保存在本机。'}</p><div class="empty-state__actions">${VS.link('/assessment', '去开始风险自测', 'btn btn--primary btn--lg')}${VS.link('/history', '查看我的记录', 'btn btn--soft')}</div><div class="callout callout--danger callout--inline">${ic('alertTriangle', 19)}<p>如果现在有胸痛、呼吸困难、晕厥、严重出血、突然视力下降、肢体无力、言语不清或意识异常，请不要等待评估，立即拨打 120 或前往急诊。</p></div></div></div></section></div>`;
      return { title: '评估结果', html };
    }
    const level = r.level || 'evaluation';
    const a = r.answers || {};
    const emergency = level === 'emergency';
    const isLow = level === 'low';
    const fmtTime = prettyTime(r.generatedAt);
    const savedBanner = `<div class="saved-banner">${ic('check', 17)}<span>本次评估已保存在本机「我的记录」；你可以随时导出或删除。</span>${VS.link('/history', '查看记录', 'text-link')}</div>`;
    const actionButtons = `<div class="result-actions">
      <div class="result-actions__left"><button type="button" class="btn btn--ghost" data-action="print">${ic('printer', 17)} 打印 / 存为 PDF</button><button type="button" class="btn btn--ghost" data-action="export-summary" data-id="${attr(r.id)}">${ic('download', 17)} 导出摘要 .txt</button></div>
      <div class="result-actions__right">${!emergency ? VS.link('/checks', `就医与检查指引 ${ic('arrowRight', 16)}`, 'btn btn--soft') : ''}${VS.link('/assessment?restart=1', '再测一次', 'btn btn--soft')}</div>
    </div>`;
    if (emergency) {
      const html = `<div class="page result-page result-page--emergency">
        <div class="container breadcrumb"><a href="${attr(VS.url('/'))}" data-link data-path="/">首页</a>${ic('chevronRight', 14)}<a href="${attr(VS.url('/assessment'))}" data-link data-path="/assessment">风险自测</a>${ic('chevronRight', 14)}<span>紧急处理建议</span></div>
        <section class="result-hero result-hero--emergency">
          <div class="container result-hero__inner">
            <div class="result-hero__icon">${ic('alertTriangle', 66)}</div>
            <span class="result-badge result-badge--emergency">${ic('alertTriangle', 15)} ${esc(r.badge || '立即急诊')}</span>
            <h1>${esc(r.title || '请立即就医')}</h1>
            <p class="result-hero__sub">${esc(r.subtitle)}</p>
            <div class="result-hero__flags"><strong>你勾选了：</strong>${(r.redFlagLabels || []).map((f) => `<span>${esc(f)}</span>`).join('')}</div>
            <div class="result-hero__cta"><a class="btn btn--danger btn--xl" href="tel:120">${ic('phone', 22)} 立即拨打 120</a>${VS.link('/checks', `查看急诊与就医指引 ${ic('arrowRight', 18)}`, 'btn btn--white btn--lg')}</div>
            <p class="result-hero__meta">${ic('clock', 14)} 生成于 ${esc(fmtTime)} · 本次紧急提示已保存到本机</p>
          </div>
        </section>
        <section class="section section--tight"><div class="container result-emergency-grid">
          <div class="content-card emergency-steps"><span class="eyebrow eyebrow--red">现在请这样做</span><h2>先处理紧急情况，其他事情之后再说</h2><ol class="big-step-list">${(r.nextSteps || []).map((s, i) => `<li><span>${i + 1}</span><div><strong>${esc(s)}</strong></div></li>`).join('')}</ol><div class="callout callout--danger">${ic('alertTriangle', 19)}<p><strong>不要这样做：</strong>不要等待自测或检查结果；不要先自行服用维生素或止痛药“压一压”；如果意识不清、抽搐或呼吸困难，不要喂水喂药；不要独自驾车。</p></div></div>
          <div class="content-card"><span class="eyebrow eyebrow--orange">给陪同的人</span><h2>去急诊时带上这些</h2><ul class="bulb-list"><li>正在服用的全部药物和保健品包装，或一张用药清单</li><li>既往病历、检查报告和过敏史</li><li>症状开始的时间、变化过程，以及是否已经吃过药</li><li>身边可联系的一位家人或朋友</li></ul><div class="callout callout--warm">${ic('info', 18)}<p>在确保紧急处理后，如果你还想记录日常营养线索，可以稍后重新做一次自测。但请记住：<strong>紧急情况永远优先于营养评估。</strong></p></div></div>
        </div></section>
        <div class="container">${savedBanner}${actionButtons}</div>
      </div>`;
      return { title: '请立即就医 · 评估结果', html };
    }

    const urgent = level === 'urgent';
    const heroIcon = urgent ? '🏥' : isLow ? '🌱' : '🔎';
    const heroSubExtra = urgent ? '这不是急诊，但别再拖。' : isLow ? '这不是“体检合格证”。' : '请把它当作和医生沟通的起点。';
    const selectedDir = r.directions || [];
    const urgentBox = urgent ? `<div class="callout callout--warn result-urgent-box">${ic('clock', 20)}<div><strong>你勾选了需要尽快就医的情况：</strong><ul>${(r.urgentFlagLabels || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul><p>建议今天或 24 小时内预约相应门诊；如果症状加重或出现胸痛、呼吸困难、晕厥、严重出血、突然视力下降、肢体无力、言语不清、意识异常，立即拨打 120 或到急诊。</p></div></div>` : '';
    const noDirectionsHtml = isLow
      ? `<div class="callout callout--green">${ic('leaf', 20)}<p><strong>这次没有匹配到具体的维生素方向，也没有标记需要额外关注的健康背景。</strong>继续保持食物多样、规律进餐和适量户外活动。如果之后出现持续或加重的症状，或你仍然担心，请咨询医生或营养师。</p></div>`
      : `<div class="callout callout--green">${ic('leaf', 20)}<p><strong>这次没有匹配到具体的维生素方向。</strong>但你的回答里还有其他值得医生/营养师关注的情况，请看下面。</p></div>`;
    const directionsHtml = selectedDir.length ? `<div class="result-section-head"><div><span class="eyebrow eyebrow--orange">值得聊一聊的科普方向</span><h2>可能相关的维生素，但不是“你缺它”</h2></div><p>以下方向由你勾选的信号、饮食、日晒和用药线索匹配而来。顺序只用于安排阅读，<strong>没有概率含义</strong>；没有出现的维生素也不代表一定不缺。</p></div>
      <div class="directions-grid">${selectedDir.map(directionCard).join('')}</div>` : noDirectionsHtml;
    const profHtml = (r.professionalReasons || []).length ? `<div class="content-card result-prof"><div class="content-card__head"><span class="content-card__icon content-card__icon--green">${ic('users', 23)}</span><div><span class="eyebrow eyebrow--green">需要专业人员一起关注</span><h2>这些情况，不适合只靠“多吃点”</h2></div></div><div class="prof-list">${r.professionalReasons.map((p) => `<div class="prof-item"><strong>${esc(p.label)}</strong><p>${esc(p.detail)}</p></div>`).join('')}</div></div>` : '';
    const otherCausesHtml = (r.otherCauses || []).length ? `<div class="content-card"><div class="content-card__head"><span class="content-card__icon content-card__icon--blue">${ic('search', 23)}</span><div><span class="eyebrow eyebrow--blue">不要只盯着维生素</span><h2>这些原因也可能有关</h2></div></div><ul class="other-cause-list">${r.otherCauses.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><p class="tiny-note">${ic('info', 15)} 这些只是常见可能性，不是完整清单；医生会结合问诊和检查来判断。</p></div>` : '';
    const depts = (r.departments && r.departments.list) || [];
    const deptHtml = `<div class="content-card result-depts"><div class="content-card__head"><span class="content-card__icon content-card__icon--purple">${ic('stethoscope', 23)}</span><div><span class="eyebrow eyebrow--purple">下一步去哪里</span><h2>可以考虑的科室</h2></div></div><div class="dept-chips">${depts.map((d, i) => `<span class="${i === 0 ? 'is-primary' : ''}">${i === 0 ? ic('star', 14) : ic('check', 14)} ${esc(d)}</span>`).join('')}</div><p class="section-lead">${a.age !== null && a.age < 18 ? '儿童和青少年建议优先看儿科或儿童营养门诊。' : '如果不确定，先从全科医学科/普通内科或临床营养科开始都可以。'} 若已有明确专科问题，按专科医生建议就诊。${VS.link('/checks', '查看挂号与检查指引', 'text-link text-link--strong')}</p></div>`;
    const nextHtml = `<div class="content-card"><div class="content-card__head"><span class="content-card__icon content-card__icon--orange">${ic('list', 23)}</span><div><span class="eyebrow eyebrow--orange">把结果变成行动</span><h2>接下来可以这样做</h2></div></div><div class="next-grid">${(r.nextSteps || []).map((s, i) => `<div class="next-step"><span>${String(i + 1).padStart(2, '0')}</span><p>${esc(s)}</p></div>`).join('')}</div><div class="callout callout--danger">${ic('alertTriangle', 19)}<p><strong>请不要：</strong>凭这份结果自行购买维生素、加量或长期服用补剂；也不要自行停用医生开的药。把正在用的所有药物、保健品拍照或装进袋子，带给医生/药师核对。</p></div></div>`;
    const contextCards = [profHtml, otherCausesHtml].filter(Boolean);
    const contextHtml = contextCards.length ? `<div class="result-two-col ${contextCards.length === 1 ? 'result-two-col--single' : ''}">${contextCards.join('')}</div>` : '';
    const careCards = isLow ? [nextHtml] : [deptHtml, nextHtml];
    const html = `<div class="page result-page">
      <div class="container breadcrumb"><a href="${attr(VS.url('/'))}" data-link data-path="/">首页</a>${ic('chevronRight', 14)}<a href="${attr(VS.url('/assessment'))}" data-link data-path="/assessment">风险自测</a>${ic('chevronRight', 14)}<span>评估结果</span></div>
      <section class="result-hero result-hero--${esc(level)}">
        <div class="container result-hero__inner">
          <div class="result-hero__art" aria-hidden="true"><span class="result-hero__emoji">${heroIcon}</span><span class="result-hero__ring"></span><span class="result-hero__star">✦</span></div>
          <div class="result-hero__copy">
            <span class="result-badge result-badge--${esc(level)}">${esc(r.badge)}</span>
            <h1>${esc(r.title)}</h1>
            <p class="result-hero__sub">${esc(r.subtitle)}</p>
            <p class="result-hero__meta">${ic('calendar', 14)} ${esc(fmtTime)} · 受试者：${esc((a.age === null || a.age === undefined ? '年龄未填' : a.age + ' 岁') + ' · ' + (a.sex === 'female' ? '女' : a.sex === 'male' ? '男' : '性别不透露'))} · 自测版本 v${esc(r.version || D.META.version)}</p>
          </div>
        </div>
      </section>
      <div class="container result-content">
        ${savedBanner}
        ${urgentBox}
        <div class="result-disclaimer-strip">${ic('shield', 18)} <span><strong>结果 ≠ 确诊。</strong>本结果由固定规则匹配生成，仅供科普和就诊沟通准备，不提供补剂名称、剂量或品牌，也不能替代医生面诊与检查。</span></div>
        ${directionsHtml}
        ${contextHtml}
        <div class="result-two-col ${careCards.length === 1 ? 'result-two-col--single' : ''}">${careCards.join('')}</div>
        ${actionButtons}
        <p class="result-footnote">${ic('calendar', 14)} 结果生成于 ${esc(fmtTime)} · 参考内容更新于 ${esc(D.META.updatedAt)} · ${esc(D.META.reviewStatus)}。身体情况会变化，如果症状持续或加重，请及时就医。</p>
      </div>
    </div>`;
    return { title: (LEVEL_NAMES[level] || '评估结果'), html };
  };
})(window);
